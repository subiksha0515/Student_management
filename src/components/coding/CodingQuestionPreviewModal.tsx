import { useEffect, useState } from 'react';
import { Check, Clock, Code2, Copy, Cpu, Eye } from 'lucide-react';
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
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { getStarterTemplate } from '@/src/data/mockCoding';
import {
  ProgrammingLanguage,
  type StudentSafeCodingQuestion,
} from '@/src/types';

interface CodingQuestionPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Accepts ONLY StudentSafeCodingQuestion so hidden test case data can never
   * be passed into or leaked by the student-facing preview.
   */
  question: StudentSafeCodingQuestion | null;
}

export function CodingQuestionPreviewModal({
  open,
  onOpenChange,
  question,
}: CodingQuestionPreviewModalProps) {
  const [selectedLang, setSelectedLang] = useState<ProgrammingLanguage>(
    ProgrammingLanguage.PYTHON
  );
  const [copiedField, setCopiedField] = useState<'input' | 'output' | null>(null);

  useEffect(() => {
    if (question && question.languages.length > 0) {
      setSelectedLang(question.languages[0]);
    }
  }, [question]);

  const handleCopy = async (text: string, field: 'input' | 'output') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1500);
    } catch {
      toast.info('Copy unavailable in this browser context');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto">
        {question && (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground mb-1">
                <span className="font-mono">{question.code}</span>
                <span aria-hidden="true">·</span>
                <span>{question.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{question.maxMarks} marks</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  Student View Preview
                </span>
              </div>
              <DialogTitle className="text-xl">{question.title || 'Untitled Coding Question'}</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Time limit: {question.timeLimitSeconds}s
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  Memory limit: {question.memoryLimitMb} MB
                </span>
                <span className="inline-flex items-center gap-1">
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {question.languages.join(', ') || 'No language selected'}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-2 text-sm">
              {/* Description */}
              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground">Problem Statement</h3>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {question.description || 'No problem description entered yet.'}
                </p>
              </section>

              {/* Input / Output formats */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 border-t border-border pt-4">
                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-foreground">Input Format</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {question.inputFormat || 'Not specified.'}
                  </p>
                </section>
                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-foreground">Output Format</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {question.outputFormat || 'Not specified.'}
                  </p>
                </section>
              </div>

              {/* Constraints */}
              <section className="space-y-1.5 border-t border-border pt-4">
                <h3 className="text-sm font-semibold text-foreground">Constraints</h3>
                <pre className="rounded-md border border-border bg-muted/50 px-3.5 py-2.5 font-mono text-xs text-foreground whitespace-pre-wrap">
                  {question.constraints || 'No constraints specified.'}
                </pre>
              </section>

              {/* Sample I/O */}
              <section className="grid grid-cols-1 gap-4 md:grid-cols-2 border-t border-border pt-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">Sample Input</h3>
                    {question.sampleInput && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => handleCopy(question.sampleInput, 'input')}
                      >
                        {copiedField === 'input' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Copy
                      </Button>
                    )}
                  </div>
                  <pre className="rounded-md border border-border bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-foreground whitespace-pre-wrap min-h-[60px]">
                    {question.sampleInput || '—'}
                  </pre>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">Sample Output</h3>
                    {question.sampleOutput && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => handleCopy(question.sampleOutput, 'output')}
                      >
                        {copiedField === 'output' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Copy
                      </Button>
                    )}
                  </div>
                  <pre className="rounded-md border border-border bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-foreground whitespace-pre-wrap min-h-[60px]">
                    {question.sampleOutput || '—'}
                  </pre>
                </div>
              </section>

              {/* Public Test Cases only */}
              <section className="space-y-3 border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">
                    Public Test Cases ({question.publicTestCases.length})
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    Hidden evaluation cases are not visible to students
                  </span>
                </div>

                {question.publicTestCases.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No enabled public test cases to show.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {question.publicTestCases.map((tc) => (
                      <div
                        key={tc.id}
                        className="rounded-md border border-border bg-card p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-foreground truncate">{tc.name}</span>
                          <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                            {tc.marks} marks
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <div className="text-[11px] text-muted-foreground mb-1">Input</div>
                            <pre className="rounded bg-muted/60 px-2.5 py-1.5 font-mono text-[11px] text-foreground whitespace-pre-wrap">
                              {tc.input || '—'}
                            </pre>
                          </div>
                          <div>
                            <div className="text-[11px] text-muted-foreground mb-1">Expected</div>
                            <pre className="rounded bg-muted/60 px-2.5 py-1.5 font-mono text-[11px] text-foreground whitespace-pre-wrap">
                              {tc.expectedOutput || '—'}
                            </pre>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Starter Template Switcher */}
              {question.languages.length > 0 && (
                <section className="space-y-2.5 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      Starter Code Template
                    </h3>
                    <Tabs
                      value={selectedLang}
                      onValueChange={(v) => setSelectedLang(v as ProgrammingLanguage)}
                    >
                      <TabsList>
                        {question.languages.map((lang) => (
                          <TabsTrigger key={lang} value={lang}>
                            {lang}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </Tabs>
                  </div>
                  <pre className="overflow-x-auto rounded-md border border-slate-800 bg-[#0F2544] p-4 font-mono text-xs text-slate-100 leading-relaxed">
                    {getStarterTemplate(selectedLang, question.title)}
                  </pre>
                </section>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close Preview
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
