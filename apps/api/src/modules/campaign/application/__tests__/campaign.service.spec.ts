import { Test, TestingModule } from '@nestjs/testing'
import { NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import { CampaignService } from '../campaign.service'
import { PrismaService } from '../../../../common/database.module'

// ─── Factories ────────────────────────────────────────────────────────────────

function makeCampaign(overrides = {}) {
  return {
    id:          'camp-001',
    name:        'Ordem Paranormal — Prime',
    slug:        'ordem-paranormal-prime',
    description: 'Descrição da campanha',
    coverUrl:    null,
    ownerId:     'user-master',
    createdAt:   new Date('2024-01-01'),
    updatedAt:   new Date('2024-01-01'),
    _count:      { pages: 5, members: 2 },
    ...overrides,
  }
}

function makeMember(overrides = {}) {
  return {
    campaignId: 'camp-001',
    userId:     'user-master',
    role:       CampaignRole.MASTER,
    joinedAt:   new Date('2024-01-01'),
    ...overrides,
  }
}

// ─── Mock do PrismaService ────────────────────────────────────────────────────

const prismaMock = {
  campaign: {
    findMany:         jest.fn(),
    findUnique:       jest.fn(),
    findUniqueOrThrow: jest.fn(),
    create:           jest.fn(),
    update:           jest.fn(),
    delete:           jest.fn(),
  },
  campaignMember: {
    findUnique: jest.fn(),
    findMany:   jest.fn(),
    create:     jest.fn(),
    delete:     jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
  },
}

describe('CampaignService', () => {
  let service: CampaignService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile()

    service = module.get<CampaignService>(CampaignService)
    jest.clearAllMocks()
  })

  // ─── findAllByUser ─────────────────────────────────────────────────────────

  describe('findAllByUser', () => {
    it('retorna campanhas do usuário ordenadas por updatedAt desc', async () => {
      const campaigns = [makeCampaign()]
      prismaMock.campaign.findMany.mockResolvedValue(campaigns)

      const result = await service.findAllByUser('user-001')

      expect(result).toEqual(campaigns)
      expect(prismaMock.campaign.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { members: { some: { userId: 'user-001' } } },
          orderBy: { updatedAt: 'desc' },
        }),
      )
    })
  })

  // ─── findBySlug ────────────────────────────────────────────────────────────

  describe('findBySlug', () => {
    it('lança NotFoundException para slug inexistente', async () => {
      prismaMock.campaign.findUnique.mockResolvedValue(null)

      await expect(service.findBySlug('nao-existe', 'user-001')).rejects.toThrow(NotFoundException)
    })

    it('lança ForbiddenException para usuário não membro', async () => {
      prismaMock.campaign.findUnique.mockResolvedValue({
        ...makeCampaign(),
        members: [makeMember({ userId: 'outro-user' })],
      })

      await expect(service.findBySlug('ordem-paranormal-prime', 'user-estranho')).rejects.toThrow(ForbiddenException)
    })

    it('retorna campanha para membro válido', async () => {
      const campaign = {
        ...makeCampaign(),
        members: [makeMember({ userId: 'user-001' })],
      }
      prismaMock.campaign.findUnique.mockResolvedValue(campaign)

      const result = await service.findBySlug('ordem-paranormal-prime', 'user-001')
      expect(result).toEqual(campaign)
    })
  })

  // ─── create ────────────────────────────────────────────────────────────────

  describe('create', () => {
    it('cria campanha e adiciona criador como MASTER', async () => {
      prismaMock.campaign.findUnique.mockResolvedValue(null) // slug livre
      prismaMock.campaign.create.mockResolvedValue(makeCampaign())

      const result = await service.create(
        { name: 'Ordem Paranormal — Prime', description: 'Desc' },
        'user-master',
      )

      expect(result).toBeDefined()
      const createArgs = prismaMock.campaign.create.mock.calls[0][0]
      expect(createArgs.data.members.create).toContainEqual(
        expect.objectContaining({ userId: 'user-master', role: CampaignRole.MASTER }),
      )
    })

    it('gera slug a partir do nome quando não fornecido', async () => {
      prismaMock.campaign.findUnique.mockResolvedValue(null)
      prismaMock.campaign.create.mockResolvedValue(makeCampaign())

      await service.create({ name: 'Minha Campanha Incrível' }, 'user-001')

      const createArgs = prismaMock.campaign.create.mock.calls[0][0]
      expect(createArgs.data.slug).toBe('minha-campanha-incrivel')
    })

    it('adiciona sufixo numérico quando slug já existe', async () => {
      prismaMock.campaign.findUnique
        .mockResolvedValueOnce(makeCampaign())     // slug 'ordem-paranormal-prime' existe
        .mockResolvedValueOnce(null)                // 'ordem-paranormal-prime-1' livre
      prismaMock.campaign.create.mockResolvedValue(makeCampaign())

      await service.create({ name: 'Ordem Paranormal — Prime' }, 'user-001')

      const createArgs = prismaMock.campaign.create.mock.calls[0][0]
      expect(createArgs.data.slug).toBe('ordem-paranormal-prime-1')
    })
  })

  // ─── update ────────────────────────────────────────────────────────────────

  describe('update', () => {
    it('lança ForbiddenException quando PLAYER tenta atualizar campanha', async () => {
      prismaMock.campaignMember.findUnique.mockResolvedValue(
        makeMember({ role: CampaignRole.PLAYER }),
      )

      await expect(
        service.update('camp-001', { name: 'Novo Nome' }, 'user-player'),
      ).rejects.toThrow(ForbiddenException)
    })

    it('MASTER consegue atualizar campanha', async () => {
      prismaMock.campaignMember.findUnique.mockResolvedValue(makeMember())
      prismaMock.campaign.update.mockResolvedValue(makeCampaign({ name: 'Novo Nome' }))

      const result = await service.update('camp-001', { name: 'Novo Nome' }, 'user-master')
      expect(result.name).toBe('Novo Nome')
    })
  })

  // ─── remove ────────────────────────────────────────────────────────────────

  describe('remove', () => {
    it('lança ForbiddenException quando usuário não é o dono', async () => {
      prismaMock.campaign.findUnique.mockResolvedValue(makeCampaign({ ownerId: 'outro-user' }))

      await expect(service.remove('camp-001', 'user-player')).rejects.toThrow(ForbiddenException)
    })

    it('dono consegue deletar a campanha', async () => {
      prismaMock.campaign.findUnique.mockResolvedValue(makeCampaign({ ownerId: 'user-master' }))
      prismaMock.campaign.delete.mockResolvedValue({})

      await expect(service.remove('camp-001', 'user-master')).resolves.toEqual({ deleted: true })
    })
  })

  // ─── addMember ─────────────────────────────────────────────────────────────

  describe('addMember', () => {
    it('lança ForbiddenException quando requisitante não é MASTER', async () => {
      prismaMock.campaignMember.findUnique.mockResolvedValue(
        makeMember({ userId: 'user-player', role: CampaignRole.PLAYER }),
      )

      await expect(
        service.addMember('camp-001', { email: 'novo@test.com', role: CampaignRole.PLAYER }, 'user-player'),
      ).rejects.toThrow(ForbiddenException)
    })

    it('lança NotFoundException quando email não existe', async () => {
      prismaMock.campaignMember.findUnique.mockResolvedValue(makeMember())
      prismaMock.user.findUnique.mockResolvedValue(null)

      await expect(
        service.addMember('camp-001', { email: 'naoexiste@test.com', role: CampaignRole.PLAYER }, 'user-master'),
      ).rejects.toThrow(NotFoundException)
    })

    it('lança ConflictException quando usuário já é membro', async () => {
      prismaMock.campaignMember.findUnique
        .mockResolvedValueOnce(makeMember())                            // assertMaster
        .mockResolvedValueOnce(makeMember({ userId: 'user-novo' }))   // já é membro

      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-novo', email: 'novo@test.com' })

      await expect(
        service.addMember('camp-001', { email: 'novo@test.com', role: CampaignRole.PLAYER }, 'user-master'),
      ).rejects.toThrow(ConflictException)
    })

    it('adiciona membro com sucesso', async () => {
      const newMember = makeMember({ userId: 'user-novo', role: CampaignRole.PLAYER })

      prismaMock.campaignMember.findUnique
        .mockResolvedValueOnce(makeMember())   // assertMaster
        .mockResolvedValueOnce(null)            // não é membro ainda

      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-novo', email: 'novo@test.com' })
      prismaMock.campaignMember.create.mockResolvedValue(newMember)

      const result = await service.addMember(
        'camp-001',
        { email: 'novo@test.com', role: CampaignRole.PLAYER },
        'user-master',
      )

      expect(result).toEqual(newMember)
    })
  })

  // ─── removeMember ──────────────────────────────────────────────────────────

  describe('removeMember', () => {
    it('não permite remover o dono da campanha', async () => {
      prismaMock.campaignMember.findUnique.mockResolvedValue(makeMember())
      prismaMock.campaign.findUniqueOrThrow.mockResolvedValue(makeCampaign({ ownerId: 'user-alvo' }))

      await expect(
        service.removeMember('camp-001', 'user-alvo', 'user-master'),
      ).rejects.toThrow(ForbiddenException)
    })

    it('MASTER consegue remover outro membro', async () => {
      prismaMock.campaignMember.findUnique
        .mockResolvedValueOnce(makeMember())                                        // assertMaster
        .mockResolvedValueOnce(makeMember({ userId: 'user-player' }))              // findMember

      prismaMock.campaign.findUniqueOrThrow.mockResolvedValue(makeCampaign({ ownerId: 'user-master' }))
      prismaMock.campaignMember.delete.mockResolvedValue({})

      await expect(
        service.removeMember('camp-001', 'user-player', 'user-master'),
      ).resolves.toEqual({ removed: true })
    })
  })
})
