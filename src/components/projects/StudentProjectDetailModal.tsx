import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileArchive,
  FileText,
  Save,
  Send,
  Trash2,
  UploadCloud,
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
import { Textarea } from '@/src/components/ui/textarea';
import { participantAuthService } from '@/src/services/participantAuthService';
import {
  formatFileSize,
  isValidHttpUrl,
  projectService,
  type StudentProjectEntry,
} from '@/src/services/projectService';
import { ProjectStatus, type ProjectUploadedFile } from '@/src/types';
import { cn } from '@/src/utils/cn';
import { formatDateTime } from '@/src/utils/format';
import { ProjectStatusLabel } from './ProjectStatusLabel';

interface StudentProjectDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: StudentProjectEntry | null;
  studentId: string;
  onUpdated: () => void;
}

const ALLOWED_EXTENSIONS = ['.zip', '.pdf', '.doc', '.docx', '.txt', '.md'];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

const STATUS_SEQUENCE: ProjectStatus[] = [
  ProjectStatus.NOT_STARTED,
  ProjectStatus.IN_PROGRESS,
  ProjectStatus.SUBMITTED,
  ProjectStatus.UNDER_REVIEW,
  ProjectStatus.EVALUATED,
];

export function StudentProjectDetailModal({
  open,
  onOpenChange,
  entry,
  studentId,
  onUpdated,
}: StudentProjectDetailModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [projectSummary, setProjectSummary] = useState('');
  const [files, setFiles] = useState<ProjectUploadedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !entry) return;
    setError('');
    setRepositoryUrl(entry.submission?.repositoryUrl ?? '');
    setProjectSummary(entry.submission?.projectSummary ?? '');
    setFiles(entry.submission?.files ?? []);
  }, [open, entry]);

  const handleFilesSelected = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const accepted: ProjectUploadedFile[] = [];
    const rejected: string[] = [];

    Array.from(list).forEach((file) => {
      const lower = file.name.toLowerCase();
      const validExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (!validExt) {
        rejected.push(`${file.name} (unsupported type)`);
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        rejected.push(`${file.name} (exceeds 25 MB)`);
        return;
      }
      accepted.push({
        id: `pf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type || 'application/octet-stream',
        uploadedAt: new Date().toISOString(),
      });
    });

    if (accepted.length > 0) {
      setFiles((prev) => [...prev, ...accepted]);
      setError('');
      toast.success(
        `${accepted.length} ${accepted.length === 1 ? 'file' : 'files'} attached`
      );
    }
    if (rejected.length > 0) {
      setError(`Could not attach: ${rejected.join(', ')}`);
    }
  };

  const handlePersist = (submitNow: boolean) => {
    if (!entry) return;

    if (repositoryUrl.trim() && !isValidHttpUrl(repositoryUrl)) {
      setError('Enter a valid GitHub or web URL starting with https:// or http://.');
      return;
    }

    if (submitNow) {
      if (!repositoryUrl.trim() && files.length === 0) {
        setError('Attach at least one file (ZIP, PDF, or document) or provide a GitHub repository URL before submitting.');
        return;
      }
      if (!projectSummary.trim()) {
        setError('Add a short project description summarizing your submission.');
        return;
      }
    }

    projectService.saveStudentSubmission({
      projectId: entry.project.id,
      assigneeType: entry.assigneeType,
      assigneeId: entry.assigneeId,
      assigneeName: entry.assigneeName,
      studentId,
      repositoryUrl,
      projectSummary,
      files,
      submitNow,
    });

    if (submitNow) {
      void participantAuthService.submitStudentAssessment(
        entry.project.id,
        null,
        entry.project.maxMarks
      );
    }

    onUpdated();
    onOpenChange(false);
    toast.success(
      submitNow ? 'Project submitted for review' : 'Project progress saved',
      { description: entry.project.title }
    );
  };

  if (!entry) return null;

  const { project, submission, status } = entry;
  const isLockedEvaluated = status === ProjectStatus.EVALUATED;
  const activeStepIdx = STATUS_SEQUENCE.indexOf(status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground mb-1">
            <span className="font-mono">{project.code}</span>
            <span aria-hidden="true">·</span>
            <span>{project.subject}</span>
            <span aria-hidden="true">·</span>
            <span>
              {entry.assigneeType === 'team' ? `Team: ${entry.assigneeName}` : 'Individual'}
            </span>
          </div>
          <DialogTitle className="text-xl">{project.title}</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-0.5">
            <span>Due {formatDateTime(project.deadline)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{project.maxMarks} max marks</span>
            <span aria-hidden="true">·</span>
            <ProjectStatusLabel status={status} />
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2 text-sm">
          {/* Status tracker bar */}
          <div className="rounded-md border border-border bg-muted/20 p-3.5 space-y-2.5">
            {status === ProjectStatus.RESUBMISSION_REQUIRED ? (
              <div className="flex items-start gap-2.5 text-xs text-red-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
                <div>
                  <div className="font-semibold">Resubmission Required</div>
                  <p className="mt-0.5 text-red-700">
                    Review your instructor&apos;s feedback below, attach updated deliverables, and submit again.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-1 overflow-x-auto pb-0.5">
                {STATUS_SEQUENCE.map((step, idx) => {
                  const completed = activeStepIdx >= idx;
                  const current = activeStepIdx === idx;
                  return (
                    <div key={step} className="flex items-center gap-1 shrink-0">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap',
                          current
                            ? 'bg-[#0F2544] text-white'
                            : completed
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'text-muted-foreground'
                        )}
                      >
                        {completed && !current && (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        )}
                        {step}
                      </span>
                      {idx < STATUS_SEQUENCE.length - 1 && (
                        <span className="h-px w-3 bg-border shrink-0" aria-hidden="true" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Feedback & Marks if present */}
          {(submission?.feedback || (submission?.marksAwarded !== null && submission?.marksAwarded !== undefined)) && (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-foreground">
                  Instructor Feedback & Marks
                </h3>
                {submission.marksAwarded !== null && (
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#0F2544]">
                    {submission.marksAwarded} / {project.maxMarks} marks
                  </span>
                )}
              </div>
              {submission.feedback && (
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {submission.feedback}
                </p>
              )}
              {submission.reviewedAt && (
                <div className="text-[11px] text-muted-foreground">
                  Reviewed {formatDateTime(submission.reviewedAt)}
                </div>
              )}
            </div>
          )}

          {/* Description & Requirements */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-1">
                Project Overview
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {project.description}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-1.5">
                Requirements
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-muted-foreground">
                {project.requirements.map((req, idx) => (
                  <li key={idx}>{req}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Submission Form */}
          <div className="border-t border-border pt-4 space-y-4">
            <h3 className="text-sm font-semibold text-foreground">
              {isLockedEvaluated ? 'Final Submitted Deliverables' : 'Submit Your Work'}
            </h3>

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </div>
            )}

            {/* GitHub Repo URL */}
            <div className="space-y-1.5">
              <Label htmlFor="stu-repo-url">GitHub repository URL</Label>
              {isLockedEvaluated ? (
                submission?.repositoryUrl && isValidHttpUrl(submission.repositoryUrl) ? (
                  <a
                    href={submission.repositoryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[#1D4ED8] hover:underline break-all"
                  >
                    {submission.repositoryUrl}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  <p className="text-xs text-muted-foreground">No URL provided.</p>
                )
              ) : (
                <Input
                  id="stu-repo-url"
                  type="url"
                  value={repositoryUrl}
                  onChange={(e) => {
                    setRepositoryUrl(e.target.value);
                    setError('');
                  }}
                  placeholder="https://github.com/username/project-repository"
                  className="font-mono text-xs"
                />
              )}
            </div>

            {/* Project description / summary */}
            <div className="space-y-1.5">
              <Label htmlFor="stu-project-summary">Project description & notes</Label>
              {isLockedEvaluated ? (
                <p className="rounded-md border border-border bg-muted/30 p-3 text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {submission?.projectSummary || 'No notes provided.'}
                </p>
              ) : (
                <Textarea
                  id="stu-project-summary"
                  value={projectSummary}
                  onChange={(e) => {
                    setProjectSummary(e.target.value);
                    setError('');
                  }}
                  rows={3}
                  placeholder="Summarize your architecture, completed deliverables, and testing steps…"
                />
              )}
            </div>

            {/* File upload (ZIP, PDF, DOC/DOCX) */}
            <div className="space-y-2">
              <Label>Uploaded files (ZIP, PDF, DOC/DOCX, TXT, MD)</Label>

              {!isLockedEvaluated && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    handleFilesSelected(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={cn(
                    'flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-6 text-center transition-colors cursor-pointer',
                    dragActive
                      ? 'border-[#1D4ED8] bg-[#EFF4FF]'
                      : 'border-border bg-muted/20 hover:bg-muted/40'
                  )}
                >
                  <UploadCloud className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
                  <div className="text-xs font-medium text-foreground">
                    Click to browse or drag and drop files here
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Supports .zip, .pdf, .doc, .docx, .txt, .md (up to 25 MB each · stored as metadata in this demo)
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".zip,.pdf,.doc,.docx,.txt,.md"
                    className="hidden"
                    onChange={(e) => {
                      handleFilesSelected(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>
              )}

              {files.length > 0 && (
                <div className="space-y-1.5">
                  {files.map((file) => {
                    const isArchive = file.name.toLowerCase().endsWith('.zip');
                    return (
                      <div
                        key={file.id}
                        className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2 text-xs"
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
                          <span className="font-mono text-[11px] text-muted-foreground tabular-nums shrink-0">
                            {formatFileSize(file.sizeBytes)}
                          </span>
                        </div>
                        {!isLockedEvaluated && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Remove ${file.name}`}
                            className="text-muted-foreground hover:text-destructive shrink-0"
                            onClick={() =>
                              setFiles((prev) => prev.filter((item) => item.id !== file.id))
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {!isLockedEvaluated && (
            <>
              <Button variant="outline" onClick={() => handlePersist(false)}>
                <Save className="h-4 w-4" />
                Save Draft
              </Button>
              <Button
                onClick={() => handlePersist(true)}
                className="bg-[#0F2544] text-white hover:bg-[#173663]"
              >
                <Send className="h-4 w-4" />
                {status === ProjectStatus.RESUBMISSION_REQUIRED
                  ? 'Resubmit Project'
                  : 'Submit Project'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
