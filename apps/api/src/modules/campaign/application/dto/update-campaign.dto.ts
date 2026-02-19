import { PartialType } from '@nestjs/swagger'
import { CreateCampaignDto } from './create-campaign.dto'

// Usa PartialType do swagger (não do mapped-types) para herdar @ApiProperty automaticamente
export class UpdateCampaignDto extends PartialType(CreateCampaignDto) {}
