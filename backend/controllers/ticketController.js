const Ticket = require('../models/Ticket');
const TicketComment = require('../models/TicketComment');
const TicketActivity = require('../models/TicketActivity');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { invalidateDashboardCache } = require('../services/cache/redisClient');
const { createNotification, notifyAdmins } = require('../services/notificationService');

const canAccessTicket = (ticket, user) => {
  if (user.role === 'admin') return true;
  if (user.role === 'technician') {
    return ticket.assignedTo && String(ticket.assignedTo._id || ticket.assignedTo) === String(user._id);
  }
  return String(ticket.createdBy._id || ticket.createdBy) === String(user._id);
};

const createTicket = async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body;

    const attachments = (req.files || []).map((file) => ({
      filename: `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    }));

    const ticket = await Ticket.create({
      title,
      description,
      category,
      priority: priority || 'Medium',
      status: 'Open',
      createdBy: req.user._id,
      attachments,
    });

    await TicketActivity.create({
      ticketId: ticket._id,
      performedBy: req.user._id,
      action: 'CREATED',
      newValue: 'Open',
      comment: `Ticket created (${ticket.ticketNumber})`,
    });

    await notifyAdmins({
      ticketId: ticket._id,
      type: 'TICKET_CREATED',
      title: `New Ticket: ${ticket.ticketNumber}`,
      message: `${req.user.name} submitted "${ticket.title}" (${ticket.priority})`,
    });

    await invalidateDashboardCache();

    const populated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department');

    res.status(201).json({
      success: true,
      message: 'Support ticket created successfully.',
      ticket: populated,
    });
  } catch (error) {
    next(error);
  }
};

const getTickets = async (req, res, next) => {
  try {
    const {
      status,
      category,
      priority,
      search,
      sort = 'newest',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};

    // Role-based scoping
    if (req.user.role === 'user') {
      filter.createdBy = req.user._id;
    } else if (req.user.role === 'technician') {
      filter.assignedTo = req.user._id;
    }

    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { ticketNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate('createdBy', 'name email role department')
        .populate('assignedTo', 'name email role department')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Ticket.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: tickets.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      tickets,
    });
  } catch (error) {
    next(error);
  }
};

const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department');

    if (!ticket) {
      return next(new AppError('Ticket not found.', 404));
    }

    if (!canAccessTicket(ticket, req.user)) {
      return next(new AppError('You do not have permission to view this ticket.', 403));
    }

    const [comments, activities] = await Promise.all([
      TicketComment.find({ ticketId: ticket._id })
        .populate('author', 'name email role')
        .sort({ createdAt: 1 }),
      TicketActivity.find({ ticketId: ticket._id })
        .populate('performedBy', 'name email role')
        .sort({ createdAt: -1 }),
    ]);

    res.status(200).json({
      success: true,
      ticket,
      comments,
      activities,
    });
  } catch (error) {
    next(error);
  }
};

const updateTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return next(new AppError('Ticket not found.', 404));
    }

    if (!canAccessTicket(ticket, req.user)) {
      return next(new AppError('You do not have permission to update this ticket.', 403));
    }

    const activities = [];

    if (req.user.role === 'user') {
      if (ticket.status !== 'Open') {
        return next(new AppError('Only open tickets can be edited by the requester.', 400));
      }
      if (req.body.title) ticket.title = req.body.title;
      if (req.body.description) ticket.description = req.body.description;
      if (req.body.category) ticket.category = req.body.category;
      activities.push({
        ticketId: ticket._id,
        performedBy: req.user._id,
        action: 'UPDATED',
        comment: 'Ticket details updated by requester',
      });
    } else {
      if (req.body.title) ticket.title = req.body.title;
      if (req.body.description) ticket.description = req.body.description;
      if (req.body.category) ticket.category = req.body.category;

      if (req.body.priority && req.body.priority !== ticket.priority) {
        if (req.user.role !== 'admin') {
          return next(new AppError('Only administrators can change ticket priority.', 403));
        }
        activities.push({
          ticketId: ticket._id,
          performedBy: req.user._id,
          action: 'PRIORITY_CHANGED',
          oldValue: ticket.priority,
          newValue: req.body.priority,
          comment: `Priority changed from ${ticket.priority} to ${req.body.priority}`,
        });
        ticket.priority = req.body.priority;
      }

      if (req.body.resolutionNotes !== undefined) {
        ticket.resolutionNotes = req.body.resolutionNotes;
        activities.push({
          ticketId: ticket._id,
          performedBy: req.user._id,
          action: 'UPDATED',
          comment: 'Resolution notes updated',
        });
      }

      if (req.body.adminRemarks !== undefined) {
        if (req.user.role !== 'admin') {
          return next(new AppError('Only administrators can update admin remarks.', 403));
        }
        ticket.adminRemarks = req.body.adminRemarks;
        activities.push({
          ticketId: ticket._id,
          performedBy: req.user._id,
          action: 'UPDATED',
          comment: 'Admin remarks updated',
        });
      }
    }

    await ticket.save();

    if (activities.length > 0) {
      await TicketActivity.insertMany(activities);
    }

    await invalidateDashboardCache();

    const populated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department');

    res.status(200).json({
      success: true,
      message: 'Ticket updated successfully.',
      ticket: populated,
    });
  } catch (error) {
    next(error);
  }
};

const assignTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return next(new AppError('Ticket not found.', 404));
    }

    const technician = await User.findById(req.body.assignedTo);
    if (!technician || technician.role !== 'technician' || !technician.isActive) {
      return next(new AppError('Selected user is not an active IT technician.', 400));
    }

    const oldAssignee = ticket.assignedTo ? String(ticket.assignedTo) : 'Unassigned';
    ticket.assignedTo = technician._id;
    if (ticket.status === 'Open') {
      ticket.status = 'Assigned';
    }

    await ticket.save();

    await TicketActivity.create({
      ticketId: ticket._id,
      performedBy: req.user._id,
      action: 'ASSIGNED',
      oldValue: oldAssignee,
      newValue: technician.name,
      comment: `Assigned to ${technician.name}`,
    });

    await Promise.all([
      createNotification({
        recipient: technician._id,
        ticketId: ticket._id,
        type: 'TICKET_ASSIGNED',
        title: `Ticket Assigned: ${ticket.ticketNumber}`,
        message: `You have been assigned to "${ticket.title}"`,
      }),
      createNotification({
        recipient: ticket.createdBy,
        ticketId: ticket._id,
        type: 'TICKET_ASSIGNED',
        title: `Ticket Assigned: ${ticket.ticketNumber}`,
        message: `Your ticket "${ticket.title}" was assigned to ${technician.name}`,
      }),
    ]);

    await invalidateDashboardCache();

    const populated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department');

    res.status(200).json({
      success: true,
      message: `Ticket assigned to ${technician.name}.`,
      ticket: populated,
    });
  } catch (error) {
    next(error);
  }
};

const updateTicketStatus = async (req, res, next) => {
  try {
    const { status, resolutionNotes, comment } = req.body;
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return next(new AppError('Ticket not found.', 404));
    }

    if (!canAccessTicket(ticket, req.user)) {
      return next(new AppError('You do not have permission to update this ticket status.', 403));
    }

    // Standard users can only reopen a Resolved ticket
    if (req.user.role === 'user') {
      if (!(ticket.status === 'Resolved' && status === 'Open')) {
        return next(
          new AppError('Users can only reopen a ticket that has been marked as Resolved.', 403)
        );
      }
    }

    const previousStatus = ticket.status;
    ticket.status = status;

    if (status === 'Resolved' || status === 'Closed') {
      if (!ticket.resolvedAt) {
        ticket.resolvedAt = new Date();
      }
    } else if (status === 'Open') {
      ticket.resolvedAt = null;
    }

    if (resolutionNotes !== undefined) {
      ticket.resolutionNotes = resolutionNotes;
    }

    await ticket.save();

    const action =
      status === 'Resolved'
        ? 'RESOLVED'
        : previousStatus === 'Resolved' && status === 'Open'
        ? 'REOPENED'
        : 'STATUS_CHANGED';

    await TicketActivity.create({
      ticketId: ticket._id,
      performedBy: req.user._id,
      action,
      oldValue: previousStatus,
      newValue: status,
      comment: comment || `Status changed from ${previousStatus} to ${status}`,
    });

    await createNotification({
      recipient: ticket.createdBy,
      ticketId: ticket._id,
      type: status === 'Resolved' ? 'TICKET_RESOLVED' : 'STATUS_UPDATED',
      title: `Ticket ${status}: ${ticket.ticketNumber}`,
      message: `Your ticket "${ticket.title}" status changed from ${previousStatus} to ${status}`,
    });

    await invalidateDashboardCache();

    const populated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department');

    res.status(200).json({
      success: true,
      message: `Ticket status updated to ${status}.`,
      ticket: populated,
    });
  } catch (error) {
    next(error);
  }
};

const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return next(new AppError('Ticket not found.', 404));
    }

    const isOwner = String(ticket.createdBy) === String(req.user._id);
    if (req.user.role !== 'admin' && !(isOwner && ticket.status === 'Open')) {
      return next(
        new AppError('Only administrators or the creator of an open ticket can delete it.', 403)
      );
    }

    await Promise.all([
      TicketComment.deleteMany({ ticketId: ticket._id }),
      TicketActivity.deleteMany({ ticketId: ticket._id }),
      Ticket.findByIdAndDelete(ticket._id),
    ]);

    await invalidateDashboardCache();

    res.status(200).json({
      success: true,
      message: 'Ticket deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

const addComment = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return next(new AppError('Ticket not found.', 404));
    }

    if (!canAccessTicket(ticket, req.user)) {
      return next(new AppError('You do not have permission to comment on this ticket.', 403));
    }

    const comment = await TicketComment.create({
      ticketId: ticket._id,
      author: req.user._id,
      message: req.body.message,
    });

    await TicketActivity.create({
      ticketId: ticket._id,
      performedBy: req.user._id,
      action: 'COMMENT_ADDED',
      comment: 'Added a comment',
    });

    const populatedComment = await TicketComment.findById(comment._id).populate(
      'author',
      'name email role'
    );

    res.status(201).json({
      success: true,
      message: 'Comment added successfully.',
      comment: populatedComment,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  assignTicket,
  updateTicketStatus,
  deleteTicket,
  addComment,
};
