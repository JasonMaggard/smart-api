# Smart API Documentation Generator

Automatically generate comprehensive API documentation using AI. This NestJS application discovers your REST endpoints, extracts handler source code, and uses Claude (Anthropic) to produce detailed, context-aware documentation that's persisted to PostgreSQL.

---

## 🎯 Overview

Smart API is a production-ready system for automatic API documentation generation. It combines runtime reflection, background job processing, and LLM intelligence to create accurate docs without manual writing.

**Key Features:**
- **Automatic endpoint discovery** via NestJS reflection
- **Handler source extraction** for rich context
- **AI-powered documentation** using Anthropic Claude
- **Redis-backed caching** to minimize LLM API calls
- **Queue-based processing** with Bull for scalable generation
- **Rate limiting & safety checks** to prevent accidental mass operations
- **REST API** for triggering generation and retrieving docs

---

## 🏗️ Architecture

```
┌─────────────────┐
│  REST Endpoints │  (/api/docs/*)
└────────┬────────┘
         │
         v
┌─────────────────────┐      ┌──────────────┐
│ ReflectionService   │─────>│ Controllers  │
│ (Endpoint Discovery)│      │  & Handlers  │
└────────┬────────────┘      └──────────────┘
         │
         v
┌────────────────────┐      ┌──────────────┐
│   Bull Queue       │─────>│ LLM Service  │
│ (Background Jobs)  │      │  (Claude AI) │
└────────┬───────────┘      └──────┬───────┘
         │                         │
         v                         v
┌────────────────────┐      ┌──────────────┐
│  DocsService       │      │ Redis Cache  │
│  (Persistence)     │      └──────────────┘
└────────┬───────────┘
         │
         v
┌────────────────────┐
│   PostgreSQL DB    │
│ (documentation tbl)│
└────────────────────┘
```

**Technology Stack:**
- **NestJS** — TypeScript framework
- **TypeORM** — ORM + migrations
- **PostgreSQL** — documentation storage
- **Bull + Redis** — job queue
- **Anthropic Claude** — LLM for doc generation
- **Docker Compose** — local Postgres & Redis

---

## 📦 Installation

### Prerequisites
- **Node.js** 18+ and npm
- **Docker** & Docker Compose (for local Postgres & Redis)

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd smart-api
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the project root:

```env
# Database
POSTGRES_HOST=localhost
POSTGRES_USER=smartapi
POSTGRES_PASSWORD=change_me_postgres
POSTGRES_DB=smartapi_db
POSTGRES_PORT=5432

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=change_me_redis

# LLM
ANTHROPIC_API_KEY=sk-ant-...  # Get from console.anthropic.com

# Application
NODE_ENV=development
PORT=3000
MAX_DOC_ENQUEUE=50
DOC_GENERATE_COOLDOWN_SECONDS=60
```

### 4. Start infrastructure
```bash
docker compose up -d
```

This starts Postgres and Redis containers.

### 5. Run migrations
```bash
npm run migration:run
```

### 6. Start the application
```bash
# Development (watch mode)
npm run start:dev

# Production
npm run build
npm run start:prod
```

The API will be available at `http://localhost:3000`.

---

## 🚀 Usage

### Generate Documentation

**Option 1: Generate for all endpoints (queued, background)**
```bash
curl -X POST http://localhost:3000/api/docs/generate
```

**Option 2: Generate with limit**
```bash
curl -X POST http://localhost:3000/api/docs/generate \
  -H "Content-Type: application/json" \
  -d '{"limit": 10}'
```

**Option 3: Generate for specific paths only**
```bash
curl -X POST http://localhost:3000/api/docs/generate \
  -H "Content-Type: application/json" \
  -d '{"paths": ["/users", "/posts"]}'
```

**Option 4: Generate one endpoint synchronously**
```bash
curl -X POST http://localhost:3000/api/docs/generate-one \
  -H "Content-Type: application/json" \
  -d '{"path": "/users", "method": "POST"}'
```

**Safety features:**
- Cooldown period (default 60s) between bulk generations
- Max enqueue limit (default 50 endpoints)
- Use `{"confirm": true}` to override limits

### Retrieve Documentation

**Get all generated docs**
```bash
curl http://localhost:3000/api/docs/all
```

**Get docs for a specific endpoint (query-based)**
```bash
curl "http://localhost:3000/api/docs/by?path=/api/docs/generate&method=POST"
```

**Get discovered endpoint metadata**
```bash
curl http://localhost:3000/api/docs/metadata
```

**Refresh endpoint discovery**
```bash
curl -X POST http://localhost:3000/api/docs/refresh
```

---

## 📊 Database Schema

**`documentation` table:**
```sql
CREATE TABLE documentation (
  id UUID PRIMARY KEY,
  endpoint_path VARCHAR(255) NOT NULL,
  http_method VARCHAR(10) NOT NULL,
  description TEXT,
  parameters JSONB,
  response_schema JSONB,
  code_examples JSONB,
  llm_model VARCHAR(50),
  token_count INTEGER,
  generated_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(endpoint_path, http_method)
);
```

---

## 🔧 Development

### Run TypeORM migrations
```bash
# Generate migration
npm run migration:generate -- src/database/migrations/MigrationName

# Run migrations
npm run migration:run

# Revert last migration
npm run migration:revert
```

### Build
```bash
npm run build
```

### Lint
```bash
npm run lint
```

---

## 🌟 How It Works

1. **Endpoint Discovery**: `ReflectionService` uses NestJS's `DiscoveryService` to find all controllers and handlers at runtime. It extracts metadata (path, method, parameters, handler source code).

2. **Job Enqueueing**: When you call `POST /api/docs/generate`, the app enqueues a Bull job per endpoint (with safety checks).

3. **Background Processing**: `DocumentationProcessor` picks up jobs, builds a prompt including handler source, and calls Anthropic's Claude API.

4. **Caching**: LLM results are cached in Redis (24-hour TTL) to reduce API calls and cost.

5. **Persistence**: Generated docs are saved to Postgres with fields like `description`, `parameters`, `code_examples`, `llm_model`, and `token_count`.

6. **Retrieval**: REST endpoints let you query stored documentation by path/method or export all docs.

---

## 📝 Configuration

All configuration is via environment variables (`.env`):

| Variable | Description | Default |
|----------|-------------|---------|
| `ANTHROPIC_API_KEY` | Anthropic API key (required for LLM) | — |
| `POSTGRES_HOST` | Postgres host | `localhost` |
| `POSTGRES_PORT` | Postgres port | `5432` |
| `POSTGRES_USER` | Postgres username | `smartapi` |
| `POSTGRES_PASSWORD` | Postgres password | — |
| `POSTGRES_DB` | Postgres database name | `smartapi_db` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `REDIS_PASSWORD` | Redis password (optional) | — |
| `MAX_DOC_ENQUEUE` | Max endpoints to enqueue at once | `50` |
| `DOC_GENERATE_COOLDOWN_SECONDS` | Cooldown between bulk generations | `60` |
| `PORT` | HTTP server port | `3000` |

---

## 🤝 Contributing

Contributions are welcome! Please open an issue or PR.

---

## 📄 License

MIT

---

**Built with NestJS, TypeORM, Bull, Redis, PostgreSQL, and Anthropic Claude.**

This project includes a `docker-compose.yml` to start local Postgres and Redis services used during development.

- **Files added:** `docker-compose.yml`, `.env` (contains example credentials — update before use).
- **Note:** `.env` is already ignored by `.gitignore`.

Quick commands:

```bash
# Start Postgres and Redis in background
docker compose up -d

# Stop and remove containers and volumes
docker compose down -v

# View logs
docker compose logs -f
```

Environment variables (in `.env`):

- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`
- `REDIS_PASSWORD`, `REDIS_PORT`

Connection examples:

```bash
# Postgres (psql must be installed)
psql "postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@localhost:${POSTGRES_PORT}/${POSTGRES_DB}"

# Redis
redis-cli -a "${REDIS_PASSWORD}" -p ${REDIS_PORT} ping
```

Replace the example passwords in `.env` before using in a non-local environment.
