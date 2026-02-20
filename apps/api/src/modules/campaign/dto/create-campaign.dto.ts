import { IsString, MinLength, MaxLength, IsOptional, Matches } from 'class-validator'

export class CreateCampaignDto {
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  name!: string

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string

  @IsOptional()
  @IsString()
  coverUrl?: string

  /**
   * Slug opcional — se não fornecido, será gerado a partir do name.
   * Deve conter apenas letras minúsculas, números e hífens.
   */
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug deve conter apenas letras minúsculas, números e hífens' })
  @MaxLength(100)
  slug?: string
}
