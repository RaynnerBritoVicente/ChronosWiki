import { IsEmail, IsEnum } from 'class-validator'
import { CampaignRole } from '@prisma/client'

export class AddMemberDto {
  @IsEmail()
  email!: string

  @IsEnum(CampaignRole)
  role!: CampaignRole
}
