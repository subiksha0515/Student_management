import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { ManageParticipantsSection } from '@/src/components/participants/ManageParticipantsSection';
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
import { studentService } from '@/src/services/portalDataService';
import {
  projectService,
  type SaveProjectPayload,
} from '@/src/services/projectService';
import type {
  ProjectAssignment,
  ProjectAssignmentMode,
} from '@/src/types';
import { cn } from '@/src/utils/cn';

interface ProjectFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProject: ProjectAssignment | null;
  onSaved: (project: ProjectAssignment) => void;
}

export function ProjectFormModal({
  open,
  onOpenChange,
  editingProject,
  onSaved,
}: ProjectFormModalProps) {
  const students = useMemo(() => studentService.getStudents(), []);
  const teams = useMemo(() => projectService.getTeams(), []);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState<string[]>(['']);
  const [deadline, setDeadline] = useState('2027-01-15T23:59');
  const [admissionDeadline, setAdmissionDeadline] = useState('2027-01-10T23:59');
  const [maxMarks, setMaxMarks] = useState(100);
  const [assignmentMode, setAssignmentMode] =
    useState<ProjectAssignmentMode>('students');
  const [assignedStudentIds, setAssignedStudentIds] = useState<string[]>([]);
  const [assignedTeamIds, setAssignedTeamIds] = useState<string[]>([]);
  const [allowAllStudents, setAllowAllStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingProject) {
      setTitle(editingProject.title);
      setSubject(editingProject.subject);
      setDescription(editingProject.description);
      setRequirements(
        editingProject.requirements.length > 0 ? editingProject.requirements : ['']
      );
      setDeadline(editingProject.deadline);
      setMaxMarks(editingProject.maxMarks);
      setAssignmentMode(editingProject.assignmentMode);
      setAssignedStudentIds(editingProject.assignedStudentIds);
      setAssignedTeamIds(editingProject.assignedTeamIds);
      setAllowAllStudents(false);
      participantAuthService
        .getAssessmentParticipants(editingProject.id)
        .then((payload) => {
          setAllowAllStudents(payload.assessment.allowAllStudents);
          if (payload.assessment.admissionDeadline) {
            setAdmissionDeadline(payload.assessment.admissionDeadline.slice(0, 16));
          }
          if (payload.participants.length > 0) {
            setAssignedStudentIds(payload.participants.map((p) => p.studentId));
          }
        })
        .catch(() => undefined);
    } else {
      setTitle('');
      setSubject('');
      setDescription('');
      setRequirements([
        'Submit complete source code via GitHub URL or ZIP archive.',
        'Include architecture or design documentation (PDF or DOCX).',
      ]);
      setDeadline('2027-01-15T23:59');
      setAdmissionDeadline('2027-01-10T23:59');
      setMaxMarks(100);
      setAssignmentMode('students');
      setAssignedStudentIds([]);
      setAssignedTeamIds([]);
      setAllowAllStudents(false);
    }
  }, [open, editingProject]);

  const expandedTeamMemberIds = useMemo(() => {
    const ids = new Set<string>();
    teams
      .filter((t) => assignedTeamIds.includes(t.id))
      .forEach((t) => t.memberIds.forEach((id) => ids.add(id)));
    return Array.from(ids);
  }, [teams, assignedTeamIds]);

  const updateRequirement = (idx: number, value: string) => {
    setRequirements((prev) => prev.map((item, i) => (i === idx ? value : item)));
  };

  const removeRequirement = (idx: number) => {
    setRequirements((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
    );
  };

  const toggleTeam = (id: string) => {
    setAssignedTeamIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setErrors((prev) => ({ ...prev, assignment: '' }));
  };

  const handleSave = async (publish: boolean) => {
    const cleanRequirements = requirements
      .map((r) => r.trim())
      .filter((r) => r.length > 0);
    const nextErrors: Record<string, string> = {};

    if (!title.trim()) nextErrors.title = 'Project title is required.';
    if (!subject.trim()) nextErrors.subject = 'Subject or course is required.';
    if (!description.trim()) nextErrors.description = 'Project description is required.';
    if (cleanRequirements.length === 0) {
      nextErrors.requirements = 'Add at least one project requirement.';
    }
    if (!deadline) nextErrors.deadline = 'Deadline is required.';
    if (maxMarks <= 0) nextErrors.maxMarks = 'Maximum marks must be positive.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please review the highlighted project fields.');
      return;
    }

    setSaving(true);
    try {
      const payload: SaveProjectPayload = {
        title: title.trim(),
        subject: subject.trim(),
        description: description.trim(),
        requirements: cleanRequirements,
        deadline,
        maxMarks: Number(maxMarks) || 100,
        assignmentMode,
        assignedStudentIds: assignmentMode === 'students' ? assignedStudentIds : [],
        assignedTeamIds: assignmentMode === 'teams' ? assignedTeamIds : [],
      };

      const saved = projectService.saveProject(payload, editingProject?.id);

      await participantAuthService.upsertAssessmentWithParticipants(saved.id, {
        code: saved.code,
        title: saved.title,
        subject: saved.subject,
        instructions: description.trim(),
        assessmentType: 'Project',
        status: publish ? 'Published' : 'Draft',
        startDate: editingProject?.createdAt ?? new Date().toISOString(),
        endDate: deadline,
        admissionDeadline: admissionDeadline.trim() || null,
        durationMinutes: 0,
        allowAllStudents: false,
      });

      onSaved(saved);
      onOpenChange(false);
      toast.success(
        publish
          ? 'Project published — admit students in Student Admission'
          : 'Project saved as draft',
        {
          description: publish
            ? `${saved.code} is now visible to all students. Open the Student Admission view to grant access.`
            : `${saved.code} · ${saved.title}`,
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingProject ? 'Edit Project Assignment' : 'Create Project Assignment'}
          </DialogTitle>
          <DialogDescription>
            Define the brief, deliverables checklist, deadline, maximum marks, and assign to individual students or teams.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2 text-sm">
          {/* Title & Subject */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-8 space-y-1.5">
              <Label htmlFor="prj-title">Project title *</Label>
              <Input
                id="prj-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrors((prev) => ({ ...prev, title: '' }));
                }}
                placeholder="e.g. Real-Time Telemetry Dashboard"
              />
              {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
            </div>

            <div className="sm:col-span-4 space-y-1.5">
              <Label htmlFor="prj-subject">Course / Subject *</Label>
              <Input
                id="prj-subject"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setErrors((prev) => ({ ...prev, subject: '' }));
                }}
                placeholder="e.g. System Design"
              />
              {errors.subject && (
                <p className="text-xs text-destructive">{errors.subject}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="prj-description">Project description *</Label>
            <Textarea
              id="prj-description"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((prev) => ({ ...prev, description: '' }));
              }}
              rows={3}
              placeholder="Outline project goals, scope, and evaluation criteria…"
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description}</p>
            )}
          </div>

          {/* Requirements builder */}
          <div className="space-y-2 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <Label>Requirements *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setRequirements((prev) => [...prev, ''])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add requirement
              </Button>
            </div>
            {errors.requirements && (
              <p className="text-xs text-destructive">{errors.requirements}</p>
            )}
            <div className="space-y-2">
              {requirements.map((req, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground w-5 shrink-0 text-right">
                    {idx + 1}.
                  </span>
                  <Input
                    value={req}
                    onChange={(e) => {
                      updateRequirement(idx, e.target.value);
                      setErrors((prev) => ({ ...prev, requirements: '' }));
                    }}
                    placeholder="Enter a deliverable or grading requirement…"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={requirements.length === 1}
                    aria-label={`Remove requirement ${idx + 1}`}
                    onClick={() => removeRequirement(idx)}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Deadline, Admission Closing & Max Marks */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-border pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="prj-deadline">Submission deadline *</Label>
              <Input
                id="prj-deadline"
                type="datetime-local"
                value={deadline}
                onChange={(e) => {
                  setDeadline(e.target.value);
                  setErrors((prev) => ({ ...prev, deadline: '' }));
                }}
              />
              {errors.deadline && (
                <p className="text-xs text-destructive">{errors.deadline}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prj-admission-deadline">Admission deadline</Label>
              <Input
                id="prj-admission-deadline"
                type="datetime-local"
                value={admissionDeadline}
                onChange={(e) => setAdmissionDeadline(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prj-max-marks">Maximum marks *</Label>
              <Input
                id="prj-max-marks"
                type="number"
                min={1}
                className="font-mono tabular-nums"
                value={maxMarks}
                onChange={(e) => {
                  setMaxMarks(Number(e.target.value));
                  setErrors((prev) => ({ ...prev, maxMarks: '' }));
                }}
              />
              {errors.maxMarks && (
                <p className="text-xs text-destructive">{errors.maxMarks}</p>
              )}
            </div>
          </div>

          {/* Assign to Students or Teams */}
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Assign Project To *
              </Label>

              <div className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 p-0.5">
                <button
                  type="button"
                  onClick={() => setAssignmentMode('teams')}
                  aria-pressed={assignmentMode === 'teams'}
                  className={cn(
                    'rounded px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    assignmentMode === 'teams'
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Teams
                </button>
                <button
                  type="button"
                  onClick={() => setAssignmentMode('students')}
                  aria-pressed={assignmentMode === 'students'}
                  className={cn(
                    'rounded px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    assignmentMode === 'students'
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Students
                </button>
              </div>
            </div>

            {errors.assignment && (
              <p className="text-xs text-destructive">{errors.assignment}</p>
            )}

            {assignmentMode === 'teams' ? (
              <div className="space-y-3">
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3">
                  <input
                    type="checkbox"
                    checked={allowAllStudents}
                    onChange={(e) => setAllowAllStudents(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-[#0F2544]"
                  />
                  <div>
                    <span className="block text-xs font-medium text-foreground">
                      Assign to All Registered Students
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      Allow every registered student to access this project regardless of team selection.
                    </span>
                  </div>
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {teams.map((team) => {
                    const selected = assignedTeamIds.includes(team.id);
                    const memberNames = projectService.getTeamMemberNames(team);
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => toggleTeam(team.id)}
                        className={cn(
                          'flex items-start gap-2.5 rounded-md border p-3 text-left transition-colors cursor-pointer',
                          selected
                            ? 'border-[#0F2544] bg-[#EFF4FF] dark:bg-primary/15'
                            : 'border-border bg-card hover:bg-muted/40'
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                            selected
                              ? 'border-[#0F2544] bg-[#0F2544] text-white'
                              : 'border-slate-300 bg-white'
                          )}
                        >
                          {selected && <Check className="h-3 w-3 stroke-[2.5]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground">
                            {team.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground leading-snug">
                            {memberNames.join(', ')}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {expandedTeamMemberIds.length} unique student(s) will be authorized via selected teams.
                </p>
              </div>
            ) : (
              <ManageParticipantsSection
                compact
                studentsOverride={students}
                selectedStudentIds={assignedStudentIds}
                onChangeSelected={(ids) => {
                  setAssignedStudentIds(ids);
                  setErrors((prev) => ({ ...prev, assignment: '' }));
                }}
                allowAllStudents={allowAllStudents}
                onChangeAllowAll={(val) => {
                  setAllowAllStudents(val);
                  setErrors((prev) => ({ ...prev, assignment: '' }));
                }}
                error={errors.assignment}
              />
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => handleSave(false)}
          >
            Save as Draft
          </Button>
          <Button
            disabled={saving}
            onClick={() => handleSave(true)}
            className="bg-[#0F2544] text-white hover:bg-[#173663]"
          >
            Publish Assessment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
