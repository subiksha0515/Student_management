import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Eye,
  Lock,
  Save,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { CodingQuestionPreviewModal } from '@/src/components/coding/CodingQuestionPreviewModal';
import { TestCaseManager } from '@/src/components/coding/TestCaseManager';
import { ManageParticipantsSection } from '@/src/components/participants/ManageParticipantsSection';
import { EmptyState } from '@/src/components/common/EmptyState';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatusBadge } from '@/src/components/common/StatusBadge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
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
import { useAuth } from '@/src/hooks/useAuth';
import {
  codingService,
  toStudentSafeCodingQuestion,
} from '@/src/services/codingService';
import { participantAuthService } from '@/src/services/participantAuthService';
import {
  AssessmentStatus,
  DifficultyLevel,
  ProgrammingLanguage,
  UserRole,
  type CodingTestCase,
  type StudentSafeCodingQuestion,
} from '@/src/types';
import { cn } from '@/src/utils/cn';

const SUPPORTED_LANGUAGES: ProgrammingLanguage[] = [
  ProgrammingLanguage.PYTHON,
  ProgrammingLanguage.JAVA,
  ProgrammingLanguage.CPP,
];

export function AdminCodingEditorPage() {
  const { questionId } = useParams<{ questionId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAuthorizedAdmin = user?.role === UserRole.ADMIN;
  const isEditMode = Boolean(questionId);

  const existing = useMemo(() => {
    if (!isEditMode || !questionId || !isAuthorizedAdmin) return undefined;
    return codingService.getQuestionByIdForAdmin(questionId, user?.role);
  }, [isEditMode, questionId, isAuthorizedAdmin, user?.role]);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    existing?.difficulty ?? DifficultyLevel.MEDIUM
  );
  const [languages, setLanguages] = useState<ProgrammingLanguage[]>(
    existing?.languages ?? [
      ProgrammingLanguage.PYTHON,
      ProgrammingLanguage.JAVA,
      ProgrammingLanguage.CPP,
    ]
  );
  const [inputFormat, setInputFormat] = useState(existing?.inputFormat ?? '');
  const [outputFormat, setOutputFormat] = useState(existing?.outputFormat ?? '');
  const [constraints, setConstraints] = useState(existing?.constraints ?? '');
  const [sampleInput, setSampleInput] = useState(existing?.sampleInput ?? '');
  const [sampleOutput, setSampleOutput] = useState(existing?.sampleOutput ?? '');
  const [timeLimitSeconds, setTimeLimitSeconds] = useState<number>(
    existing?.timeLimitSeconds ?? 2
  );
  const [memoryLimitMb, setMemoryLimitMb] = useState<number>(
    existing?.memoryLimitMb ?? 256
  );
  const [maxMarks, setMaxMarks] = useState<number>(existing?.maxMarks ?? 20);
  const [publicTestCases, setPublicTestCases] = useState<CodingTestCase[]>(
    existing?.publicTestCases ?? [
      {
        id: `tc-public-init-${Date.now()}`,
        name: 'Sample Case 1',
        input: '',
        expectedOutput: '',
        marks: 5,
        enabled: true,
        visibility: 'public',
      },
    ]
  );
  const [hiddenTestCases, setHiddenTestCases] = useState<CodingTestCase[]>(
    existing?.hiddenTestCases ?? [
      {
        id: `tc-hidden-init-${Date.now()}`,
        name: 'Hidden Case 1',
        input: '',
        expectedOutput: '',
        marks: 15,
        enabled: true,
        visibility: 'hidden',
      },
    ]
  );
  const [currentStatus, setCurrentStatus] = useState<AssessmentStatus>(
    existing?.status ?? AssessmentStatus.DRAFT
  );
  const [startDate, setStartDate] = useState('2026-12-20T09:00');
  const [endDate, setEndDate] = useState('2027-01-31T23:59');
  const [admissionDeadline, setAdmissionDeadline] = useState('2027-01-31T22:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [allowAllStudents, setAllowAllStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [previewPayload, setPreviewPayload] =
    useState<StudentSafeCodingQuestion | null>(null);

  useEffect(() => {
    if (!questionId || !isAuthorizedAdmin) return;
    let active = true;
    participantAuthService
      .getAssessmentParticipants(questionId)
      .then((payload) => {
        if (!active) return;
        setStartDate(payload.assessment.startDate.slice(0, 16));
        setEndDate(payload.assessment.endDate.slice(0, 16));
        if (payload.assessment.admissionDeadline) {
          setAdmissionDeadline(payload.assessment.admissionDeadline.slice(0, 16));
        }
        setDurationMinutes(payload.assessment.durationMinutes);
        setAllowAllStudents(payload.assessment.allowAllStudents);
        setSelectedStudentIds(payload.participants.map((p) => p.studentId));
      })
      .catch(() => {
        // New or unsynced question
      });
    return () => {
      active = false;
    };
  }, [questionId, isAuthorizedAdmin]);

  if (!isAuthorizedAdmin) {
    return (
      <EmptyState
        title="Administrator access required"
        description="Only authorized administrators may create or edit coding questions and hidden test cases."
      />
    );
  }

  if (isEditMode && !existing) {
    return (
      <div className="space-y-6">
        <PageHeader title="Edit Coding Question" description="Question not found." />
        <EmptyState
          title="Coding question not found"
          description="The requested coding question could not be loaded or may have been deleted."
          action={
            <Button asChild variant="outline">
              <Link to="/admin/coding-assessments">Back to Coding Assessments</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const toggleLanguage = (lang: ProgrammingLanguage) => {
    setLanguages((prev) =>
      prev.includes(lang) ? prev.filter((item) => item !== lang) : [...prev, lang]
    );
    setErrors((prev) => ({ ...prev, languages: '' }));
  };

  const enabledPublicCount = publicTestCases.filter((tc) => tc.enabled).length;
  const enabledHiddenCount = hiddenTestCases.filter((tc) => tc.enabled).length;
  const publicMarks = publicTestCases
    .filter((tc) => tc.enabled)
    .reduce((sum, tc) => sum + (Number(tc.marks) || 0), 0);
  const hiddenMarks = hiddenTestCases
    .filter((tc) => tc.enabled)
    .reduce((sum, tc) => sum + (Number(tc.marks) || 0), 0);
  const totalTestMarks = publicMarks + hiddenMarks;

  const checklist = [
    { label: 'Question title entered', ok: title.trim().length > 0 },
    { label: 'Problem description added', ok: description.trim().length > 0 },
    { label: 'At least one language selected', ok: languages.length > 0 },
    {
      label: 'Sample input & output provided',
      ok: sampleInput.trim().length > 0 && sampleOutput.trim().length > 0,
    },
    { label: 'At least 1 enabled public test case', ok: enabledPublicCount > 0 },
    { label: 'At least 1 enabled hidden test case', ok: enabledHiddenCount > 0 },
    {
      label: 'Enabled test marks match max marks',
      ok: maxMarks > 0 && totalTestMarks === maxMarks,
    },
  ];

  const handleOpenPreview = () => {
    const safePreview = toStudentSafeCodingQuestion({
      id: existing?.id ?? 'preview',
      code: existing?.code ?? 'PREVIEW',
      title: title.trim() || 'Untitled Coding Question',
      description,
      difficulty,
      languages,
      inputFormat,
      outputFormat,
      constraints,
      sampleInput,
      sampleOutput,
      timeLimitSeconds,
      memoryLimitMb,
      maxMarks,
      publicTestCases,
      status: currentStatus,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setPreviewPayload(safePreview);
  };

  const validateForSave = (publish: boolean): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) nextErrors.title = 'Question title is required.';

    if (publish) {
      if (!description.trim()) nextErrors.description = 'Problem description is required to publish.';
      if (languages.length === 0) nextErrors.languages = 'Select at least one programming language.';
      if (!inputFormat.trim()) nextErrors.inputFormat = 'Input format is required to publish.';
      if (!outputFormat.trim()) nextErrors.outputFormat = 'Output format is required to publish.';
      if (!sampleInput.trim()) nextErrors.sampleInput = 'Sample input is required to publish.';
      if (!sampleOutput.trim()) nextErrors.sampleOutput = 'Sample output is required to publish.';
      if (timeLimitSeconds <= 0) nextErrors.timeLimitSeconds = 'Time limit must be positive.';
      if (memoryLimitMb <= 0) nextErrors.memoryLimitMb = 'Memory limit must be positive.';
      if (maxMarks <= 0) nextErrors.maxMarks = 'Maximum marks must be positive.';
      if (enabledPublicCount === 0) {
        nextErrors.tests = 'Enable at least one public test case before publishing.';
      } else if (enabledHiddenCount === 0) {
        nextErrors.tests = 'Enable at least one hidden test case before publishing.';
      }
      if (!startDate || !endDate || new Date(endDate).getTime() <= new Date(startDate).getTime()) {
        nextErrors.participants = 'End date must be after the start date.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async (publish: boolean) => {
    if (!validateForSave(publish)) {
      toast.error(
        publish
          ? 'Complete all required fields, test cases, and participants before publishing.'
          : 'Enter a question title before saving the draft.'
      );
      return;
    }

    setSaving(true);
    try {
      const targetStatus = publish
        ? AssessmentStatus.PUBLISHED
        : AssessmentStatus.DRAFT;

      const saved = codingService.saveQuestionForAdmin(
        {
          title: title.trim(),
          description: description.trim(),
          difficulty,
          languages,
          inputFormat: inputFormat.trim(),
          outputFormat: outputFormat.trim(),
          constraints: constraints.trim(),
          sampleInput,
          sampleOutput,
          timeLimitSeconds: Number(timeLimitSeconds) || 2,
          memoryLimitMb: Number(memoryLimitMb) || 256,
          maxMarks: Number(maxMarks) || 20,
          publicTestCases,
          hiddenTestCases,
          status: targetStatus,
        },
        user?.role,
        existing?.id
      );

      await participantAuthService.upsertAssessmentWithParticipants(saved.id, {
        code: saved.code,
        title: saved.title,
        subject: 'Coding Assessment',
        instructions: description.trim(),
        assessmentType: 'Coding',
        status: publish ? 'Published' : 'Draft',
        startDate,
        endDate,
        admissionDeadline: admissionDeadline.trim() || null,
        durationMinutes: Number(durationMinutes) || 60,
        allowAllStudents: false,
      });

      setCurrentStatus(saved.status);
      toast.success(
        publish ? 'Coding assessment published — admit students below' : 'Draft saved',
        {
          description: publish
            ? `${saved.code} is now visible to all students. Use Student Admission to grant access.`
            : `${saved.code} · ${saved.title}`,
        }
      );
      if (publish) {
        navigate(`/admin/assessments/Coding/${saved.id}`);
      } else {
        navigate('/admin/coding-assessments');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save coding assessment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/admin/coding-assessments">
            <ArrowLeft className="h-4 w-4" />
            Back to Coding Assessments
          </Link>
        </Button>

        <PageHeader
          title={isEditMode ? 'Edit Coding Question' : 'Create Coding Question'}
          description={
            isEditMode && existing
              ? `${existing.code} · Configure problem statement, runtime limits, and separated test case suites.`
              : 'Author a new programming question with Python, Java, and C++ support plus public and hidden test cases.'
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={handleOpenPreview}>
                <Eye className="h-4 w-4" />
                Preview Question
              </Button>
              <Button type="button" variant="outline" disabled={saving} onClick={() => handleSave(false)}>
                <Save className="h-4 w-4" />
                Save as Draft
              </Button>
              <Button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="bg-[#0F2544] text-white hover:bg-[#173663]"
              >
                <Send className="h-4 w-4" />
                Publish Assessment
              </Button>
            </div>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Main builder column */}
        <div className="xl:col-span-8 space-y-6">
          {/* Question Details Card */}
          <Card>
            <CardHeader>
              <CardTitle>Question Details</CardTitle>
              <CardDescription>
                Define the problem prompt, supported languages, I/O specification, and execution constraints.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Title + Difficulty */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-8 space-y-1.5">
                  <Label htmlFor="coding-title">Question title *</Label>
                  <Input
                    id="coding-title"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setErrors((prev) => ({ ...prev, title: '' }));
                    }}
                    placeholder="e.g. Longest Consecutive Sequence"
                  />
                  {errors.title && (
                    <p className="text-xs text-destructive">{errors.title}</p>
                  )}
                </div>

                <div className="sm:col-span-4 space-y-1.5">
                  <Label htmlFor="coding-difficulty">Difficulty</Label>
                  <Select
                    value={difficulty}
                    onValueChange={(v) => setDifficulty(v as DifficultyLevel)}
                  >
                    <SelectTrigger id="coding-difficulty">
                      <SelectValue placeholder="Difficulty" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={DifficultyLevel.EASY}>Easy</SelectItem>
                      <SelectItem value={DifficultyLevel.MEDIUM}>Medium</SelectItem>
                      <SelectItem value={DifficultyLevel.HARD}>Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Programming Language Multi-select */}
              <div className="space-y-2">
                <Label>Programming language support *</Label>
                <div className="flex flex-wrap gap-2">
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const active = languages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleLanguage(lang)}
                        aria-pressed={active}
                        className={cn(
                          'inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer',
                          active
                            ? 'border-[#0F2544] bg-[#EFF4FF] text-[#0F2544]'
                            : 'border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                        )}
                      >
                        <CheckCircle2
                          className={cn(
                            'h-4 w-4',
                            active ? 'text-[#0F2544]' : 'text-slate-300'
                          )}
                          aria-hidden="true"
                        />
                        {lang}
                      </button>
                    );
                  })}
                </div>
                {errors.languages && (
                  <p className="text-xs text-destructive">{errors.languages}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label htmlFor="coding-description">Description *</Label>
                <Textarea
                  id="coding-description"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setErrors((prev) => ({ ...prev, description: '' }));
                  }}
                  rows={5}
                  placeholder="Clearly describe the task, edge cases, and expected behavior…"
                />
                {errors.description && (
                  <p className="text-xs text-destructive">{errors.description}</p>
                )}
              </div>

              {/* Input / Output formats */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="coding-input-format">Input format *</Label>
                  <Textarea
                    id="coding-input-format"
                    value={inputFormat}
                    onChange={(e) => {
                      setInputFormat(e.target.value);
                      setErrors((prev) => ({ ...prev, inputFormat: '' }));
                    }}
                    rows={3}
                    placeholder="Describe stdin structure line by line…"
                  />
                  {errors.inputFormat && (
                    <p className="text-xs text-destructive">{errors.inputFormat}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="coding-output-format">Output format *</Label>
                  <Textarea
                    id="coding-output-format"
                    value={outputFormat}
                    onChange={(e) => {
                      setOutputFormat(e.target.value);
                      setErrors((prev) => ({ ...prev, outputFormat: '' }));
                    }}
                    rows={3}
                    placeholder="Describe exact stdout format expected…"
                  />
                  {errors.outputFormat && (
                    <p className="text-xs text-destructive">{errors.outputFormat}</p>
                  )}
                </div>
              </div>

              {/* Constraints */}
              <div className="space-y-1.5">
                <Label htmlFor="coding-constraints">Constraints</Label>
                <Textarea
                  id="coding-constraints"
                  value={constraints}
                  onChange={(e) => setConstraints(e.target.value)}
                  rows={3}
                  placeholder={'e.g.\n1 <= n <= 10^5\n-10^9 <= nums[i] <= 10^9'}
                  className="font-mono text-xs leading-relaxed"
                />
              </div>

              {/* Sample Input & Output */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="coding-sample-input">Sample input *</Label>
                  <Textarea
                    id="coding-sample-input"
                    value={sampleInput}
                    onChange={(e) => {
                      setSampleInput(e.target.value);
                      setErrors((prev) => ({ ...prev, sampleInput: '' }));
                    }}
                    rows={3}
                    placeholder="Example stdin shown to students…"
                    className="font-mono text-xs leading-relaxed"
                  />
                  {errors.sampleInput && (
                    <p className="text-xs text-destructive">{errors.sampleInput}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="coding-sample-output">Sample output *</Label>
                  <Textarea
                    id="coding-sample-output"
                    value={sampleOutput}
                    onChange={(e) => {
                      setSampleOutput(e.target.value);
                      setErrors((prev) => ({ ...prev, sampleOutput: '' }));
                    }}
                    rows={3}
                    placeholder="Expected stdout for the sample input…"
                    className="font-mono text-xs leading-relaxed"
                  />
                  {errors.sampleOutput && (
                    <p className="text-xs text-destructive">{errors.sampleOutput}</p>
                  )}
                </div>
              </div>

              {/* Runtime limits & Maximum marks */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-border pt-5">
                <div className="space-y-1.5">
                  <Label htmlFor="coding-time-limit">Time limit (seconds)</Label>
                  <Input
                    id="coding-time-limit"
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={timeLimitSeconds}
                    className="font-mono tabular-nums"
                    onChange={(e) => {
                      setTimeLimitSeconds(Number(e.target.value));
                      setErrors((prev) => ({ ...prev, timeLimitSeconds: '' }));
                    }}
                  />
                  {errors.timeLimitSeconds && (
                    <p className="text-xs text-destructive">{errors.timeLimitSeconds}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="coding-memory-limit">Memory limit (MB)</Label>
                  <Input
                    id="coding-memory-limit"
                    type="number"
                    min={16}
                    step={16}
                    value={memoryLimitMb}
                    className="font-mono tabular-nums"
                    onChange={(e) => {
                      setMemoryLimitMb(Number(e.target.value));
                      setErrors((prev) => ({ ...prev, memoryLimitMb: '' }));
                    }}
                  />
                  {errors.memoryLimitMb && (
                    <p className="text-xs text-destructive">{errors.memoryLimitMb}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="coding-max-marks">Maximum marks</Label>
                  <Input
                    id="coding-max-marks"
                    type="number"
                    min={1}
                    step={1}
                    value={maxMarks}
                    className="font-mono tabular-nums"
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
            </CardContent>
          </Card>

          {/* Test Case Management Card */}
          <Card>
            <CardHeader>
              <CardTitle>Test Case Management</CardTitle>
              <CardDescription>
                Manage student-visible public test cases and admin-only hidden grading cases in separate tabs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {errors.tests && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {errors.tests}
                </div>
              )}

              <TestCaseManager
                publicTestCases={publicTestCases}
                hiddenTestCases={hiddenTestCases}
                maxMarks={maxMarks}
                onPublicChange={(next) => {
                  setPublicTestCases(next);
                  setErrors((prev) => ({ ...prev, tests: '' }));
                }}
                onHiddenChange={(next) => {
                  setHiddenTestCases(next);
                  setErrors((prev) => ({ ...prev, tests: '' }));
                }}
              />
            </CardContent>
          </Card>

          {/* Schedule & Manual Admission Card */}
          <Card>
            <CardHeader>
              <CardTitle>Schedule &amp; Admission Window</CardTitle>
              <CardDescription>
                Publishing makes this coding assessment visible to all registered students. Manual admission is controlled separately in the Student Admission tab.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="coding-start">Start Date &amp; Time</Label>
                  <Input
                    id="coding-start"
                    type="datetime-local"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="coding-end">End Date &amp; Time</Label>
                  <Input
                    id="coding-end"
                    type="datetime-local"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="coding-admission-deadline">Admission Deadline</Label>
                  <Input
                    id="coding-admission-deadline"
                    type="datetime-local"
                    value={admissionDeadline}
                    onChange={(e) => setAdmissionDeadline(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="coding-duration">Duration (Minutes)</Label>
                  <Input
                    id="coding-duration"
                    type="number"
                    min={10}
                    max={300}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-sky-500/25 bg-sky-500/5 px-4 py-3 text-xs leading-relaxed text-foreground">
                After clicking <span className="font-semibold">Publish Assessment</span>, you will
                be directed to the <span className="font-semibold">Student Admission</span> tab to
                individually admit, bulk-admit, or revoke students.
              </div>

              <ManageParticipantsSection
                selectedStudentIds={selectedStudentIds}
                onChangeSelected={(ids) => {
                  setSelectedStudentIds(ids);
                  setErrors((prev) => ({ ...prev, participants: '' }));
                }}
                allowAllStudents={allowAllStudents}
                onChangeAllowAll={(val) => {
                  setAllowAllStudents(val);
                  setErrors((prev) => ({ ...prev, participants: '' }));
                }}
                error={errors.participants}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sticky summary & publish checklist rail */}
        <aside className="xl:col-span-4 xl:sticky xl:top-24 space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Question Summary</CardTitle>
                <StatusBadge status={currentStatus} />
              </div>
              <CardDescription>Live overview before saving or publishing</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="divide-y divide-border">
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-muted-foreground">Difficulty</span>
                  <span className="font-medium text-foreground">{difficulty}</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-muted-foreground">Languages</span>
                  <span className="font-medium text-foreground text-right">
                    {languages.length > 0 ? languages.join(', ') : 'None'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-muted-foreground">Limits</span>
                  <span className="font-mono text-xs tabular-nums text-foreground">
                    {timeLimitSeconds}s · {memoryLimitMb} MB
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-muted-foreground">Public test cases</span>
                  <span className="font-mono text-xs tabular-nums text-foreground">
                    {enabledPublicCount} enabled ({publicMarks} pts)
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Hidden test cases
                  </span>
                  <span className="font-mono text-xs tabular-nums text-foreground">
                    {enabledHiddenCount} enabled ({hiddenMarks} pts)
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-muted-foreground">Total enabled marks</span>
                  <span
                    className={cn(
                      'font-mono text-xs font-semibold tabular-nums',
                      totalTestMarks === maxMarks ? 'text-emerald-700' : 'text-amber-700'
                    )}
                  >
                    {totalTestMarks} / {maxMarks}
                  </span>
                </div>
              </div>

              <div className="border-t border-border pt-4 space-y-2">
                <div className="text-xs font-semibold text-foreground">
                  Publish Checklist
                </div>
                <ul className="space-y-1.5 text-xs">
                  {checklist.map((item) => (
                    <li
                      key={item.label}
                      className={cn(
                        'flex items-center gap-2',
                        item.ok ? 'text-foreground' : 'text-muted-foreground'
                      )}
                    >
                      {item.ok ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="h-3.5 w-3.5 shrink-0 text-slate-300"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave(true)}
                  className="w-full bg-[#0F2544] text-white hover:bg-[#173663]"
                >
                  <Send className="h-4 w-4" />
                  Publish Assessment
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={() => handleSave(false)}
                  >
                    <Save className="h-4 w-4" />
                    Save Draft
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleOpenPreview}
                  >
                    <Eye className="h-4 w-4" />
                    Preview
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      <CodingQuestionPreviewModal
        open={Boolean(previewPayload)}
        onOpenChange={(open) => !open && setPreviewPayload(null)}
        question={previewPayload}
      />
    </div>
  );
}
