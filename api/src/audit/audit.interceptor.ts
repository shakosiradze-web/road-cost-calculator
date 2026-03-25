import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditAction } from '@prisma/client';
import { AuditService } from './audit.service';
import { AUDIT_META_KEY, type AuditRouteMeta } from './audit.constants';
import type { AuthUser } from '../auth/auth.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly audit: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const meta = this.reflector.getAllAndOverride<AuditRouteMeta | undefined>(
      AUDIT_META_KEY,
      [context.getHandler(), context.getClass()],
    );

    const http = context.switchToHttp();
    const req = http.getRequest<{
      user?: AuthUser;
      ip?: string;
      headers: { 'user-agent'?: string };
      body?: unknown;
    }>();

    if (!meta) {
      return next.handle();
    }

    const userId = req.user?.userId ?? null;
    const ip = req.ip;
    const userAgent = req.headers['user-agent'];

    return next.handle().pipe(
      tap((result) => {
        void (async () => {
          try {
            if (meta.action === AuditAction.LOGIN) return;
            await this.audit.log({
              action: meta.action,
              entityType: meta.entityType,
              entityId: extractEntityId(result),
              userId,
              afterData: sanitizeResult(result),
              ipAddress: ip,
              userAgent,
            });
          } catch {
            /* non-blocking */
          }
        })();
      }),
    );
  }
}

function extractEntityId(result: unknown): string | undefined {
  if (result && typeof result === 'object' && 'id' in result) {
    const id = (result as { id: unknown }).id;
    if (typeof id === 'string') return id;
  }
  return undefined;
}

function sanitizeResult(result: unknown): unknown {
  if (result === null || result === undefined) return result;
  if (typeof result === 'object' && 'accessToken' in (result as object)) {
    const { accessToken: _omit, ...rest } = result as Record<string, unknown>;
    return rest;
  }
  return result;
}
