import { SetMetadata } from '@nestjs/common';
import { AuditAction } from '@prisma/client';
import { AUDIT_META_KEY, type AuditRouteMeta } from './audit.constants';

/** Attach audit metadata; AuditInterceptor logs successful mutations when present. */
export function AuditTrail(entityType: string, action: AuditAction) {
  const meta: AuditRouteMeta = { entityType, action };
  return SetMetadata(AUDIT_META_KEY, meta);
}
