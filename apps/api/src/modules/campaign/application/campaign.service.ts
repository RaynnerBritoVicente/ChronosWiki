import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import slugify from 'slugify'
import { PrismaService } from '../../../common/database.module'
import { CreateCampaignDto } from './dto/create-campaign.dto'
import { UpdateCampaignDto } from './dto/update-campaign.dto'
import { AddMemberDto } from './dto/add-member.dto'

// Seleção padrão de campos retornados nas campanhas
const CAMPAIGN_SELECT = {
  id: true,
  name: true,
  slug: true,
  description: true,
  coverUrl: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { pages: true, members: true } },
} as const

@Injectable()
export class CampaignService {
  constructor(private prisma: PrismaService) {}

  // ─── Listar campanhas do usuário ────────────────────────────────────────────
  async findAllByUser(userId: string) {
    return this.prisma.campaign.findMany({
      where: {
        members: { some: { userId } },
      },
      select: {
        ...CAMPAIGN_SELECT,
        members: {
          where: { userId },
          select: { role: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    })
  }

  // ─── Buscar campanha por slug ───────────────────────────────────────────────
  async findBySlug(slug: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { slug },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                profile: { select: { displayName: true, avatarUrl: true } },
              },
            },
          },
        },
        _count: { select: { pages: true } },
      },
    })

    if (!campaign) throw new NotFoundException('Campanha não encontrada')

    const isMember = campaign.members.some((m: any) => m.userId === userId)
    if (!isMember) throw new ForbiddenException('Você não é membro desta campanha')

    return campaign
  }

  // ─── Buscar campanha por id (uso interno) ──────────────────────────────────
  async findById(id: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      select: CAMPAIGN_SELECT,
    })
    if (!campaign) throw new NotFoundException('Campanha não encontrada')
    return campaign
  }

  // ─── Criar campanha ────────────────────────────────────────────────────────
  async create(dto: CreateCampaignDto, ownerId: string) {
    const slug = await this.resolveSlug(dto.slug ?? dto.name)

    return this.prisma.campaign.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description,
        coverUrl: dto.coverUrl,
        ownerId,
        // Criador já entra como MASTER
        members: {
          create: { userId: ownerId, role: CampaignRole.MASTER },
        },
      },
      select: CAMPAIGN_SELECT,
    })
  }

  // ─── Atualizar campanha ────────────────────────────────────────────────────
  async update(campaignId: string, dto: UpdateCampaignDto, userId: string) {
    await this.assertMaster(campaignId, userId)

    const data: Record<string, unknown> = {}
    if (dto.name) data.name = dto.name
    if (dto.description !== undefined) data.description = dto.description
    if (dto.coverUrl !== undefined) data.coverUrl = dto.coverUrl
    if (dto.slug) data.slug = await this.resolveSlug(dto.slug, campaignId)

    return this.prisma.campaign.update({
      where: { id: campaignId },
      data,
      select: CAMPAIGN_SELECT,
    })
  }

  // ─── Deletar campanha ──────────────────────────────────────────────────────
  async remove(campaignId: string, userId: string) {
    await this.assertOwner(campaignId, userId)
    await this.prisma.campaign.delete({ where: { id: campaignId } })
    return { deleted: true }
  }

  // ─── Membros ───────────────────────────────────────────────────────────────

  async listMembers(campaignId: string) {
    return this.prisma.campaignMember.findMany({
      where: { campaignId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            profile: { select: { displayName: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    })
  }

  async addMember(campaignId: string, dto: AddMemberDto, requesterId: string) {
    await this.assertMaster(campaignId, requesterId)

    const user = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (!user) throw new NotFoundException('Usuário não encontrado com esse email')

    const existing = await this.prisma.campaignMember.findUnique({
      where: { campaignId_userId: { campaignId, userId: user.id } },
    })
    if (existing) throw new ConflictException('Usuário já é membro desta campanha')

    return this.prisma.campaignMember.create({
      data: { campaignId, userId: user.id, role: dto.role },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            profile: { select: { displayName: true, avatarUrl: true } },
          },
        },
      },
    })
  }

  async removeMember(campaignId: string, targetUserId: string, requesterId: string) {
    await this.assertMaster(campaignId, requesterId)

    const campaign = await this.prisma.campaign.findUniqueOrThrow({
      where: { id: campaignId },
    })
    if (campaign.ownerId === targetUserId) {
      throw new ForbiddenException('Não é possível remover o dono da campanha')
    }

    const member = await this.prisma.campaignMember.findUnique({
      where: { campaignId_userId: { campaignId, userId: targetUserId } },
    })
    if (!member) throw new NotFoundException('Membro não encontrado')

    await this.prisma.campaignMember.delete({
      where: { campaignId_userId: { campaignId, userId: targetUserId } },
    })

    return { removed: true }
  }

  // ─── Helpers privados ──────────────────────────────────────────────────────

  private async resolveSlug(raw: string, excludeId?: string): Promise<string> {
    const base = slugify(raw, { lower: true, strict: true })
    let slug = base
    let suffix = 1

    while (true) {
      const exists = await this.prisma.campaign.findUnique({ where: { slug } })
      if (!exists || exists.id === excludeId) break
      slug = `${base}-${suffix++}`
    }

    return slug
  }

  private async assertMaster(campaignId: string, userId: string) {
    const member = await this.prisma.campaignMember.findUnique({
      where: { campaignId_userId: { campaignId, userId } },
    })
    if (!member || member.role !== CampaignRole.MASTER) {
      throw new ForbiddenException('Acesso restrito ao Mestre da campanha')
    }
  }

  private async assertOwner(campaignId: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id: campaignId } })
    if (!campaign) throw new NotFoundException('Campanha não encontrada')
    if (campaign.ownerId !== userId) {
      throw new ForbiddenException('Apenas o dono pode excluir a campanha')
    }
  }
}
