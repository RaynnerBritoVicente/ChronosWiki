import { Module } from '@nestjs/common'
import { CampaignController } from './infrastructure/campaign.controller'
import { CampaignService } from './application/campaign.service'

@Module({
  controllers: [CampaignController],
  providers: [CampaignService],
  exports: [CampaignService],
})
export class CampaignModule {}
