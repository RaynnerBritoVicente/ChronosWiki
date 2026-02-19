import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import { CampaignRole } from '@prisma/client'

export interface RequestCampaignMember {
  campaignId: string
  userId: string
  role: CampaignRole
  joinedAt: Date
}

export const CurrentMember = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestCampaignMember => {
    const request = ctx.switchToHttp().getRequest()
    return request.campaignMember
  },
)
