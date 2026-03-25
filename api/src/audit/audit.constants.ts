import type { AuditAction } from '@prisma/client';

export const AUDIT_META_KEY = 'audit_meta';

export type AuditRouteMeta = {
  entityType: string;
  action: AuditAction;
};
