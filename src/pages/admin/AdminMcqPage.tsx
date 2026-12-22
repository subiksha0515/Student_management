import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { StatusBadge } from '@/src/components/common/StatusBadge';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { DataTable } from '@/src/components/tables/DataTable';
import { Button } from '@/src/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { mcqService } from '@/src/services/mcqService';
import { AssessmentStatus, type McqAssessment, type TableColumn } from '@/src/types';
import { formatDateTime } from '@/src/utils/format';

type StatusTab = 'All' | AssessmentStatus.PUBLISHED | AssessmentStatus.SCHEDULED | AssessmentStatus.DRAFT;

export function AdminMcqPage() {
  const navigate = useNavigate();
  const [assessments, setAssessments] = useState<McqAssessment[]>(() =>
    mcqService.getAssessments()
  );
  const [statusTab, setStatusTab] = useState<StatusTab>('All');
  const [selected, setSelected] = useState<McqAssessment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<McqAssessment | null>(null);

  const filtered = useMemo(() => {
    if (statusTab === 'All') return assessments;
    return assessments.filter((a) => a.status === statusTab);
  }, [assessments, statusTab]);

  const publishedCount = assessments.filter((a) => a.status === AssessmentStatus.PUBLISHED).length;
  const draftCount = assessments.filter((a) => a.status === AssessmentStatus.DRAFT).length;
  const avgDuration = Math.round(
    assessments.reduce((acc, a) => acc + a.durationMinutes, 0) / Math.max(assessments.length, 1)
  );

  const handleDelete = (item: McqAssessment) => {
    const updated = mcqService.deleteAssessment(item.id);
    setAssessments(updated);
    if (selected?.id === item.id) setSelected(null);
    toast.success('MCQ assessment deleted', {
      description: `${item.code} · ${item.title}`,
    });
  };

  const columns: TableColumn<McqAssessment>[] = [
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
      header: 'MCQ Assessment',
      sortable: true,
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="min-w-[220px]">
          <div className="font-medium text-foreground">{row.title}</div>
          <div className="text-xs text-muted-foreground">
            {row.subject} · {row.difficulty}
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
      key: 'questions',
      header: 'Questions',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.questions.length,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums">{row.questions.length}</span>
      ),
    },
    {
      key: 'marks',
      header: 'Marks',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.totalMarks,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums">{row.totalMarks}</span>
      ),
    },
    {
      key: 'duration',
      header: 'Duration',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.durationMinutes,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {row.durationMinutes}m
        </span>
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
            onClick={() => navigate(`/admin/assessments/MCQ/${row.id}`)}
          >
            <Users className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="View summary"
            onClick={() => setSelected(row)}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Edit assessment"
            onClick={() => navigate(`/admin/mcq-assessments/edit/${row.id}`)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Delete assessment"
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
        title="MCQ Assessments"
        description="Build multi-step multiple-choice assessments with single, multiple, true/false, and image-based questions."
        actions={
          <Button
            onClick={() => navigate('/admin/mcq-assessments/create')}
            className="bg-[#0F2544] text-white hover:bg-[#173663]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create MCQ Assessment
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total MCQ Tests"
          value={assessments.length}
          helper="Saved in workspace"
        />
        <StatCard
          label="Published"
          value={publishedCount}
          helper="Live for assigned students"
          trend={{ label: 'Active', tone: 'positive' }}
        />
        <StatCard
          label="Drafts"
          value={draftCount}
          helper="Ready to finish & publish"
        />
        <StatCard
          label="Avg. Duration"
          value={`${avgDuration} min`}
          helper="Across all MCQ tests"
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        onRowClick={(row) => setSelected(row)}
        searchPlaceholder="Search MCQ assessments by code, title, or subject…"
        searchFilter={(row, q) =>
          row.code.toLowerCase().includes(q) ||
          row.title.toLowerCase().includes(q) ||
          row.subject.toLowerCase().includes(q)
        }
        toolbarExtra={
          <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as StatusTab)}>
            <TabsList>
              <TabsTrigger value="All">All</TabsTrigger>
              <TabsTrigger value={AssessmentStatus.PUBLISHED}>Published</TabsTrigger>
              <TabsTrigger value={AssessmentStatus.SCHEDULED}>Scheduled</TabsTrigger>
              <TabsTrigger value={AssessmentStatus.DRAFT}>Draft</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />

      {/* Summary modal */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                  <span className="font-mono">{selected.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selected.subject}</span>
                </div>
                <DialogTitle>{selected.title}</DialogTitle>
                <DialogDescription>{selected.description}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div className="flex items-center gap-3">
                  <StatusBadge status={selected.status} />
                  <span className="text-xs text-muted-foreground">
                    {selected.difficulty} · {selected.durationMinutes} min · {selected.questions.length} Qs · {selected.totalMarks} marks
                  </span>
                </div>
                <div className="space-y-1 border-t border-border pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Starts</span>
                    <span className="font-mono tabular-nums">{formatDateTime(selected.startDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ends</span>
                    <span className="font-mono tabular-nums">{formatDateTime(selected.endDate)}</span>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    const id = selected.id;
                    setSelected(null);
                    navigate(`/admin/assessments/MCQ/${id}`);
                  }}
                >
                  <Users className="h-3.5 w-3.5" />
                  Participants
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const id = selected.id;
                    setSelected(null);
                    navigate(`/admin/mcq-assessments/edit/${id}`);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit wizard
                </Button>
                <Button onClick={() => setSelected(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete MCQ assessment?"
        description={
          deleteTarget
            ? `This will permanently remove "${deleteTarget.title}" from local storage.`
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
