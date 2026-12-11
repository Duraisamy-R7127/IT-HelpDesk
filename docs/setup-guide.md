# Local Setup & Deployment Guide

## 1. Prerequisites
- Node.js 20+ (tested on Node.js v24)
- MongoDB Atlas account (free M0 cluster): https://www.mongodb.com/cloud/atlas/register
- Redis (local instance on `redis://127.0.0.1:6379`, e.g., via `docker run -d -p 6379:6379 redis:7-alpine` or Memurai/Redis on Windows)
- Google Gemini API Key: https://aistudio.google.com/apikey
- Pinecone API Key & Index (dimension `768` for `text-embedding-004`, metric `cosine`): https://app.pinecone.io/

## 2. Environment Configuration
1. Copy `backend/.env.example` to `backend/.env` and fill in your credentials.
2. Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_BASE_URL=http://localhost:5000/api`).

## 3. Running Locally
```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## 4. Production Deployment
- **Frontend (Vercel)**:
  - Root Directory: `frontend`
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - Env Var: `VITE_API_BASE_URL=https://<your-render-backend>.onrender.com/api`
- **Backend (Render)**:
  - Use `render.yaml` or set Root Directory to `backend`, Build Command `npm install`, Start Command `npm start`, Health Check Path `/api/health`.
  - Set `CLIENT_URL` to your Vercel URL (`https://<your-app>.vercel.app`) and configure all secrets in Render's Environment tab.
