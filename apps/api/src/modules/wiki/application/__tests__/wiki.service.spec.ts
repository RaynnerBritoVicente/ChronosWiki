import { Test, TestingModule } from '@nestjs/testing'
import { NotFoundException, ForbiddenException } from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import { WikiService } from '../wiki.service'
import { PageLinkService } from '../page-link.service'
import { PrismaService } from '../../../../common/database.module'

// ─── Factories ────────────────────────────────────────────────────────────────

interface MockPage {
  id: string
  campaignId: string
  authorId: string
  title: string
  slug: string
  content: string
  excerpt: string | null
  coverUrl: string | null
  isPrivate: boolean
  parentPageId: string | null
  createdAt: Date
  updatedAt: Date
}

function makePage(overrides: Partial<MockPage> = {}): MockPage {
  return {
    id:           'page-001',
    campaignId:   'camp-001',
    authorId:     'user-master',
    title:        'Marcos Vieira',
    slug:         'marcos-vieira',
    content:      '# Marcos Vieira\nJornalista investigativo.',
    excerpt:      'Jornalista investigativo.',
    coverUrl:     null,
    isPrivate:    false,
    parentPageId: null,
    createdAt:    new Date('2024-01-01'),
    updatedAt:    new Date('2024-01-01'),
    ...overrides,
  }
}

// ─── Mock do PrismaService ────────────────────────────────────────────────────

const prismaMock = {
  page: {
    findUnique:         jest.fn(),
    findMany:           jest.fn(),
    create:             jest.fn(),
    update:             jest.fn(),
    delete:             jest.fn(),
  },
  revision: {
    findMany: jest.fn(),
    create:   jest.fn(),
  },
  $transaction: jest.fn(),
}

const pageLinkMock = {
  sync:         jest.fn().mockResolvedValue(undefined),
  getBacklinks: jest.fn().mockResolvedValue([]),
}

describe('WikiService', () => {
  let service: WikiService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WikiService,
        { provide: PrismaService,     useValue: prismaMock },
        { provide: PageLinkService,   useValue: pageLinkMock },
      ],
    }).compile()

    service = module.get<WikiService>(WikiService)
    jest.clearAllMocks()
  })

  // ─── findBySlug ────────────────────────────────────────────────────────────

  describe('findBySlug', () => {
    it('retorna página pública para PLAYER', async () => {
      const page = makePage()
      prismaMock.page.findUnique.mockResolvedValue(page)

      const result = await service.findBySlug('camp-001', 'marcos-vieira', CampaignRole.PLAYER)
      expect(result).toEqual(page)
    })

    it('lança NotFoundException para slug inexistente', async () => {
      prismaMock.page.findUnique.mockResolvedValue(null)

      await expect(
        service.findBySlug('camp-001', 'nao-existe', CampaignRole.PLAYER),
      ).rejects.toThrow(NotFoundException)
    })

    it('lança ForbiddenException quando PLAYER tenta acessar página privada', async () => {
      prismaMock.page.findUnique.mockResolvedValue(makePage({ isPrivate: true }))

      await expect(
        service.findBySlug('camp-001', 'marcos-vieira', CampaignRole.PLAYER),
      ).rejects.toThrow(ForbiddenException)
    })

    it('MASTER consegue acessar página privada', async () => {
      const page = makePage({ isPrivate: true })
      prismaMock.page.findUnique.mockResolvedValue(page)

      const result = await service.findBySlug('camp-001', 'marcos-vieira', CampaignRole.MASTER)
      expect(result).toEqual(page)
    })
  })

  // ─── findAll ───────────────────────────────────────────────────────────────

  describe('findAll', () => {
    it('filtra páginas privadas para PLAYER', async () => {
      prismaMock.page.findMany.mockResolvedValue([])

      await service.findAll('camp-001', {}, CampaignRole.PLAYER)

      expect(prismaMock.page.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isPrivate: false }),
        }),
      )
    })

    it('não filtra páginas privadas para MASTER', async () => {
      prismaMock.page.findMany.mockResolvedValue([])

      await service.findAll('camp-001', {}, CampaignRole.MASTER)

      const callArgs = prismaMock.page.findMany.mock.calls[0][0]
      expect(callArgs.where).not.toHaveProperty('isPrivate')
    })

    it('aplica filtro de busca por título', async () => {
      prismaMock.page.findMany.mockResolvedValue([])

      await service.findAll('camp-001', { search: 'marcos' }, CampaignRole.MASTER)

      expect(prismaMock.page.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            title: { contains: 'marcos', mode: 'insensitive' },
          }),
        }),
      )
    })
  })

  // ─── create ────────────────────────────────────────────────────────────────

  describe('create', () => {
    it('cria página e chama sync de links', async () => {
      const page = makePage()
      prismaMock.page.findUnique.mockResolvedValue(null)  // slug não existe
      prismaMock.page.create.mockResolvedValue(page)

      const result = await service.create('camp-001', {
        title:   'Marcos Vieira',
        content: '# Marcos\n[[Porto de Santos]]',
      }, 'user-master')

      expect(result).toEqual(page)
      expect(pageLinkMock.sync).toHaveBeenCalledWith(
        page.id,
        'camp-001',
        '# Marcos\n[[Porto de Santos]]',
      )
    })

    it('gera excerpt automaticamente quando não fornecido', async () => {
      prismaMock.page.findUnique.mockResolvedValue(null)
      prismaMock.page.create.mockResolvedValue(makePage())

      await service.create('camp-001', {
        title:   'Teste',
        content: '# Título\n**negrito** texto normal',
      }, 'user-001')

      const createCall = prismaMock.page.create.mock.calls[0][0]
      expect(createCall.data.excerpt).toBeTruthy()
      expect(createCall.data.excerpt).not.toContain('#')
      expect(createCall.data.excerpt).not.toContain('**')
    })
  })

  // ─── update ────────────────────────────────────────────────────────────────

  describe('update', () => {
    it('lança ForbiddenException quando PLAYER tenta editar página de outro autor', async () => {
      prismaMock.page.findUnique.mockResolvedValue(makePage({ authorId: 'outro-user' }))

      await expect(
        service.update('camp-001', 'marcos-vieira', { title: 'Novo' }, 'user-player', CampaignRole.PLAYER),
      ).rejects.toThrow(ForbiddenException)
    })

    it('PLAYER consegue editar sua própria página', async () => {
      const page = makePage({ authorId: 'user-player' })
      prismaMock.page.findUnique.mockResolvedValue(page)
      prismaMock.$transaction.mockResolvedValue([page, {}])

      await service.update('camp-001', 'marcos-vieira', { title: 'Atualizado' }, 'user-player', CampaignRole.PLAYER)

      expect(prismaMock.$transaction).toHaveBeenCalled()
    })

    it('MASTER consegue editar página de qualquer autor', async () => {
      const page = makePage({ authorId: 'user-player' })
      prismaMock.page.findUnique.mockResolvedValue(page)
      prismaMock.$transaction.mockResolvedValue([page, {}])

      await expect(
        service.update('camp-001', 'marcos-vieira', { title: 'Editado' }, 'user-master', CampaignRole.MASTER),
      ).resolves.not.toThrow()
    })

    it('resincroniza links quando conteúdo é alterado', async () => {
      const page = makePage({ authorId: 'user-master' })
      prismaMock.page.findUnique.mockResolvedValue(page)
      prismaMock.$transaction.mockResolvedValue([page, {}])

      await service.update('camp-001', 'marcos-vieira', { content: '[[Novo Link]]' }, 'user-master', CampaignRole.MASTER)

      expect(pageLinkMock.sync).toHaveBeenCalledWith(page.id, 'camp-001', '[[Novo Link]]')
    })

    it('não chama sync quando apenas o título é alterado', async () => {
      const page = makePage({ authorId: 'user-master' })
      prismaMock.page.findUnique.mockResolvedValue(page)
      prismaMock.$transaction.mockResolvedValue([page, {}])

      await service.update('camp-001', 'marcos-vieira', { title: 'Novo Título' }, 'user-master', CampaignRole.MASTER)

      expect(pageLinkMock.sync).not.toHaveBeenCalled()
    })
  })

  // ─── remove ────────────────────────────────────────────────────────────────

  describe('remove', () => {
    it('PLAYER não consegue deletar página de outro autor', async () => {
      prismaMock.page.findUnique.mockResolvedValue(makePage({ authorId: 'outro' }))

      await expect(
        service.remove('camp-001', 'marcos-vieira', 'user-player', CampaignRole.PLAYER),
      ).rejects.toThrow(ForbiddenException)
    })

    it('MASTER consegue deletar qualquer página', async () => {
      prismaMock.page.findUnique.mockResolvedValue(makePage({ authorId: 'user-player' }))
      prismaMock.page.delete.mockResolvedValue({})

      await expect(
        service.remove('camp-001', 'marcos-vieira', 'user-master', CampaignRole.MASTER),
      ).resolves.toEqual({ deleted: true })
    })
  })

  // ─── getRevisions ──────────────────────────────────────────────────────────

  describe('getRevisions', () => {
    it('lança NotFoundException para página inexistente', async () => {
      prismaMock.page.findUnique.mockResolvedValue(null)

      await expect(
        service.getRevisions('camp-001', 'nao-existe'),
      ).rejects.toThrow(NotFoundException)
    })

    it('retorna revisões em ordem decrescente', async () => {
      prismaMock.page.findUnique.mockResolvedValue(makePage())
      prismaMock.revision.findMany.mockResolvedValue([])

      await service.getRevisions('camp-001', 'marcos-vieira')

      expect(prismaMock.revision.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        }),
      )
    })
  })
})
