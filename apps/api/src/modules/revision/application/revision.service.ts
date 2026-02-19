import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import { PrismaService } from '../../../common/database.module'
import { PageLinkService } from '../../wiki/application/page-link.service'

@Injectable()
export class RevisionService {
  constructor(
    private prisma: PrismaService,
    private pageLinkService: PageLinkService,
  ) {}

  // ─── Listar revisões de uma página ────────────────────────────────────────
  async findAll(campaignId: string, pageSlug: string, memberRole: CampaignRole) {
    const page = await this.assertPageVisible(campaignId, pageSlug, memberRole)

    return this.prisma.revision.findMany({
      where: { pageId: page.id },
      include: {
        author: {
          select: {
            id: true,
            profile: { select: { displayName: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  // ─── Buscar uma revisão específica (com conteúdo completo) ─────────────────
  async findOne(
    campaignId: string,
    pageSlug: string,
    revisionId: string,
    memberRole: CampaignRole,
  ) {
    const page = await this.assertPageVisible(campaignId, pageSlug, memberRole)

    const revision = await this.prisma.revision.findUnique({
      where: { id: revisionId },
      include: {
        author: {
          select: {
            id: true,
            profile: { select: { displayName: true, avatarUrl: true } },
          },
        },
      },
    })

    if (!revision || revision.pageId !== page.id) {
      throw new NotFoundException('Revisão não encontrada')
    }

    return {
      ...revision,
      // Inclui metadados da página atual para contexto de diff no frontend
      currentTitle:   page.title,
      currentContent: page.content,
    }
  }

  // ─── Rollback: restaura página para o conteúdo de uma revisão ─────────────
  async rollback(
    campaignId: string,
    pageSlug: string,
    revisionId: string,
    userId: string,
    memberRole: CampaignRole,
  ) {
    const page = await this.assertPageVisible(campaignId, pageSlug, memberRole)
    this.assertCanEdit(page, userId, memberRole)

    const revision = await this.prisma.revision.findUnique({
      where: { id: revisionId },
    })

    if (!revision || revision.pageId !== page.id) {
      throw new NotFoundException('Revisão não encontrada')
    }

    // Salva snapshot do estado atual antes de sobrescrever
    await this.prisma.$transaction([
      this.prisma.revision.create({
        data: {
          pageId:   page.id,
          authorId: userId,
          title:    page.title,
          content:  page.content,
        },
      }),
      this.prisma.page.update({
        where: { id: page.id },
        data: {
          title:   revision.title,
          content: revision.content,
          // Regenera excerpt a partir do conteúdo restaurado
          excerpt: this.generateExcerpt(revision.content),
        },
      }),
    ])

    // Resincroniza wiki links com o conteúdo restaurado
    await this.pageLinkService.sync(page.id, campaignId, revision.content)

    // Retorna a página atualizada
    return this.prisma.page.findUnique({
      where: { id: page.id },
      include: {
        author: {
          select: {
            id: true,
            profile: { select: { displayName: true, avatarUrl: true } },
          },
        },
        tags: {
          select: { tag: { select: { id: true, name: true, color: true } } },
        },
        characterStats: true,
      },
    })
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
      throw new ForbiddenException('Apenas o autor ou o Mestre podem fazer rollback')
    }
  }

  private generateExcerpt(content: string): string {
    return content
      .replace(/#{1,6}\s/g, '')
      .replace(/\*\*|__|\*|_|~~|`{1,3}/g, '')
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\n+/g, ' ')
      .trim()
      .slice(0, 160)
  }
}
