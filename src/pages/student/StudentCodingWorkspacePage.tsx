import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Cpu,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  Play,
  RotateCcw,
  Send,
  Sun,
} from 'lucide-react';
import { toast } from 'sonner';
import { AssessmentAccessGate } from '@/src/components/common/AssessmentAccessGate';
import { BrandMark } from '@/src/components/common/BrandMark';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  CodingConsolePanel,
  type ConsoleTab,
} from '@/src/components/coding/CodingConsolePanel';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useAuth } from '@/src/hooks/useAuth';
import {
  participantAuthService,
  type StudentAccessResponse,
} from '@/src/services/participantAuthService';
import {
  studentCodingService,
  type MockRunResponse,
  type MockSubmissionRecord,
} from '@/src/services/studentCodingService';
import { formatCountdown } from '@/src/services/studentExamService';
import { DifficultyLevel, ProgrammingLanguage } from '@/src/types';
import { cn } from '@/src/utils/cn';

function toMonacoLanguage(lang: ProgrammingLanguage): string {
  switch (lang) {
    case ProgrammingLanguage.PYTHON:
      return 'python';
    case ProgrammingLanguage.JAVA:
      return 'java';
    case ProgrammingLanguage.CPP:
    default:
      return 'cpp';
  }
}

type MobileView = 'problem' | 'code' | 'results';

export function StudentCodingWorkspacePage() {
  const { questionId } = useParams<{ questionId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const studentId = user?.id ?? 'stu-1001';

  const [accessCheck, setAccessCheck] = useState<StudentAccessResponse | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(true);

  useEffect(() => {
    if (!questionId) {
      setCheckingAccess(false);
      return;
    }
    let active = true;
    setCheckingAccess(true);
    participantAuthService
      .checkStudentAccess(questionId)
      .then((res) => {
        if (!active) return;
        setAccessCheck(res);
        if (res.allowed) {
          void participantAuthService.startStudentAssessment(questionId);
        }
      })
      .catch(() => {
        if (!active) return;
        setAccessCheck({
          allowed: false,
          code: 'NOT_ASSIGNED',
          message:
            'Access Denied. You are not authorized to attend this assessment. Please contact your administrator.',
        });
      })
      .finally(() => {
        if (active) setCheckingAccess(false);
      });
    return () => {
      active = false;
    };
  }, [questionId]);

  // Loads ONLY StudentSafeCodingQuestion — hidden test cases are never retrieved
  const question = useMemo(
    () =>
      accessCheck?.allowed && questionId
        ? studentCodingService.getQuestionById(questionId)
        : undefined,
    [accessCheck, questionId]
  );

  const availableLanguages = useMemo(
    () =>
      question && question.languages.length > 0
        ? question.languages
        : [
            ProgrammingLanguage.PYTHON,
            ProgrammingLanguage.JAVA,
            ProgrammingLanguage.CPP,
          ],
    [question]
  );

  const [language, setLanguage] = useState<ProgrammingLanguage>(
    availableLanguages[0]
  );
  const [code, setCode] = useState<string>(() => {
    if (!question) return '';
    return studentCodingService.getSavedCode(
      question.id,
      availableLanguages[0],
      studentId,
      question.title
    );
  });

  const [editorTheme, setEditorTheme] = useState<'vs-dark' | 'vs'>('vs-dark');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileView, setMobileView] = useState<MobileView>('code');
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('samples');

  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [runResult, setRunResult] = useState<MockRunResponse | null>(null);
  const [submission, setSubmission] = useState<MockSubmissionRecord | null>(() =>
    question ? studentCodingService.getLatestSubmission(question.id, studentId) ?? null : null
  );

  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [copiedSample, setCopiedSample] = useState<'input' | 'output' | null>(null);

  // Resizable split ratios (persisted in component state)
  const [leftWidthPct, setLeftWidthPct] = useState(38);
  const [bottomHeightPct, setBottomHeightPct] = useState(34);
  const rootRef = useRef<HTMLDivElement>(null);
  const mainGridRef = useRef<HTMLDivElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<'horizontal' | 'vertical' | null>(null);

  // Timer state synced with localStorage
  const timerInfo = useMemo(
    () => (question ? studentCodingService.getOrStartTimer(question.id, studentId) : null),
    [question, studentId]
  );

  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    timerInfo ? Math.max(0, Math.ceil((timerInfo.endTimeMs - Date.now()) / 1000)) : 3600
  );

  useEffect(() => {
    if (!timerInfo) return;
    const tick = () => {
      setRemainingSeconds(Math.max(0, Math.ceil((timerInfo.endTimeMs - Date.now()) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [timerInfo]);

  // Sync draft when question or language changes
  useEffect(() => {
    if (!question) return;
    setCode(
      studentCodingService.getSavedCode(question.id, language, studentId, question.title)
    );
  }, [question, language, studentId]);

  // Track native fullscreen changes
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Pointer-based resizable panel logic
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      if (draggingRef.current === 'horizontal' && mainGridRef.current) {
        const rect = mainGridRef.current.getBoundingClientRect();
        if (rect.width <= 0) return;
        const pct = ((e.clientX - rect.left) / rect.width) * 100;
        setLeftWidthPct(Math.max(24, Math.min(58, pct)));
      } else if (draggingRef.current === 'vertical' && rightPaneRef.current) {
        const rect = rightPaneRef.current.getBoundingClientRect();
        if (rect.height <= 0) return;
        const fromBottomPct = ((rect.bottom - e.clientY) / rect.height) * 100;
        setBottomHeightPct(Math.max(18, Math.min(62, fromBottomPct)));
      }
    };

    const onPointerUp = () => {
      if (draggingRef.current) {
        draggingRef.current = null;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const beginDrag = (direction: 'horizontal' | 'vertical') => (e: ReactPointerEvent) => {
    e.preventDefault();
    draggingRef.current = direction;
    document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
  };

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      } else {
        setIsFullscreen((prev) => !prev);
      }
    } catch {
      // Fallback visual fullscreen toggle when iframe restricts native fullscreen
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  const handleCodeChange = (nextValue: string | undefined) => {
    const val = nextValue ?? '';
    setCode(val);
    if (question) {
      studentCodingService.saveCode(question.id, language, studentId, val);
    }
  };

  const handleResetCode = () => {
    if (!question) return;
    const starter = studentCodingService.resetCode(
      question.id,
      language,
      studentId,
      question.title
    );
    setCode(starter);
    setResetModalOpen(false);
    toast.success(`Reset ${language} code to starter template`);
  };

  const handleRunCode = async () => {
    if (!question || isRunning || isSubmitting) return;
    setIsRunning(true);
    setMobileView('results');
    const result = await studentCodingService.simulateRunCode(
      question,
      language,
      code
    );
    setRunResult(result);
    setIsRunning(false);

    if (result.compilationError || result.runtimeError) {
      setConsoleTab('errors');
      toast.error('Mock execution encountered an error');
    } else {
      setConsoleTab('samples');
      toast.success(
        `Simulated run complete: ${result.passedCount}/${result.totalCount} sample cases passed`
      );
    }
  };

  const handleConfirmSubmit = async () => {
    if (!question || !timerInfo || isSubmitting) return;
    setSubmitModalOpen(false);
    setIsSubmitting(true);
    setMobileView('results');
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - timerInfo.startedAtMs) / 1000));
    const record = await studentCodingService.simulateSubmitCode(
      question,
      studentId,
      language,
      code,
      elapsedSeconds
    );
    setSubmission(record);
    void participantAuthService.submitStudentAssessment(
      question.id,
      record.marksObtained,
      question.maxMarks
    );
    setIsSubmitting(false);

    if (record.compilationError || record.runtimeError) {
      setConsoleTab('errors');
      toast.error(record.status);
    } else {
      setConsoleTab('submission');
      toast.success(`Submission recorded: ${record.status}`);
    }
  };

  const handleCopySample = async (text: string, field: 'input' | 'output') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSample(field);
      window.setTimeout(() => setCopiedSample(null), 1500);
    } catch {
      toast.info('Copy unavailable in this browser context');
    }
  };

  if (checkingAccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="inline-flex items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          Verifying assessment authorization...
        </div>
      </div>
    );
  }

  if (accessCheck && !accessCheck.allowed && accessCheck.code !== 'ALLOWED') {
    return (
      <div className="min-h-screen bg-background">
        <AssessmentAccessGate
          code={accessCheck.code}
          message={accessCheck.message}
          assessmentTitle={accessCheck.assessment?.title}
          startDate={accessCheck.assessment?.startDate}
          endDate={accessCheck.assessment?.endDate}
          backTo="/student/coding-exams"
          backLabel="Back to Coding Assessments"
        />
      </div>
    );
  }

  if (!question) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <EmptyState
            title="Coding challenge unavailable"
            description="This assessment could not be found or is not currently published."
            action={
              <Button asChild variant="outline">
                <Link to="/student/coding-exams">Back to Coding Assessments</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const isDark = editorTheme === 'vs-dark';
  const isWarningTime = remainingSeconds > 60 && remainingSeconds <= 300;
  const isCriticalTime = remainingSeconds <= 60;
  const lineCount = code.split('\n').length;

  const problemPanelContent = (
    <div className="p-5 sm:p-6 space-y-6 text-sm">
      <div className="space-y-2 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
          <span className="font-mono">{question.code}</span>
          <span aria-hidden="true">·</span>
          <span
            className={cn(
              'font-medium',
              question.difficulty === DifficultyLevel.EASY
                ? 'text-emerald-700'
                : question.difficulty === DifficultyLevel.MEDIUM
                  ? 'text-amber-700'
                  : 'text-red-700'
            )}
          >
            {question.difficulty}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums font-medium text-foreground">
            {question.maxMarks} marks
          </span>
        </div>

        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          {question.title}
        </h2>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pt-1">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Time limit: {question.timeLimitSeconds}s
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            Memory limit: {question.memoryLimitMb} MB
          </span>
        </div>
      </div>

      {/* Description */}
      <section className="space-y-1.5">
        <h3 className="text-sm font-semibold text-foreground">Problem Description</h3>
        <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
          {question.description}
        </p>
      </section>

      {/* Input / Output Formats */}
      <section className="space-y-4 border-t border-border pt-4">
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold text-foreground">Input Format</h3>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
            {question.inputFormat}
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold text-foreground">Output Format</h3>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
            {question.outputFormat}
          </p>
        </div>
      </section>

      {/* Constraints */}
      <section className="space-y-1.5 border-t border-border pt-4">
        <h3 className="text-sm font-semibold text-foreground">Constraints</h3>
        <pre className="rounded-md border border-border bg-muted/50 px-3.5 py-2.5 font-mono text-xs text-foreground whitespace-pre-wrap leading-relaxed">
          {question.constraints || 'Standard input/output constraints apply.'}
        </pre>
      </section>

      {/* Sample Input & Sample Output */}
      <section className="space-y-3 border-t border-border pt-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Sample Input</h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => handleCopySample(question.sampleInput, 'input')}
            >
              {copiedSample === 'input' ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copy
            </Button>
          </div>
          <pre className="rounded-md border border-border bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-foreground whitespace-pre-wrap">
            {question.sampleInput}
          </pre>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Sample Output</h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => handleCopySample(question.sampleOutput, 'output')}
            >
              {copiedSample === 'output' ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copy
            </Button>
          </div>
          <pre className="rounded-md border border-border bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-foreground whitespace-pre-wrap">
            {question.sampleOutput}
          </pre>
        </div>
      </section>

      {/* Public Sample Cases list */}
      {question.publicTestCases.length > 0 && (
        <section className="space-y-2.5 border-t border-border pt-4">
          <h3 className="text-sm font-semibold text-foreground">
            Public Sample Cases ({question.publicTestCases.length})
          </h3>
          <div className="space-y-2">
            {question.publicTestCases.map((tc, index) => (
              <div
                key={tc.id}
                className="rounded-md border border-border bg-muted/20 p-3 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground">
                    Example {index + 1}: {tc.name}
                  </span>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {tc.marks} pts
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 font-mono text-[11px]">
                  <pre className="rounded border border-border bg-card p-2 whitespace-pre-wrap">
                    {tc.input}
                  </pre>
                  <pre className="rounded border border-border bg-card p-2 whitespace-pre-wrap">
                    {tc.expectedOutput}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );

  const editorToolbar = (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 shrink-0',
        isDark
          ? 'bg-[#0f1722] border-slate-700/80 text-slate-200'
          : 'bg-card border-border text-foreground'
      )}
    >
      <div className="flex items-center gap-2">
        <Select
          value={language}
          onValueChange={(v) => setLanguage(v as ProgrammingLanguage)}
        >
          <SelectTrigger
            aria-label="Programming language"
            className={cn(
              'h-8 w-[125px] text-xs font-medium',
              isDark
                ? 'bg-slate-800 border-slate-600 text-slate-100'
                : 'bg-card'
            )}
          >
            <SelectValue placeholder="Language" />
          </SelectTrigger>
          <SelectContent>
            {availableLanguages.map((lang) => (
              <SelectItem key={lang} value={lang}>
                {lang}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setResetModalOpen(true)}
          className={cn(
            'h-8 px-2.5 text-xs',
            isDark && 'text-slate-300 hover:bg-slate-800 hover:text-white'
          )}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Code
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant={isDark ? 'secondary' : 'outline'}
          size="sm"
          disabled={isRunning || isSubmitting}
          onClick={handleRunCode}
          className={cn(
            'h-8 px-3 text-xs whitespace-nowrap',
            isDark && 'bg-slate-700 text-white hover:bg-slate-600 border-slate-600'
          )}
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          {isRunning ? 'Running…' : 'Run Code'}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={isRunning || isSubmitting}
          onClick={() => setSubmitModalOpen(true)}
          className="h-8 px-3 text-xs bg-[#1D4ED8] text-white hover:bg-[#1e40af] whitespace-nowrap"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          Submit Code
        </Button>
      </div>
    </div>
  );

  const monacoEditorView = (
    <Editor
      height="100%"
      language={toMonacoLanguage(language)}
      theme={editorTheme}
      value={code}
      onChange={handleCodeChange}
      loading={
        <div
          className={cn(
            'flex h-full items-center justify-center text-xs',
            isDark ? 'bg-[#1e1e1e] text-slate-400' : 'bg-white text-muted-foreground'
          )}
        >
          Loading Monaco editor…
        </div>
      }
      options={{
        fontSize: 14,
        fontFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
        lineNumbers: 'on',
        autoIndent: 'full',
        formatOnPaste: true,
        tabSize: 4,
        minimap: { enabled: false },
        automaticLayout: true,
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        padding: { top: 12, bottom: 12 },
        smoothScrolling: true,
      }}
    />
  );

  return (
    <div
      ref={rootRef}
      className={cn(
        'flex flex-col bg-background h-screen overflow-hidden',
        isFullscreen && 'fixed inset-0 z-50'
      )}
    >
      {/* Top IDE exam bar */}
      <header className="h-14 shrink-0 border-b border-border bg-card px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/student/coding-exams')}
            className="px-2 shrink-0"
            aria-label="Back to coding assessments"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden md:inline">Back</span>
          </Button>
          <div className="hidden lg:block h-5 w-px bg-border shrink-0" aria-hidden="true" />
          <div className="hidden lg:block shrink-0">
            <BrandMark />
          </div>
          <div className="hidden lg:block h-5 w-px bg-border shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-foreground truncate">
              {question.title}
            </h1>
            <div className="hidden sm:block text-[11px] text-muted-foreground truncate">
              {question.code} · {question.difficulty} · {question.maxMarks} marks
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Countdown timer */}
          <div
            role="timer"
            aria-live="off"
            aria-label={`Time remaining: ${formatCountdown(remainingSeconds)}`}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs sm:text-sm font-semibold tabular-nums',
              isCriticalTime
                ? 'border-red-300 bg-red-50 text-red-800'
                : isWarningTime
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-border bg-muted/50 text-foreground'
            )}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{formatCountdown(remainingSeconds)}</span>
          </div>

          {/* Dark / Light editor theme toggle */}
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setEditorTheme((prev) => (prev === 'vs-dark' ? 'vs' : 'vs-dark'))}
            title={isDark ? 'Switch to light editor theme' : 'Switch to dark editor theme'}
            aria-label={isDark ? 'Switch to light editor theme' : 'Switch to dark editor theme'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {/* Full-screen toggle */}
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
            aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
        </div>
      </header>

      {/* Mobile / Tablet view switcher */}
      <div className="lg:hidden flex border-b border-border bg-card px-3 py-1.5 gap-1.5 shrink-0">
        {(['problem', 'code', 'results'] as MobileView[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobileView(tab)}
            className={cn(
              'flex-1 rounded-md py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer',
              mobileView === tab
                ? 'bg-[#0F2544] text-white'
                : 'bg-muted/60 text-muted-foreground hover:text-foreground'
            )}
          >
            {tab === 'problem' ? 'Problem' : tab === 'code' ? 'Code Editor' : 'Results'}
          </button>
        ))}
      </div>

      {/* Desktop Resizable 3-Pane IDE Layout */}
      <div
        ref={mainGridRef}
        className="hidden lg:flex flex-1 min-h-0 overflow-hidden"
      >
        {/* Left Panel: Problem Statement */}
        <section
          aria-label="Problem statement"
          style={{ width: `${leftWidthPct}%` }}
          className="h-full overflow-y-auto bg-card border-r border-border shrink-0"
        >
          {problemPanelContent}
        </section>

        {/* Horizontal Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize problem and editor panels"
          tabIndex={0}
          onPointerDown={beginDrag('horizontal')}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setLeftWidthPct((p) => Math.max(24, p - 2));
            if (e.key === 'ArrowRight') setLeftWidthPct((p) => Math.min(58, p + 2));
          }}
          className="w-1.5 shrink-0 bg-border/60 hover:bg-[#1D4ED8] transition-colors cursor-col-resize focus-visible:bg-[#1D4ED8] focus-visible:outline-none"
        />

        {/* Right Panel: Monaco Editor + Bottom Console */}
        <div
          ref={rightPaneRef}
          className="flex-1 min-w-0 flex flex-col overflow-hidden"
        >
          {editorToolbar}

          {/* Code Editor region */}
          <div className="min-h-[160px] flex-1 overflow-hidden">
            {monacoEditorView}
          </div>

          {/* Vertical Resize Handle */}
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize editor and output console"
            tabIndex={0}
            onPointerDown={beginDrag('vertical')}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') setBottomHeightPct((p) => Math.min(62, p + 3));
              if (e.key === 'ArrowDown') setBottomHeightPct((p) => Math.max(18, p - 3));
            }}
            className={cn(
              'h-1.5 shrink-0 hover:bg-[#1D4ED8] transition-colors cursor-row-resize focus-visible:bg-[#1D4ED8] focus-visible:outline-none',
              isDark ? 'bg-slate-700' : 'bg-border/80'
            )}
          />

          {/* Bottom Console Panel */}
          <div
            style={{ height: `${bottomHeightPct}%` }}
            className="min-h-[150px] shrink-0 overflow-hidden"
          >
            <CodingConsolePanel
              activeTab={consoleTab}
              onTabChange={setConsoleTab}
              isRunning={isRunning}
              isSubmitting={isSubmitting}
              runResult={runResult}
              submission={submission}
              maxMarks={question.maxMarks}
              editorTheme={editorTheme}
            />
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Single-Pane Stack */}
      <div className="lg:hidden flex-1 min-h-0 flex flex-col overflow-hidden">
        {mobileView === 'problem' && (
          <div className="flex-1 overflow-y-auto bg-card">{problemPanelContent}</div>
        )}
        {mobileView === 'code' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {editorToolbar}
            <div className="flex-1 min-h-0">{monacoEditorView}</div>
          </div>
        )}
        {mobileView === 'results' && (
          <div className="flex-1 min-h-0 overflow-hidden">
            <CodingConsolePanel
              activeTab={consoleTab}
              onTabChange={setConsoleTab}
              isRunning={isRunning}
              isSubmitting={isSubmitting}
              runResult={runResult}
              submission={submission}
              maxMarks={question.maxMarks}
              editorTheme={editorTheme}
            />
          </div>
        )}
      </div>

      {/* Submit Confirmation Modal */}
      <Dialog open={submitModalOpen} onOpenChange={setSubmitModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Submit Code for Evaluation?</DialogTitle>
            <DialogDescription>
              Confirm your submission details below. In this frontend preview, results are simulated against sample checks only.
            </DialogDescription>
          </DialogHeader>

          <div className="divide-y divide-border rounded-lg border border-border bg-muted/30 text-sm">
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-muted-foreground">Problem</span>
              <span className="font-medium text-foreground truncate ml-4">{question.title}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-muted-foreground">Language</span>
              <span className="font-mono text-xs font-medium text-foreground">{language}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-muted-foreground">Lines of code</span>
              <span className="font-mono text-xs tabular-nums text-foreground">{lineCount}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-muted-foreground">Time remaining</span>
              <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                {formatCountdown(remainingSeconds)}
              </span>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSubmitModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirmSubmit}
              className="bg-[#0F2544] text-white hover:bg-[#173661]"
            >
              <Send className="h-4 w-4" />
              Confirm Submission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Code Confirmation Modal */}
      <Dialog open={resetModalOpen} onOpenChange={setResetModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset {language} Code?</DialogTitle>
            <DialogDescription>
              This replaces your current {language} draft with the default starter template. Other languages are unaffected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setResetModalOpen(false)}>
              Keep Editing
            </Button>
            <Button variant="destructive" onClick={handleResetCode}>
              Reset Code
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
