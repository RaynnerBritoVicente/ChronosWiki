import { Injectable } from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import { PrismaService } from '../../../common/database.module'

export interface GraphNode {
  id:        string
  title:     string
  slug:      string
  isPrivate: boolean
  group:     string        // primeira tag da página, ou 'sem-tag'
  color:     string        // cor da tag ou fallback
  linkCount: number        // grau do nó (in + out) — para sizing no frontend
  tags:      { id: string; name: string; color: string }[]
}

export interface GraphEdge {
  source: string   // fromPageId
  target: string   // toPageId
}

export interface GraphData {
  nodes: GraphNode[]
  edges: GraphEdge[]
  meta: {
    totalNodes:    number
    totalEdges:    number
    isolatedNodes: number   // nós sem nenhuma conexão
  }
}

const FALLBACK_NODE_COLOR = '#64748b'  // slate-500

@Injectable()
export class GraphService {
  constructor(private prisma: PrismaService) {}

  async getGraph(campaignId: string, memberRole: CampaignRole): Promise<GraphData> {
    const isMaster = memberRole === CampaignRole.MASTER
    const privacyFilter = isMaster ? {} : { isPrivate: false }

    // Busca todas as páginas visíveis com suas tags e contagens de link
    const pages = await this.prisma.page.findMany({
      where: { campaignId, ...privacyFilter },
      select: {
        id:       true,
        title:    true,
        slug:     true,
        isPrivate: true,
        tags: {
          select: { tag: { select: { id: true, name: true, color: true } } },
          take: 1,           // só a primeira tag para definir grupo/cor do nó
          orderBy: { tag: { name: 'asc' } },
        },
        _count: {
          select: { outboundLinks: true, inboundLinks: true },
        },
      },
    })

    // Busca todas as arestas entre páginas visíveis da campanha
    const links = await this.prisma.pageLink.findMany({
      where: {
        fromPage: { campaignId, ...privacyFilter },
        toPage:   { campaignId, ...privacyFilter },
      },
      select: {
        fromPageId: true,
        toPageId:   true,
      },
    })

    // Conjunto de ids com pelo menos uma conexão
    const connectedIds = new Set<string>()
    links.forEach((l) => {
      connectedIds.add(l.fromPageId)
      connectedIds.add(l.toPageId)
    })

    const nodes: GraphNode[] = pages.map((p) => {
      const firstTag = p.tags[0]?.tag ?? null
      return {
        id:        p.id,
        title:     p.title,
        slug:      p.slug,
        isPrivate: p.isPrivate,
        group:     firstTag?.name  ?? 'sem-tag',
        color:     firstTag?.color ?? FALLBACK_NODE_COLOR,
        linkCount: p._count.outboundLinks + p._count.inboundLinks,
        tags:      p.tags.map((t) => t.tag),
      }
    })

    const edges: GraphEdge[] = links.map((l) => ({
      source: l.fromPageId,
      target: l.toPageId,
    }))

    return {
      nodes,
      edges,
      meta: {
        totalNodes:    nodes.length,
        totalEdges:    edges.length,
        isolatedNodes: nodes.filter((n) => !connectedIds.has(n.id)).length,
      },
    }
  }
}
