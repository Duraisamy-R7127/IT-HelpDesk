# API Flow Diagrams

## 1. Authentication & Ticket Lifecycle Flow

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as Express API
    participant DB as MongoDB Atlas
    participant Cache as Redis

    User->>FE: Login (email, password)
    FE->>API: POST /api/auth/login
    API->>DB: Find user & compare bcrypt hash
    DB-->>API: Valid user
    API-->>FE: 200 OK + JWT Token

    User->>FE: Submit Support Ticket
    FE->>API: POST /api/tickets (Bearer JWT)
    API->>DB: Save Ticket + TicketActivity (CREATED)
    API->>Cache: Invalidate dashboard:* keys
    API-->>FE: 201 Created
```

## 2. Admin Assignment & Staff Resolution Flow

```mermaid
sequenceDiagram
    actor Admin
    actor Staff as IT Technician
    participant API as Express API
    participant DB as MongoDB Atlas
    participant Cache as Redis

    Admin->>API: PATCH /api/tickets/:id/assign
    API->>DB: Verify active technician & set status=Assigned
    API->>DB: Insert TicketActivity (ASSIGNED)
    API->>Cache: Invalidate dashboard:* keys
    API-->>Admin: 200 OK

    Staff->>API: PATCH /api/tickets/:id/status (Resolved + notes)
    API->>DB: Update status, resolutionNotes & TicketActivity
    API->>Cache: Invalidate dashboard:* keys
    API-->>Staff: 200 OK
```

## 3. AI RAG Troubleshooting Flow

```mermaid
sequenceDiagram
    actor User
    participant API as Express API
    participant Cache as Redis
    participant Gemini as Google Gemini API
    participant Pinecone as Pinecone Vector DB

    User->>API: POST /api/ai/chat { question }
    API->>Cache: Check kb:rag:<hash>
    alt Cache Hit
        Cache-->>API: Return cached grounded response
    else Cache Miss
        API->>Gemini: Generate query embedding (text-embedding-004)
        Gemini-->>API: Embedding vector
        API->>Pinecone: Query top-4 chunks (score >= 0.35)
        Pinecone-->>API: Matching document chunks
        alt No relevant chunks found
            API-->>User: Honest no-docs response + ticket escalation prompt
        else Relevant chunks found
            API->>Gemini: Generate grounded JSON steps (gemini-2.5-flash)
            Gemini-->>API: Answer, steps, category, priority
            API->>Cache: Store response (TTL 300s)
            API-->>User: 200 OK + answer + verified sources
        end
    end
```
