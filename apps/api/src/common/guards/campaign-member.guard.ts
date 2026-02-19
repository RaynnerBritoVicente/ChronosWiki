import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { PrismaService } from '../database.module'

export const CAMPAIGN_ROLES_KEY = 'campaignRoles'
export const CampaignRoles = (...roles: string[]) => {
  const { SetMetadata } = require('@nestjs/common')
  return SetMetadata(CAMPAIGN_ROLES_KEY, roles)
}

/**
 * Guard que valida se o usuário autenticado é membro da campanha
 * referenciada por :campaignId no parâmetro de rota.
 *
 * Uso opcional: @CampaignRoles('MASTER') restringe a masters.
 * Sem decorator: qualquer membro tem acesso.
 */
@Injectable()
export class CampaignMemberGuard implements CanActivate {
  constructor(
    private prisma: PrismaService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest()
    const user = request.user
    const campaignId: string = request.params.campaignId

    if (!campaignId) return true // rota sem :campaignId, deixa passar

    // Verifica se a campanha existe
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    })
    if (!campaign) throw new NotFoundException('Campanha não encontrada')

    // Busca o membership
    const member = await this.prisma.campaignMember.findUnique({
      where: { campaignId_userId: { campaignId, userId: user.id } },
    })

    if (!member) throw new ForbiddenException('Você não é membro desta campanha')

    // Verifica roles exigidas pelo decorator (ex: MASTER only)
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(CAMPAIGN_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    if (requiredRoles?.length && !requiredRoles.includes(member.role)) {
      throw new ForbiddenException('Acesso restrito ao Mestre da campanha')
    }

    // Injeta o membership no request para uso nos controllers/services
    request.campaignMember = member
    return true
  }
}
