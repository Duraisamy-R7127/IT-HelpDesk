web link : https://it-helpdesk-frontend-delta.vercel.app/

# IT Helpdesk Assistant — Full-Stack AI-Powered Support System

A production-oriented IT Helpdesk Assistant built with **React (Vite + Tailwind CSS)**, **Node.js (Express.js)**, **MongoDB Atlas (Mongoose)**, **Redis**, **Google Gemini**, and **Pinecone Vector Database (RAG)**.

## Overview & Objectives
- Enable students and faculty (`user`) to report IT issues, track ticket progress, add comments, reopen resolved tickets, and get instant troubleshooting help from a grounded RAG AI assistant.
- Enable IT staff (`technician`) to view assigned tickets, update statuses, document resolution notes, and track ticket history.
- Enable administrators (`admin`) to manage users and staff accounts, assign tickets, adjust priorities, monitor analytics/reports, and manage the AI troubleshooting knowledge base (PDF/TXT/Text).

## Technology Stack
- **Frontend**: React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide React
- **Backend**: Node.js, Express.js (Modular MVC), Helmet, CORS, `express-validator`
- **Database**: MongoDB Atlas & Mongoose
- **Caching & Rate Limiting**: Redis (`redis` + `express-rate-limit` resilient store)
- **AI / RAG**: Google Gemini (`@google/genai` — `text-embedding-004` & `gemini-2.5-flash`), Pinecone (`@pinecone-database/pinecone`), `pdf-parse`, `multer`
- **Testing**: Jest & Supertest
- **DevOps & Deployment**: Docker, GitHub Actions CI/CD, Vercel (Frontend), Render (Backend)

## Documentation
- [System Architecture](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [API Flow Diagrams](docs/api-flow.md)
- [RAG Architecture](docs/rag-architecture.md)
- [Redis Caching Strategy](docs/redis-caching.md)
- [Setup & Deployment Guide](docs/setup-guide.md)

## Quick Start

### 1. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`:
- `MONGODB_URI`: MongoDB Atlas connection string
- `JWT_SECRET`: Strong random secret for JWT signing
- `REDIS_URL`: Redis connection URL (optional; app falls back gracefully if unavailable)
- `GEMINI_API_KEY`: Google AI Studio API key
- `PINECONE_API_KEY` & `PINECONE_INDEX_NAME`: Pinecone index (768 dimensions, cosine metric)

### 2. Install & Run
```bash
# Backend
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

## API Endpoints
- **System**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/me`, `POST /api/auth/logout`
- **Users (Admin)**: `GET /api/users`, `GET /api/users/technicians`, `POST /api/users`, `GET /api/users/:id`, `PUT /api/users/:id`, `DELETE /api/users/:id`
- **Tickets**: `POST /api/tickets`, `GET /api/tickets`, `GET /api/tickets/:id`, `PUT /api/tickets/:id`, `PATCH /api/tickets/:id/assign`, `PATCH /api/tickets/:id/status`, `DELETE /api/tickets/:id`, `POST /api/tickets/:id/comments`
- **Dashboard & Reports**: `GET /api/dashboard/stats`, `GET /api/dashboard/reports`
- **Knowledge Base**: `GET /api/knowledge`, `POST /api/knowledge`, `PUT /api/knowledge/:id`, `DELETE /api/knowledge/:id`
- **AI RAG**: `GET /api/ai/status`, `POST /api/ai/chat`

## Testing
```bash
cd backend
npm test
```

## Docker
```bash
cd backend
docker build -t it-helpdesk-backend .
docker run -p 5000:5000 --env-file .env it-helpdesk-backend
```
