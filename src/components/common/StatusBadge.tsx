import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  Loader2,
  Lock,
  MinusCircle,
  UserCheck,
  UserX,
} from 'lucide-react';
import { Badge } from '@/src/components/ui/badge';
import { AccountStatus, AssessmentStatus, SubmissionStatus } from '@/src/types';

type SupportedStatus =
  | AssessmentStatus
  | SubmissionStatus
  | AccountStatus
  | 'Draft'
  | 'Published'
  | 'Scheduled'
  | 'Closed'
  | 'Honors'
  | 'Good Standing'
  | 'Academic Review';

export function StatusBadge({ status }: { status: SupportedStatus }) {
  switch (status) {
    case AccountStatus.ACTIVE:
      return (
        <Badge variant="success">
          <UserCheck className="h-3 w-3" aria-hidden="true" />
          Active
        </Badge>
      );
    case AccountStatus.INACTIVE:
      return (
        <Badge variant="destructive">
          <UserX className="h-3 w-3" aria-hidden="true" />
          Inactive
        </Badge>
      );
    case AssessmentStatus.PUBLISHED:
    case SubmissionStatus.GRADED:
    case 'Honors':
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          {status}
        </Badge>
      );
    case 'Good Standing':
      return (
        <Badge variant="info">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          {status}
        </Badge>
      );
    case AssessmentStatus.SCHEDULED:
    case SubmissionStatus.IN_PROGRESS:
      return (
        <Badge variant="info">
          <Loader2 className="h-3 w-3" aria-hidden="true" />
          {status}
        </Badge>
      );
    case SubmissionStatus.PENDING:
    case AssessmentStatus.DRAFT:
      return (
        <Badge variant="warning">
          {status === AssessmentStatus.DRAFT ? (
            <FileEdit className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Clock className="h-3 w-3" aria-hidden="true" />
          )}
          {status}
        </Badge>
      );
    case SubmissionStatus.LATE:
    case 'Academic Review':
      return (
        <Badge variant="destructive">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          {status}
        </Badge>
      );
    case AssessmentStatus.CLOSED:
      return (
        <Badge variant="secondary">
          <Lock className="h-3 w-3" aria-hidden="true" />
          {status}
        </Badge>
      );
    case SubmissionStatus.NOT_SUBMITTED:
    default:
      return (
        <Badge variant="outline">
          <MinusCircle className="h-3 w-3" aria-hidden="true" />
          {status}
        </Badge>
      );
  }
}
