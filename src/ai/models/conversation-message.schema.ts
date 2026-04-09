import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

/**
 * Represents a conversation message with sentiment analysis results.
 * Stores the full audit trail of all LLM exchanges.
 */
@Schema({ timestamps: true })
export class ConversationMessage extends Document {
  @Prop({ required: true, unique: true, index: true })
  messageId!: string;

  @Prop({ required: true })
  requestText!: string;

  @Prop({ required: true, enum: ['pleasant', 'neutral', 'negative'] })
  emotion!: string;

  @Prop({ required: true, min: 0, max: 1 })
  confidence!: number;

  @Prop({ required: true })
  latencyMs!: number;

  @Prop({ required: true })
  statusCode!: number;

  @Prop()
  responseText?: string;

  @Prop()
  promptText?: string;
}

export const ConversationMessageSchema =
  SchemaFactory.createForClass(ConversationMessage);
