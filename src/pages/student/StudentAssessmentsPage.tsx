import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  Play,
} from 'lucide-react';
import {
  AdmissionStatusBadge,
  AdmissionStatusNotice,
} from '@/src/components/common/AdmissionStatusNotice';
import { EmptyState } from '@/src/components/common/EmptyState';
import { PageHeader } from '@/src/components/common/PageHeader';
import { SearchInput } from '@/src/components/common/SearchInput';
import { Button } from '@/src/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  participantAuthService,
  type ManagedAssessmentType,
  type StudentAssignedAssessment,
} from '@/src/services/participantAuthService';
import { formatDate } from '@/src/utils/format';

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

type TypeFilter = 'All' | ManagedAssessmentType;

export function StudentAssessmentsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<StudentAssignedAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    participantAuthService
      .getStudentAssignedAssessments()
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load published assessments.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((item) => {
      if (typeFilter !== 'All' && item.assessmentType !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.assessmentType.toLowerCase().includes(q)
      );
    });
  }, [rows, typeFilter, search]);

  const handleOpen = (item: StudentAssignedAssessment) => {
    if (item.assessmentType === 'MCQ') {
      if (item.participationStatus === 'submitted') {
        navigate(`/student/mcq-exams/${item.id}/result`);
      } else {
        navigate(`/student/mcq-exams/${item.id}/take`);
      }
      return;
    }
    if (item.assessmentType === 'Coding') {
      navigate(`/student/coding-exams/${item.id}`);
      return;
    }
    navigate('/student/projects');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Published Assessments"
        description="All published MCQ, Coding, and Project assessments are visible here along with your personal admission status. You can start an assessment only after the administrator admits you."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
          <TabsList>
            <TabsTrigger value="All">All ({rows.length})</TabsTrigger>
            <TabsTrigger value="MCQ">MCQ</TabsTrigger>
            <TabsTrigger value="Coding">Coding</TabsTrigger>
            <TabsTrigger value="Project">Project</TabsTrigger>
          </TabsList>
        </Tabs>

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search published assessments…"
          className="sm:w-72"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading published assessments...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No published assessments"
          description="There are no published assessments matching this filter right now."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((item) => {
            const isSubmitted = item.participationStatus === 'submitted';
            const canStart = item.access.allowed;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-foreground">
                        {item.assessmentType}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {item.code}
                      </span>
                      <AdmissionStatusBadge status={item.admissionStatus} />
                      {isSubmitted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-300">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Submitted
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        {item.title}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground max-w-3xl">
                        {item.instructions || `${item.subject} assessment.`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                        Date: <span className="font-medium text-foreground">{formatDate(item.startDate)}</span>
                      </span>
                      <span>
                        Start Time: <span className="font-medium text-foreground">{formatTime(item.startDate)}</span>
                      </span>
                      <span>
                        End Time: <span className="font-medium text-foreground">{formatTime(item.endDate)}</span> ({formatDate(item.endDate)})
                      </span>
                      {item.durationMinutes > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Duration: <span className="font-medium text-foreground">{item.durationMinutes} min</span>
                        </span>
                      )}
                    </div>

                    <AdmissionStatusNotice
                      status={item.admissionStatus}
                      message={item.admissionMessage}
                    />
                  </div>

                  <div className="flex shrink-0 flex-col items-stretch sm:items-end justify-center gap-1.5 pt-2 lg:pt-0">
                    {isSubmitted && item.assessmentType === 'MCQ' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpen(item)}
                      >
                        View Result
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        disabled={!canStart}
                        onClick={() => handleOpen(item)}
                        className="bg-[#0F2544] text-white hover:bg-[#173663] disabled:opacity-50 dark:bg-primary dark:text-primary-foreground"
                      >
                        {canStart ? (
                          <Play className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                        {item.assessmentType === 'Project'
                          ? 'Open Project'
                          : 'Start Assessment'}
                      </Button>
                    )}

                    {!canStart &&
                      !isSubmitted &&
                      item.admissionStatus === 'admitted' && (
                        <span className="text-[11px] text-amber-700 dark:text-amber-400 text-right">
                          {item.access.message}
                        </span>
                      )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
