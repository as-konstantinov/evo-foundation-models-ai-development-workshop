import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for submitting a text message for sentiment analysis.
 */
export class MessageRequest {
  @ApiProperty({
    description: 'Plaintext prompt to pass to the LLM',
    example: 'I am feeling great today!',
    maxLength: 5000,
  })
  @IsNotEmpty({ message: 'Text is required' })
  @IsString({ message: 'Text must be a string' })
  @MaxLength(5000, { message: 'Text must not exceed 5000 characters' })
  text!: string;
}
