import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * Data Transfer Object for message sentiment analysis requests.
 * Contains the text to be analyzed by the LLM.
 */
export class MessageRequestDto {
  /**
   * The plaintext prompt to pass to the LLM for sentiment analysis.
   * Must be a non-empty string with reasonable length.
   */
  @ApiProperty({
    description: 'Plaintext prompt to pass to the LLM',
    example: 'I am feeling great today!',
    type: String,
  })
  @IsNotEmpty({ message: 'Text must not be empty' })
  @IsString({ message: 'Text must be a string' })
  @MaxLength(5000, { message: 'Text must not exceed 5000 characters' })
  text: string;
}
