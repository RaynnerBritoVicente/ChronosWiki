import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, MinLength, MaxLength, Matches, IsOptional } from 'class-validator'

export class UpdateTagDto {
  @ApiPropertyOptional({ example: 'NPC', minLength: 1, maxLength: 40, description: 'Nome da tag' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  name?: string

  @ApiPropertyOptional({ example: '#f59e0b', description: 'Cor em hexadecimal (#rrggbb)' })
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Cor deve ser um hex válido, ex: #6366f1' })
  color?: string
}
