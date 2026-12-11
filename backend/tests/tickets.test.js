process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-jest';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const TicketActivity = require('../models/TicketActivity');
const TicketComment = require('../models/TicketComment');

jest.mock('../models/User');
jest.mock('../models/Ticket', () => {
  const actual = jest.requireActual('../models/Ticket');
  const mockModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndDelete: jest.fn(),
    countDocuments: jest.fn(),
  };
  mockModel.TICKET_CATEGORIES = actual.TICKET_CATEGORIES;
  mockModel.TICKET_PRIORITIES = actual.TICKET_PRIORITIES;
  mockModel.TICKET_STATUSES = actual.TICKET_STATUSES;
  return mockModel;
});
jest.mock('../models/TicketActivity');
jest.mock('../models/TicketComment');
jest.mock('../services/notificationService', () => ({
  createNotification: jest.fn().mockResolvedValue(null),
  notifyAdmins: jest.fn().mockResolvedValue([]),
}));

const makeToken = (id, role) => jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '1h' });

const mockUser = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Student User',
  email: 'student@uni.edu',
  role: 'user',
  isActive: true,
};

const mockOtherUser = {
  _id: '507f1f77bcf86cd799439099',
  name: 'Other User',
  email: 'other@uni.edu',
  role: 'user',
  isActive: true,
};

const mockTech = {
  _id: '507f1f77bcf86cd799439022',
  name: 'IT Tech',
  email: 'tech@uni.edu',
  role: 'technician',
  isActive: true,
};

const mockAdmin = {
  _id: '507f1f77bcf86cd799439033',
  name: 'Admin User',
  email: 'admin@uni.edu',
  role: 'admin',
  isActive: true,
};

describe('Tickets & Dashboard API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a ticket when authenticated with valid payload', async () => {
    User.findById.mockResolvedValue(mockUser);
    const createdTicket = {
      _id: '507f1f77bcf86cd799439055',
      ticketNumber: 'TKT-ABC123',
      title: 'Wi-Fi keeps dropping',
      description: 'My laptop disconnects from campus Wi-Fi every 5 minutes.',
      category: 'Wi-Fi',
      priority: 'High',
      status: 'Open',
      createdBy: mockUser._id,
    };
    Ticket.create.mockResolvedValue(createdTicket);
    TicketActivity.create.mockResolvedValue({});
    Ticket.findById.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue(createdTicket),
      }),
    });

    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${makeToken(mockUser._id, 'user')}`)
      .send({
        title: 'Wi-Fi keeps dropping',
        description: 'My laptop disconnects from campus Wi-Fi every 5 minutes.',
        category: 'Wi-Fi',
        priority: 'High',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.ticket.ticketNumber).toBe('TKT-ABC123');
  });

  it('rejects invalid ticket data with 400', async () => {
    User.findById.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${makeToken(mockUser._id, 'user')}`)
      .send({
        title: 'Hi',
        description: 'short',
        category: 'InvalidCategory',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('enforces ownership when another user requests a ticket', async () => {
    User.findById.mockResolvedValue(mockOtherUser);
    Ticket.findById.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: '507f1f77bcf86cd799439055',
          createdBy: { _id: mockUser._id },
          assignedTo: null,
        }),
      }),
    });

    const res = await request(app)
      .get('/api/tickets/507f1f77bcf86cd799439055')
      .set('Authorization', `Bearer ${makeToken(mockOtherUser._id, 'user')}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('prevents non-admin from assigning tickets', async () => {
    User.findById.mockResolvedValue(mockUser);

    const res = await request(app)
      .patch('/api/tickets/507f1f77bcf86cd799439055/assign')
      .set('Authorization', `Bearer ${makeToken(mockUser._id, 'user')}`)
      .send({ assignedTo: mockTech._id });

    expect(res.statusCode).toBe(403);
  });

  it('allows admin to assign a ticket to an active technician', async () => {
    User.findById
      .mockResolvedValueOnce(mockAdmin) // auth middleware
      .mockResolvedValueOnce(mockTech); // technician lookup

    const ticketDoc = {
      _id: '507f1f77bcf86cd799439055',
      status: 'Open',
      assignedTo: null,
      save: jest.fn().mockResolvedValue(true),
    };
    Ticket.findById
      .mockResolvedValueOnce(ticketDoc)
      .mockReturnValueOnce({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue({
            _id: ticketDoc._id,
            status: 'Assigned',
            assignedTo: mockTech,
          }),
        }),
      });
    TicketActivity.create.mockResolvedValue({});

    const res = await request(app)
      .patch('/api/tickets/507f1f77bcf86cd799439055/assign')
      .set('Authorization', `Bearer ${makeToken(mockAdmin._id, 'admin')}`)
      .send({ assignedTo: mockTech._id });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(ticketDoc.status).toBe('Assigned');
  });

  it('allows assigned technician to update status to Resolved', async () => {
    User.findById.mockResolvedValue(mockTech);
    const ticketDoc = {
      _id: '507f1f77bcf86cd799439055',
      status: 'In Progress',
      assignedTo: mockTech._id,
      createdBy: mockUser._id,
      resolutionNotes: '',
      save: jest.fn().mockResolvedValue(true),
    };

    Ticket.findById
      .mockResolvedValueOnce(ticketDoc)
      .mockReturnValueOnce({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue({
            _id: ticketDoc._id,
            status: 'Resolved',
            resolutionNotes: 'Reset network adapter',
          }),
        }),
      });
    TicketActivity.create.mockResolvedValue({});

    const res = await request(app)
      .patch('/api/tickets/507f1f77bcf86cd799439055/status')
      .set('Authorization', `Bearer ${makeToken(mockTech._id, 'technician')}`)
      .send({ status: 'Resolved', resolutionNotes: 'Reset network adapter' });

    expect(res.statusCode).toBe(200);
    expect(res.body.ticket.status).toBe('Resolved');
  });

  it('allows admin to delete a ticket', async () => {
    User.findById.mockResolvedValue(mockAdmin);
    Ticket.findById.mockResolvedValue({
      _id: '507f1f77bcf86cd799439055',
      createdBy: mockUser._id,
      status: 'In Progress',
    });
    TicketComment.deleteMany.mockResolvedValue({});
    TicketActivity.deleteMany.mockResolvedValue({});
    Ticket.findByIdAndDelete.mockResolvedValue({});

    const res = await request(app)
      .delete('/api/tickets/507f1f77bcf86cd799439055')
      .set('Authorization', `Bearer ${makeToken(mockAdmin._id, 'admin')}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns dashboard statistics even when Redis is unavailable', async () => {
    User.findById.mockResolvedValue(mockUser);
    Ticket.countDocuments.mockResolvedValue(3);
    Ticket.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([]),
          }),
        }),
      }),
    });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${makeToken(mockUser._id, 'user')}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.stats.totalTickets).toBe(3);
  });
});
