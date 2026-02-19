import { CampaignRole } from '@prisma/client'

export class CampaignMemberEntity {
  constructor(
    public readonly campaignId: string,
    public readonly userId: string,
    public readonly role: CampaignRole,
    public readonly joinedAt: Date,
  ) {}

  get isMaster(): boolean {
    return this.role === CampaignRole.MASTER
  }
}

export class CampaignEntity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly slug: string,
    public readonly ownerId: string,
    public readonly description: string | null,
    public readonly coverUrl: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  isOwnedBy(userId: string): boolean {
    return this.ownerId === userId
  }
}
