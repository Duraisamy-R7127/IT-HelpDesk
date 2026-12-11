# RAG Architecture — Gemini + Pinecone

## Overview
The AI Troubleshooting Assistant uses Retrieval-Augmented Generation (RAG) to ground every answer in verified IT Helpdesk knowledge base documents rather than relying on unverified model memory.

## Document Ingestion Pipeline
1. **Upload / Authoring (`POST /api/knowledge`)**: Admins submit plain text or upload `.pdf` / `.txt` files (max 5 MB, validated by `multer`).
2. **Text Extraction (`services/rag/documentProcessor.js`)**:
   - `.txt` files are decoded as UTF-8.
   - `.pdf` files are parsed using `pdf-parse` (`PDFParse`).
3. **Chunking**: Text is split into ~800-character overlapping chunks (150-character overlap) aligned to paragraph and sentence boundaries.
4. **Embedding Generation (`services/ai/geminiService.js`)**: Each chunk is embedded using Google Gemini `text-embedding-004`.
5. **Vector Storage (`services/rag/pineconeService.js`)**: Vectors are upserted to Pinecone with metadata (`documentId`, `title`, `category`, `chunkIndex`, `text`), and metadata/chunk counts are saved in MongoDB (`KnowledgeDocument`).

## Query & Grounded Generation
1. User submits a question to `POST /api/ai/chat`.
2. Backend validates input length (3–1000 chars) and enforces rate limiting.
3. Question is embedded via `text-embedding-004` and matched against Pinecone (`topK = 4`, similarity threshold `>= 0.35`).
4. If no chunks meet the threshold, the backend honestly reports that no matching guide exists and recommends creating a support ticket.
5. Otherwise, retrieved chunks are sent to `gemini-2.5-flash` with strict grounding instructions and JSON schema output (`answer`, `steps`, `suggestedCategory`, `suggestedPriority`, `shouldEscalate`, `escalationReason`).
6. Verified source titles, categories, excerpts, and match scores are returned to the React UI.
