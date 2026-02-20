import { IsString, MinLength, MaxLength, IsOptional, IsEnum } from 'class-validator'

export enum SearchScope {
  ALL = 'all',
  PAGES = 'pages',
  TAGS = 'tags',
}

export class SearchQueryDto {
  @IsString()
  @MinLength(2, { message: 'A busca deve ter pelo menos 2 caracteres' })
  @MaxLength(100)
  q!: string

  @IsOptional()
  @IsEnum(SearchScope)
  scope?: SearchScope = SearchScope.ALL
}
