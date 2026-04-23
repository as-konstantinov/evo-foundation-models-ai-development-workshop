# US-001 AI Sentiment Analysis - Implementation Plan

## Overview

This plan outlines the implementation of an AI-powered sentiment analysis service that integrates with OpenAI-compatible LLM models, provides token-based authentication, and maintains a complete audit trail in MongoDB.

## Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        Client[Client Application]
    end

    subgraph "API Layer"
        Controller[AiController]
        Guard[ApiTokenAuthGuard]
    end

    subgraph "Service Layer"
        Service[SentimentService]
        OpenAI[OpenAI Client]
    end

    subgraph "Data Layer"
        Schema[ConversationMessage Schema]
        MongoDB[(MongoDB)]
    end

    subgraph "Configuration"
        Config[ConfigService]
        Env[Environment Variables]
    end

    Client -->|POST /ai/message| Controller
    Controller -->|Validate Token| Guard
    Guard -->|Check| Config
    Config -->|API_TOKEN| Guard
    Guard -->|Authorized| Service
    Service -->|LLM Request| OpenAI
    OpenAI -->|Response| Service
    Service -->|Persist| Schema
    Schema -->|Store| MongoDB
    Service -->|Response| Controller
    Controller -->|JSON Response| Client

    style Controller fill:#e1f5ff
    style Service fill:#fff4e1
    style Guard fill:#ffe1e1
    style MongoDB fill:#e1ffe1
```

## Module Structure

```mermaid
graph LR
    subgraph "src/ai/"
        Module[ai.module.ts]
        Controller[ai.controller.ts]
        Service[sentiment.service.ts]
        DTOs[dto/]
        Models[models/]
        Guards[guards/]
    end

    Module --> Controller
    Module --> Service
    Module --> DTOs
    Module --> Models
    Module --> Guards

    DTOs --> MessageRequest[message-request.dto.ts]
    DTOs --> MessageResponse[message-response.dto.ts]

    Models --> ConversationMessage[conversation-message.schema.ts]

    Guards --> ApiTokenGuard[api-token-auth.guard.ts]
```

## Data Flow Diagram

```mermaid
sequenceDiagram
    participant C as Client
    participant G as ApiTokenAuthGuard
    participant Ctrl as AiController
    participant S as SentimentService
    participant LLM as OpenAI LLM
    participant DB as MongoDB

    C->>G: POST /ai/message {text}
    G->>G: Validate X-Auth-Token header
    G->>G: Compare with API_TOKEN env var
    alt Invalid Token
        G-->>C: 401 Unauthorized
    else Valid Token
        G->>Ctrl: Proceed
        Ctrl->>S: analyzeSentiment(text)
        S->>S: Start timer
        S->>LLM: chat.completions.create()
        Note over S,LLM: Prompt: Classify sentiment as pleasant/neutral/negative with confidence 0-1
        LLM-->>S: JSON response {emotion, confidence}
        S->>S: Stop timer, calculate latency
        S->>DB: Save ConversationMessage
        DB-->>S: Saved document
        S-->>Ctrl: MessageResponse
        Ctrl-->>C: 200 OK {messageId, emotion, confidence, createdAt}
    end
```

## Implementation Details

### 1. Module Structure (src/ai/)

```
src/ai/
├── ai.module.ts
├── ai.controller.ts
├── sentiment.service.ts
├── dto/
│   ├── message-request.dto.ts
│   └── message-response.dto.ts
├── models/
│   └── conversation-message.schema.ts
└── guards/
    └── api-token-auth.guard.ts
```

### 2. Environment Variables

Required environment variables (already in env.example):

- `LLM_BASE_URL` - OpenAI-compatible API base URL
- `LLM_API_TOKEN` - API token for LLM service
- `LLM_MODEL` - Model identifier (e.g., openai/gpt-oss-120b)
- `API_TOKEN` - Application authentication token

### 3. Database Schema

**ConversationMessage Schema:**

- `messageId` - UUID (primary key)
- `requestText` - String (user input)
- `responseText` - String (LLM response)
- `emotion` - String (enum: pleasant, neutral, negative)
- `confidence` - Number (0-1)
- `latencyMs` - Number
- `statusCode` - Number
- `createdAt` - Date

### 4. API Endpoints

**POST /ai/message**

- Security: ApiTokenAuth (X-Auth-Token header)
- Request Body: `{ text: string }`
- Response: `{ messageId, emotion, confidence, createdAt }`

### 5. LLM Prompt Strategy

The service will prompt the LLM to return structured JSON:

```
You are a sentiment analyzer. Classify the following text as one of:
- pleasant (positive sentiment)
- neutral (neutral sentiment)
- negative (negative sentiment)

Also provide a confidence score between 0 and 1.

Return ONLY valid JSON in this format:
{
  "emotion": "pleasant|neutral|negative",
  "confidence": 0.0-1.0
}

Text to analyze: {userText}
```

### 6. Security Considerations

- Token-based authentication via X-Auth-Token header
- Input validation using class-validator
- Error handling with proper HTTP status codes
- No sensitive data in logs
- Rate limiting (future enhancement)

### 7. Error Handling

- 401 Unauthorized: Invalid or missing API token
- 400 Bad Request: Invalid input or validation errors
- 500 Internal Server Error: LLM service failures or database errors
- 502 Bad Gateway: LLM service unavailable

### 8. Performance Considerations

- Async/await for all I/O operations
- Database indexing on messageId and createdAt
- Connection pooling via Mongoose
- Latency tracking for monitoring

## NestJS Best Practices Applied

### Architecture (arch-\*)

- **arch-feature-modules**: AI module organized by feature
- **arch-single-responsibility**: SentimentService focused on sentiment analysis only
- **arch-use-repository-pattern**: Mongoose schema acts as repository

### Dependency Injection (di-\*)

- **di-prefer-constructor-injection**: All dependencies injected via constructor
- **di-use-interfaces-tokens**: Use injection tokens where appropriate

### Security (security-\*)

- **security-use-guards**: ApiTokenAuthGuard for authentication
- **security-validate-all-input**: DTOs with class-validator decorators

### API Design (api-\*)

- **api-use-dto-serialization**: Separate request/response DTOs
- **api-use-interceptors**: Consider logging interceptor for audit trail

### Error Handling (error-\*)

- **error-use-exception-filters**: Global exception filter (if not exists)
- **error-throw-http-exceptions**: Use NestJS HTTP exceptions

## Implementation Steps

1. Create AI module structure
2. Create Mongoose schema for ConversationMessage
3. Create DTOs with validation decorators
4. Implement ApiTokenAuthGuard
5. Implement SentimentService with OpenAI integration
6. Create AiController with Swagger decorators
7. Register AiModule in AppModule
8. Update env.example if needed
9. Build and fix compilation errors
10. Lint and fix issues
11. Validate code rules compliance
12. Validate security issues
13. Validate performance issues
14. Review for refactorings

## Testing Considerations

- Test authentication guard with valid/invalid tokens
- Test sentiment service with various text inputs
- Test error handling (LLM failures, database errors)
- Test latency tracking
- Test database persistence

## Future Enhancements

- Rate limiting per API token
- Caching of sentiment results
- Batch sentiment analysis
- Sentiment history endpoints
- Analytics dashboard
- Webhook notifications
