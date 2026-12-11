# System Architecture — IT Helpdesk Assistant

## High-Level Architecture Diagram

```mermaid
flowchart LR
    U[Student / Faculty / IT Staff / Admin] --> FE[React + Vite + Tailwind Frontend]
    FE -->|Axios REST + JWT| API[Express.js REST API]
    API --> AUTH[JWT & Role-Based Auth Middleware]
    AUTH --> CTRL[MVC Controllers]
    CTRL --> DB[(MongoDB Atlas)]
    CTRL <--> REDIS[(Redis Cache & Rate Limiter)]
    CTRL --> RAG[RAG Service]
    RAG --> GEM_EMB[Google Gemini Embeddings]
    RAG <--> PC[(Pinecone Vector Database)]
    RAG --> GEM_LLM[Google Gemini LLM]
```

## Architectural Layers

1. **Presentation Layer (`frontend/`)**:
   - React 18 SPA built with Vite and Tailwind CSS.
   - Role-based routing (`user`, `technician`, `admin`) via `ProtectedRoute` and `DashboardLayout`.
   - Centralized Axios client (`src/services/api.js`) attaching Bearer JWT tokens.

2. **API & Security Layer (`backend/app.js`, `backend/middleware/`)**:
   - `helmet` HTTP security headers, `cors` origin allowlisting, `morgan` request logging.
   - `ResilientRedisStore` rate limiters (`authLimiter`, `aiLimiter`, `apiLimiter`).
   - `protect` & `authorize` middleware enforcing JWT verification and RBAC.
   - `express-validator` input validation and centralized `errorHandler`.

3. **Data & Caching Layer (`backend/models/`, `backend/services/cache/`)**:
   - Mongoose schemas for `User`, `Ticket`, `TicketComment`, `TicketActivity`, and `KnowledgeDocument`.
   - Redis caching for dashboard statistics, admin reports, and repeated RAG queries with automatic invalidation and graceful fallback.

4. **AI / RAG Layer (`backend/services/ai/`, `backend/services/rag/`)**:
   - Document extraction (`pdf-parse` for PDFs, UTF-8 for TXT) and overlapping chunking.
   - `text-embedding-004` embeddings stored in Pinecone (`upsert`, `query`, `deleteMany`).
   - Grounded `gemini-2.5-flash` troubleshooting generation returning step-by-step instructions, category/priority suggestions, escalation advice, and verified source citations.
