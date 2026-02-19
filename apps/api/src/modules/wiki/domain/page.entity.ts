import { CampaignRole } from '@prisma/client'

export class PageEntity {
  constructor(
    public readonly id: string,
    public readonly campaignId: string,
    public readonly authorId: string,
    public readonly title: string,
    public readonly slug: string,
    public readonly content: string,
    public readonly isPrivate: boolean,
    public readonly parentPageId: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  isVisibleTo(role: CampaignRole): boolean {
    if (this.isPrivate && role !== CampaignRole.MASTER) return false
    return true
  }

  canBeEditedBy(userId: string, role: CampaignRole): boolean {
    if (role === CampaignRole.MASTER) return true
    return this.authorId === userId
  }
}

export class PageLinkEntity {
  constructor(
    public readonly fromPageId: string,
    public readonly toPageId: string,
  ) {}
}
