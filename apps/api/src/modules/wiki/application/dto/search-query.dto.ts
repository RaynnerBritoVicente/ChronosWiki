import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, MinLength, MaxLength, IsOptional, IsEnum } from 'class-validator'

export enum SearchScope {
  ALL   = 'all',
  PAGES = 'pages',
  TAGS  = 'tags',
}

export class SearchQueryDto {
  @ApiProperty({ example: 'marcos', minLength: 2, maxLength: 100, description: 'Texto a buscar (mínimo 2 caracteres)' })
  @IsString()
  @MinLength(2, { message: 'A busca deve ter pelo menos 2 caracteres' })
  @MaxLength(100)
  q!: string

  @ApiPropertyOptional({
    enum: SearchScope,
    default: SearchScope.ALL,
    description: '`all` — busca em páginas e tags | `pages` — apenas páginas | `tags` — apenas tags',
  })
  @IsOptional()
  @IsEnum(SearchScope)
  scope?: SearchScope = SearchScope.ALL
}
