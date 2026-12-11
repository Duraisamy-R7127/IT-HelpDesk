process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-jest';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');
const geminiService = require('../services/ai/geminiService');
const pineconeService = require('../services/rag/pineconeService');
const AppError = require('../utils/AppError');

jest.mock('../models/User');
jest.mock('../services/ai/geminiService');
jest.mock('../services/rag/pineconeService');

const mockUser = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Student User',
  email: 'student@uni.edu',
  role: 'user',
  isActive: true,
};

const token = jwt.sign({ id: mockUser._id, role: 'user' }, process.env.JWT_SECRET, {
  expiresIn: '1h',
});

describe('AI RAG Troubleshooting API (/api/ai/chat)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findById.mockResolvedValue(mockUser);
  });

  it('validates empty question input with 400', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: '' });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 503 when Gemini API key is missing', async () => {
    geminiService.isGeminiConfigured.mockReturnValue(false);

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'My laptop is not connecting to Wi-Fi.' });

    expect(res.statusCode).toBe(503);
    expect(res.body.message).toMatch(/GEMINI_API_KEY/i);
  });

  it('returns 503 when Pinecone is unavailable', async () => {
    geminiService.isGeminiConfigured.mockReturnValue(true);
    pineconeService.isPineconeConfigured.mockReturnValue(true);
    geminiService.generateEmbedding.mockResolvedValue([0.1, 0.2, 0.3]);
    pineconeService.queryVectors.mockRejectedValue(
      new AppError('Vector search service (Pinecone) is currently unavailable.', 503)
    );

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'My laptop is not connecting to Wi-Fi.' });

    expect(res.statusCode).toBe(503);
    expect(res.body.message).toMatch(/Pinecone/i);
  });

  it('returns 503 when Gemini LLM generation fails', async () => {
    geminiService.isGeminiConfigured.mockReturnValue(true);
    pineconeService.isPineconeConfigured.mockReturnValue(true);
    geminiService.generateEmbedding.mockResolvedValue([0.1, 0.2, 0.3]);
    pineconeService.queryVectors.mockResolvedValue([
      {
        score: 0.88,
        metadata: {
          documentId: 'doc1',
          title: 'Campus Wi-Fi Guide',
          category: 'Wi-Fi',
          text: 'Restart the Wi-Fi adapter and forget the network.',
        },
      },
    ]);
    geminiService.generateTroubleshootingAnswer.mockRejectedValue(
      new AppError('AI troubleshooting service is currently unavailable.', 503)
    );

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'My laptop is not connecting to Wi-Fi.' });

    expect(res.statusCode).toBe(503);
    expect(res.body.success).toBe(false);
  });

  it('honestly reports when no relevant knowledge documents are found', async () => {
    geminiService.isGeminiConfigured.mockReturnValue(true);
    pineconeService.isPineconeConfigured.mockReturnValue(true);
    geminiService.generateEmbedding.mockResolvedValue([0.1, 0.2, 0.3]);
    pineconeService.queryVectors.mockResolvedValue([]);

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'Completely unknown quantum printer error 999' });

    expect(res.statusCode).toBe(200);
    expect(res.body.noRelevantDocs).toBe(true);
    expect(res.body.shouldEscalate).toBe(true);
    expect(res.body.sources).toEqual([]);
  });

  it('returns grounded AI troubleshooting steps and sources on RAG success', async () => {
    geminiService.isGeminiConfigured.mockReturnValue(true);
    pineconeService.isPineconeConfigured.mockReturnValue(true);
    geminiService.generateEmbedding.mockResolvedValue([0.1, 0.2, 0.3]);
    pineconeService.queryVectors.mockResolvedValue([
      {
        score: 0.91,
        metadata: {
          documentId: 'doc1',
          title: 'Campus Wi-Fi Troubleshooting Guide',
          category: 'Wi-Fi',
          text: '1. Toggle Wi-Fi off and on. 2. Forget the CampusNet SSID and reconnect.',
        },
      },
    ]);
    geminiService.generateTroubleshootingAnswer.mockResolvedValue({
      answer: 'Follow the campus Wi-Fi reset steps below.',
      steps: ['Toggle Wi-Fi off and on.', 'Forget CampusNet and reconnect.'],
      suggestedCategory: 'Wi-Fi',
      suggestedPriority: 'Medium',
      shouldEscalate: false,
      escalationReason: '',
    });

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'My laptop is not connecting to Wi-Fi.' });

    expect(res.statusCode).toBe(200);
    expect(res.body.noRelevantDocs).toBe(false);
    expect(res.body.steps).toHaveLength(2);
    expect(res.body.sources).toHaveLength(1);
    expect(res.body.sources[0].title).toBe('Campus Wi-Fi Troubleshooting Guide');
  });
});
