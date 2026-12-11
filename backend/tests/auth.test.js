process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-jest';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../app');
const User = require('../models/User');

jest.mock('../models/User');

describe('Authentication API (/api/auth)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers a new user and hashes password', async () => {
    User.findOne.mockResolvedValue(null);
    const hashedPassword = await bcrypt.hash('StrongPass1', 10);
    User.create.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      name: 'Alice Student',
      email: 'alice@university.edu',
      password: hashedPassword,
      role: 'user',
      department: 'Computer Science',
      isActive: true,
      createdAt: new Date(),
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'alice@university.edu',
      password: 'StrongPass1',
      department: 'Computer Science',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('alice@university.edu');
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    User.findOne.mockResolvedValue({ _id: 'existing-id', email: 'alice@university.edu' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'alice@university.edu',
      password: 'StrongPass1',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('rejects weak password on registration with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@university.edu',
      password: 'weak',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('logs in a valid user and returns JWT', async () => {
    User.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        name: 'Alice Student',
        email: 'alice@university.edu',
        role: 'user',
        department: 'CS',
        isActive: true,
        comparePassword: jest.fn().mockResolvedValue(true),
      }),
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@university.edu',
      password: 'StrongPass1',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
  });

  it('rejects invalid login credentials with 401', async () => {
    User.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        isActive: true,
        comparePassword: jest.fn().mockResolvedValue(false),
      }),
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@university.edu',
      password: 'WrongPassword1',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks unauthorized access to /api/auth/me without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects non-admin user on /api/auth/admin/login with 403', async () => {
    User.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        role: 'user',
        isActive: true,
        comparePassword: jest.fn().mockResolvedValue(true),
      }),
    });

    const res = await request(app).post('/api/auth/admin/login').send({
      email: 'alice@university.edu',
      password: 'StrongPass1',
    });

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('allows admin user on /api/auth/admin/login with 200', async () => {
    User.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439033',
        name: 'IT Admin',
        email: 'admin@university.edu',
        role: 'admin',
        department: 'IT',
        isActive: true,
        comparePassword: jest.fn().mockResolvedValue(true),
      }),
    });

    const res = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@university.edu',
      password: 'StrongPass1',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.role).toBe('admin');
    expect(res.body.token).toBeDefined();
  });
});
