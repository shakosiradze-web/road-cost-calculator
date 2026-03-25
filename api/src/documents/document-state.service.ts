import { BadRequestException, Injectable } from '@nestjs/common';
import { DocumentState } from '@prisma/client';

const ALLOWED: Record<DocumentState, DocumentState[]> = {
  [DocumentState.DRAFT]: [DocumentState.CONFIRMED, DocumentState.CANCELLED],
  [DocumentState.CONFIRMED]: [DocumentState.POSTED, DocumentState.CANCELLED],
  [DocumentState.POSTED]: [DocumentState.REVERSED],
  [DocumentState.REVERSED]: [],
  [DocumentState.CANCELLED]: [],
};

@Injectable()
export class DocumentStateService {
  canTransition(from: DocumentState, to: DocumentState): boolean {
    return ALLOWED[from]?.includes(to) ?? false;
  }

  /**
   * Enforces Phase 1 rules: reversal requires non-empty reason; terminal states cannot move.
   */
  assertTransition(from: DocumentState, to: DocumentState, reason?: string | null): void {
    if (from === to) return;
    if (!this.canTransition(from, to)) {
      throw new BadRequestException(`Invalid document transition: ${from} -> ${to}`);
    }
    if (to === DocumentState.REVERSED) {
      const r = reason?.trim();
      if (!r) {
        throw new BadRequestException('Reversal requires a reason');
      }
    }
  }
}
