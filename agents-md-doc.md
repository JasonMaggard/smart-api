# AGENTS.md - Smart API Documentation Generator

## Project Overview

This is a **NestJS-based microservice** that automatically generates, maintains, and optimizes API documentation using Large Language Models (LLMs). The system reflects on its own endpoints, sends metadata to an LLM (Claude/GPT), and produces human-readable documentation with usage examples.

**Purpose**: Portfolio project demonstrating advanced NestJS architecture, practical LLM integration, and enterprise-grade system design patterns.

**Target Completion**: 7 days

---

## Core Architecture

### System Layers (Top to Bottom)

```
┌─────────────────────────────────────────────────────────┐
│ API Layer (Controllers)                                 │
│ - User/Post CRUD endpoints (example API to document)   │
│ - Documentation endpoints (/api/docs/*)                │
│ - Analytics endpoints (/api/analytics/*)               │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Business Logic Layer (Services)                         │
│ - DocumentationService: orchestrates doc generation     │
│ - ReflectionService: extracts endpoint metadata         │
│ - AnalyticsService: tracks API usage patterns           │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Integration Layer                                        │
│ - LLMService: calls Anthropic/OpenAI APIs               │
│ - CacheService: manages Redis caching                   │
│ - QueueService: manages Bull job queue                  │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Infrastructure                                           │
│ - PostgreSQL: stores generated docs, usage logs         │
│ - Redis: caches LLM responses, powers Bull queue        │
└─────────────────────────────────────────────────────────┘
```

### Key Design Decisions

1. **Async Processing**: LLM calls happen in background queue jobs (Bull) to avoid blocking API requests
2. **Caching Strategy**: Redis caches generated docs (24h TTL) to minimize LLM costs
3. **Modular Design**: Each concern (docs, LLM, queue, analytics) is isolated in separate NestJS modules
4. **Graceful Degradation**: System works even if LLM service is down (serves cached/manual docs)
5. **Cost Awareness**: Track LLM token usage, implement rate limiting, cache aggressively

---

## Data Flow

### Primary Flow: Generating Documentation

```
1. Admin triggers: POST /api/docs/generate
   ↓
2. ReflectionService scans all @Controller decorated classes
   ↓
3. Extracts metadata: route paths, HTTP methods, DTOs, response types
   ↓
4. For each endpoint, creates a Bull queue job
   ↓
5. Job processor checks Redis cache for existing docs
   ↓
6. If cache miss: calls LLMService with endpoint signature
   ↓
7. LLM returns formatted documentation + code examples
   ↓
8. Store in PostgreSQL + cache in Redis
   ↓
9. Return job status/completion to client
```

### Secondary Flow: Usage Analytics

```
1. UsageLoggingInterceptor attached to all controllers
   ↓
2. On each request: log endpoint, params used, response time
   ↓
3. AnalyticsService aggregates data daily
   ↓
4. LLM analyzes patterns and suggests optimizations
   ↓
5. Exposed via GET /api/analytics/suggestions
```

---

## Module Structure

### 1. API Module (`src/api/`)
Example API to be documented. Contains sample CRUD operations.

**Files:**
- `users/users.controller.ts` - User CRUD endpoints
- `users/users.service.ts` - User business logic
- `users/dto/create-user.dto.ts` - Request validation
- `users/entities/user.entity.ts` - TypeORM entity
- `posts/` - Similar structure for Posts

**Decorators to Use:**
```typescript
@Controller('users')
@ApiTags('users')
export class UsersController {
  @Post()
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({ status: 201, type: User })
  create(@Body() createUserDto: CreateUserDto) { ... }
}
```

### 2. Documentation Module (`src/docs/`)
Core documentation generation logic.

**Key Files:**
- `docs.controller.ts` - Exposes doc generation/retrieval endpoints
- `docs.service.ts` - Orchestrates doc generation workflow
- `reflection.service.ts` - **CRITICAL** - Scans app metadata
- `entities/documentation.entity.ts` - Stores generated docs
- `decorators/api-documentation.decorator.ts` - Custom metadata decorator

**Reflection Service Pattern:**
```typescript
@Injectable()
export class ReflectionService {
  constructor(private readonly moduleRef: ModuleRef) {}

  extractEndpointMetadata(): EndpointMetadata[] {
    // Use Reflect.getMetadata() to scan controllers
    // Extract: PATH_METADATA, METHOD_METADATA, DTOs, responses
    // Return structured data for LLM consumption
  }
}
```

### 3. LLM Module (`src/llm/`)
Handles all LLM API interactions.

**Key Files:**
- `llm.service.ts` - API client for Claude/GPT
- `prompts/doc-generation.prompt.ts` - Prompt templates
- `prompts/optimization.prompt.ts` - Analytics prompts
- `cache/llm-cache.service.ts` - Redis caching layer

**LLM Service Pattern:**
```typescript
@Injectable()
export class LLMService {
  async generateDocumentation(endpoint: EndpointMetadata): Promise<string> {
    // 1. Check cache first
    const cached = await this.cacheService.get(cacheKey);
    if (cached) return cached;

    // 2. Build prompt from template + endpoint data
    const prompt = this.buildPrompt(endpoint);

    // 3. Call Anthropic API
    const response = await this.anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }]
    });

    // 4. Cache result
    await this.cacheService.set(cacheKey, response, '24h');
    
    return response;
  }
}
```

### 4. Queue Module (`src/queue/`)
Background job processing for async LLM calls.

**Key Files:**
- `queue.module.ts` - Bull queue configuration
- `processors/documentation.processor.ts` - Job handlers
- `jobs/generate-docs.job.ts` - Job data structures

**Processor Pattern:**
```typescript
@Processor('documentation')
export class DocumentationProcessor {
  @Process('generate')
  async handleGeneration(job: Job<GenerateDocsJob>) {
    const { endpointId, metadata } = job.data;
    
    // Call LLM service
    const docs = await this.llmService.generateDocumentation(metadata);
    
    // Save to database
    await this.docsService.save(endpointId, docs);
    
    return { success: true, endpointId };
  }
}
```

### 5. Analytics Module (`src/analytics/`)
Optional: Tracks API usage and generates optimization suggestions.

**Key Files:**
- `analytics.controller.ts` - Exposes analytics endpoints
- `analytics.service.ts` - Aggregates usage data
- `interceptors/usage-logging.interceptor.ts` - Logs all requests

---

## Database Schema

### Documentation Table
```sql
CREATE TABLE documentation (
  id UUID PRIMARY KEY,
  endpoint_path VARCHAR(255) NOT NULL,
  http_method VARCHAR(10) NOT NULL,
  description TEXT,
  parameters JSONB,
  response_schema JSONB,
  code_examples JSONB, -- {curl: "...", javascript: "...", python: "..."}
  generated_at TIMESTAMP,
  llm_model VARCHAR(50),
  token_count INTEGER,
  UNIQUE(endpoint_path, http_method)
);
```

### Usage Logs Table (Optional)
```sql
CREATE TABLE api_usage_logs (
  id UUID PRIMARY KEY,
  endpoint_path VARCHAR(255),
  http_method VARCHAR(10),
  params_used JSONB,
  response_time_ms INTEGER,
  created_at TIMESTAMP
);
```

---

## Environment Configuration

### Required Environment Variables

```bash
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=smart_api_docs

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# LLM API (choose one)
ANTHROPIC_API_KEY=sk-ant-...
# OR
OPENAI_API_KEY=sk-...

# Application
PORT=3000
NODE_ENV=development

# Queue Configuration
BULL_QUEUE_CONCURRENCY=5
BULL_QUEUE_RETRY_ATTEMPTS=3

# Cache Configuration
CACHE_TTL=86400  # 24 hours in seconds
```

---

## Critical Implementation Notes

### For Copilot/AI Assistants:

1. **Metadata Extraction is Key**
   - Use `Reflect.getMetadata()` to scan NestJS decorators
   - Look for: `PATH_METADATA`, `METHOD_METADATA`, `ROUTE_ARGS_METADATA`
   - The `@nestjs/swagger` decorators add additional metadata we can leverage

2. **LLM Prompt Structure**
   - Keep prompts focused: "Generate documentation for this endpoint"
   - Include: endpoint path, method, parameters, expected responses
   - Request structured output: description, usage notes, code examples
   - **Critical**: Ask for examples in multiple languages (curl, JS, Python)

3. **Queue Job Data Structure**
   ```typescript
   interface GenerateDocsJob {
     endpointId: string;
     metadata: {
       path: string;
       method: string;
       parameters: Parameter[];
       responseType: string;
       decorators: Record<string, any>;
     };
   }
   ```

4. **Cache Key Pattern**
   - Use format: `docs:${method}:${path}:v${version}`
   - Example: `docs:POST:/users:v1`
   - Makes invalidation easy when endpoints change

5. **Error Handling**
   - LLM calls can fail - always have fallbacks
   - Queue jobs should retry 3x with exponential backoff
   - Store raw LLM errors for debugging

6. **Cost Optimization**
   - Cache everything possible
   - Batch similar endpoints in single LLM calls where possible
   - Track token usage per request
   - Set rate limits on doc generation endpoint

---

## Development Workflow

### Phase 1: Core Setup (Days 1-2)
```bash
# Initialize project
nest new smart-api-docs
cd smart-api-docs

# Install dependencies
npm install @nestjs/typeorm typeorm pg
npm install @nestjs/bull bull ioredis
npm install @nestjs/swagger
npm install @anthropic-ai/sdk

# Set up Docker services
docker-compose up -d  # PostgreSQL + Redis
```

**Goal**: Working NestJS app with example User/Post CRUD endpoints and Swagger docs.

### Phase 2: Reflection System (Days 2-3)
Focus on `ReflectionService`. This is the most technically interesting piece.

**Implementation hints:**
- Use `DiscoveryService` from `@nestjs/core` to find all controllers
- Use `MetadataScanner` to scan methods
- Build a clean data structure representing each endpoint
- Test thoroughly with various endpoint types (GET, POST, path params, query params)

### Phase 3: LLM Integration (Days 3-4)
**Prompt template example:**
```typescript
const prompt = `
Generate API documentation for this endpoint:

Path: ${metadata.path}
Method: ${metadata.method}
Parameters: ${JSON.stringify(metadata.parameters)}
Response Type: ${metadata.responseType}

Provide:
1. A clear description (2-3 sentences)
2. Parameter explanations
3. Example request/response
4. Usage examples in curl, JavaScript, and Python

Format as JSON.
`;
```

### Phase 4: Queue System (Days 4-5)
**Bull queue setup:**
```typescript
BullModule.forRoot({
  redis: {
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT),
  },
}),
BullModule.registerQueue({
  name: 'documentation',
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
  },
}),
```

### Phase 5: Endpoints (Days 5-6)
**Core endpoints to implement:**
- `POST /api/docs/generate` - Trigger doc generation for all endpoints
- `GET /api/docs/:endpoint` - Retrieve docs for specific endpoint
- `GET /api/docs/examples/:endpoint` - Get code examples
- `GET /api/queue/status` - Check generation job status
- `GET /api/analytics/suggestions` - Get optimization tips (optional)

### Phase 6: Polish (Day 7)
- Comprehensive error handling
- Logging with Winston
- Health checks (`/health`, `/ready`)
- README with architecture diagram
- Deploy to AWS (ECS Fargate or EC2 with Docker)

---

## Testing Strategy

### Unit Tests
- `ReflectionService`: Mock controllers, test metadata extraction
- `LLMService`: Mock Anthropic API, test prompt building
- `DocumentationService`: Mock dependencies, test orchestration

### Integration Tests
- Full flow: trigger generation → queue → LLM → storage
- Test with real Redis and PostgreSQL (docker-compose)
- Verify caching behavior

### E2E Tests
- Call actual endpoints
- Verify generated documentation quality
- Test rate limiting and error cases

---

## Deployment Checklist

- [ ] Environment variables configured
- [ ] PostgreSQL migrations run
- [ ] Redis accessible
- [ ] LLM API key valid and has quota
- [ ] Health check endpoints working
- [ ] Swagger UI accessible at `/api/docs`
- [ ] Queue dashboard accessible (Bull Board)
- [ ] Logs streaming to CloudWatch/Datadog
- [ ] Cost tracking enabled for LLM calls

---

## Performance Targets

- **Doc Generation**: < 5 seconds per endpoint (with queue)
- **Doc Retrieval**: < 100ms (cached)
- **Cache Hit Rate**: > 80%
- **LLM Cost**: < $0.01 per endpoint documentation
- **Queue Processing**: 5 concurrent jobs
- **API Throughput**: 100 req/sec on example endpoints

---

## Future Enhancements

1. **Versioning**: Track docs across API versions
2. **Diffing**: Show what changed between endpoint versions
3. **Multi-language**: Generate docs in multiple human languages
4. **Interactive Examples**: Live API playground integrated with docs
5. **AI Suggestions**: "Your `/users` endpoint is called 1000x/day but clients only use 3 fields - consider a lighter endpoint"
6. **Change Detection**: Automatically regenerate docs when endpoint signatures change

---

## Common Pitfalls to Avoid

1. **Don't call LLM synchronously** - Always use queue
2. **Don't skip caching** - LLM calls are expensive
3. **Don't forget rate limiting** - Protect the doc generation endpoint
4. **Don't ignore errors** - LLM APIs can fail, have fallbacks
5. **Don't over-prompt** - Keep prompts concise and focused
6. **Don't expose raw LLM responses** - Parse and validate
7. **Don't forget token counting** - Track costs from day one

---

## Questions for Copilot to Ask

When implementing any component, consider:

1. **What fails here?** - Add error handling
2. **What's expensive?** - Add caching/optimization
3. **What blocks users?** - Make it async
4. **What changes often?** - Make it configurable
5. **What breaks at scale?** - Add rate limiting/batching

---

## Success Metrics

This project is successful if:

- ✅ All endpoints auto-documented with clear descriptions
- ✅ Usage examples generated in 3+ languages
- ✅ Queue processing doesn't block API requests
- ✅ Cache hit rate > 80%
- ✅ Deployed and accessible with working demo
- ✅ Code is clean, tested, and follows NestJS best practices
- ✅ README has clear architecture diagram and setup instructions
- ✅ Can be shown in interviews with confidence

---

## Resources

- NestJS Docs: https://docs.nestjs.com
- Bull Queue: https://github.com/OptimalBits/bull
- Anthropic API: https://docs.anthropic.com
- TypeORM: https://typeorm.io
- Swagger/OpenAPI: https://swagger.io/specification

---

**Last Updated**: 2024-12-07
**Author**: Jason Maggard
**Project Status**: Planning → Implementation