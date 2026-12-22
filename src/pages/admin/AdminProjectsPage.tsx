import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { ProjectFormModal } from '@/src/components/projects/ProjectFormModal';
import { ProjectStatusLabel } from '@/src/components/projects/ProjectStatusLabel';
import { SubmissionReviewModal } from '@/src/components/projects/SubmissionReviewModal';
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
import { projectService } from '@/src/services/projectService';
import {
  ProjectStatus,
  type ProjectAssignment,
  type ProjectSubmission,
  type TableColumn,
} from '@/src/types';
import { formatDateTime } from '@/src/utils/format';

type MainTab = 'projects' | 'submissions';

export function AdminProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectAssignment[]>(() =>
    projectService.getProjects()
  );
  const [submissions, setSubmissions] = useState<ProjectSubmission[]>(() =>
    projectService.getSubmissions()
  );

  const [mainTab, setMainTab] = useState<MainTab>('projects');
  const [submissionStatusFilter, setSubmissionStatusFilter] = useState<string>('All');
  const [projectFilterId, setProjectFilterId] = useState<string>('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectAssignment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectAssignment | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    project: ProjectAssignment;
    submission: ProjectSubmission;
  } | null>(null);

  const reloadAll = () => {
    setProjects(projectService.getProjects());
    setSubmissions(projectService.getSubmissions());
  };

  const pendingReviewsCount = submissions.filter(
    (s) =>
      s.status === ProjectStatus.SUBMITTED || s.status === ProjectStatus.UNDER_REVIEW
  ).length;
  const evaluatedCount = submissions.filter(
    (s) => s.status === ProjectStatus.EVALUATED
  ).length;
  const resubmissionCount = submissions.filter(
    (s) => s.status === ProjectStatus.RESUBMISSION_REQUIRED
  ).length;

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      const matchesStatus =
        submissionStatusFilter === 'All' || s.status === submissionStatusFilter;
      const matchesProject =
        projectFilterId === 'All' || s.projectId === projectFilterId;
      return matchesStatus && matchesProject;
    });
  }, [submissions, submissionStatusFilter, projectFilterId]);

  const handleOpenProjectSubmissions = (projectId: string) => {
    setProjectFilterId(projectId);
    setSubmissionStatusFilter('All');
    setMainTab('submissions');
  };

  const handleDeleteProject = (project: ProjectAssignment) => {
    projectService.deleteProject(project.id);
    reloadAll();
    toast.success('Project assignment deleted', {
      description: `${project.code} · ${project.title}`,
    });
  };

  const projectColumns: TableColumn<ProjectAssignment>[] = [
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
      header: 'Project Assignment',
      sortable: true,
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="min-w-[230px]">
          <div className="font-medium text-foreground">{row.title}</div>
          <div className="text-xs text-muted-foreground">
            {row.subject} · {row.requirements.length} requirements
          </div>
        </div>
      ),
    },
    {
      key: 'assigned',
      header: 'Assigned To',
      cell: (row) => (
        <span className="text-xs text-foreground whitespace-nowrap">
          {row.assignmentMode === 'teams'
            ? `${row.assignedTeamIds.length} ${
                row.assignedTeamIds.length === 1 ? 'team' : 'teams'
              }`
            : `${row.assignedStudentIds.length} ${
                row.assignedStudentIds.length === 1 ? 'student' : 'students'
              }`}
        </span>
      ),
    },
    {
      key: 'submissions',
      header: 'Submissions',
      align: 'right',
      cell: (row) => {
        const count = submissions.filter(
          (s) => s.projectId === row.id && s.status !== ProjectStatus.NOT_STARTED
        ).length;
        const total =
          row.assignmentMode === 'teams'
            ? row.assignedTeamIds.length
            : row.assignedStudentIds.length;
        return (
          <span className="font-mono text-xs tabular-nums">
            {count} / {total}
          </span>
        );
      },
    },
    {
      key: 'maxMarks',
      header: 'Max Marks',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.maxMarks,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums">{row.maxMarks}</span>
      ),
    },
    {
      key: 'deadline',
      header: 'Deadline',
      align: 'right',
      sortable: true,
      sortValue: (row) => new Date(row.deadline).getTime(),
      cell: (row) => (
        <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {formatDateTime(row.deadline)}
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
            onClick={() => navigate(`/admin/assessments/Project/${row.id}`)}
          >
            <Users className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="View submissions"
            onClick={() => handleOpenProjectSubmissions(row.id)}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Edit project"
            onClick={() => {
              setEditingProject(row);
              setFormOpen(true);
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Delete project"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => setDeleteTarget(row)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const submissionColumns: TableColumn<ProjectSubmission>[] = [
    {
      key: 'assignee',
      header: 'Student / Team',
      sortable: true,
      sortValue: (row) => row.assigneeName,
      cell: (row) => (
        <div className="min-w-[160px]">
          <div className="font-medium text-foreground">{row.assigneeName}</div>
          <div className="text-xs text-muted-foreground capitalize">
            {row.assigneeType}
          </div>
        </div>
      ),
    },
    {
      key: 'project',
      header: 'Project',
      cell: (row) => {
        const project = projects.find((p) => p.id === row.projectId);
        return (
          <div className="min-w-[200px]">
            <div className="font-medium text-foreground">
              {project?.title ?? row.projectId}
            </div>
            <div className="text-xs text-muted-foreground font-mono">
              {project?.code}
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => <ProjectStatusLabel status={row.status} />,
    },
    {
      key: 'artifacts',
      header: 'Artifacts',
      cell: (row) => (
        <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {row.files.length} {row.files.length === 1 ? 'file' : 'files'}
          {row.repositoryUrl ? ' · GitHub' : ''}
        </span>
      ),
    },
    {
      key: 'marks',
      header: 'Marks',
      align: 'right',
      cell: (row) => {
        const project = projects.find((p) => p.id === row.projectId);
        return (
          <span className="font-mono text-xs tabular-nums">
            {row.marksAwarded !== null
              ? `${row.marksAwarded} / ${project?.maxMarks ?? '—'}`
              : '—'}
          </span>
        );
      },
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      align: 'right',
      sortable: true,
      sortValue: (row) => new Date(row.updatedAt).getTime(),
      cell: (row) => (
        <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {formatDateTime(row.updatedAt)}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      cell: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            const project = projects.find((p) => p.id === row.projectId);
            if (project) setReviewTarget({ project, submission: row });
          }}
        >
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Project Management"
        description="Create individual or team project assignments, inspect uploaded deliverables and GitHub repositories, provide feedback, and award marks."
        actions={
          <Button
            onClick={() => {
              setEditingProject(null);
              setFormOpen(true);
            }}
            className="bg-[#0F2544] text-white hover:bg-[#173663]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Project
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Projects"
          value={projects.length}
          helper="Individual & team assignments"
        />
        <StatCard
          label="Pending Reviews"
          value={pendingReviewsCount}
          helper="Submitted or under review"
        />
        <StatCard
          label="Evaluated"
          value={evaluatedCount}
          helper="Marks & feedback published"
          trend={{ label: 'Completed', tone: 'positive' }}
        />
        <StatCard
          label="Resubmissions"
          value={resubmissionCount}
          helper="Awaiting updated deliverables"
        />
      </div>

      {/* Top level tab switch */}
      <Tabs value={mainTab} onValueChange={(v) => setMainTab(v as MainTab)}>
        <TabsList>
          <TabsTrigger value="projects">
            Projects ({projects.length})
          </TabsTrigger>
          <TabsTrigger value="submissions">
            Submissions ({submissions.length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {mainTab === 'projects' ? (
        <DataTable
          data={projects}
          columns={projectColumns}
          onRowClick={(row) => handleOpenProjectSubmissions(row.id)}
          searchPlaceholder="Search projects by code, title, or course…"
          searchFilter={(row, q) =>
            row.code.toLowerCase().includes(q) ||
            row.title.toLowerCase().includes(q) ||
            row.subject.toLowerCase().includes(q)
          }
        />
      ) : (
        <DataTable
          data={filteredSubmissions}
          columns={submissionColumns}
          onRowClick={(row) => {
            const project = projects.find((p) => p.id === row.projectId);
            if (project) setReviewTarget({ project, submission: row });
          }}
          searchPlaceholder="Search submissions by student or team…"
          searchFilter={(row, q) => {
            const project = projects.find((p) => p.id === row.projectId);
            return (
              row.assigneeName.toLowerCase().includes(q) ||
              (project?.title.toLowerCase().includes(q) ?? false) ||
              row.status.toLowerCase().includes(q)
            );
          }}
          toolbarExtra={
            <div className="flex flex-wrap items-center gap-2">
              <Select value={projectFilterId} onValueChange={setProjectFilterId}>
                <SelectTrigger className="w-[210px] h-9">
                  <SelectValue placeholder="All projects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Projects</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.code} · {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={submissionStatusFilter}
                onValueChange={setSubmissionStatusFilter}
              >
                <SelectTrigger className="w-[185px] h-9">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Statuses</SelectItem>
                  {Object.values(ProjectStatus).map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          }
          emptyTitle="No matching submissions"
          emptyDescription="Adjust the project or status filters to view other submissions."
        />
      )}

      <ProjectFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingProject={editingProject}
        onSaved={() => reloadAll()}
      />

      <SubmissionReviewModal
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => !open && setReviewTarget(null)}
        project={reviewTarget?.project ?? null}
        submission={reviewTarget?.submission ?? null}
        onReviewed={() => reloadAll()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete project assignment?"
        description={
          deleteTarget
            ? `This will remove "${deleteTarget.title}" and all associated student/team submissions.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleteTarget) handleDeleteProject(deleteTarget);
        }}
      />
    </div>
  );
}
