# Database Schema — MongoDB Atlas (Mongoose)

## Entity-Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ TICKET : creates
    USER ||--o{ TICKET : assigned_to
    USER ||--o{ TICKET_COMMENT : writes
    USER ||--o{ TICKET_ACTIVITY : performs
    USER ||--o{ KNOWLEDGE_DOCUMENT : uploads
    TICKET ||--o{ TICKET_COMMENT : has
    TICKET ||--o{ TICKET_ACTIVITY : logs

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role "user | technician | admin"
        string department
        boolean isActive
        date createdAt
        date updatedAt
    }

    TICKET {
        ObjectId _id PK
        string ticketNumber UK
        string title
        string description
        string category
        string priority "Low | Medium | High | Critical"
        string status "Open | Assigned | In Progress | Resolved | Closed"
        ObjectId createdBy FK
        ObjectId assignedTo FK
        string resolutionNotes
        array attachments
        date createdAt
        date updatedAt
    }

    TICKET_COMMENT {
        ObjectId _id PK
        ObjectId ticketId FK
        ObjectId author FK
        string message
        date createdAt
        date updatedAt
    }

    TICKET_ACTIVITY {
        ObjectId _id PK
        ObjectId ticketId FK
        ObjectId performedBy FK
        string action
        string oldValue
        string newValue
        string comment
        date createdAt
        date updatedAt
    }

    KNOWLEDGE_DOCUMENT {
        ObjectId _id PK
        string title
        string description
        string category
        string content
        string sourceType "text | txt | pdf"
        string originalFilename
        number chunkCount
        array vectorIds
        boolean isIndexed
        ObjectId uploadedBy FK
        date createdAt
        date updatedAt
    }
```

## Indexes
- **User**: unique index on `email`, index on `role`.
- **Ticket**: unique index on `ticketNumber`, compound indexes on `(createdBy, createdAt)`, `(assignedTo, status)`, `(status, priority, category)`, and text index on `(title, description, ticketNumber)`.
- **TicketComment & TicketActivity**: indexed on `ticketId`.
- **KnowledgeDocument**: text index on `(title, description, content)`.
