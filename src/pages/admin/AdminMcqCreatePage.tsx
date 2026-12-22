import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Database,
  Eye,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { SearchInput } from '@/src/components/common/SearchInput';
import { UserAvatar } from '@/src/components/common/UserAvatar';
import { McqWizardStepper, type WizardStep } from '@/src/components/mcq/McqWizardStepper';
import { QuestionEditorModal } from '@/src/components/mcq/QuestionEditorModal';
import { QuestionPreviewModal } from '@/src/components/mcq/QuestionPreviewModal';
import { ManageParticipantsSection } from '@/src/components/participants/ManageParticipantsSection';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Checkbox } from '@/src/components/ui/checkbox';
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
  STUDENT_BATCHES,
  STUDENT_DEPARTMENTS,
  STUDENT_SECTIONS,
} from '@/src/data/mockUsers';
import { mcqService } from '@/src/services/mcqService';
import { participantAuthService } from '@/src/services/participantAuthService';
import { studentService } from '@/src/services/portalDataService';
import {
  AssessmentStatus,
  DifficultyLevel,
  QuestionType,
  type McqQuestion,
} from '@/src/types';
import { formatDateTime } from '@/src/utils/format';

const WIZARD_STEPS: WizardStep[] = [
  { number: 1, title: 'Assessment Details', subtitle: 'Metadata & schedule' },
  { number: 2, title: 'Question Creation', subtitle: 'Items & marking' },
  { number: 3, title: 'Student Assignment', subtitle: 'Groups & individuals' },
  { number: 4, title: 'Review & Publish', subtitle: 'Summary & launch' },
];

export function AdminMcqCreatePage() {
  const navigate = useNavigate();
  const { assessmentId } = useParams<{ assessmentId?: string }>();
  const existing = assessmentId ? mcqService.getAssessmentById(assessmentId) : undefined;

  const categories = mcqService.getCategories();
  const bankQuestions = mcqService.getQuestions();
  const allStudents = studentService.getStudents();

  const [step, setStep] = useState(1);
  const [stepError, setStepError] = useState<string | null>(null);

  // Step 1: Details
  const [title, setTitle] = useState(existing?.title ?? '');
  const [subject, setSubject] = useState(existing?.subject ?? categories[0]?.name ?? 'Algorithms & Data Structures');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(existing?.difficulty ?? DifficultyLevel.MEDIUM);
  const [durationMinutes, setDurationMinutes] = useState<number>(existing?.durationMinutes ?? 45);
  const [totalMarks, setTotalMarks] = useState<number>(existing?.totalMarks ?? 20);
  const [startDate, setStartDate] = useState(existing?.startDate ?? '2026-12-27T10:00');
  const [endDate, setEndDate] = useState(existing?.endDate ?? '2026-12-27T12:00');
  const [admissionDeadline, setAdmissionDeadline] = useState('2026-12-27T09:30');

  // Step 2: Questions
  const [questions, setQuestions] = useState<McqQuestion[]>(existing?.questions ?? []);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<McqQuestion | null>(null);
  const [previewQuestion, setPreviewQuestion] = useState<McqQuestion | null>(null);
  const [bankPickerOpen, setBankPickerOpen] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [bankSelectedIds, setBankSelectedIds] = useState<string[]>([]);

  // Step 3: Assignment
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>(
    existing?.assignment.departments ?? []
  );
  const [selectedBatches, setSelectedBatches] = useState<string[]>(
    existing?.assignment.batches ?? []
  );
  const [selectedSections, setSelectedSections] = useState<string[]>(
    existing?.assignment.sections ?? []
  );
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(
    existing?.assignment.studentIds ?? []
  );
  const [allowAllStudents, setAllowAllStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!assessmentId) return;
    let active = true;
    participantAuthService
      .getAssessmentParticipants(assessmentId)
      .then((payload) => {
        if (!active) return;
        setAllowAllStudents(payload.assessment.allowAllStudents);
        setSelectedStudentIds(payload.participants.map((p) => p.studentId));
        if (payload.assessment.admissionDeadline) {
          setAdmissionDeadline(payload.assessment.admissionDeadline.slice(0, 16));
        }
      })
      .catch(() => {
        // Fallback to local mock IDs if assessment isn't synced yet
      });
    return () => {
      active = false;
    };
  }, [assessmentId]);

  const assignedMarksTotal = useMemo(
    () => questions.reduce((sum, q) => sum + Number(q.marks || 0), 0),
    [questions]
  );

  const negativeMarkedCount = useMemo(
    () => questions.filter((q) => q.negativeMarking).length,
    [questions]
  );

  const questionTypeBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(QuestionType).forEach((qt) => {
      counts[qt] = questions.filter((q) => q.type === qt).length;
    });
    return counts;
  }, [questions]);

  const matchedAssignedStudents = useMemo(() => {
    if (allowAllStudents) return allStudents;
    const set = new Set(selectedStudentIds);
    return allStudents.filter((stu) => set.has(stu.id));
  }, [allStudents, selectedStudentIds, allowAllStudents]);

  const filteredBankQuestions = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    if (!q) return bankQuestions;
    return bankQuestions.filter(
      (item) =>
        item.prompt.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
    );
  }, [bankQuestions, bankSearch]);

  const quickAddByGroup = (
    kind: 'department' | 'batch' | 'section',
    value: string
  ) => {
    const matchingIds = allStudents
      .filter((s) => {
        if (kind === 'department') return s.department === value;
        if (kind === 'batch') return s.batch === value;
        return s.section === value;
      })
      .map((s) => s.id);
    if (matchingIds.length === 0) return;
    setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...matchingIds])));
    if (kind === 'department' && !selectedDepartments.includes(value)) {
      setSelectedDepartments((prev) => [...prev, value]);
    }
    if (kind === 'batch' && !selectedBatches.includes(value)) {
      setSelectedBatches((prev) => [...prev, value]);
    }
    if (kind === 'section' && !selectedSections.includes(value)) {
      setSelectedSections((prev) => [...prev, value]);
    }
    setStepError(null);
    toast.success(`Added ${matchingIds.length} student(s) from ${value}`);
  };

  const validateAndNext = () => {
    setStepError(null);
    if (step === 1) {
      if (title.trim().length < 4) {
        setStepError('Enter an assessment title (at least 4 characters).');
        return;
      }
      if (!subject.trim()) {
        setStepError('Select a subject for this assessment.');
        return;
      }
      if (description.trim().length < 8) {
        setStepError('Add a short assessment description (at least 8 characters).');
        return;
      }
      if (!Number.isFinite(durationMinutes) || durationMinutes < 5) {
        setStepError('Duration must be at least 5 minutes.');
        return;
      }
      if (!Number.isFinite(totalMarks) || totalMarks < 1) {
        setStepError('Total marks must be at least 1.');
        return;
      }
      if (!startDate || !endDate || new Date(endDate).getTime() <= new Date(startDate).getTime()) {
        setStepError('End date must be after the start date.');
        return;
      }
    }

    if (step === 2) {
      if (questions.length === 0) {
        setStepError('Add at least one question before proceeding to student assignment.');
        return;
      }
    }

    setStep((prev) => Math.min(4, prev + 1));
  };

  const handleSaveQuestion = (
    payload: Omit<McqQuestion, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setQuestions((prev) =>
        prev.map((q) => (q.id === existingId ? { ...q, ...payload } : q))
      );
      toast.success('Question updated');
    } else {
      const created: McqQuestion = {
        ...payload,
        id: `q-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setQuestions((prev) => [...prev, created]);
      toast.success('Question added to assessment');
    }
    setStepError(null);
  };

  const handleImportFromBank = () => {
    const existingIds = new Set(questions.map((q) => q.id));
    const toAdd = bankQuestions
      .filter((q) => bankSelectedIds.includes(q.id) && !existingIds.has(q.id))
      .map((q) => ({ ...q }));
    if (toAdd.length > 0) {
      setQuestions((prev) => [...prev, ...toAdd]);
      toast.success(`Imported ${toAdd.length} question${toAdd.length === 1 ? '' : 's'} from bank`);
    }
    setBankSelectedIds([]);
    setBankPickerOpen(false);
    setStepError(null);
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    toast.info('Question removed from assessment');
  };

  const handlePersistAssessment = async (status: AssessmentStatus) => {
    setSaving(true);
    setStepError(null);
    try {
      const saved = mcqService.saveAssessment(
        {
          title: title.trim(),
          subject,
          description: description.trim(),
          difficulty,
          durationMinutes: Number(durationMinutes),
          totalMarks: Number(totalMarks),
          startDate,
          endDate,
          status,
          questions,
          assignment: {
            studentIds: selectedStudentIds,
            batches: selectedBatches,
            departments: selectedDepartments,
            sections: selectedSections,
          },
        },
        existing?.id
      );

      await participantAuthService.upsertAssessmentWithParticipants(saved.id, {
        code: saved.code,
        title: saved.title,
        subject: saved.subject,
        instructions: description.trim(),
        assessmentType: 'MCQ',
        status: status === AssessmentStatus.PUBLISHED ? 'Published' : 'Draft',
        startDate,
        endDate,
        admissionDeadline: admissionDeadline.trim() || null,
        durationMinutes: Number(durationMinutes),
        allowAllStudents: false,
      });

      toast.success(
        status === AssessmentStatus.PUBLISHED
          ? 'MCQ assessment published — admit students below'
          : 'Draft saved',
        {
          description:
            status === AssessmentStatus.PUBLISHED
              ? `${saved.code} is now visible to all students. Use Student Admission to grant access.`
              : `${saved.code} · ${saved.title}`,
        }
      );
      if (status === AssessmentStatus.PUBLISHED) {
        navigate(`/admin/assessments/MCQ/${saved.id}`);
      } else {
        navigate('/admin/mcq-assessments');
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to save assessment.';
      setStepError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin/mcq-assessments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-[#0F2544] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to MCQ Assessments
        </Link>
      </div>

      <PageHeader
        title={existing ? `Edit ${existing.code}` : 'Create MCQ Assessment'}
        description="Follow the four guided steps to configure details, author questions, assign students, and publish."
      />

      <McqWizardStepper
        steps={WIZARD_STEPS}
        currentStep={step}
        onStepClick={(next) => {
          setStepError(null);
          setStep(next);
        }}
      />

      {stepError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{stepError}</span>
        </div>
      )}

      {/* STEP 1: Assessment Details */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1 · Assessment details</CardTitle>
            <CardDescription>
              Set the title, subject, difficulty, timing rules, marks, and availability window.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mcq-title">Assessment title</Label>
                <Input
                  id="mcq-title"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setStepError(null);
                  }}
                  placeholder="e.g., Midterm Quiz: Trees, Graphs & Complexity"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mcq-subject">Subject</Label>
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger id="mcq-subject">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.name}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mcq-difficulty">Difficulty</Label>
                <Select
                  value={difficulty}
                  onValueChange={(v) => setDifficulty(v as DifficultyLevel)}
                >
                  <SelectTrigger id="mcq-difficulty">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(DifficultyLevel).map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mcq-desc">Description &amp; instructions</Label>
              <Textarea
                id="mcq-desc"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setStepError(null);
                }}
                placeholder="Summarize topics covered, permitted resources, and submission guidelines."
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="mcq-duration">Duration (minutes)</Label>
                <Input
                  id="mcq-duration"
                  type="number"
                  min={5}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mcq-marks">Total marks</Label>
                <Input
                  id="mcq-marks"
                  type="number"
                  min={1}
                  max={500}
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                  className="font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mcq-start">Start date &amp; time</Label>
                <Input
                  id="mcq-start"
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mcq-end">End date &amp; time</Label>
                <Input
                  id="mcq-end"
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
                <Label htmlFor="mcq-admission-deadline">
                  Admission closing deadline (optional)
                </Label>
                <Input
                  id="mcq-admission-deadline"
                  type="datetime-local"
                  value={admissionDeadline}
                  onChange={(e) => setAdmissionDeadline(e.target.value)}
                  className="tabular-nums"
                />
                <p className="text-[11px] text-muted-foreground">
                  After this time, new manual admissions require an authorized override with a reason.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 2: Question Creation */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-medium text-[#0F2544] tabular-nums">
                {questions.length} question{questions.length === 1 ? '' : 's'}
              </span>
              <span aria-hidden="true" className="text-muted-foreground">·</span>
              <span className="tabular-nums text-muted-foreground">
                Marks sum:{' '}
                <strong className="text-foreground font-mono">{assignedMarksTotal}</strong> /{' '}
                <span className="font-mono">{totalMarks}</span>
              </span>
              {assignedMarksTotal !== totalMarks && questions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setTotalMarks(assignedMarksTotal);
                    toast.info(`Updated target total marks to ${assignedMarksTotal}`);
                  }}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Sync target marks
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setBankSelectedIds([]);
                  setBankPickerOpen(true);
                }}
              >
                <Database className="h-4 w-4" aria-hidden="true" />
                Import from Question Bank
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setEditingQuestion(null);
                  setEditorOpen(true);
                }}
                className="bg-[#0F2544] text-white hover:bg-[#173663]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add question
              </Button>
            </div>
          </div>

          {questions.length === 0 ? (
            <Card className="p-10 text-center space-y-3 border-dashed">
              <h3 className="font-display text-base font-semibold text-foreground">
                No questions added yet
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Create single-choice, multiple-choice, true/false, or image-based questions—or import existing items from your Question Bank.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                <Button
                  variant="outline"
                  onClick={() => setBankPickerOpen(true)}
                >
                  Import from bank
                </Button>
                <Button
                  onClick={() => {
                    setEditingQuestion(null);
                    setEditorOpen(true);
                  }}
                  className="bg-[#0F2544] text-white hover:bg-[#173663]"
                >
                  <Plus className="h-4 w-4" />
                  Add first question
                </Button>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {questions.map((q, index) => (
                <Card key={q.id} className="p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-mono font-semibold text-[#0F2544]">
                          Q{String(index + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{q.type}</span>
                        <span aria-hidden="true">·</span>
                        <span>{q.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span>{q.category}</span>
                        <Badge variant="info" className="ml-1">
                          {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                        </Badge>
                        {q.negativeMarking && (
                          <Badge variant="warning">-{q.negativeMarksValue} negative</Badge>
                        )}
                      </div>

                      <p className="text-sm font-medium text-foreground leading-relaxed">
                        {q.prompt}
                      </p>

                      {q.imageUrl && (
                        <div className="inline-block overflow-hidden rounded-md border border-border bg-[#f8fafc] p-2">
                          <img
                            src={q.imageUrl}
                            alt={q.imageCaption ?? 'Question attachment'}
                            referrerPolicy="no-referrer"
                            className="h-24 w-auto object-contain"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 pt-1">
                        {q.options.map((opt, oIdx) => (
                          <div
                            key={opt.id}
                            className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                              opt.isCorrect
                                ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534] font-medium'
                                : 'border-border bg-muted/30 text-muted-foreground'
                            }`}
                          >
                            <span className="font-mono shrink-0">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            <span className="truncate">{opt.text}</span>
                            {opt.isCorrect && (
                              <CheckCircle2 className="h-3.5 w-3.5 ml-auto shrink-0" aria-hidden="true" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Move up"
                        disabled={index === 0}
                        onClick={() => moveQuestion(index, -1)}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Move down"
                        disabled={index === questions.length - 1}
                        onClick={() => moveQuestion(index, 1)}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Preview question"
                        onClick={() => setPreviewQuestion(q)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Edit question"
                        onClick={() => {
                          setEditingQuestion(q);
                          setEditorOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Delete question"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => handleDeleteQuestion(q.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STEP 3: Manual Student Admission Info */}
      {step === 3 && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="rounded-lg border border-sky-500/25 bg-sky-500/5 px-4 py-3 text-xs leading-relaxed text-foreground">
              <span className="font-semibold">Separate Publishing &amp; Admission:</span>{' '}
              Publishing makes this assessment visible to all registered students (schedule &amp;
              instructions only). After publishing, use the <span className="font-semibold">Student Admission</span>{' '}
              tab to manually admit, bulk-admit, or revoke students. You can continue without
              pre-selecting students here.
            </div>
            <ManageParticipantsSection
              selectedStudentIds={selectedStudentIds}
              onChangeSelected={(ids) => {
                setSelectedStudentIds(ids);
                setStepError(null);
              }}
              allowAllStudents={allowAllStudents}
              onChangeAllowAll={(val) => {
                setAllowAllStudents(val);
                setStepError(null);
              }}
              extraControls={
                <div className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-2.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Quick-add groups into the participant list
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STUDENT_DEPARTMENTS.map((dept) => (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => quickAddByGroup('department', dept)}
                        className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                      >
                        + {dept}
                      </button>
                    ))}
                    {STUDENT_BATCHES.map((batch) => (
                      <button
                        key={batch}
                        type="button"
                        onClick={() => quickAddByGroup('batch', batch)}
                        className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground transition-colors hover:bg-muted"
                      >
                        + Batch {batch}
                      </button>
                    ))}
                    {STUDENT_SECTIONS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => quickAddByGroup('section', sec)}
                        className="rounded-md border border-border bg-background px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-muted"
                      >
                        + Sec {sec}
                      </button>
                    ))}
                  </div>
                </div>
              }
            />
          </CardContent>
        </Card>
      )}

      {/* STEP 4: Review and Publish */}
      {step === 4 && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mb-1">
                  <span>{subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>{difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{durationMinutes} minutes</span>
                </div>
                <CardTitle className="text-xl text-[#0F2544]">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 border-t border-border pt-5 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-muted-foreground">Question count</div>
                  <div className="mt-1 font-display text-xl font-semibold tabular-nums text-[#0F2544]">
                    {questions.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Total marks</div>
                  <div className="mt-1 font-display text-xl font-semibold tabular-nums text-[#0F2544]">
                    {assignedMarksTotal}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Assigned students</div>
                  <div className="mt-1 font-display text-xl font-semibold tabular-nums text-[#0F2544]">
                    {matchedAssignedStudents.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Negative marking</div>
                  <div className="mt-1 font-display text-xl font-semibold tabular-nums text-[#0F2544]">
                    {negativeMarkedCount} Qs
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Question list summary</CardTitle>
                <CardDescription>Click preview on any item to verify student display</CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-border pt-0">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs text-muted-foreground">
                        <span className="font-mono font-semibold text-[#0F2544]">
                          Q{String(idx + 1).padStart(2, '0')}
                        </span>{' '}
                        · {q.type} · {q.marks} marks
                        {q.negativeMarking ? ` (-${q.negativeMarksValue})` : ''}
                      </div>
                      <div className="text-sm text-foreground">{q.prompt}</div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Preview question"
                      onClick={() => setPreviewQuestion(q)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="xl:col-span-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Schedule &amp; targeting</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="space-y-1.5">
                  <div className="text-xs text-muted-foreground">Start window</div>
                  <div className="font-mono text-xs text-foreground tabular-nums">
                    {formatDateTime(startDate)}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs text-muted-foreground">End window</div>
                  <div className="font-mono text-xs text-foreground tabular-nums">
                    {formatDateTime(endDate)}
                  </div>
                </div>
                <div className="border-t border-border pt-3 space-y-1.5">
                  <div className="text-xs text-muted-foreground">Question types</div>
                  {Object.entries(questionTypeBreakdown).map(([typeName, count]) => (
                    <div key={typeName} className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{typeName}</span>
                      <span className="font-mono tabular-nums text-foreground">{count}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border pt-3 space-y-1.5 text-xs">
                  <div className="text-muted-foreground">Assigned groups</div>
                  <div className="text-foreground leading-relaxed">
                    {[
                      ...selectedDepartments,
                      ...selectedBatches.map((b) => `Batch ${b}`),
                      ...selectedSections.map((s) => `Sec ${s}`),
                      selectedStudentIds.length > 0
                        ? `${selectedStudentIds.length} individual(s)`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'None selected'}
                  </div>
                </div>
              </CardContent>
            </Card>

            {assignedMarksTotal !== totalMarks && (
              <div className="rounded-md border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-xs text-[#92400e] leading-relaxed">
                Note: Target total marks ({totalMarks}) differs from the sum of question marks ({assignedMarksTotal}). You can publish anyway or adjust in Step 1.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wizard footer navigation */}
      <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          disabled={step === 1}
          onClick={() => {
            setStepError(null);
            setStep((prev) => Math.max(1, prev - 1));
          }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </Button>

        <div className="flex items-center gap-2 justify-end flex-wrap">
          {step < 4 ? (
            <Button
              type="button"
              onClick={validateAndNext}
              className="bg-[#0F2544] text-white hover:bg-[#173663]"
            >
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => handlePersistAssessment(AssessmentStatus.DRAFT)}
              >
                Save as Draft
              </Button>
              <Button
                type="button"
                disabled={saving}
                onClick={() => handlePersistAssessment(AssessmentStatus.PUBLISHED)}
                className="bg-[#0F2544] text-white hover:bg-[#173663]"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Publish Assessment
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      <QuestionEditorModal
        open={editorOpen}
        onOpenChange={setEditorOpen}
        categories={categories}
        initialQuestion={editingQuestion}
        defaultCategory={subject}
        onSave={handleSaveQuestion}
      />

      <QuestionPreviewModal
        open={Boolean(previewQuestion)}
        onOpenChange={(open) => !open && setPreviewQuestion(null)}
        question={previewQuestion}
      />

      {/* Import from Question Bank Dialog */}
      <Dialog open={bankPickerOpen} onOpenChange={setBankPickerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import from Question Bank</DialogTitle>
            <DialogDescription>
              Select saved questions to add directly to this assessment.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <SearchInput
              value={bankSearch}
              onChange={setBankSearch}
              placeholder="Search question bank…"
            />
            <div className="max-h-72 overflow-y-auto rounded-md border border-border divide-y divide-border">
              {filteredBankQuestions.map((item) => {
                const alreadyAdded = questions.some((q) => q.id === item.id);
                const checked = bankSelectedIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3 px-3.5 py-3 text-sm ${
                      alreadyAdded
                        ? 'opacity-60 cursor-not-allowed bg-muted/30'
                        : 'cursor-pointer hover:bg-muted/40'
                    }`}
                  >
                    <Checkbox
                      disabled={alreadyAdded}
                      checked={checked || alreadyAdded}
                      onCheckedChange={() => {
                        if (alreadyAdded) return;
                        setBankSelectedIds((prev) =>
                          prev.includes(item.id)
                            ? prev.filter((id) => id !== item.id)
                            : [...prev, item.id]
                        );
                      }}
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-foreground leading-snug">{item.prompt}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.category} · {item.type} · {item.difficulty} · {item.marks} marks
                        {alreadyAdded ? ' · Already added' : ''}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBankPickerOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={bankSelectedIds.length === 0}
              onClick={handleImportFromBank}
              className="bg-[#0F2544] text-white hover:bg-[#173663]"
            >
              Import {bankSelectedIds.length > 0 ? `(${bankSelectedIds.length})` : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
