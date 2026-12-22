import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AlertCircle, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Checkbox } from '@/src/components/ui/checkbox';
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
import { Textarea } from '@/src/components/ui/textarea';
import {
  DifficultyLevel,
  QuestionType,
  type McqOption,
  type McqQuestion,
  type QuestionCategory,
} from '@/src/types';

interface QuestionEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: QuestionCategory[];
  initialQuestion?: McqQuestion | null;
  defaultCategory?: string;
  onSave: (question: Omit<McqQuestion, 'id' | 'createdAt'>, existingId?: string) => void;
}

function createEmptyOptions(type: QuestionType): McqOption[] {
  if (type === QuestionType.TRUE_FALSE) {
    return [
      { id: 'tf-true', text: 'True', isCorrect: true },
      { id: 'tf-false', text: 'False', isCorrect: false },
    ];
  }
  return [
    { id: `opt-${Date.now()}-1`, text: '', isCorrect: true },
    { id: `opt-${Date.now()}-2`, text: '', isCorrect: false },
    { id: `opt-${Date.now()}-3`, text: '', isCorrect: false },
    { id: `opt-${Date.now()}-4`, text: '', isCorrect: false },
  ];
}

export function QuestionEditorModal({
  open,
  onOpenChange,
  categories,
  initialQuestion,
  defaultCategory,
  onSave,
}: QuestionEditorModalProps) {
  const isEditing = Boolean(initialQuestion);
  const fileRef = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<QuestionType>(QuestionType.SINGLE_CHOICE);
  const [prompt, setPrompt] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(DifficultyLevel.MEDIUM);
  const [category, setCategory] = useState('');
  const [marks, setMarks] = useState<number>(2);
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [negativeMarksValue, setNegativeMarksValue] = useState<number>(0.5);
  const [imageUrl, setImageUrl] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [explanation, setExplanation] = useState('');
  const [options, setOptions] = useState<McqOption[]>(() =>
    createEmptyOptions(QuestionType.SINGLE_CHOICE)
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialQuestion) {
      setType(initialQuestion.type);
      setPrompt(initialQuestion.prompt);
      setDifficulty(initialQuestion.difficulty);
      setCategory(initialQuestion.category);
      setMarks(initialQuestion.marks);
      setNegativeMarking(initialQuestion.negativeMarking);
      setNegativeMarksValue(initialQuestion.negativeMarksValue);
      setImageUrl(initialQuestion.imageUrl ?? '');
      setImageCaption(initialQuestion.imageCaption ?? '');
      setExplanation(initialQuestion.explanation ?? '');
      setOptions(initialQuestion.options.map((o) => ({ ...o })));
    } else {
      setType(QuestionType.SINGLE_CHOICE);
      setPrompt('');
      setDifficulty(DifficultyLevel.MEDIUM);
      setCategory(defaultCategory || categories[0]?.name || 'General');
      setMarks(2);
      setNegativeMarking(false);
      setNegativeMarksValue(0.5);
      setImageUrl('');
      setImageCaption('');
      setExplanation('');
      setOptions(createEmptyOptions(QuestionType.SINGLE_CHOICE));
    }
  }, [open, initialQuestion, categories, defaultCategory]);

  const handleTypeChange = (nextType: QuestionType) => {
    setType(nextType);
    setError(null);
    if (nextType === QuestionType.TRUE_FALSE) {
      setOptions(createEmptyOptions(QuestionType.TRUE_FALSE));
    } else if (type === QuestionType.TRUE_FALSE) {
      setOptions(createEmptyOptions(nextType));
    } else if (nextType !== QuestionType.MULTIPLE_CHOICE) {
      // Ensure at most one option stays selected when switching back to single-answer
      let foundCorrect = false;
      setOptions((prev) =>
        prev.map((opt) => {
          if (opt.isCorrect && !foundCorrect) {
            foundCorrect = true;
            return opt;
          }
          return { ...opt, isCorrect: false };
        })
      );
    }
  };

  const handleOptionCorrectToggle = (optionId: string) => {
    if (type === QuestionType.MULTIPLE_CHOICE) {
      setOptions((prev) =>
        prev.map((opt) =>
          opt.id === optionId ? { ...opt, isCorrect: !opt.isCorrect } : opt
        )
      );
    } else {
      setOptions((prev) =>
        prev.map((opt) => ({ ...opt, isCorrect: opt.id === optionId }))
      );
    }
  };

  const handleOptionTextChange = (optionId: string, text: string) => {
    setOptions((prev) =>
      prev.map((opt) => (opt.id === optionId ? { ...opt, text } : opt))
    );
  };

  const handleAddOption = () => {
    setOptions((prev) => [
      ...prev,
      { id: `opt-${Date.now()}`, text: '', isCorrect: false },
    ]);
  };

  const handleRemoveOption = (optionId: string) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((opt) => opt.id !== optionId));
  };

  const handleImageFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageUrl(String(reader.result ?? ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    const trimmedPrompt = prompt.trim();
    if (trimmedPrompt.length < 6) {
      setError('Enter a clear question prompt (at least 6 characters).');
      return;
    }
    if (type === QuestionType.IMAGE_BASED && !imageUrl.trim()) {
      setError('Upload an image or provide an image URL for an image-based question.');
      return;
    }
    const cleanOptions = options.map((o) => ({ ...o, text: o.text.trim() }));
    if (cleanOptions.length < 2 || cleanOptions.some((o) => !o.text)) {
      setError('Every answer option must contain text (minimum 2 options).');
      return;
    }
    if (!cleanOptions.some((o) => o.isCorrect)) {
      setError('Select at least one correct answer option.');
      return;
    }
    if (!Number.isFinite(marks) || marks <= 0) {
      setError('Question marks must be greater than 0.');
      return;
    }
    if (negativeMarking && (!Number.isFinite(negativeMarksValue) || negativeMarksValue < 0 || negativeMarksValue > marks)) {
      setError('Negative marking deduction must be between 0 and the question marks.');
      return;
    }

    onSave(
      {
        prompt: trimmedPrompt,
        type,
        difficulty,
        category: category || categories[0]?.name || 'General',
        marks: Number(marks),
        negativeMarking,
        negativeMarksValue: negativeMarking ? Number(negativeMarksValue) : 0,
        imageUrl: type === QuestionType.IMAGE_BASED ? imageUrl.trim() : undefined,
        imageCaption: type === QuestionType.IMAGE_BASED ? imageCaption.trim() || undefined : undefined,
        explanation: explanation.trim() || undefined,
        options: cleanOptions,
      },
      initialQuestion?.id
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit question' : 'Add question'}</DialogTitle>
          <DialogDescription>
            Configure the question type, answer options, marks, and optional negative marking.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Type, Difficulty, Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="q-type">Question type</Label>
              <Select
                value={type}
                onValueChange={(value) => handleTypeChange(value as QuestionType)}
              >
                <SelectTrigger id="q-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(QuestionType).map((qt) => (
                    <SelectItem key={qt} value={qt}>
                      {qt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="q-diff">Difficulty</Label>
              <Select
                value={difficulty}
                onValueChange={(value) => setDifficulty(value as DifficultyLevel)}
              >
                <SelectTrigger id="q-diff">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(DifficultyLevel).map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="q-cat">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="q-cat">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Prompt */}
          <div className="space-y-1.5">
            <Label htmlFor="q-prompt">Question prompt</Label>
            <Textarea
              id="q-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setError(null);
              }}
              placeholder="Write a clear, unambiguous question statement…"
            />
          </div>

          {/* Image attachment for Image-based questions */}
          {type === QuestionType.IMAGE_BASED && (
            <div className="space-y-3 rounded-md border border-border bg-[#f8fafc] p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Label htmlFor="q-img-url">Reference image</Label>
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Upload image
                  </Button>
                </div>
              </div>
              <Input
                id="q-img-url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Paste image URL or upload a local file"
                className="bg-white text-xs font-mono"
              />
              <Input
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="Optional figure caption (e.g., Figure 1: Binary search tree)"
                className="bg-white text-xs"
              />
              {imageUrl && (
                <div className="overflow-hidden rounded-md border border-border bg-white p-2">
                  <img
                    src={imageUrl}
                    alt={imageCaption || 'Question attachment preview'}
                    referrerPolicy="no-referrer"
                    className="mx-auto max-h-40 object-contain"
                  />
                </div>
              )}
            </div>
          )}

          {/* Answer Options */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Label>
                Answer options{' '}
                <span className="font-normal text-xs text-muted-foreground">
                  ({type === QuestionType.MULTIPLE_CHOICE ? 'check all correct answers' : 'select one correct answer'})
                </span>
              </Label>
              {type !== QuestionType.TRUE_FALSE && options.length < 6 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddOption}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add option
                </Button>
              )}
            </div>

            <div className="space-y-2">
              {options.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-2.5">
                  {type === QuestionType.MULTIPLE_CHOICE ? (
                    <Checkbox
                      checked={opt.isCorrect}
                      onCheckedChange={() => handleOptionCorrectToggle(opt.id)}
                      aria-label={`Mark option ${idx + 1} as correct`}
                    />
                  ) : (
                    <input
                      type="radio"
                      name="correct-option"
                      checked={opt.isCorrect}
                      onChange={() => handleOptionCorrectToggle(opt.id)}
                      aria-label={`Mark option ${idx + 1} as correct`}
                      className="h-4 w-4 accent-[#0F2544] cursor-pointer shrink-0"
                    />
                  )}
                  <Input
                    value={opt.text}
                    disabled={type === QuestionType.TRUE_FALSE}
                    onChange={(e) => handleOptionTextChange(opt.id, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                    className={
                      opt.isCorrect
                        ? 'border-[#15803d] bg-[#f0fdf4]/40'
                        : ''
                    }
                  />
                  {type !== QuestionType.TRUE_FALSE && options.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove option ${idx + 1}`}
                      onClick={() => handleRemoveOption(opt.id)}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Marks & Negative Marking */}
          <div className="grid grid-cols-1 gap-4 rounded-md border border-border bg-[#f8fafc] p-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="q-marks">Marks</Label>
              <Input
                id="q-marks"
                type="number"
                min={0.5}
                step={0.5}
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value))}
                className="bg-white font-mono tabular-nums"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer select-none">
                <Checkbox
                  checked={negativeMarking}
                  onCheckedChange={(checked) => setNegativeMarking(Boolean(checked))}
                />
                <span>Enable negative marking</span>
              </label>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="q-neg-marks"
                className={!negativeMarking ? 'text-muted-foreground' : ''}
              >
                Deduction per wrong answer
              </Label>
              <Input
                id="q-neg-marks"
                type="number"
                min={0}
                step={0.25}
                disabled={!negativeMarking}
                value={negativeMarking ? negativeMarksValue : 0}
                onChange={(e) => setNegativeMarksValue(Number(e.target.value))}
                className="bg-white font-mono tabular-nums"
              />
            </div>
          </div>

          {/* Explanation */}
          <div className="space-y-1.5">
            <Label htmlFor="q-explanation">Explanation (optional)</Label>
            <Textarea
              id="q-explanation"
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explain why the correct answer is right for post-exam review."
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            className="bg-[#0F2544] text-white hover:bg-[#173663]"
          >
            {isEditing ? 'Save question' : 'Add question'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
