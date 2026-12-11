const Ticket = require('../models/Ticket');
const User = require('../models/User');
const TicketActivity = require('../models/TicketActivity');
const KnowledgeDocument = require('../models/KnowledgeDocument');
const { getCache, setCache } = require('../services/cache/redisClient');

const DASHBOARD_TTL_SECONDS = 60;

const getDashboardStats = async (req, res, next) => {
  try {
    const cacheKey = `dashboard:${req.user.role}:${req.user._id}`;
    const cached = await getCache(cacheKey);

    if (cached) {
      return res.status(200).json({
        success: true,
        cached: true,
        ...cached,
      });
    }

    const baseFilter = {};
    if (req.user.role === 'user') {
      baseFilter.createdBy = req.user._id;
    } else if (req.user.role === 'technician') {
      baseFilter.assignedTo = req.user._id;
    }

    const [
      totalTickets,
      openTickets,
      assignedTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      criticalTickets,
      highPriorityTickets,
      recentTickets,
    ] = await Promise.all([
      Ticket.countDocuments(baseFilter),
      Ticket.countDocuments({ ...baseFilter, status: 'Open' }),
      Ticket.countDocuments({ ...baseFilter, status: 'Assigned' }),
      Ticket.countDocuments({ ...baseFilter, status: 'In Progress' }),
      Ticket.countDocuments({ ...baseFilter, status: 'Resolved' }),
      Ticket.countDocuments({ ...baseFilter, status: 'Closed' }),
      Ticket.countDocuments({ ...baseFilter, priority: 'Critical' }),
      Ticket.countDocuments({ ...baseFilter, priority: 'High' }),
      Ticket.find(baseFilter)
        .populate('createdBy', 'name email')
        .populate('assignedTo', 'name email')
        .sort({ createdAt: -1 })
        .limit(6),
    ]);

    const payload = {
      stats: {
        totalTickets,
        openTickets,
        assignedTickets,
        inProgressTickets,
        resolvedTickets,
        closedTickets,
        criticalTickets,
        highPriorityTickets,
      },
      recentTickets,
    };

    if (req.user.role === 'admin') {
      const [totalUsers, totalTechnicians, totalKnowledgeDocs, recentActivities] =
        await Promise.all([
          User.countDocuments({ role: 'user' }),
          User.countDocuments({ role: 'technician' }),
          KnowledgeDocument.countDocuments(),
          TicketActivity.find()
            .populate('performedBy', 'name role')
            .populate('ticketId', 'ticketNumber title')
            .sort({ createdAt: -1 })
            .limit(8),
        ]);

      payload.stats.totalUsers = totalUsers;
      payload.stats.totalTechnicians = totalTechnicians;
      payload.stats.totalKnowledgeDocs = totalKnowledgeDocs;
      payload.recentActivities = recentActivities;
    } else if (req.user.role === 'technician') {
      const assignedTicketIds = await Ticket.find({ assignedTo: req.user._id }).distinct('_id');
      const recentActivities = await TicketActivity.find({
        ticketId: { $in: assignedTicketIds },
      })
        .populate('performedBy', 'name role')
        .populate('ticketId', 'ticketNumber title')
        .sort({ createdAt: -1 })
        .limit(8);

      payload.recentActivities = recentActivities;
    }

    await setCache(cacheKey, payload, DASHBOARD_TTL_SECONDS);

    res.status(200).json({
      success: true,
      cached: false,
      ...payload,
    });
  } catch (error) {
    next(error);
  }
};

const getAdminReports = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const cacheKey = `dashboard:admin:reports:${startDate || 'all'}:${endDate || 'all'}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.status(200).json({ success: true, cached: true, ...cached });
    }

    const dateMatch = {};
    if (startDate || endDate) {
      dateMatch.createdAt = {};
      if (startDate) dateMatch.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateMatch.createdAt.$lte = end;
      }
    }

    const [
      totalTickets,
      resolvedTickets,
      pendingTickets,
      avgResolutionAgg,
      monthlyStats,
      byCategory,
      byPriority,
      byStatus,
      technicianPerformance,
    ] = await Promise.all([
      Ticket.countDocuments(dateMatch),
      Ticket.countDocuments({ ...dateMatch, status: { $in: ['Resolved', 'Closed'] } }),
      Ticket.countDocuments({
        ...dateMatch,
        status: { $in: ['Open', 'Assigned', 'In Progress'] },
      }),
      Ticket.aggregate([
        {
          $match: {
            ...dateMatch,
            status: { $in: ['Resolved', 'Closed'] },
          },
        },
        {
          $project: {
            resolutionMs: {
              $subtract: [{ $ifNull: ['$resolvedAt', '$updatedAt'] }, '$createdAt'],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgMs: { $avg: '$resolutionMs' },
          },
        },
      ]),
      Ticket.aggregate([
        { $match: dateMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Ticket.aggregate([
        { $match: dateMatch },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Ticket.aggregate([
        { $match: dateMatch },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: dateMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: { ...dateMatch, assignedTo: { $ne: null } } },
        {
          $group: {
            _id: '$assignedTo',
            totalAssigned: { $sum: 1 },
            resolvedCount: {
              $sum: {
                $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
              },
            },
            inProgressCount: {
              $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
            },
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'technician',
          },
        },
        { $unwind: '$technician' },
        {
          $project: {
            _id: 1,
            name: '$technician.name',
            email: '$technician.email',
            totalAssigned: 1,
            resolvedCount: 1,
            inProgressCount: 1,
          },
        },
      ]),
    ]);

    const avgMs = avgResolutionAgg?.[0]?.avgMs || 0;
    const avgResolutionHours = Number((avgMs / (1000 * 60 * 60)).toFixed(1));

    const payload = {
      reports: {
        summary: {
          totalTickets,
          resolvedTickets,
          pendingTickets,
          avgResolutionHours,
        },
        monthlyStats,
        byCategory,
        byPriority,
        byStatus,
        technicianPerformance,
      },
    };

    await setCache(cacheKey, payload, DASHBOARD_TTL_SECONDS);

    res.status(200).json({
      success: true,
      cached: false,
      ...payload,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getAdminReports,
};
