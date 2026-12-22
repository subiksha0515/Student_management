import { useMemo, useState } from 'react';
import { Eye, FolderPlus, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { SearchInput } from '@/src/components/common/SearchInput';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { QuestionEditorModal } from '@/src/components/mcq/QuestionEditorModal';
import { QuestionPreviewModal } from '@/src/components/mcq/QuestionPreviewModal';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { mcqService } from '@/src/services/mcqService';
import {
  DifficultyLevel,
  QuestionType,
  type McqQuestion,
  type QuestionCategory,
} from '@/src/types';

export function AdminQuestionBankPage() {
  const [questions, setQuestions] = useState<McqQuestion[]>(() =>
    mcqService.getQuestions()
  );
  const [categories, setCategories] = useState<QuestionCategory[]>(() =>
    mcqService.getCategories()
  );

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');

  // Modals
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<McqQuestion | null>(null);
  const [previewQuestion, setPreviewQuestion] = useState<McqQuestion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<McqQuestion | null>(null);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (difficultyFilter !== 'all' && item.difficulty !== difficultyFilter) return false;
      if (
        q &&
        !item.prompt.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [questions, search, categoryFilter, typeFilter, difficultyFilter]);

  const hasFilters =
    search !== '' ||
    categoryFilter !== 'all' ||
    typeFilter !== 'all' ||
    difficultyFilter !== 'all';

  const handleSaveQuestion = (
    payload: Omit<McqQuestion, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    mcqService.saveQuestion(payload, existingId);
    setQuestions(mcqService.getQuestions());
    toast.success(existingId ? 'Question updated' : 'Question added to bank');
  };

  const handleDeleteQuestion = (item: McqQuestion) => {
    const updated = mcqService.deleteQuestion(item.id);
    setQuestions(updated);
    toast.success('Question deleted from bank');
  };

  const handleAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) {
      toast.error('Enter a category name.');
      return;
    }
    try {
      mcqService.addCategory(trimmed, newCategoryDesc);
      setCategories(mcqService.getCategories());
      setNewCategoryName('');
      setNewCategoryDesc('');
      toast.success(`Category "${trimmed}" created`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to add category.');
    }
  };

  const handleDeleteCategory = (cat: QuestionCategory) => {
    const inUse = questions.some((q) => q.category === cat.name);
    if (inUse) {
      toast.error(`Cannot remove "${cat.name}" while questions belong to it.`);
      return;
    }
    const updated = mcqService.deleteCategory(cat.id);
    setCategories(updated);
    if (categoryFilter === cat.name) setCategoryFilter('all');
    toast.info(`Removed category "${cat.name}"`);
  };

  const imageBasedCount = questions.filter((q) => q.type === QuestionType.IMAGE_BASED).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Question Bank"
        description="Search, filter, organize categories, and author reusable MCQ items across assessments."
        actions={
          <>
            <Button variant="outline" onClick={() => setCategoryModalOpen(true)}>
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              Manage categories
            </Button>
            <Button
              onClick={() => {
                setEditingQuestion(null);
                setEditorOpen(true);
              }}
              className="bg-[#0F2544] text-white hover:bg-[#173663]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add question
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Questions"
          value={questions.length}
          helper={`${filteredQuestions.length} matching filters`}
        />
        <StatCard
          label="Categories"
          value={categories.length}
          helper="Subject taxonomy groups"
        />
        <StatCard
          label="Image-based Items"
          value={imageBasedCount}
          helper="Diagrams & visual prompts"
        />
      </div>

      {/* Search and Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search question prompt…"
          className="lg:col-span-2"
        />

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger aria-label="Filter by category">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.name}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger aria-label="Filter by question type">
            <SelectValue placeholder="Question type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.values(QuestionType).map((qt) => (
              <SelectItem key={qt} value={qt}>
                {qt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
            <SelectTrigger aria-label="Filter by difficulty">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Difficulty</SelectItem>
              {Object.values(DifficultyLevel).map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button
              variant="outline"
              size="icon"
              title="Reset filters"
              aria-label="Reset filters"
              onClick={() => {
                setSearch('');
                setCategoryFilter('all');
                setTypeFilter('all');
                setDifficultyFilter('all');
              }}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Question Cards */}
      {filteredQuestions.length === 0 ? (
        <EmptyState
          title="No questions found"
          description="Try clearing search or adjusting category, type, and difficulty filters."
        />
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.difficulty}</span>
                    <Badge variant="info">{item.marks} marks</Badge>
                    {item.negativeMarking && (
                      <Badge variant="warning">-{item.negativeMarksValue} negative</Badge>
                    )}
                  </div>
                  <p className="text-sm font-medium text-foreground leading-relaxed">
                    {item.prompt}
                  </p>
                  {item.imageUrl && (
                    <div className="inline-block overflow-hidden rounded-md border border-border bg-[#f8fafc] p-2">
                      <img
                        src={item.imageUrl}
                        alt={item.imageCaption ?? 'Question visual'}
                        referrerPolicy="no-referrer"
                        className="h-20 w-auto object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Preview question"
                    onClick={() => setPreviewQuestion(item)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Edit question"
                    onClick={() => {
                      setEditingQuestion(item);
                      setEditorOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Delete question"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Manage Categories Dialog */}
      <Dialog open={categoryModalOpen} onOpenChange={setCategoryModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage question categories</DialogTitle>
            <DialogDescription>
              Create or remove subject categories used across the Question Bank and MCQ wizard.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2.5 rounded-md border border-border bg-[#f8fafc] p-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Category name</Label>
                <Input
                  id="cat-name"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g., Computer Networks"
                  className="bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-desc">Description</Label>
                <Input
                  id="cat-desc"
                  value={newCategoryDesc}
                  onChange={(e) => setNewCategoryDesc(e.target.value)}
                  placeholder="Optional scope summary"
                  className="bg-white"
                />
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleAddCategory}
                className="bg-[#0F2544] text-white hover:bg-[#173663]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add category
              </Button>
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-border rounded-md border border-border">
              {categories.map((cat) => {
                const count = questions.filter((q) => q.category === cat.name).length;
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">{cat.name}</div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {count} question{count === 1 ? '' : 's'}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title={count > 0 ? 'Category in use' : 'Remove category'}
                      onClick={() => handleDeleteCategory(cat)}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          <DialogFooter>
            <Button onClick={() => setCategoryModalOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <QuestionEditorModal
        open={editorOpen}
        onOpenChange={setEditorOpen}
        categories={categories}
        initialQuestion={editingQuestion}
        onSave={handleSaveQuestion}
      />

      <QuestionPreviewModal
        open={Boolean(previewQuestion)}
        onOpenChange={(open) => !open && setPreviewQuestion(null)}
        question={previewQuestion}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete question?"
        description="This removes the selected question from the Question Bank."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleteTarget) handleDeleteQuestion(deleteTarget);
        }}
      />
    </div>
  );
}
