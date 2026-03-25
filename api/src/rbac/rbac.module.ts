import { Global, Module } from '@nestjs/common';
import { RolesGuard } from './roles.guard';
import { PermissionsGuard } from './permissions.guard';

@Global()
@Module({
  /*
   * NOTE: Guards are registered globally in AppModule via APP_GUARD.
   * They are exported here for tests or modules that want to inject them manually.
   */
  providers: [RolesGuard, PermissionsGuard],
  exports: [RolesGuard, PermissionsGuard],
})
export class RbacModule {}
