import {
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import OpenAI from 'openai';
import { ConversationMessage } from './models/conversation-message.schema';
import { MessageRequest } from './dto/message-request.dto';
import { MessageResponse } from './dto/message-response.dto';

interface LLMResponse {
  emotion: string;
  confidence: number;
}

/**
 * Service that handles AI sentiment analysis using OpenAI-compatible LLM.
 * Persists all request-response pairs to MongoDB for audit trail.
 */
@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);
  private readonly openai: OpenAI;
  private readonly model: string;

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(ConversationMessage.name)
    private readonly conversationMessageModel: Model<ConversationMessage>,
  ) {
    const baseUrl = this.configService.get<string>('LLM_BASE_URL');
    const apiKey = this.configService.get<string>('LLM_API_TOKEN');
    this.model =
      this.configService.get<string>('LLM_MODEL') ?? 'openai/gpt-oss-120b';

    if (!baseUrl || !apiKey) {
      throw new Error('LLM_BASE_URL and LLM_API_TOKEN must be configured');
    }

    this.openai = new OpenAI({
      baseURL: baseUrl,
      apiKey: apiKey,
    });
  }

  /**
   * Analyze sentiment of the provided text using LLM.
   * Returns emotion classification and confidence level.
   */
  async analyzeSentiment(request: MessageRequest): Promise<MessageResponse> {
    const messageId = uuidv4();
    const startTime = Date.now();
    let statusCode = 200;
    let responseText: string | undefined;
    let promptText: string | undefined;

    try {
      this.logger.log(`Analyzing sentiment for message ${messageId}`);

      const systemPrompt =
        'You are a sentiment analyzer. Classify the given text as "pleasant", "neutral", or "negative". Return a JSON response with "emotion" and "confidence" (0-1).';
      promptText = JSON.stringify({ system: systemPrompt, user: request.text });

      const completion = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: request.text },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      });

      const content = completion.choices[0]?.message?.content;
      responseText = content ?? '';

      if (!content) {
        throw new Error('Empty response from LLM');
      }

      const llmResponse = JSON.parse(content) as LLMResponse;
      const latencyMs = Date.now() - startTime;

      const emotion = this.validateEmotion(llmResponse.emotion);
      const confidence = this.validateConfidence(llmResponse.confidence);

      await this.saveConversationMessage({
        messageId,
        requestText: request.text,
        emotion,
        confidence,
        latencyMs,
        statusCode,
        responseText,
        promptText,
        createdAt: new Date(),
      });

      this.logger.log(
        `Sentiment analysis completed for message ${messageId}: ${emotion} (${confidence})`,
      );

      return {
        messageId,
        emotion,
        confidence,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      statusCode = 500;
      const latencyMs = Date.now() - startTime;

      await this.saveConversationMessage({
        messageId,
        requestText: request.text,
        emotion: 'neutral',
        confidence: 0,
        latencyMs,
        statusCode,
        responseText,
        promptText,
        createdAt: new Date(),
      });

      this.logger.error(
        `Error analyzing sentiment for message ${messageId}`,
        error,
      );
      throw new InternalServerErrorException('Failed to analyze sentiment');
    }
  }

  private validateEmotion(emotion: unknown): string {
    const validEmotions = ['pleasant', 'neutral', 'negative'];
    if (typeof emotion === 'string' && validEmotions.includes(emotion)) {
      return emotion;
    }
    return 'neutral';
  }

  private validateConfidence(confidence: unknown): number {
    if (typeof confidence === 'number' && confidence >= 0 && confidence <= 1) {
      return confidence;
    }
    return 0;
  }

  private async saveConversationMessage(data: {
    messageId: string;
    requestText: string;
    emotion: string;
    confidence: number;
    latencyMs: number;
    statusCode: number;
    responseText?: string;
    promptText?: string;
    createdAt: Date;
  }): Promise<void> {
    try {
      const message = new this.conversationMessageModel(data);
      await message.save();
    } catch (error) {
      this.logger.error(
        `Failed to save conversation message ${data.messageId}`,
        error,
      );
    }
  }
}
