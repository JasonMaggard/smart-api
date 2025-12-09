import { IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePostDto {
  @ApiProperty({ example: 'My First Blog Post', description: 'Post title' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'This is my first blog post content...', description: 'Post content' })
  @IsString()
  content: string;

  @ApiProperty({ example: 'uuid-of-user', description: 'ID of the user who created the post' })
  @IsUUID()
  user_id: string;
}
