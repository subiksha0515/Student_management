import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Terminal,
  XCircle,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import type {
  MockRunResponse,
  MockSubmissionRecord,
} from '@/src/services/studentCodingService';
import { formatDurationCompact } from '@/src/services/studentExamService';
import { cn } from '@/src/utils/cn';
import { formatDateTime } from '@/src/utils/format';

export type ConsoleTab = 'samples' | 'errors' | 'submission';

interface CodingConsolePanelProps {
  activeTab: ConsoleTab;
  onTabChange: (tab: ConsoleTab) => void;
  isRunning: boolean;
  isSubmitting: boolean;
  runResult: MockRunResponse | null;
  submission: MockSubmissionRecord | null;
  maxMarks: number;
  editorTheme: 'vs-dark' | 'vs';
}

export function CodingConsolePanel({
  activeTab,
  onTabChange,
  isRunning,
  isSubmitting,
  runResult,
  submission,
  maxMarks,
  editorTheme,
}: CodingConsolePanelProps) {
  const isDark = editorTheme === 'vs-dark';
  const activeError =
    runResult?.compilationError ||
    runResult?.runtimeError ||
    submission?.compilationError ||
    submission?.runtimeError;
  const activeErrorType =
    runResult?.compilationError || submission?.compilationError
      ? 'Compilation Error'
      : runResult?.runtimeError || submission?.runtimeError
        ? 'Runtime Error'
        : null;

  return (
    <div
      className={cn(
        'flex h-full flex-col overflow-hidden border-t',
        isDark
          ? 'bg-[#141b26] border-slate-700/80 text-slate-200'
          : 'bg-card border-border text-foreground'
      )}
    >
      <Tabs
        value={activeTab}
        onValueChange={(v) => onTabChange(v as ConsoleTab)}
        className="flex h-full flex-col"
      >
        {/* Console header bar */}
        <div
          className={cn(
            'flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 shrink-0',
            isDark ? 'border-slate-700/80 bg-[#0f1722]' : 'border-border bg-muted/40'
          )}
        >
          <TabsList
            className={cn(
              'h-8 p-0.5',
              isDark ? 'bg-slate-800/80 text-slate-300' : 'bg-muted'
            )}
          >
            <TabsTrigger value="samples" className="h-7 px-2.5 text-xs gap-1.5">
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              Sample Results
              {runResult && runResult.totalCount > 0 && (
                <span className="font-mono tabular-nums opacity-80">
                  ({runResult.passedCount}/{runResult.totalCount})
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="errors" className="h-7 px-2.5 text-xs gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Errors
              {activeError && <span className="text-red-500 font-semibold">· 1</span>}
            </TabsTrigger>
            <TabsTrigger value="submission" className="h-7 px-2.5 text-xs gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Submission
            </TabsTrigger>
          </TabsList>

          <span
            className={cn(
              'inline-flex items-center gap-1.5 text-[11px] whitespace-nowrap',
              isDark ? 'text-slate-400' : 'text-muted-foreground'
            )}
          >
            <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
            Mock runner — simulated preview output
          </span>
        </div>

        {/* Scrollable console body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {isRunning || isSubmitting ? (
            <div className="flex h-full min-h-[96px] items-center justify-center gap-2.5 text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-blue-500" aria-hidden="true" />
              <span className={isDark ? 'text-slate-300' : 'text-muted-foreground'}>
                {isSubmitting
                  ? 'Simulating submission evaluation…'
                  : 'Simulating public sample test cases…'}
              </span>
            </div>
          ) : (
            <>
              {/* Tab 1: Sample Execution Results */}
              <TabsContent value="samples" className="mt-0 space-y-3">
                {!runResult ? (
                  <p className={cn('text-xs py-4', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                    Click <span className="font-medium">Run Code</span> to simulate execution against the public sample test cases. Hidden test cases are never downloaded to the browser.
                  </p>
                ) : runResult.compilationError || runResult.runtimeError ? (
                  <div
                    className={cn(
                      'rounded-md border p-3 text-xs flex items-start gap-2',
                      isDark
                        ? 'border-red-900/70 bg-red-950/40 text-red-200'
                        : 'border-red-200 bg-red-50 text-red-800'
                    )}
                  >
                    <XCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-semibold">
                        {runResult.compilationError
                          ? 'Compilation error (simulated)'
                          : 'Runtime error (simulated)'}
                      </div>
                      <p className="mt-0.5 opacity-90">
                        Open the Errors tab to inspect the diagnostic message.
                      </p>
                    </div>
                  </div>
                ) : runResult.sampleResults.length === 0 ? (
                  <p className={cn('text-xs py-3', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                    No enabled public sample test cases configured for this question.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 font-semibold',
                          runResult.passedCount === runResult.totalCount
                            ? isDark
                              ? 'text-emerald-400'
                              : 'text-emerald-700'
                            : isDark
                              ? 'text-amber-300'
                              : 'text-amber-700'
                        )}
                      >
                        {runResult.passedCount === runResult.totalCount ? (
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        )}
                        {runResult.passedCount} of {runResult.totalCount} sample cases passed (simulated)
                      </span>
                      <span
                        className={cn(
                          'font-mono tabular-nums',
                          isDark ? 'text-slate-400' : 'text-muted-foreground'
                        )}
                      >
                        {runResult.totalRuntimeMs} ms simulated total
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {runResult.sampleResults.map((tc) => (
                        <div
                          key={tc.id}
                          className={cn(
                            'rounded-md border p-3 space-y-2 text-xs',
                            isDark
                              ? 'border-slate-700 bg-[#0f1722]'
                              : 'border-border bg-muted/20'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium truncate">{tc.name}</span>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 font-semibold shrink-0',
                                tc.passed
                                  ? isDark
                                    ? 'text-emerald-400'
                                    : 'text-emerald-700'
                                  : isDark
                                    ? 'text-red-400'
                                    : 'text-red-700'
                              )}
                            >
                              {tc.passed ? (
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {tc.passed ? 'Passed' : 'Failed'}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                            <div>
                              <div className={cn('mb-0.5 font-sans', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                                Input
                              </div>
                              <pre className={cn('rounded p-1.5 whitespace-pre-wrap', isDark ? 'bg-slate-900' : 'bg-card border border-border')}>
                                {tc.input || '—'}
                              </pre>
                            </div>
                            <div>
                              <div className={cn('mb-0.5 font-sans', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                                Expected
                              </div>
                              <pre className={cn('rounded p-1.5 whitespace-pre-wrap', isDark ? 'bg-slate-900' : 'bg-card border border-border')}>
                                {tc.expectedOutput || '—'}
                              </pre>
                            </div>
                            <div>
                              <div className={cn('mb-0.5 font-sans', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                                Output
                              </div>
                              <pre className={cn('rounded p-1.5 whitespace-pre-wrap', isDark ? 'bg-slate-900' : 'bg-card border border-border')}>
                                {tc.actualOutput || '—'}
                              </pre>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* Tab 2: Compilation & Runtime Errors */}
              <TabsContent value="errors" className="mt-0">
                {!activeError ? (
                  <p className={cn('text-xs py-4', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                    No compilation or runtime errors reported in the latest mock run. (Tip: include{' '}
                    <code className="font-mono">SYNTAX_ERROR</code> or{' '}
                    <code className="font-mono">RUNTIME_ERROR</code> in code to preview error diagnostics.)
                  </p>
                ) : (
                  <div className="space-y-2">
                    <div
                      className={cn(
                        'inline-flex items-center gap-1.5 text-xs font-semibold',
                        isDark ? 'text-red-400' : 'text-red-700'
                      )}
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      {activeErrorType} (Simulated)
                    </div>
                    <pre
                      className={cn(
                        'overflow-x-auto rounded-md border p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap',
                        isDark
                          ? 'border-red-900/70 bg-red-950/35 text-red-200'
                          : 'border-red-200 bg-red-50 text-red-900'
                      )}
                    >
                      {activeError}
                    </pre>
                  </div>
                )}
              </TabsContent>

              {/* Tab 3: Submission Status & Score */}
              <TabsContent value="submission" className="mt-0">
                {!submission ? (
                  <p className={cn('text-xs py-4', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                    No submission recorded yet. Use <span className="font-medium">Submit Code</span> when you are ready to record a mock submission.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div
                        className={cn(
                          'rounded-md border p-3',
                          isDark ? 'border-slate-700 bg-[#0f1722]' : 'border-border bg-muted/20'
                        )}
                      >
                        <div className={cn('text-[11px]', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                          Submission Status
                        </div>
                        <div
                          className={cn(
                            'mt-1 text-xs font-semibold leading-snug',
                            submission.status.startsWith('Accepted')
                              ? isDark
                                ? 'text-emerald-400'
                                : 'text-emerald-700'
                              : submission.status.startsWith('Partial')
                                ? isDark
                                  ? 'text-amber-300'
                                  : 'text-amber-700'
                                : isDark
                                  ? 'text-red-400'
                                  : 'text-red-700'
                          )}
                        >
                          {submission.status}
                        </div>
                      </div>

                      <div
                        className={cn(
                          'rounded-md border p-3',
                          isDark ? 'border-slate-700 bg-[#0f1722]' : 'border-border bg-muted/20'
                        )}
                      >
                        <div className={cn('text-[11px]', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                          Passed Public Cases
                        </div>
                        <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                          {submission.passedTestCases} / {submission.totalTestCases}
                        </div>
                      </div>

                      <div
                        className={cn(
                          'rounded-md border p-3',
                          isDark ? 'border-slate-700 bg-[#0f1722]' : 'border-border bg-muted/20'
                        )}
                      >
                        <div className={cn('text-[11px]', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                          Marks Obtained
                        </div>
                        <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                          {submission.marksObtained} / {maxMarks}
                        </div>
                      </div>

                      <div
                        className={cn(
                          'rounded-md border p-3',
                          isDark ? 'border-slate-700 bg-[#0f1722]' : 'border-border bg-muted/20'
                        )}
                      >
                        <div className={cn('text-[11px]', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                          Language · Elapsed
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs font-medium tabular-nums">
                          <Clock className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                          {submission.language} · {formatDurationCompact(submission.timeTakenSeconds)}
                        </div>
                      </div>
                    </div>

                    <p className={cn('text-[11px] leading-relaxed', isDark ? 'text-slate-400' : 'text-muted-foreground')}>
                      Recorded {formatDateTime(submission.submittedAt)}. These figures are simulated in the browser for frontend preview — actual grading and hidden test execution will run on a secure backend sandbox in production.
                    </p>
                  </div>
                )}
              </TabsContent>
            </>
          )}
        </div>
      </Tabs>
    </div>
  );
}
