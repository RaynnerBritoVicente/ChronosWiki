import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../common/database.module'

// Regex para capturar [[Nome da Página]] ou [[slug]]
const WIKI_LINK_REGEX = /\[\[([^\]]+)\]\]/g

@Injectable()
export class PageLinkService {
  constructor(private prisma: PrismaService) {}

  /**
   * Extrai todos os slugs referenciados no conteúdo Markdown.
   * [[Nome da Página]] → converte para slug: "nome-da-pagina"
   * [[slug-direto]]    → usa como está
   */
  extractWikiLinks(content: string): string[] {
    const matches: string[] = []
    let match: RegExpExecArray | null

    WIKI_LINK_REGEX.lastIndex = 0
    while ((match = WIKI_LINK_REGEX.exec(content)) !== null) {
      const raw = match[1].trim()
      const slug = this.toSlug(raw)
      matches.push(slug)
    }

    return [...new Set(matches)] // deduplica
  }

  /**
   * Sincroniza os PageLinks de uma página após criação/edição.
   * Estratégia: delete-all + bulk-insert (idempotente).
   */
  async sync(fromPageId: string, campaignId: string, content: string): Promise<void> {
    const slugs = this.extractWikiLinks(content)

    // Resolve slugs → ids dentro da mesma campanha
    const targetPages = slugs.length
      ? await this.prisma.page.findMany({
          where: {
            campaignId,
            slug: { in: slugs },
            id: { not: fromPageId }, // evita self-link
          },
          select: { id: true },
        })
      : []

    const toPageIds = targetPages.map((p) => p.id)

    // Transação: remove antigos e insere novos
    await this.prisma.$transaction([
      this.prisma.pageLink.deleteMany({ where: { fromPageId } }),
      ...(toPageIds.length
        ? [
            this.prisma.pageLink.createMany({
              data: toPageIds.map((toPageId) => ({ fromPageId, toPageId })),
              skipDuplicates: true,
            }),
          ]
        : []),
    ])
  }

  /**
   * Retorna todas as páginas que linkam para uma página (backlinks).
   */
  async getBacklinks(toPageId: string, isMaster: boolean) {
    return this.prisma.pageLink.findMany({
      where: {
        toPageId,
        ...(isMaster ? {} : { fromPage: { isPrivate: false } }),
      },
      include: {
        fromPage: {
          select: {
            id: true,
            title: true,
            slug: true,
            isPrivate: true,
            excerpt: true,
          },
        },
      },
    })
  }

  private toSlug(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // remove acentos
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
  }
}
