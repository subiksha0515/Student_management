import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  FileEdit,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { CodingQuestionPreviewModal } from '@/src/components/coding/CodingQuestionPreviewModal';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { EmptyState } from '@/src/components/common/EmptyState';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { StatusBadge } from '@/src/components/common/StatusBadge';
import { DataTable } from '@/src/components/tables/DataTable';
import { Button } from '@/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { useAuth } from '@/src/hooks/useAuth';
import {
  codingService,
  toStudentSafeCodingQuestion,
} from '@/src/services/codingService';
import {
  AssessmentStatus,
  ProgrammingLanguage,
  UserRole,
  type CodingQuestion,
  type StudentSafeCodingQuestion,
  type TableColumn,
} from '@/src/types';

type StatusTab = 'All' | AssessmentStatus.PUBLISHED | AssessmentStatus.DRAFT;

export function AdminCodingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAuthorizedAdmin = user?.role === UserRole.ADMIN;

  const [questions, setQuestions] = useState<CodingQuestion[]>(() =>
    isAuthorizedAdmin ? codingService.getAllQuestionsForAdmin(user?.role) : []
  );
  const [statusTab, setStatusTab] = useState<StatusTab>('All');
  const [languageFilter, setLanguageFilter] = useState<string>('All');
  const [previewQuestion, setPreviewQuestion] =
    useState<StudentSafeCodingQuestion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CodingQuestion | null>(null);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      const matchesStatus = statusTab === 'All' || q.status === statusTab;
      const matchesLanguage =
        languageFilter === 'All' ||
        q.languages.includes(languageFilter as ProgrammingLanguage);
      return matchesStatus && matchesLanguage;
    });
  }, [questions, statusTab, languageFilter]);

  const publishedCount = questions.filter(
    (q) => q.status === AssessmentStatus.PUBLISHED
  ).length;
  const draftCount = questions.filter((q) => q.status === AssessmentStatus.DRAFT).length;
  const enabledHiddenCount = questions.reduce(
    (sum, q) => sum + q.hiddenTestCases.filter((tc) => tc.enabled).length,
    0
  );

  if (!isAuthorizedAdmin) {
    return (
      <EmptyState
        title="Administrator access required"
        description="Coding question management and hidden test cases are restricted to authorized admins."
      />
    );
  }

  const handleTogglePublish = (item: CodingQuestion) => {
    const nextStatus =
      item.status === AssessmentStatus.PUBLISHED
        ? AssessmentStatus.DRAFT
        : AssessmentStatus.PUBLISHED;

    if (
      nextStatus === AssessmentStatus.PUBLISHED &&
      item.publicTestCases.filter((tc) => tc.enabled).length === 0
    ) {
      toast.error('Add at least one enabled public test case before publishing.');
      navigate(`/admin/coding-assessments/edit/${item.id}`);
      return;
    }

    const updated = codingService.setQuestionStatusForAdmin(
      item.id,
      nextStatus,
      user?.role
    );
    setQuestions(updated);
    toast.success(
      nextStatus === AssessmentStatus.PUBLISHED
        ? 'Coding question published'
        : 'Moved back to draft',
      { description: `${item.code} · ${item.title}` }
    );
  };

  const handleDelete = (item: CodingQuestion) => {
    const updated = codingService.deleteQuestionForAdmin(item.id, user?.role);
    setQuestions(updated);
    toast.success('Coding question deleted', {
      description: `${item.code} · ${item.title}`,
    });
  };

  const columns: TableColumn<CodingQuestion>[] = [
    {
      key: 'code',
      header: 'Code',
      sortable: true,
      sortValue: (row) => row.code,
      cell: (row) => (
        <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
          {row.code}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Question',
      sortable: true,
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="min-w-[230px]">
          <div className="font-medium text-foreground">{row.title}</div>
          <div className="text-xs text-muted-foreground">
            {row.difficulty} · {row.languages.join(', ')}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'publicTests',
      header: 'Public',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.publicTestCases.filter((t) => t.enabled).length,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums">
          {row.publicTestCases.filter((t) => t.enabled).length}/{row.publicTestCases.length}
        </span>
      ),
    },
    {
      key: 'hiddenTests',
      header: 'Hidden',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.hiddenTestCases.filter((t) => t.enabled).length,
      cell: (row) => (
        <span className="inline-flex items-center justify-end gap-1 font-mono text-xs tabular-nums text-foreground">
          <Lock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
          {row.hiddenTestCases.filter((t) => t.enabled).length}/{row.hiddenTestCases.length}
        </span>
      ),
    },
    {
      key: 'limits',
      header: 'Limits',
      align: 'right',
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
          {row.timeLimitSeconds}s · {row.memoryLimitMb} MB
        </span>
      ),
    },
    {
      key: 'maxMarks',
      header: 'Marks',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.maxMarks,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums font-medium">{row.maxMarks}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="ghost"
            size="icon-sm"
            title="Manage participants"
            onClick={() => navigate(`/admin/assessments/Coding/${row.id}`)}
          >
            <Users className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Preview student view"
            onClick={() => setPreviewQuestion(toStudentSafeCodingQuestion(row))}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Edit question"
            onClick={() => navigate(`/admin/coding-assessments/edit/${row.id}`)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title={
              row.status === AssessmentStatus.PUBLISHED
                ? 'Revert to draft'
                : 'Publish question'
            }
            onClick={() => handleTogglePublish(row)}
          >
            {row.status === AssessmentStatus.PUBLISHED ? (
              <FileEdit className="h-4 w-4 text-muted-foreground" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Delete question"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => setDeleteTarget(row)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Coding Assessments"
        description="Author programming questions for Python, Java, and C++ with isolated public and admin-only hidden test suites."
        actions={
          <Button
            onClick={() => navigate('/admin/coding-assessments/create')}
            className="bg-[#0F2544] text-white hover:bg-[#173663]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Question
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Coding Questions"
          value={questions.length}
          helper="Stored in workspace"
        />
        <StatCard
          label="Published"
          value={publishedCount}
          helper="Available to assessments"
          trend={{ label: 'Live', tone: 'positive' }}
        />
        <StatCard
          label="Drafts"
          value={draftCount}
          helper="Pending final review"
        />
        <StatCard
          label="Enabled Hidden Tests"
          value={enabledHiddenCount}
          helper="Admin-only evaluation cases"
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        onRowClick={(row) => navigate(`/admin/coding-assessments/edit/${row.id}`)}
        searchPlaceholder="Search by code, title, or language…"
        searchFilter={(row, q) =>
          row.code.toLowerCase().includes(q) ||
          row.title.toLowerCase().includes(q) ||
          row.difficulty.toLowerCase().includes(q) ||
          row.languages.some((l) => l.toLowerCase().includes(q))
        }
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as StatusTab)}>
              <TabsList>
                <TabsTrigger value="All">All</TabsTrigger>
                <TabsTrigger value={AssessmentStatus.PUBLISHED}>Published</TabsTrigger>
                <TabsTrigger value={AssessmentStatus.DRAFT}>Draft</TabsTrigger>
              </TabsList>
            </Tabs>

            <Select value={languageFilter} onValueChange={setLanguageFilter}>
              <SelectTrigger className="w-[155px] h-9">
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
        }
      />

      <CodingQuestionPreviewModal
        open={Boolean(previewQuestion)}
        onOpenChange={(open) => !open && setPreviewQuestion(null)}
        question={previewQuestion}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete coding question?"
        description={
          deleteTarget
            ? `This will permanently remove "${deleteTarget.title}" along with both its public and hidden test cases.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleteTarget) handleDelete(deleteTarget);
        }}
      />
    </div>
  );
}
