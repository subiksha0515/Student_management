import { MOCK_STUDENTS } from '@/src/data/mockUsers';
import type { AssessmentCatalogItem, StudentReportRecord } from '@/src/types';

export const REPORT_ASSESSMENT_CATALOG: AssessmentCatalogItem[] = [
  {
    id: 'rep-mcq-01',
    title: 'Algorithms Foundations Quiz',
    courseCode: 'CS-301',
    subject: 'Data Structures & Algorithms',
    category: 'MCQ',
    date: '2026-09-18',
    maxScore: 40,
    passThreshold: 60,
  },
  {
    id: 'rep-code-01',
    title: 'Graph Traversal & Shortest Path Lab',
    courseCode: 'CS-301',
    subject: 'Data Structures & Algorithms',
    category: 'Coding',
    date: '2026-10-02',
    maxScore: 100,
    passThreshold: 60,
  },
  {
    id: 'rep-mcq-02',
    title: 'Relational Schema & SQL Midterm',
    courseCode: 'CS-340',
    subject: 'Database Systems',
    category: 'MCQ',
    date: '2026-10-16',
    maxScore: 60,
    passThreshold: 60,
  },
  {
    id: 'rep-code-02',
    title: 'Dynamic Programming Challenge',
    courseCode: 'CS-301',
    subject: 'Data Structures & Algorithms',
    category: 'Coding',
    date: '2026-10-30',
    maxScore: 100,
    passThreshold: 60,
  },
  {
    id: 'rep-proj-01',
    title: 'Query Optimizer Prototype',
    courseCode: 'CS-340',
    subject: 'Database Systems',
    category: 'Project',
    date: '2026-11-12',
    maxScore: 100,
    passThreshold: 60,
  },
  {
    id: 'rep-mcq-03',
    title: 'Statistical Inference Assessment',
    courseCode: 'STAT-210',
    subject: 'Applied Statistics',
    category: 'MCQ',
    date: '2026-11-24',
    maxScore: 50,
    passThreshold: 60,
  },
  {
    id: 'rep-code-03',
    title: 'API Rate Limiter Implementation',
    courseCode: 'SWE-320',
    subject: 'Systems Engineering',
    category: 'Coding',
    date: '2026-12-06',
    maxScore: 100,
    passThreshold: 60,
  },
  {
    id: 'rep-proj-02',
    title: 'Accessible Campus Portal Capstone',
    courseCode: 'DES-204',
    subject: 'Human-Computer Interaction',
    category: 'Project',
    date: '2026-12-16',
    maxScore: 100,
    passThreshold: 60,
  },
];

// Deterministic realistic performance matrix by studentId and assessmentId (percentage 0-100)
const STUDENT_SCORE_MATRIX: Record<string, Record<string, number>> = {
  // Maya Patel — strong in Algorithms/HCI/Coding, slightly weaker in Applied Statistics (realistic insight!)
  'stu-1001': {
    'rep-mcq-01': 90,
    'rep-code-01': 88,
    'rep-mcq-02': 85,
    'rep-code-02': 92,
    'rep-proj-01': 91,
    'rep-mcq-03': 72,
    'rep-code-03': 95,
    'rep-proj-02': 94,
  },
  // Marcus Chen — steady performer
  'stu-1002': {
    'rep-mcq-01': 82,
    'rep-code-01': 84,
    'rep-mcq-02': 78,
    'rep-code-02': 80,
    'rep-proj-01': 86,
    'rep-mcq-03': 76,
    'rep-code-03': 88,
    'rep-proj-02': 85,
  },
  // Hannah Lindholm — top honors performer
  'stu-1003': {
    'rep-mcq-01': 95,
    'rep-code-01': 94,
    'rep-mcq-02': 92,
    'rep-code-02': 96,
    'rep-proj-01': 94,
    'rep-mcq-03': 98,
    'rep-code-03': 91,
    'rep-proj-02': 93,
  },
  // David Okafor — requires improvement
  'stu-1004': {
    'rep-mcq-01': 55,
    'rep-code-01': 48,
    'rep-mcq-02': 60,
    'rep-code-02': 52,
    'rep-proj-01': 62,
    'rep-mcq-03': 50,
    'rep-code-03': 58,
    'rep-proj-02': 64,
  },
  // Sofia Morales — strong in Design/Projects, moderate in Coding
  'stu-1005': {
    'rep-mcq-01': 80,
    'rep-code-01': 72,
    'rep-mcq-02': 83,
    'rep-code-02': 70,
    'rep-proj-01': 88,
    'rep-mcq-03': 82,
    'rep-code-03': 74,
    'rep-proj-02': 96,
  },
  // Liam Gallagher-Shaw — borderline improvement / mid performer
  'stu-1006': {
    'rep-mcq-01': 70,
    'rep-code-01': 64,
    'rep-mcq-02': 73,
    'rep-code-02': 60,
    'rep-proj-01': 74,
    'rep-mcq-03': 78,
    'rep-code-03': 66,
    'rep-proj-02': 72,
  },
  // Aisha Rahman — high performer
  'stu-1007': {
    'rep-mcq-01': 92,
    'rep-code-01': 86,
    'rep-mcq-02': 90,
    'rep-code-02': 89,
    'rep-proj-01': 93,
    'rep-mcq-03': 96,
    'rep-code-03': 90,
    'rep-proj-02': 91,
  },
  // Noah Zimmerman — requires improvement in theory & MCQ
  'stu-1008': {
    'rep-mcq-01': 58,
    'rep-code-01': 62,
    'rep-mcq-02': 54,
    'rep-code-02': 66,
    'rep-proj-01': 68,
    'rep-mcq-03': 56,
    'rep-code-03': 69,
    'rep-proj-02': 65,
  },
  // Priya Subramanian — strong across coding and systems
  'stu-1009': {
    'rep-mcq-01': 88,
    'rep-code-01': 92,
    'rep-mcq-02': 86,
    'rep-code-02': 90,
    'rep-proj-01': 89,
    'rep-mcq-03': 84,
    'rep-code-03': 94,
    'rep-proj-02': 88,
  },
  // Daniel Kowalski — freshman solid progress
  'stu-1010': {
    'rep-mcq-01': 75,
    'rep-code-01': 76,
    'rep-mcq-02': 78,
    'rep-code-02': 79,
    'rep-proj-01': 82,
    'rep-mcq-03': 84,
    'rep-code-03': 80,
    'rep-proj-02': 81,
  },
  // Camila Herrera — freshman growing strongly
  'stu-1011': {
    'rep-mcq-01': 78,
    'rep-code-01': 71,
    'rep-mcq-02': 82,
    'rep-code-02': 75,
    'rep-proj-01': 86,
    'rep-mcq-03': 80,
    'rep-code-03': 78,
    'rep-proj-02': 92,
  },
  // Ethan Brooks — requires improvement across most evaluations
  'stu-1012': {
    'rep-mcq-01': 50,
    'rep-code-01': 44,
    'rep-mcq-02': 53,
    'rep-code-02': 48,
    'rep-proj-01': 58,
    'rep-mcq-03': 56,
    'rep-code-03': 50,
    'rep-proj-02': 55,
  },
};

const REVIEWERS_BY_COURSE: Record<string, string> = {
  'CS-301': 'Prof. Martin Alvarez',
  'CS-340': 'Dr. Priya Nair',
  'STAT-210': 'Dr. Thomas Reid',
  'SWE-320': 'Dr. Evelyn Carter',
  'DES-204': 'Prof. Claire Beaumont',
};

const FEEDBACK_TEMPLATES = {
  high: [
    'Clear analytical rigor and strong edge-case coverage. Well-structured deliverable.',
    'Consistently accurate reasoning and concise implementation across required rubric criteria.',
    'Exceeded benchmark expectations with thorough validation and clean documentation.',
  ],
  mid: [
    'Solid grasp of core concepts. Review edge-case handling and timing assumptions before finals.',
    'Good overall execution with minor gaps in justification steps and test coverage.',
    'Meets course proficiency targets; targeted practice on complex problem variants will lift accuracy.',
  ],
  low: [
    'Needs reinforcement on foundational concepts. Recommended to attend office hours this week.',
    'Multiple core rubric checks missed. Focus on structured problem decomposition before coding.',
    'Below proficiency threshold; follow-up practice set assigned to strengthen weaker topics.',
  ],
};

function buildMockReportRecords(): StudentReportRecord[] {
  const records: StudentReportRecord[] = [];

  MOCK_STUDENTS.forEach((student, studentIdx) => {
    const scoreMap = STUDENT_SCORE_MATRIX[student.id] ?? {};

    REPORT_ASSESSMENT_CATALOG.forEach((assessment, assessmentIdx) => {
      const pct = scoreMap[assessment.id];
      if (typeof pct !== 'number') return;

      const score = Math.round((pct / 100) * assessment.maxScore);
      const actualPct = Number(((score / assessment.maxScore) * 100).toFixed(1));
      const passed = actualPct >= assessment.passThreshold;

      const feedbackBucket =
        actualPct >= 85
          ? FEEDBACK_TEMPLATES.high
          : actualPct >= 65
            ? FEEDBACK_TEMPLATES.mid
            : FEEDBACK_TEMPLATES.low;
      const feedback = feedbackBucket[(studentIdx + assessmentIdx) % feedbackBucket.length];

      const record: StudentReportRecord = {
        id: `${student.id}__${assessment.id}`,
        studentId: student.id,
        studentCode: student.studentId ?? student.id.toUpperCase(),
        studentName: student.name,
        email: student.email,
        department: student.department,
        batch: student.batch ?? '2023–2027',
        year: student.year ?? '4th Year',
        section: student.section ?? 'A',
        assessmentId: assessment.id,
        assessmentTitle: assessment.title,
        courseCode: assessment.courseCode,
        subject: assessment.subject,
        category: assessment.category,
        date: assessment.date,
        score,
        maxScore: assessment.maxScore,
        percentage: actualPct,
        passed,
        reviewer: REVIEWERS_BY_COURSE[assessment.courseCode] ?? 'Course Faculty',
        feedback,
      };

      if (assessment.category === 'MCQ') {
        const totalQuestions = assessment.id === 'rep-mcq-02' ? 30 : assessment.id === 'rep-mcq-03' ? 25 : 20;
        record.mcqTotal = totalQuestions;
        record.mcqCorrect = Math.min(totalQuestions, Math.round((actualPct / 100) * totalQuestions));
      } else if (assessment.category === 'Coding') {
        const totalCases = 12;
        record.codingTotalCases = totalCases;
        record.codingPassedCases = Math.min(totalCases, Math.round((actualPct / 100) * totalCases));
      } else {
        record.projectStatus = actualPct >= 60 ? 'Evaluated' : 'Resubmission Required';
      }

      records.push(record);
    });
  });

  return records;
}

export const MOCK_REPORT_RECORDS: StudentReportRecord[] = buildMockReportRecords();
