import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { AuditModule } from './audit/audit.module';
import { DocumentStateModule } from './documents/document-state.module';
import { NumberingModule } from './numbering/numbering.module';
import { RbacModule } from './rbac/rbac.module';
import { RolesGuard } from './rbac/roles.guard';
import { PermissionsGuard } from './rbac/permissions.guard';
import { GrnModule } from './grn/grn.module';
import { MasterDataModule } from './master-data/master-data.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditModule,
    DocumentStateModule,
    NumberingModule,
    RbacModule,
    AuthModule,
    GrnModule,
    MasterDataModule,
  ],
  controllers: [],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
