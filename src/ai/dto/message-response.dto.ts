import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for the sentiment analysis response.
 */
export class MessageResponse {
  @ApiProperty({
    description: 'Unique message identifier',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  messageId!: string;

  @ApiProperty({
    description: 'Detected emotion',
    enum: ['pleasant', 'neutral', 'negative'],
    example: 'pleasant',
  })
  emotion!: string;

  @ApiProperty({
    description: 'Confidence level (0-1)',
    example: 0.95,
    minimum: 0,
    maximum: 1,
  })
  confidence!: number;

  @ApiProperty({
    description: 'Timestamp when the message was processed',
    example: '2024-01-01T00:00:00.000Z',
  })
  createdAt!: string;
}
