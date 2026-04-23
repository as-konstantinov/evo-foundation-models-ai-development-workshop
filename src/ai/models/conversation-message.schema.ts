import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

/**
 * Represents a conversation message with sentiment analysis.
 * Stores the full audit trail of LLM interactions including request, response,
 * emotion classification, confidence, latency, and HTTP status.
 */
@Schema({ timestamps: true })
export class ConversationMessage extends Document {
  /**
   * Unique identifier for the message (mapped from MongoDB _id)
   */
  id: string;

  /**
   * The original text sent by the user for sentiment analysis
   */
  @Prop({ required: true, type: String })
  requestText: string;

  /**
   * The raw response text from the LLM
   */
  @Prop({ required: true, type: String })
  responseText: string;

  /**
   * The classified emotion: pleasant, neutral, or negative
   */
  @Prop({
    required: true,
    type: String,
    enum: ['pleasant', 'neutral', 'negative'],
  })
  emotion: string;

  /**
   * Confidence level of the emotion classification (0.0 to 1.0)
   */
  @Prop({ required: true, type: Number, min: 0, max: 1 })
  confidence: number;

  /**
   * Time taken to process the request in milliseconds
   */
  @Prop({ required: true, type: Number })
  latencyMs: number;

  /**
   * HTTP status code of the LLM response
   */
  @Prop({ required: true, type: Number })
  statusCode: number;

  /**
   * Timestamp when the message was created
   */
  @Prop({ required: true, type: Date })
  createdAt: Date;
}

export const ConversationMessageSchema =
  SchemaFactory.createForClass(ConversationMessage);

// Map _id to id for consistency
ConversationMessageSchema.virtual('id').get(function () {
  return this._id.toString();
});

// Ensure virtuals are included when converting to JSON
ConversationMessageSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});
