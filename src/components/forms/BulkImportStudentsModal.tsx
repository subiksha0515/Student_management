import { useRef, useState, type ChangeEvent } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Textarea } from '@/src/components/ui/textarea';
import { Label } from '@/src/components/ui/label';
import { Badge } from '@/src/components/ui/badge';
import { SAMPLE_STUDENT_CSV_TEMPLATE } from '@/src/data/mockPortalSettings';
import { downloadCsv } from '@/src/utils/format';
import { studentFormSchema, type StudentFormValues } from '@/src/utils/validation';

interface ParsedCsvRow {
  lineNumber: number;
  raw: string;
  valid: boolean;
  error?: string;
  data?: StudentFormValues;
}

interface BulkImportStudentsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (rows: StudentFormValues[]) => void;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeYear(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.startsWith('1')) return '1st Year';
  if (lower.startsWith('2')) return '2nd Year';
  if (lower.startsWith('3')) return '3rd Year';
  if (lower.startsWith('4')) return '4th Year';
  return raw;
}

function parseCsvText(csvText: string): ParsedCsvRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstLower = lines[0].toLowerCase();
  const hasHeader =
    firstLower.includes('studentid') ||
    firstLower.includes('student id') ||
    firstLower.includes('email');

  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines.map((raw, index) => {
    const cols = splitCsvLine(raw);
    const candidate = {
      studentId: cols[0] ?? '',
      name: cols[1] ?? '',
      email: cols[2] ?? '',
      department: cols[3] ?? 'Computer Science',
      year: normalizeYear(cols[4] ?? '1st Year'),
      section: (cols[5] ?? 'A').toUpperCase().replace('SECTION', '').trim(),
      batch: (cols[6] ?? '2026–2030').replace('-', '–'),
      accountStatus:
        (cols[7] ?? 'Active').toLowerCase() === 'inactive' ? 'Inactive' : 'Active',
    };

    const parsed = studentFormSchema.safeParse(candidate);
    if (!parsed.success) {
      return {
        lineNumber: index + (hasHeader ? 2 : 1),
        raw,
        valid: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid row format.',
      };
    }

    return {
      lineNumber: index + (hasHeader ? 2 : 1),
      raw,
      valid: true,
      data: parsed.data,
    };
  });
}

export function BulkImportStudentsModal({
  open,
  onOpenChange,
  onImport,
}: BulkImportStudentsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);

  const parsedRows = parseCsvText(csvText);
  const validRows = parsedRows.filter((r) => r.valid && r.data).map((r) => r.data!);
  const invalidCount = parsedRows.length - validRows.length;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result ?? ''));
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    downloadCsv(
      'meridian-student-import-template.csv',
      ['studentId', 'name', 'email', 'department', 'year', 'section', 'batch', 'accountStatus'],
      [
        ['MRD-2026-0601', 'Olivia Bennett', 'o.bennett@meridian.edu', 'Computer Science', '1st Year', 'A', '2026–2030', 'Active'],
        ['MRD-2026-0602', 'Rohan Kulkarni', 'r.kulkarni@meridian.edu', 'Data Science', '2nd Year', 'B', '2025–2029', 'Active'],
      ]
    );
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setCsvText('');
      setFileName(null);
    }
    onOpenChange(nextOpen);
  };

  const handleConfirmImport = () => {
    if (validRows.length === 0) return;
    onImport(validRows);
    handleClose(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Bulk import students via CSV</DialogTitle>
          <DialogDescription>
            Upload a CSV file or paste rows below to validate and import multiple students at once.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-[#f8fafc] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white border border-border text-[#0F2544]">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-foreground truncate">
                  {fileName ?? 'Choose a .csv file'}
                </div>
                <div className="text-xs text-muted-foreground">
                  Columns: studentId, name, email, department, year, section, batch, accountStatus
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Select CSV
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDownloadTemplate}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Template
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="csv-paste">Or paste CSV rows</Label>
              <button
                type="button"
                onClick={() => {
                  setCsvText(SAMPLE_STUDENT_CSV_TEMPLATE);
                  setFileName('sample-preview.csv');
                }}
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Load sample rows
              </button>
            </div>
            <Textarea
              id="csv-paste"
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={SAMPLE_STUDENT_CSV_TEMPLATE}
              className="font-mono text-xs"
            />
          </div>

          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">Validation preview</span>
                <div className="flex items-center gap-2">
                  <Badge variant="success">{validRows.length} valid</Badge>
                  {invalidCount > 0 && (
                    <Badge variant="destructive">{invalidCount} invalid</Badge>
                  )}
                </div>
              </div>
              <div className="max-h-44 overflow-y-auto rounded-md border border-border divide-y divide-border text-xs">
                {parsedRows.map((row) => (
                  <div
                    key={row.lineNumber}
                    className="flex items-center justify-between gap-3 px-3 py-2"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-mono text-muted-foreground mr-2">
                        L{row.lineNumber}
                      </span>
                      {row.valid && row.data ? (
                        <span className="text-foreground">
                          <span className="font-mono">{row.data.studentId}</span> · {row.data.name} ·{' '}
                          {row.data.department} ({row.data.year}, Sec {row.data.section})
                        </span>
                      ) : (
                        <span className="text-destructive">{row.error}</span>
                      )}
                    </div>
                    <Badge variant={row.valid ? 'success' : 'destructive'}>
                      {row.valid ? 'Ready' : 'Error'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleClose(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={validRows.length === 0}
            onClick={handleConfirmImport}
            className="bg-[#0F2544] text-white hover:bg-[#173663]"
          >
            Import {validRows.length > 0 ? `${validRows.length} student${validRows.length === 1 ? '' : 's'}` : 'students'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
