import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import { PrismaService } from '../../../common/database.module'
import { UpsertCharacterStatsDto } from './dto/upsert-character-stats.dto'

@Injectable()
export class CharacterStatsService {
  constructor(private prisma: PrismaService) {}

  // ─── Buscar stats de uma página ────────────────────────────────────────────
  async findByPage(campaignId: string, pageSlug: string, memberRole: CampaignRole) {
    const page = await this.assertPageVisible(campaignId, pageSlug, memberRole)

    const stats = await this.prisma.characterStats.findUnique({
      where: { pageId: page.id },
    })

    if (!stats) throw new NotFoundException('Esta página não possui ficha de personagem')

    return stats
  }

  // ─── Criar ou atualizar stats (upsert) ────────────────────────────────────
  async upsert(
    campaignId: string,
    pageSlug: string,
    dto: UpsertCharacterStatsDto,
    userId: string,
    memberRole: CampaignRole,
  ) {
    const page = await this.assertPageVisible(campaignId, pageSlug, memberRole)
    this.assertCanEdit(page, userId, memberRole)

    return this.prisma.characterStats.upsert({
      where: { pageId: page.id },
      create: {
        pageId: page.id,
        forca: dto.forca,
        agilidade: dto.agilidade,
        inteligencia: dto.inteligencia,
        vigor: dto.vigor,
        presenca: dto.presenca,
      },
      update: {
        forca: dto.forca,
        agilidade: dto.agilidade,
        inteligencia: dto.inteligencia,
        vigor: dto.vigor,
        presenca: dto.presenca,
      },
    })
  }

  // ─── Remover stats de uma página ──────────────────────────────────────────
  async remove(
    campaignId: string,
    pageSlug: string,
    userId: string,
    memberRole: CampaignRole,
  ) {
    const page = await this.assertPageVisible(campaignId, pageSlug, memberRole)
    this.assertCanEdit(page, userId, memberRole)

    const stats = await this.prisma.characterStats.findUnique({
      where: { pageId: page.id },
    })
    if (!stats) throw new NotFoundException('Esta página não possui ficha de personagem')

    await this.prisma.characterStats.delete({ where: { pageId: page.id } })
    return { deleted: true }
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private async assertPageVisible(campaignId: string, slug: string, memberRole: CampaignRole) {
    const isMaster = memberRole === CampaignRole.MASTER

    const page = await this.prisma.page.findUnique({
      where: { campaignId_slug: { campaignId, slug } },
    })

    if (!page) throw new NotFoundException('Página não encontrada')
    if (page.isPrivate && !isMaster) throw new ForbiddenException('Página privada')

    return page
  }

  private assertCanEdit(
    page: { authorId: string },
    userId: string,
    memberRole: CampaignRole,
  ) {
    const isMaster = memberRole === CampaignRole.MASTER
    if (!isMaster && page.authorId !== userId) {
      throw new ForbiddenException('Você não tem permissão para editar esta página')
    }
  }
}
