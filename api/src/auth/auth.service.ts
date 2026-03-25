import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '@prisma/client';
import { LoginDto } from './dto/login.dto';

export type AuthUser = {
  userId: string;
  email: string;
  displayName: string;
  roles: string[];
  permissions: string[];
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
  ) {}

  async validateUser(email: string, password: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user || user.status !== 'ACTIVE') return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return null;

    const roles = new Set<string>();
    const permissions = new Set<string>();
    for (const ur of user.userRoles) {
      roles.add(ur.role.code);
      for (const rp of ur.role.rolePermissions) {
        permissions.add(rp.permission.code);
      }
    }

    return {
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      roles: [...roles],
      permissions: [...permissions],
    };
  }

  async login(dto: LoginDto, ip?: string | null, userAgent?: string | null) {
    const user = await this.validateUser(dto.email, dto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.audit.log({
      action: AuditAction.LOGIN,
      entityType: 'User',
      entityId: user.userId,
      userId: user.userId,
      afterData: { email: user.email },
      ipAddress: ip ?? undefined,
      userAgent: userAgent ?? undefined,
    });

    const payload = { sub: user.userId, email: user.email };
    const accessToken = await this.jwt.signAsync(payload);

    return {
      accessToken,
      user: {
        userId: user.userId,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles,
        permissions: user.permissions,
      },
    };
  }

  async loadAuthUserById(userId: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });
    if (!user || user.status !== 'ACTIVE') return null;

    const roles = new Set<string>();
    const permissions = new Set<string>();
    for (const ur of user.userRoles) {
      roles.add(ur.role.code);
      for (const rp of ur.role.rolePermissions) {
        permissions.add(rp.permission.code);
      }
    }

    return {
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      roles: [...roles],
      permissions: [...permissions],
    };
  }
}
