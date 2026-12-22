import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Loader2,
  Lock,
} from 'lucide-react';
import {
  AdmissionStatusBadge,
  AdmissionStatusNotice,
} from '@/src/components/common/AdmissionStatusNotice';
import { EmptyState } from '@/src/components/common/EmptyState';
import { PageHeader } from '@/src/components/common/PageHeader';
import { SearchInput } from '@/src/components/common/SearchInput';
import { StatCard } from '@/src/components/common/StatCard';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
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
  type StudentAssignedAssessment,
} from '@/src/services/participantAuthService';
import { studentCodingService } from '@/src/services/studentCodingService';
import { DifficultyLevel, ProgrammingLanguage } from '@/src/types';
import { cn } from '@/src/utils/cn';
import { formatDateTime } from '@/src/utils/format';

export function StudentCodingExamsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const studentId = user?.id ?? 'stu-1001';

  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All');
  const [languageFilter, setLanguageFilter] = useState<string>('All');
  const [authorizedMap, setAuthorizedMap] = useState<
    Record<string, StudentAssignedAssessment>
  >({});
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingAuth(true);
    setAuthError(null);
    participantAuthService
      .getStudentAssignedAssessments('Coding')
      .then((rows) => {
        if (!active) return;
        const map: Record<string, StudentAssignedAssessment> = {};
        rows.forEach((r) => {
          map[r.id] = r;
        });
        setAuthorizedMap(map);
      })
      .catch((err) => {
        if (active) {
          setAuthError(
            err instanceof Error ? err.message : 'Unable to load coding assessments.'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  const items = useMemo(() => {
    return studentCodingService
      .getAvailableQuestions()
      .filter((question) => Boolean(authorizedMap[question.id]))
      .map((question) => {
        const authRecord = authorizedMap[question.id];
        const submission = studentCodingService.getLatestSubmission(
          question.id,
          studentId
        );
        return { question, authRecord, submission };
      });
  }, [studentId, authorizedMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(({ question }) => {
      const matchesSearch =
        !q ||
        question.title.toLowerCase().includes(q) ||
        question.code.toLowerCase().includes(q) ||
        question.languages.some((l) => l.toLowerCase().includes(q));
      const matchesDiff =
        difficultyFilter === 'All' || question.difficulty === difficultyFilter;
      const matchesLang =
        languageFilter === 'All' ||
        question.languages.includes(languageFilter as ProgrammingLanguage);
      return matchesSearch && matchesDiff && matchesLang;
    });
  }, [items, search, difficultyFilter, languageFilter]);

  const attemptedCount = items.filter((item) => Boolean(item.submission)).length;
  const acceptedCount = items.filter((item) =>
    item.submission?.status.startsWith('Accepted')
  ).length;
  const totalMarks = items.reduce((sum, item) => sum + item.question.maxMarks, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Coding Assessments"
        description="View all published coding assessments and your admission status. Admitted students can open the timed coding workspace in Python, Java, or C++."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Published Challenges"
          value={items.length}
          helper="Open for coding attempts"
        />
        <StatCard
          label="Attempted"
          value={attemptedCount}
          helper="With recorded mock submissions"
        />
        <StatCard
          label="Accepted (Simulated)"
          value={acceptedCount}
          helper="Passed sample checks"
        />
        <StatCard
          label="Total Available Marks"
          value={totalMarks}
          helper="Across active challenges"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search challenges by title, code, or language…"
          className="sm:w-80"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
            <SelectTrigger className="w-[150px] h-9">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Difficulties</SelectItem>
              <SelectItem value={DifficultyLevel.EASY}>Easy</SelectItem>
              <SelectItem value={DifficultyLevel.MEDIUM}>Medium</SelectItem>
              <SelectItem value={DifficultyLevel.HARD}>Hard</SelectItem>
            </SelectContent>
          </Select>

          <Select value={languageFilter} onValueChange={setLanguageFilter}>
            <SelectTrigger className="w-[150px] h-9">
              <SelectValue placeholder="Language" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Languages</SelectItem>
              <SelectItem value={ProgrammingLanguage.PYTHON}>Python</SelectItem>
              <SelectItem value={ProgrammingLanguage.JAVA}>Java</SelectItem>
              <SelectItem value={ProgrammingLanguage.CPP}>C++</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loadingAuth ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading your authorized coding assessments...
        </div>
      ) : authError ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-700 dark:text-rose-300">
          {authError}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No assigned coding assessments"
          description="Only coding assessments assigned to your account by an administrator appear here."
          action={
            items.length > 0 ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setDifficultyFilter('All');
                  setLanguageFilter('All');
                }}
              >
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map(({ question, authRecord, submission }) => (
            <Card
              key={question.id}
              className="transition-colors hover:border-slate-300"
            >
              <CardContent className="p-5 sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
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
                      <span className="tabular-nums">{question.maxMarks} marks</span>
                      <AdmissionStatusBadge status={authRecord.admissionStatus} />
                      {submission && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {submission.status} ({submission.marksObtained}/{question.maxMarks})
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="text-lg font-semibold tracking-tight text-foreground">
                      {question.title}
                    </h2>

                    <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed line-clamp-2">
                      {authRecord.instructions || question.description}
                    </p>

                    <AdmissionStatusNotice
                      status={authRecord.admissionStatus}
                      message={authRecord.admissionMessage}
                    />

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Code2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {question.languages.join(', ')}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        Time limit {question.timeLimitSeconds}s
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Cpu className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        Memory limit {question.memoryLimitMb} MB
                      </span>
                      <span className="tabular-nums">
                        {formatDateTime(authRecord.startDate)} – {formatDateTime(authRecord.endDate)}
                      </span>
                      <span className="tabular-nums font-medium text-foreground">
                        Type: Coding · {authRecord.durationMinutes} min
                      </span>
                      <span className="tabular-nums">
                        {question.publicTestCases.length} public sample{' '}
                        {question.publicTestCases.length === 1 ? 'case' : 'cases'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-border">
                    <Button
                      disabled={!authRecord.access.allowed}
                      onClick={() => navigate(`/student/coding-exams/${question.id}`)}
                      className="bg-[#0F2544] text-white hover:bg-[#173661] whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      {!authRecord.access.allowed && <Lock className="h-4 w-4" />}
                      {submission ? 'Open Workspace' : 'Start Assessment'}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    {!authRecord.access.allowed &&
                      authRecord.admissionStatus === 'admitted' && (
                        <span className="text-[11px] text-amber-700 dark:text-amber-400">
                          {authRecord.access.message}
                        </span>
                      )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
