# US-001: AI Sentiment Analysis Implementation Plan

## Overview
Implement a sentiment analysis service that sends text messages to an OpenAI-compatible LLM model and receives JSON responses with emotion classification (pleasant | neutral | negative) and confidence level (0-1). All request-response pairs are persisted in MongoDB with complete audit trail.

## Architecture Diagram

```mermaid
graph TB
    subgraph Client
        C[Client Application]
    end

    subgraph API Layer
        GC[Global Exception Filter]
        AG[ApiTokenGuard]
        AC[AIController]
    end

    subgraph Core Module
        AG[ApiTokenGuard]
    end

    subgraph AI Module
        AC[AIController]
        AS[AIService]
        CM[ConversationMessage Model]
    end

    subgraph External Services
        OAI[OpenAI LLM API]
        MGO[MongoDB]
    end

    subgraph Configuration
        CS[ConfigService]
    end

    C -->|X-Auth-Token| AG
    AG --> AC
    AC --> AS
    AS -->|Chat Completion| OAI
    AS -->|Persist| MGO
    AS -->|Config| CS
    GC -.-> AC

    style AG fill:#ff6b6b
    style AC fill:#4ecdc4
    style AS fill:#45b7d1
    style CM fill:#96ceb4
    style OAI fill:#ffe66d
    style MGO fill:#95e1d3
```

## Module Structure

```
src/
├── core/
│   ├── core.module.ts
│   ├── guards/
│   │   └── api-token.guard.ts
│   └── filters/
│       └── http-exception.filter.ts
├── ai/
│   ├── ai.module.ts
│   ├── ai.controller.ts
│   ├── ai.service.ts
│   ├── dto/
│   │   ├── message-request.dto.ts
│   │   └── message-response.dto.ts
│   └── models/
│       └── conversation-message.schema.ts
└── app.module.ts
```

## Implementation Details

### 1. Core Module

**Purpose**: Provides cross-cutting concerns including authentication guards and global exception filters.

#### 1.1 ApiTokenGuard
- Reads `X-Auth-Token` header
- Validates against `API_TOKEN` environment variable
- Throws `UnauthorizedException` on invalid/missing token
- Implements `CanActivate` interface

#### 1.2 HttpExceptionFilter
- Global exception filter for consistent error responses
- Catches all HTTP exceptions and returns standardized JSON
- Logs errors for debugging

### 2. AI Module

**Purpose**: Handles sentiment analysis using OpenAI LLM and persists conversation messages.

#### 2.1 ConversationMessage Schema
```typescript
{
  messageId: string (UUID, indexed)
  requestText: string
  emotion: 'pleasant' | 'neutral' | 'negative'
  confidence: number (0-1)
  latencyMs: number
  statusCode: number
  createdAt: Date
  responseText?: string
  promptText?: string
}
```

#### 2.2 DTOs

**MessageRequest**:
- `text`: string (required) - Plaintext prompt to pass to the LLM

**MessageResponse**:
- `messageId`: string (UUID)
- `emotion`: 'pleasant' | 'neutral' | 'negative'
- `confidence`: number (0-1)
- `createdAt`: date-time

#### 2.3 AIService

**Responsibilities**:
- Call OpenAI LLM API with structured prompt
- Parse JSON response to extract emotion and confidence
- Calculate latency
- Persist conversation message to MongoDB
- Handle errors and log appropriately

**LLM Prompt Strategy**:
```json
{
  "system": "You are a sentiment analyzer. Classify the given text as 'pleasant', 'neutral', or 'negative'. Return a JSON response with 'emotion' and 'confidence' (0-1).",
  "user": "{text}"
}
```

**Expected LLM Response**:
```json
{
  "emotion": "pleasant",
  "confidence": 0.95
}
```

#### 2.4 AIController

**Endpoint**: `POST /ai/message`
- **Security**: ApiTokenGuard
- **Request Body**: MessageRequest DTO
- **Response**: MessageResponse DTO
- **Status Codes**:
  - 200: Success
  - 400: Validation error
  - 401: Unauthorized
  - 500: Internal server error

### 3. Environment Variables

Required variables (already in env.example):
- `LLM_BASE_URL`: OpenAI-compatible API base URL
- `LLM_API_TOKEN`: API token for LLM service
- `LLM_MODEL`: Model identifier (e.g., openai/gpt-oss-120b)
- `API_TOKEN`: Authentication token for API access

### 4. OpenAPI/Swagger Documentation

- Add security scheme `ApiTokenAuth` (apiKey in header `X-Auth-Token`)
- Document `/ai/message` endpoint with request/response schemas
- Add example values for better developer experience

## NestJS Best Practices Applied

### Architecture (arch-*)
- **arch-feature-modules**: Organized by feature (ai, core)
- **arch-single-responsibility**: Each service has one responsibility
- **arch-use-repository-pattern**: Database operations abstracted through Mongoose

### Dependency Injection (di-*)
- **di-prefer-constructor-injection**: All dependencies injected via constructor
- **di-scope-awareness**: Services are singleton by default

### Error Handling (error-*)
- **error-use-exception-filters**: Global exception filter for consistent responses
- **error-throw-http-exceptions**: Use NestJS HTTP exceptions

### Security (security-*)
- **security-use-guards**: ApiTokenGuard for authentication
- **security-validate-all-input**: DTOs validated with class-validator

### API Design (api-*)
- **api-use-dto-serialization**: DTOs for request/response
- **api-use-interceptors**: Logging interceptor for request tracking

## Security Considerations

1. **Authentication**: All endpoints protected by ApiTokenGuard
2. **Input Validation**: All inputs validated using class-validator
3. **Error Messages**: Generic error messages to prevent information leakage
4. **API Token**: Stored in environment variables, never exposed in logs
5. **Rate Limiting**: Consider adding rate limiting for production

## Performance Considerations

1. **Async Operations**: All LLM and database operations are async
2. **Latency Tracking**: Measure and store latency for monitoring
3. **Database Indexing**: `messageId` indexed for fast lookups
4. **Connection Pooling**: Mongoose handles connection pooling

## Error Handling Strategy

1. **LLM API Errors**: Log error, return 500, store error in database
2. **Database Errors**: Log error, return 500
3. **Validation Errors**: Return 400 with validation details
4. **Authentication Errors**: Return 401 without revealing token validity

## Testing Strategy

Note: No tests will be written per project requirements.

## Deployment Checklist

- [ ] Environment variables configured
- [ ] MongoDB connection established
- [ ] LLM API accessible
- [ ] API token set correctly
- [ ] Build successful
- [ ] Linting passes
- [ ] Swagger documentation accessible

## Future Enhancements

1. Add rate limiting per API token
2. Add caching for repeated sentiment analysis
3. Add batch sentiment analysis endpoint
4. Add sentiment history endpoint
5. Add metrics/monitoring integration
6. Add support for multiple LLM providers
