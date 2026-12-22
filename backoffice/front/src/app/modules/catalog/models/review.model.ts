import type { Signature } from '../../../shared/models/signature.model';
import type { ReviewTarget } from '../enums/review-target.enum';

export interface Review {
  readonly _id: string;
  readonly type: ReviewTarget;
  readonly targetId: string;
  readonly label: string;
  readonly status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  readonly submittedBy: Signature;
  readonly submittedAt: string;
  readonly message: string | null;
  readonly assignedTo: Signature;
  readonly decidedBy: Signature | null;
  readonly decidedAt: string | null;
  readonly comment: string | null;
}
