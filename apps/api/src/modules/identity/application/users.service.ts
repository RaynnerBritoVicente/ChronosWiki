import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../common/database.module'

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id },
      include: { profile: true },
    })
  }
}
