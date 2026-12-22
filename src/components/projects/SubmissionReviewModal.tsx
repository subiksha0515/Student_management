import { useEffect, useState } from 'react';
import {
  ExternalLink,
  FileArchive,
  FileText,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Textarea } from '@/src/components/ui/textarea';
import {
  formatFileSize,
  isValidHttpUrl,
  projectService,
} from '@/src/services/projectService';
import {
  ProjectStatus,
  type ProjectAssignment,
  type ProjectSubmission,
} from '@/src/types';
import { formatDateTime } from '@/src/utils/format';
import { ProjectStatusLabel } from './ProjectStatusLabel';

interface SubmissionReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectAssignment | null;
  submission: ProjectSubmission | null;
  onReviewed: (updated: ProjectSubmission) => void;
}

const REVIEW_STATUS_OPTIONS: ProjectStatus[] = [
  ProjectStatus.UNDER_REVIEW,
  ProjectStatus.EVALUATED,
  ProjectStatus.RESUBMISSION_REQUIRED,
  ProjectStatus.SUBMITTED,
];

export function SubmissionReviewModal({
  open,
  onOpenChange,
  project,
  submission,
  onReviewed,
}: SubmissionReviewModalProps) {
  const [status, setStatus] = useState<ProjectStatus>(ProjectStatus.UNDER_REVIEW);
  const [marks, setMarks] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!open || !submission) return;
    setError('');
    setStatus(
      submission.status === ProjectStatus.SUBMITTED
        ? ProjectStatus.UNDER_REVIEW
        : submission.status
    );
    setMarks(
      submission.marksAwarded !== null ? String(submission.marksAwarded) : ''
    );
    setFeedback(submission.feedback ?? '');
  }, [open, submission]);

  const handleSave = () => {
    if (!project || !submission) return;

    let parsedMarks: number | null = null;
    if (marks.trim() !== '') {
      const numeric = Number(marks);
      if (Number.isNaN(numeric) || numeric < 0 || numeric > project.maxMarks) {
        setError(`Awarded marks must be between 0 and ${project.maxMarks}.`);
        return;
      }
      parsedMarks = numeric;
    }

    if (status === ProjectStatus.EVALUATED && parsedMarks === null) {
      setError('Enter marks before marking the submission as Evaluated.');
      return;
    }

    if (status === ProjectStatus.RESUBMISSION_REQUIRED && !feedback.trim()) {
      setError('Provide feedback explaining what needs to be resubmitted.');
      return;
    }

    const updated = projectService.reviewSubmission({
      submissionId: submission.id,
      status,
      marksAwarded: parsedMarks,
      feedback,
    });

    if (updated) {
      onReviewed(updated);
      onOpenChange(false);
      toast.success('Submission evaluation saved', {
        description: `${submission.assigneeName} · ${status}`,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        {project && submission && (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground mb-1">
                <span className="font-mono">{project.code}</span>
                <span aria-hidden="true">·</span>
                <span>{submission.assigneeType === 'team' ? 'Team' : 'Individual'}</span>
                <span aria-hidden="true">·</span>
                <ProjectStatusLabel status={submission.status} />
              </div>
              <DialogTitle>Review Submission — {submission.assigneeName}</DialogTitle>
              <DialogDescription>{project.title}</DialogDescription>
            </DialogHeader>

            <div className="space-y-5 py-2 text-sm">
              {/* Student submitted summary & artifacts */}
              <div className="space-y-3 rounded-md border border-border bg-muted/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    {submission.submittedAt
                      ? `Submitted ${formatDateTime(submission.submittedAt)}`
                      : `Draft updated ${formatDateTime(submission.updatedAt)}`}
                  </span>
                  <span className="font-mono tabular-nums">
                    Max {project.maxMarks} marks
                  </span>
                </div>

                <div>
                  <div className="text-xs font-semibold text-foreground mb-1">
                    Project Description
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {submission.projectSummary || 'No summary description provided.'}
                  </p>
                </div>

                {/* GitHub URL */}
                <div>
                  <div className="text-xs font-semibold text-foreground mb-1">
                    GitHub Repository
                  </div>
                  {isValidHttpUrl(submission.repositoryUrl) ? (
                    <a
                      href={submission.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-[#1D4ED8] hover:underline break-all"
                    >
                      {submission.repositoryUrl}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">No repository URL submitted.</span>
                  )}
                </div>

                {/* Uploaded files */}
                <div>
                  <div className="text-xs font-semibold text-foreground mb-1.5">
                    Attached Files ({submission.files.length})
                  </div>
                  {submission.files.length === 0 ? (
                    <span className="text-xs text-muted-foreground">No files uploaded.</span>
                  ) : (
                    <div className="space-y-1.5">
                      {submission.files.map((file) => {
                        const isArchive = file.name.toLowerCase().endsWith('.zip');
                        return (
                          <div
                            key={file.id}
                            className="flex items-center justify-between gap-3 rounded border border-border bg-card px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {isArchive ? (
                                <FileArchive className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
                              ) : (
                                <FileText className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
                              )}
                              <span className="font-medium text-foreground truncate">
                                {file.name}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-muted-foreground tabular-nums shrink-0">
                              {formatFileSize(file.sizeBytes)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Project Requirements reference */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-foreground">
                  Assignment Requirements
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
                  {project.requirements.map((req, idx) => (
                    <li key={idx}>{req}</li>
                  ))}
                </ul>
              </div>

              {/* Evaluation Form */}
              <div className="border-t border-border pt-4 space-y-4">
                <h3 className="text-sm font-semibold text-foreground">
                  Evaluation & Feedback
                </h3>

                {error && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="rev-status">Submission status</Label>
                    <Select
                      value={status}
                      onValueChange={(v) => {
                        setStatus(v as ProjectStatus);
                        setError('');
                      }}
                    >
                      <SelectTrigger id="rev-status">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        {REVIEW_STATUS_OPTIONS.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="rev-marks">
                      Award marks (out of {project.maxMarks})
                    </Label>
                    <Input
                      id="rev-marks"
                      type="number"
                      min={0}
                      max={project.maxMarks}
                      step={0.5}
                      className="font-mono tabular-nums"
                      value={marks}
                      onChange={(e) => {
                        setMarks(e.target.value);
                        setError('');
                      }}
                      placeholder={`0 – ${project.maxMarks}`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rev-feedback">Instructor feedback</Label>
                  <Textarea
                    id="rev-feedback"
                    value={feedback}
                    onChange={(e) => {
                      setFeedback(e.target.value);
                      setError('');
                    }}
                    rows={4}
                    placeholder="Share strengths, rubric notes, or required revisions…"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                className="bg-[#0F2544] text-white hover:bg-[#173663]"
              >
                <Save className="h-4 w-4" />
                Save Evaluation
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
