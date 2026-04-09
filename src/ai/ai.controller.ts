import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiSecurity,
  ApiBody,
} from '@nestjs/swagger';
import { AIService } from './ai.service';
import { MessageRequest } from './dto/message-request.dto';
import { MessageResponse } from './dto/message-response.dto';
import { ApiTokenGuard } from '../core/guards/api-token.guard';

/**
 * Controller for AI sentiment analysis endpoints.
 */
@ApiTags('AI')
@ApiSecurity('ApiTokenAuth')
@Controller('ai')
@UseGuards(ApiTokenGuard)
export class AIController {
  constructor(private readonly aiService: AIService) {}

  @Post('message')
  @ApiOperation({
    summary: 'Submit prompt and receive AI response',
    description:
      'Analyzes the sentiment of the provided text using an LLM and returns emotion classification with confidence level.',
  })
  @ApiBody({ type: MessageRequest })
  @ApiResponse({
    status: 200,
    description: 'AI response returned',
    type: MessageResponse,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing API token',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  async analyzeMessage(
    @Body() request: MessageRequest,
  ): Promise<MessageResponse> {
    return this.aiService.analyzeSentiment(request);
  }
}
