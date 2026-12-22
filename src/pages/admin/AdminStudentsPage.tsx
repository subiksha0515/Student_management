import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Upload,
  UserCheck,
  UserX,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { StatusBadge } from '@/src/components/common/StatusBadge';
import { UserAvatar } from '@/src/components/common/UserAvatar';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { DataTable } from '@/src/components/tables/DataTable';
import { StudentFormModal } from '@/src/components/forms/StudentFormModal';
import { BulkImportStudentsModal } from '@/src/components/forms/BulkImportStudentsModal';
import { Button } from '@/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  STUDENT_BATCHES,
  STUDENT_DEPARTMENTS,
  STUDENT_SECTIONS,
  STUDENT_YEARS,
} from '@/src/data/mockUsers';
import { studentService } from '@/src/services/portalDataService';
import { AccountStatus, type TableColumn, type User } from '@/src/types';
import { downloadCsv } from '@/src/utils/format';
import type { StudentFormValues } from '@/src/utils/validation';

export function AdminStudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<User[]>(() => studentService.getStudents());

  // Filter controls
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [batchFilter, setBatchFilter] = useState<string>('all');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<User | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<User | null>(null);

  const hasActiveFilters =
    departmentFilter !== 'all' ||
    yearFilter !== 'all' ||
    sectionFilter !== 'all' ||
    batchFilter !== 'all';

  const clearFilters = () => {
    setDepartmentFilter('all');
    setYearFilter('all');
    setSectionFilter('all');
    setBatchFilter('all');
  };

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      if (departmentFilter !== 'all' && student.department !== departmentFilter) {
        return false;
      }
      if (yearFilter !== 'all' && student.year !== yearFilter) {
        return false;
      }
      if (sectionFilter !== 'all' && student.section !== sectionFilter) {
        return false;
      }
      if (batchFilter !== 'all' && student.batch !== batchFilter) {
        return false;
      }
      return true;
    });
  }, [students, departmentFilter, yearFilter, sectionFilter, batchFilter]);

  const activeCount = students.filter(
    (s) => (s.accountStatus ?? AccountStatus.ACTIVE) === AccountStatus.ACTIVE
  ).length;
  const inactiveCount = students.length - activeCount;

  const handleSaveStudent = (values: StudentFormValues, existingId?: string) => {
    if (existingId) {
      const updated = studentService.updateStudent(existingId, values);
      setStudents(updated);
      toast.success('Student updated', {
        description: `${values.name} (${values.studentId.toUpperCase()}) saved.`,
      });
    } else {
      const created = studentService.createStudent(values);
      setStudents(studentService.getStudents());
      toast.success('Student added', {
        description: `${created.name} (${created.studentId}) added to roster.`,
      });
    }
  };

  const handleToggleStatus = (student: User) => {
    const currentStatus = student.accountStatus ?? AccountStatus.ACTIVE;
    const nextStatus =
      currentStatus === AccountStatus.ACTIVE
        ? AccountStatus.INACTIVE
        : AccountStatus.ACTIVE;
    const updated = studentService.toggleStudentStatus(student.id, nextStatus);
    setStudents(updated);
    toast.success(
      nextStatus === AccountStatus.INACTIVE
        ? 'Student deactivated'
        : 'Student reactivated',
      {
        description: `${student.name} (${student.studentId}) is now ${nextStatus}.`,
      }
    );
  };

  const handleBulkImport = (rows: StudentFormValues[]) => {
    const result = studentService.bulkImportStudents(rows);
    setStudents(result.students);
    if (result.skippedCount > 0) {
      toast.success(`Imported ${result.importedCount} students`, {
        description: `${result.skippedCount} duplicate row(s) skipped.`,
      });
    } else {
      toast.success(`Imported ${result.importedCount} student${result.importedCount === 1 ? '' : 's'}`);
    }
  };

  const handleExport = () => {
    downloadCsv(
      'meridian-students.csv',
      ['Student ID', 'Full Name', 'Email', 'Department', 'Year', 'Section', 'Batch', 'Account Status'],
      filteredStudents.map((s) => [
        s.studentId ?? '',
        s.name,
        s.email,
        s.department,
        s.year ?? '',
        s.section ?? '',
        s.batch ?? '',
        s.accountStatus ?? AccountStatus.ACTIVE,
      ])
    );
    toast.success(`Exported ${filteredStudents.length} student records`);
  };

  const columns: TableColumn<User>[] = [
    {
      key: 'studentId',
      header: 'Student ID',
      sortable: true,
      sortValue: (row) => row.studentId ?? '',
      cell: (row) => (
        <span className="font-mono text-xs font-medium text-foreground whitespace-nowrap">
          {row.studentId}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Full Name',
      sortable: true,
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="flex items-center gap-2.5 min-w-[180px]">
          <UserAvatar name={row.name} src={row.avatarUrl} size="sm" />
          <span className="font-medium text-foreground whitespace-nowrap">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      sortable: true,
      sortValue: (row) => row.email,
      cell: (row) => (
        <span className="text-sm text-muted-foreground whitespace-nowrap">{row.email}</span>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      sortable: true,
      sortValue: (row) => row.department,
      cell: (row) => (
        <span className="text-sm text-foreground whitespace-nowrap">{row.department}</span>
      ),
    },
    {
      key: 'year',
      header: 'Year',
      sortable: true,
      sortValue: (row) => row.year ?? '',
      cell: (row) => (
        <span className="text-xs text-foreground whitespace-nowrap">{row.year ?? '—'}</span>
      ),
    },
    {
      key: 'section',
      header: 'Section',
      align: 'center',
      sortable: true,
      sortValue: (row) => row.section ?? '',
      cell: (row) => (
        <span className="font-mono text-xs text-foreground">{row.section ?? '—'}</span>
      ),
    },
    {
      key: 'batch',
      header: 'Batch',
      sortable: true,
      sortValue: (row) => row.batch ?? '',
      cell: (row) => (
        <span className="font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {row.batch ?? '—'}
        </span>
      ),
    },
    {
      key: 'accountStatus',
      header: 'Account Status',
      sortable: true,
      sortValue: (row) => row.accountStatus ?? AccountStatus.ACTIVE,
      cell: (row) => (
        <StatusBadge status={row.accountStatus ?? AccountStatus.ACTIVE} />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => {
        const isActive = (row.accountStatus ?? AccountStatus.ACTIVE) === AccountStatus.ACTIVE;
        return (
          <div
            className="inline-flex items-center justify-end gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="ghost"
              size="icon-sm"
              title="View profile"
              aria-label={`View ${row.name}`}
              onClick={() => navigate(`/admin/students/${row.id}`)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              title="Edit details"
              aria-label={`Edit ${row.name}`}
              onClick={() => {
                setEditingStudent(row);
                setFormOpen(true);
              }}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              title={isActive ? 'Deactivate student' : 'Reactivate student'}
              aria-label={isActive ? `Deactivate ${row.name}` : `Reactivate ${row.name}`}
              className={
                isActive
                  ? 'text-muted-foreground hover:text-destructive'
                  : 'text-muted-foreground hover:text-[#15803d]'
              }
              onClick={() => setStatusTarget(row)}
            >
              {isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Management"
        description="Manage enrolled students, filter cohorts, import rosters via CSV, and inspect individual academic profiles."
        actions={
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              Bulk import CSV
            </Button>
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </Button>
            <Button
              onClick={() => {
                setEditingStudent(null);
                setFormOpen(true);
              }}
              className="bg-[#0F2544] text-white hover:bg-[#173663]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Student
            </Button>
          </>
        }
      />

      {/* Quick summary metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Roster"
          value={students.length}
          helper={`${filteredStudents.length} matching current filters`}
        />
        <StatCard
          label="Active Accounts"
          value={activeCount}
          helper="Eligible for assessments"
          trend={{ label: `${Math.round((activeCount / Math.max(students.length, 1)) * 100)}% active`, tone: 'positive' }}
        />
        <StatCard
          label="Inactive Accounts"
          value={inactiveCount}
          helper="Deactivated or on academic hold"
        />
      </div>

      {/* Filter toolbar + DataTable */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger aria-label="Filter by department">
              <SelectValue placeholder="All departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {STUDENT_DEPARTMENTS.map((dept) => (
                <SelectItem key={dept} value={dept}>
                  {dept}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={yearFilter} onValueChange={setYearFilter}>
            <SelectTrigger aria-label="Filter by year">
              <SelectValue placeholder="All years" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              {STUDENT_YEARS.map((year) => (
                <SelectItem key={year} value={year}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sectionFilter} onValueChange={setSectionFilter}>
            <SelectTrigger aria-label="Filter by section">
              <SelectValue placeholder="All sections" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sections</SelectItem>
              {STUDENT_SECTIONS.map((sec) => (
                <SelectItem key={sec} value={sec}>
                  Section {sec}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={batchFilter} onValueChange={setBatchFilter}>
            <SelectTrigger aria-label="Filter by batch">
              <SelectValue placeholder="All batches" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Batches</SelectItem>
              {STUDENT_BATCHES.map((batch) => (
                <SelectItem key={batch} value={batch}>
                  {batch}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
            className="w-full"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset filters
          </Button>
        </div>

        <DataTable
          data={filteredStudents}
          columns={columns}
          pageSize={8}
          onRowClick={(student) => navigate(`/admin/students/${student.id}`)}
          searchPlaceholder="Search students by ID, name, or email…"
          searchFilter={(row, q) =>
            row.name.toLowerCase().includes(q) ||
            row.email.toLowerCase().includes(q) ||
            (row.studentId ?? '').toLowerCase().includes(q)
          }
          emptyTitle="No students match your filters"
          emptyDescription="Try clearing search or changing the department, year, section, or batch filter."
        />
      </div>

      {/* Add / Edit Student Modal */}
      <StudentFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        student={editingStudent}
        onSave={handleSaveStudent}
      />

      {/* Bulk CSV Import Modal */}
      <BulkImportStudentsModal
        open={importOpen}
        onOpenChange={setImportOpen}
        onImport={handleBulkImport}
      />

      {/* Deactivate / Reactivate Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={
          (statusTarget?.accountStatus ?? AccountStatus.ACTIVE) === AccountStatus.ACTIVE
            ? 'Deactivate student account?'
            : 'Reactivate student account?'
        }
        description={
          statusTarget
            ? (statusTarget.accountStatus ?? AccountStatus.ACTIVE) === AccountStatus.ACTIVE
              ? `${statusTarget.name} (${statusTarget.studentId}) will be marked Inactive and paused from upcoming assessments.`
              : `${statusTarget.name} (${statusTarget.studentId}) will regain Active access to assessments.`
            : ''
        }
        confirmLabel={
          (statusTarget?.accountStatus ?? AccountStatus.ACTIVE) === AccountStatus.ACTIVE
            ? 'Deactivate'
            : 'Reactivate'
        }
        destructive={
          (statusTarget?.accountStatus ?? AccountStatus.ACTIVE) === AccountStatus.ACTIVE
        }
        onConfirm={() => {
          if (statusTarget) handleToggleStatus(statusTarget);
        }}
      />
    </div>
  );
}
