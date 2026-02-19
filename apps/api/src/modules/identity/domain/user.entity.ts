import { GlobalRole } from '@prisma/client'

export class UserEntity {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly role: GlobalRole,
    public readonly createdAt: Date,
  ) {}

  get isAdmin(): boolean {
    return this.role === GlobalRole.ADMIN
  }
}
