import {
  AssessmentStatus,
  DifficultyLevel,
  ProgrammingLanguage,
  type CodingTestCase,
  type PublicCodingQuestion,
} from '@/src/types';

/** Public problem definitions — zero hidden test case data lives in this dataset. */
export const INITIAL_PUBLIC_CODING_QUESTIONS: PublicCodingQuestion[] = [
  {
    id: 'cod-3101',
    code: 'COD-3101',
    title: 'Two Sum Index Pair',
    description:
      'Given an array of integers nums and an integer target, find the zero-based indices of the two distinct elements whose sum equals target. Print the two indices in ascending order separated by a single space.',
    difficulty: DifficultyLevel.EASY,
    languages: [
      ProgrammingLanguage.PYTHON,
      ProgrammingLanguage.JAVA,
      ProgrammingLanguage.CPP,
    ],
    inputFormat:
      'Line 1: Two space-separated integers n and target.\nLine 2: n space-separated integers representing nums.',
    outputFormat:
      'Two space-separated integers i and j (i < j) such that nums[i] + nums[j] == target.',
    constraints:
      '2 <= n <= 10^5\n-10^9 <= nums[i] <= 10^9\n-10^9 <= target <= 10^9\nExactly one valid solution exists.',
    sampleInput: '4 9\n2 7 11 15',
    sampleOutput: '0 1',
    timeLimitSeconds: 2,
    memoryLimitMb: 256,
    maxMarks: 20,
    publicTestCases: [
      {
        id: 'tc-3101-p1',
        name: 'Basic positive pair',
        input: '4 9\n2 7 11 15',
        expectedOutput: '0 1',
        marks: 4,
        enabled: true,
        visibility: 'public',
      },
      {
        id: 'tc-3101-p2',
        name: 'Middle elements sum',
        input: '3 6\n3 2 4',
        expectedOutput: '1 2',
        marks: 4,
        enabled: true,
        visibility: 'public',
      },
    ],
    status: AssessmentStatus.PUBLISHED,
    createdAt: '2026-12-10T09:00:00Z',
    updatedAt: '2026-12-15T14:20:00Z',
  },
  {
    id: 'cod-3102',
    code: 'COD-3102',
    title: 'Balanced Brackets Validator',
    description:
      'Determine whether a given string containing only the bracket characters (), {}, and [] is properly balanced. Every opening bracket must be closed by the same type of bracket in the correct LIFO order.',
    difficulty: DifficultyLevel.MEDIUM,
    languages: [
      ProgrammingLanguage.PYTHON,
      ProgrammingLanguage.JAVA,
      ProgrammingLanguage.CPP,
    ],
    inputFormat: 'A single line containing a non-empty string s of bracket characters.',
    outputFormat: 'Print YES if the string is balanced, otherwise print NO.',
    constraints: '1 <= |s| <= 2 * 10^5\ns[i] is one of (, ), {, }, [, ].',
    sampleInput: '{[()]}',
    sampleOutput: 'YES',
    timeLimitSeconds: 1.5,
    memoryLimitMb: 256,
    maxMarks: 25,
    publicTestCases: [
      {
        id: 'tc-3102-p1',
        name: 'Nested valid brackets',
        input: '{[()]}',
        expectedOutput: 'YES',
        marks: 5,
        enabled: true,
        visibility: 'public',
      },
      {
        id: 'tc-3102-p2',
        name: 'Mismatched closing bracket',
        input: '([)]',
        expectedOutput: 'NO',
        marks: 5,
        enabled: true,
        visibility: 'public',
      },
    ],
    status: AssessmentStatus.PUBLISHED,
    createdAt: '2026-12-12T11:30:00Z',
    updatedAt: '2026-12-16T09:45:00Z',
  },
  {
    id: 'cod-3103',
    code: 'COD-3103',
    title: 'Shortest Path in Weighted Grid',
    description:
      'Given an R x C grid where each cell holds a non-negative traversal cost, compute the minimum total cost required to travel from the top-left cell (0, 0) to the bottom-right cell (R-1, C-1) moving only up, down, left, or right.',
    difficulty: DifficultyLevel.HARD,
    languages: [ProgrammingLanguage.CPP, ProgrammingLanguage.JAVA],
    inputFormat:
      'Line 1: Two integers R and C.\nNext R lines: C space-separated non-negative integers representing cell weights.',
    outputFormat: 'A single integer denoting the minimum path cost.',
    constraints: '1 <= R, C <= 500\n0 <= grid[r][c] <= 10^4',
    sampleInput: '3 3\n1 3 1\n1 5 1\n4 2 1',
    sampleOutput: '7',
    timeLimitSeconds: 3,
    memoryLimitMb: 512,
    maxMarks: 40,
    publicTestCases: [
      {
        id: 'tc-3103-p1',
        name: '3x3 standard grid',
        input: '3 3\n1 3 1\n1 5 1\n4 2 1',
        expectedOutput: '7',
        marks: 5,
        enabled: true,
        visibility: 'public',
      },
      {
        id: 'tc-3103-p2',
        name: 'Single cell grid',
        input: '1 1\n42',
        expectedOutput: '42',
        marks: 5,
        enabled: true,
        visibility: 'public',
      },
    ],
    status: AssessmentStatus.DRAFT,
    createdAt: '2026-12-18T16:15:00Z',
    updatedAt: '2026-12-19T10:10:00Z',
  },
  {
    id: 'cod-3104',
    code: 'COD-3104',
    title: 'Merge Overlapping Intervals',
    description:
      'Given a collection of closed intervals [start, end], merge all overlapping intervals and print the resulting disjoint intervals sorted by start time.',
    difficulty: DifficultyLevel.MEDIUM,
    languages: [ProgrammingLanguage.PYTHON, ProgrammingLanguage.JAVA],
    inputFormat:
      'Line 1: Integer n.\nNext n lines: Two space-separated integers start and end.',
    outputFormat:
      'Each merged interval on its own line as two space-separated integers, sorted ascending.',
    constraints: '1 <= n <= 10^5\n0 <= start <= end <= 10^9',
    sampleInput: '4\n1 3\n2 6\n8 10\n15 18',
    sampleOutput: '1 6\n8 10\n15 18',
    timeLimitSeconds: 2,
    memoryLimitMb: 256,
    maxMarks: 30,
    publicTestCases: [
      {
        id: 'tc-3104-p1',
        name: 'Partial overlap sequence',
        input: '4\n1 3\n2 6\n8 10\n15 18',
        expectedOutput: '1 6\n8 10\n15 18',
        marks: 5,
        enabled: true,
        visibility: 'public',
      },
      {
        id: 'tc-3104-p2',
        name: 'Touching endpoints',
        input: '2\n1 4\n4 5',
        expectedOutput: '1 5',
        marks: 5,
        enabled: true,
        visibility: 'public',
      },
    ],
    status: AssessmentStatus.PUBLISHED,
    createdAt: '2026-12-14T13:00:00Z',
    updatedAt: '2026-12-17T11:25:00Z',
  },
];

/**
 * ADMIN-ONLY hidden test case map stored separately from public definitions.
 * Never import this directly into student-facing components.
 */
export const INITIAL_ADMIN_HIDDEN_TEST_CASES: Record<string, CodingTestCase[]> = {
  'cod-3101': [
    {
      id: 'tc-3101-h1',
      name: 'Duplicate values edge case',
      input: '2 6\n3 3',
      expectedOutput: '0 1',
      marks: 4,
      enabled: true,
      visibility: 'hidden',
    },
    {
      id: 'tc-3101-h2',
      name: 'Negative integers pair',
      input: '5 -8\n-1 -2 -3 -4 -5',
      expectedOutput: '2 4',
      marks: 4,
      enabled: true,
      visibility: 'hidden',
    },
    {
      id: 'tc-3101-h3',
      name: 'Large magnitude values',
      input: '4 1000000000\n500000000 12 499999999 500000000',
      expectedOutput: '0 3',
      marks: 4,
      enabled: true,
      visibility: 'hidden',
    },
  ],
  'cod-3102': [
    {
      id: 'tc-3102-h1',
      name: 'Odd length string',
      input: '(((',
      expectedOutput: 'NO',
      marks: 5,
      enabled: true,
      visibility: 'hidden',
    },
    {
      id: 'tc-3102-h2',
      name: 'Deeply nested sequence',
      input: '([{[()]}])',
      expectedOutput: 'YES',
      marks: 5,
      enabled: true,
      visibility: 'hidden',
    },
    {
      id: 'tc-3102-h3',
      name: 'Closing before opening',
      input: ')([]',
      expectedOutput: 'NO',
      marks: 5,
      enabled: true,
      visibility: 'hidden',
    },
  ],
  'cod-3103': [
    {
      id: 'tc-3103-h1',
      name: 'Backtracking cheaper path',
      input: '3 4\n1 100 1 1\n1 1 1 100\n100 100 1 1',
      expectedOutput: '6',
      marks: 10,
      enabled: true,
      visibility: 'hidden',
    },
    {
      id: 'tc-3103-h2',
      name: 'Zero-cost corridor',
      input: '2 3\n0 0 0\n5 5 0',
      expectedOutput: '0',
      marks: 10,
      enabled: true,
      visibility: 'hidden',
    },
    {
      id: 'tc-3103-h3',
      name: 'Uniform weight matrix',
      input: '4 4\n2 2 2 2\n2 2 2 2\n2 2 2 2\n2 2 2 2',
      expectedOutput: '14',
      marks: 10,
      enabled: true,
      visibility: 'hidden',
    },
  ],
  'cod-3104': [
    {
      id: 'tc-3104-h1',
      name: 'Unsorted input intervals',
      input: '4\n8 10\n1 4\n2 3\n15 18',
      expectedOutput: '1 4\n8 10\n15 18',
      marks: 10,
      enabled: true,
      visibility: 'hidden',
    },
    {
      id: 'tc-3104-h2',
      name: 'All intervals merge into one',
      input: '3\n1 10\n2 5\n6 9',
      expectedOutput: '1 10',
      marks: 10,
      enabled: true,
      visibility: 'hidden',
    },
  ],
};

/** Generates starter template snippets for previewing supported languages. */
export function getStarterTemplate(
  language: ProgrammingLanguage,
  title: string
): string {
  const safeComment = title || 'Coding Problem';
  switch (language) {
    case ProgrammingLanguage.PYTHON:
      return `# ${safeComment}\nimport sys\n\ndef solve() -> None:\n    data = sys.stdin.read().strip().split()\n    if not data:\n        return\n    # Write your solution here\n\nif __name__ == "__main__":\n    solve()\n`;
    case ProgrammingLanguage.JAVA:
      return `// ${safeComment}\nimport java.io.*;\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) throws IOException {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        // Write your solution here\n    }\n}\n`;
    case ProgrammingLanguage.CPP:
    default:
      return `// ${safeComment}\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    // Write your solution here\n    return 0;\n}\n`;
  }
}
