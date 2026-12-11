# Redis Caching & Rate Limiting Strategy

## Implementation (`backend/services/cache/redisClient.js`)
Redis is configured via `REDIS_URL` using the official `redis` Node.js client.

### 1. Cached Data & TTLs
| Cache Key Pattern | Purpose | TTL |
|---|---|---|
| `dashboard:<role>:<userId>` | Role-scoped dashboard KPIs & recent tickets | 60 seconds |
| `dashboard:admin:reports` | Admin category, status, priority & technician reports | 60 seconds |
| `kb:rag:<sha256_prefix>` | Identical RAG troubleshooting query results | 300 seconds |

### 2. Cache Invalidation
- Whenever a ticket is **created**, **updated**, **assigned**, **status-changed**, or **deleted**, `invalidateDashboardCache()` scans and deletes all `dashboard:*` keys so stale ticket counts are never served.
- Whenever a knowledge document is **created**, **updated**, or **deleted**, `invalidateKnowledgeCache()` clears `kb:*` keys.

### 3. Redis-Backed Rate Limiting (`backend/middleware/rateLimiter.js`)
`ResilientRedisStore` backs `express-rate-limit` for:
- `authLimiter`: 25 requests / 15 min on `/api/auth/login` and `/api/auth/register`
- `aiLimiter`: 30 requests / 15 min on `/api/ai/chat`
- `apiLimiter`: 300 requests / 15 min on `/api/*`

### 4. Graceful Fallback
If `REDIS_URL` is omitted or the local Redis server is temporarily unreachable, `redisClient` logs a warning, cache reads return `null` (falling back directly to MongoDB), and `ResilientRedisStore` falls back to in-memory rate tracking so the application remains operational.
