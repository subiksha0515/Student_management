import { useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { Textarea } from '@/src/components/ui/textarea';
import { useAuth } from '@/src/hooks/useAuth';
import {
  UserRole,
  type CodingTestCase,
  type TestCaseVisibility,
} from '@/src/types';
import { cn } from '@/src/utils/cn';

interface TestCaseManagerProps {
  publicTestCases: CodingTestCase[];
  hiddenTestCases: CodingTestCase[];
  maxMarks: number;
  onPublicChange: (next: CodingTestCase[]) => void;
  onHiddenChange: (next: CodingTestCase[]) => void;
}

function createEmptyTestCase(
  visibility: TestCaseVisibility,
  index: number
): CodingTestCase {
  return {
    id: `tc-${visibility}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name:
      visibility === 'public'
        ? `Sample Case ${index + 1}`
        : `Hidden Case ${index + 1}`,
    input: '',
    expectedOutput: '',
    marks: 5,
    enabled: true,
    visibility,
  };
}

export function TestCaseManager({
  publicTestCases,
  hiddenTestCases,
  maxMarks,
  onPublicChange,
  onHiddenChange,
}: TestCaseManagerProps) {
  const { user } = useAuth();
  const isAuthorizedAdmin = user?.role === UserRole.ADMIN;
  const [activeTab, setActiveTab] = useState<TestCaseVisibility>('public');

  const publicEnabledMarks = publicTestCases
    .filter((tc) => tc.enabled)
    .reduce((sum, tc) => sum + (Number(tc.marks) || 0), 0);
  const hiddenEnabledMarks = hiddenTestCases
    .filter((tc) => tc.enabled)
    .reduce((sum, tc) => sum + (Number(tc.marks) || 0), 0);
  const combinedMarks = publicEnabledMarks + hiddenEnabledMarks;
  const marksMismatch = maxMarks > 0 && combinedMarks !== maxMarks;

  const updateList = (
    visibility: TestCaseVisibility,
    updater: (prev: CodingTestCase[]) => CodingTestCase[]
  ) => {
    if (visibility === 'public') {
      onPublicChange(updater(publicTestCases));
    } else if (isAuthorizedAdmin) {
      onHiddenChange(updater(hiddenTestCases));
    }
  };

  const renderCaseList = (items: CodingTestCase[], visibility: TestCaseVisibility) => {
    const isHidden = visibility === 'hidden';
    const enabledCount = items.filter((tc) => tc.enabled).length;
    const enabledMarks = isHidden ? hiddenEnabledMarks : publicEnabledMarks;

    return (
      <div className="space-y-4">
        {/* Tab intro & Add action */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-sm text-muted-foreground">
              {isHidden
                ? 'Restricted to administrators. Used only during final evaluation and never included in student-facing responses or previews.'
                : 'Visible to students inside the coding problem statement and sample run checks.'}
            </p>
            <div className="text-xs text-muted-foreground tabular-nums">
              {enabledCount} of {items.length} enabled · {enabledMarks} marks assigned
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              updateList(visibility, (prev) => [
                ...prev,
                createEmptyTestCase(visibility, prev.length),
              ])
            }
            className="whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add {isHidden ? 'Hidden' : 'Public'} Test Case
          </Button>
        </div>

        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 px-6 py-10 text-center space-y-2">
            <p className="text-sm font-medium text-foreground">
              No {isHidden ? 'hidden' : 'public'} test cases added yet
            </p>
            <p className="text-xs text-muted-foreground">
              Add at least one enabled {isHidden ? 'hidden' : 'public'} test case to validate student submissions.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((tc, index) => (
              <div
                key={tc.id}
                className={cn(
                  'rounded-lg border p-4 sm:p-5 space-y-4 transition-colors',
                  tc.enabled
                    ? 'border-border bg-card'
                    : 'border-border bg-muted/40 opacity-80'
                )}
              >
                {/* Test case top controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                      #{index + 1}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 text-xs font-medium',
                        isHidden ? 'text-slate-700' : 'text-blue-700'
                      )}
                    >
                      {isHidden ? (
                        <Lock className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Eye className="h-3 w-3" aria-hidden="true" />
                      )}
                      {isHidden ? 'Admin Only' : 'Public'}
                    </span>
                    <span aria-hidden="true" className="text-muted-foreground text-xs">
                      ·
                    </span>
                    <span
                      className={cn(
                        'text-xs font-medium',
                        tc.enabled ? 'text-emerald-700' : 'text-slate-500'
                      )}
                    >
                      {tc.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Accessible Enable / Disable toggle switch */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={tc.enabled}
                      aria-label={`${tc.enabled ? 'Disable' : 'Enable'} test case ${tc.name}`}
                      onClick={() =>
                        updateList(visibility, (prev) =>
                          prev.map((item) =>
                            item.id === tc.id ? { ...item, enabled: !item.enabled } : item
                          )
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'relative inline-flex h-4 w-7 items-center rounded-full transition-colors',
                          tc.enabled ? 'bg-[#0F2544]' : 'bg-slate-300'
                        )}
                      >
                        <span
                          className={cn(
                            'inline-block h-3 w-3 rounded-full bg-white transition-transform',
                            tc.enabled ? 'translate-x-3.5' : 'translate-x-0.5'
                          )}
                        />
                      </span>
                      <span>{tc.enabled ? 'Enabled' : 'Disabled'}</span>
                    </button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Duplicate test case"
                      onClick={() =>
                        updateList(visibility, (prev) => [
                          ...prev,
                          {
                            ...tc,
                            id: `tc-${visibility}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                            name: `${tc.name} (Copy)`,
                          },
                        ])
                      }
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Delete test case"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() =>
                        updateList(visibility, (prev) =>
                          prev.filter((item) => item.id !== tc.id)
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {/* Name + Marks row */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-9 space-y-1.5">
                    <Label htmlFor={`${tc.id}-name`}>Test case name</Label>
                    <Input
                      id={`${tc.id}-name`}
                      value={tc.name}
                      onChange={(e) =>
                        updateList(visibility, (prev) =>
                          prev.map((item) =>
                            item.id === tc.id ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      placeholder={
                        isHidden ? 'e.g. Large input boundary case' : 'e.g. Standard positive array'
                      }
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1.5">
                    <Label htmlFor={`${tc.id}-marks`}>Marks</Label>
                    <Input
                      id={`${tc.id}-marks`}
                      type="number"
                      min={0}
                      step={1}
                      value={tc.marks}
                      className="font-mono tabular-nums"
                      onChange={(e) =>
                        updateList(visibility, (prev) =>
                          prev.map((item) =>
                            item.id === tc.id
                              ? { ...item, marks: Math.max(0, Number(e.target.value) || 0) }
                              : item
                          )
                        )
                      }
                    />
                  </div>
                </div>

                {/* Input + Expected Output */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${tc.id}-input`}>Input (stdin)</Label>
                    <Textarea
                      id={`${tc.id}-input`}
                      value={tc.input}
                      onChange={(e) =>
                        updateList(visibility, (prev) =>
                          prev.map((item) =>
                            item.id === tc.id ? { ...item, input: e.target.value } : item
                          )
                        )
                      }
                      rows={3}
                      placeholder="Enter exact stdin payload…"
                      className="font-mono text-xs leading-relaxed"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`${tc.id}-output`}>Expected output (stdout)</Label>
                    <Textarea
                      id={`${tc.id}-output`}
                      value={tc.expectedOutput}
                      onChange={(e) =>
                        updateList(visibility, (prev) =>
                          prev.map((item) =>
                            item.id === tc.id
                              ? { ...item, expectedOutput: e.target.value }
                              : item
                          )
                        )
                      }
                      rows={3}
                      placeholder="Enter expected stdout output…"
                      className="font-mono text-xs leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as TestCaseVisibility)}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3">
          <TabsList>
            <TabsTrigger value="public" className="gap-1.5">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Public Test Cases ({publicTestCases.length})
            </TabsTrigger>
            {isAuthorizedAdmin && (
              <TabsTrigger value="hidden" className="gap-1.5">
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Hidden Test Cases ({hiddenTestCases.length})
              </TabsTrigger>
            )}
          </TabsList>

          <div
            className={cn(
              'text-xs tabular-nums',
              marksMismatch ? 'text-amber-700 font-medium' : 'text-muted-foreground'
            )}
          >
            Enabled total: <span className="font-mono">{combinedMarks}</span> /{' '}
            <span className="font-mono">{maxMarks}</span> marks
            {marksMismatch && ' (differs from max marks)'}
          </div>
        </div>

        <TabsContent value="public" className="pt-4">
          {renderCaseList(publicTestCases, 'public')}
        </TabsContent>

        {isAuthorizedAdmin && (
          <TabsContent value="hidden" className="pt-4">
            <div className="mb-4 flex items-start gap-2.5 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
              <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[#0F2544]" aria-hidden="true" />
              <span>
                Hidden test cases are isolated in an admin-only store and are strictly excluded
                from student previews and student-facing responses.
              </span>
            </div>
            {renderCaseList(hiddenTestCases, 'hidden')}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
