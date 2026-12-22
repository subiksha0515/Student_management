import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '@/src/components/common/EmptyState';
import type {
  AdminReportSummary,
  BatchComparisonRow,
  ProgressPoint,
  SubjectInsightRow,
} from '@/src/types';

const TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E3E6EC',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#141923',
  boxShadow: '0 4px 12px rgba(15, 37, 68, 0.08)',
};

export function ClassPerformanceTrendChart({
  data,
}: {
  data: AdminReportSummary['classTrend'];
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-foreground">
            Overall Class Performance
          </h2>
          <p className="text-xs text-muted-foreground">
            Monthly score trends across MCQ, coding, and project assessments
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">Target: 75%</span>
      </div>

      {data.length === 0 ? (
        <EmptyState
          title="No trend data"
          description="Adjust date, batch, or assessment filters to view performance trends."
          className="py-10"
        />
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E6EC" />
              <XAxis
                dataKey="period"
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={{ stroke: '#E3E6EC' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown, name: unknown) => [`${Number(value ?? 0)}%`, String(name ?? '')]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <ReferenceLine y={75} stroke="#94A3B8" strokeDasharray="4 4" />
              <Line
                type="monotone"
                dataKey="overall"
                name="Overall Avg"
                stroke="#0F2544"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#0F2544' }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="mcq"
                name="MCQ"
                stroke="#1D4ED8"
                strokeWidth={1.75}
                dot={{ r: 3 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="coding"
                name="Coding"
                stroke="#0F766E"
                strokeWidth={1.75}
                dot={{ r: 3 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="project"
                name="Project"
                stroke="#B45309"
                strokeWidth={1.75}
                dot={{ r: 3 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function CategoryComparisonChart({
  data,
}: {
  data: AdminReportSummary['categoryBreakdown'];
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4">
        <h2 className="font-display text-base font-semibold text-foreground">
          Assessment Type Comparison
        </h2>
        <p className="text-xs text-muted-foreground">
          Average score vs pass percentage across MCQ, Coding, and Project work
        </p>
      </div>

      {data.every((d) => d.submissions === 0) ? (
        <EmptyState
          title="No category results"
          description="No evaluations match the active filters."
          className="py-10"
        />
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }} barGap={8}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E6EC" />
              <XAxis
                dataKey="category"
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={{ stroke: '#E3E6EC' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown, name: unknown) => [`${Number(value ?? 0)}%`, String(name ?? '')]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Bar dataKey="averagePct" name="Average Score" fill="#1D4ED8" radius={[4, 4, 0, 0]} maxBarSize={42} />
              <Bar dataKey="passRatePct" name="Pass Rate" fill="#15803D" radius={[4, 4, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function BatchComparisonChart({ data }: { data: BatchComparisonRow[] }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4">
        <h2 className="font-display text-base font-semibold text-foreground">
          Batch-Wise Comparison
        </h2>
        <p className="text-xs text-muted-foreground">
          Cohort averages segmented by MCQ, Coding, and Project evaluations
        </p>
      </div>

      {data.length === 0 ? (
        <EmptyState
          title="No batch data"
          description="Select a different filter combination to compare cohorts."
          className="py-10"
        />
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 0 }} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E6EC" />
              <XAxis
                dataKey="batch"
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={{ stroke: '#E3E6EC' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown, name: unknown) => [`${Number(value ?? 0)}%`, String(name ?? '')]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Bar dataKey="mcqAvgPct" name="MCQ Avg" fill="#1D4ED8" radius={[3, 3, 0, 0]} maxBarSize={26} />
              <Bar dataKey="codingAvgPct" name="Coding Avg" fill="#0F766E" radius={[3, 3, 0, 0]} maxBarSize={26} />
              <Bar dataKey="projectAvgPct" name="Project Avg" fill="#B45309" radius={[3, 3, 0, 0]} maxBarSize={26} />
              <Bar dataKey="averagePct" name="Overall Avg" fill="#0F2544" radius={[3, 3, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function AssessmentPerformanceBarChart({
  data,
}: {
  data: AdminReportSummary['assessmentResults'];
}) {
  const chartData = [...data]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((item) => ({
      name: item.title.length > 22 ? `${item.title.slice(0, 20)}…` : item.title,
      fullTitle: item.title,
      averagePct: item.averagePct,
      passRatePct: item.passRatePct,
      category: item.category,
    }));

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4">
        <h2 className="font-display text-base font-semibold text-foreground">
          Assessment-Wise Averages
        </h2>
        <p className="text-xs text-muted-foreground">
          Score comparison across individual exams, labs, and capstone projects
        </p>
      </div>

      {chartData.length === 0 ? (
        <EmptyState
          title="No assessment metrics"
          description="Try clearing filters to inspect assessment averages."
          className="py-10"
        />
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E6EC" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#5C6678' }}
                axisLine={{ stroke: '#E3E6EC' }}
                tickLine={false}
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={(_label, payload) => {
                  const first = payload?.[0]?.payload as { fullTitle?: string; category?: string } | undefined;
                  return first ? `${first.fullTitle} (${first.category})` : '';
                }}
                formatter={(value: unknown, name: unknown) => [`${Number(value ?? 0)}%`, String(name ?? '')]}
              />
              <ReferenceLine y={60} stroke="#B91C1C" strokeDasharray="4 4" />
              <Bar dataKey="averagePct" name="Average Score" radius={[4, 4, 0, 0]} maxBarSize={36}>
                {chartData.map((entry, idx) => (
                  <Cell
                    key={`${entry.name}-${idx}`}
                    fill={
                      entry.category === 'MCQ'
                        ? '#1D4ED8'
                        : entry.category === 'Coding'
                          ? '#0F766E'
                          : '#B45309'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function StudentProgressLineChart({ data }: { data: ProgressPoint[] }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-foreground">
            Progress Over Time
          </h2>
          <p className="text-xs text-muted-foreground">
            Your personal score trajectory across completed assessments
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          Target Benchmark: 75%
        </span>
      </div>

      {data.length === 0 ? (
        <EmptyState
          title="No progress history yet"
          description="Your completed scores will appear here as evaluations are released."
          className="py-10"
        />
      ) : (
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E6EC" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={{ stroke: '#E3E6EC' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={(_label, payload) => {
                  const first = payload?.[0]?.payload as ProgressPoint | undefined;
                  return first ? `${first.assessmentTitle} · ${first.category}` : '';
                }}
                formatter={(value: unknown) => [`${Number(value ?? 0)}%`, 'Your Score']}
              />
              <ReferenceLine y={75} stroke="#94A3B8" strokeDasharray="4 4" label={{ value: 'Target 75%', position: 'insideTopRight', fontSize: 11, fill: '#64748B' }} />
              <Line
                type="monotone"
                dataKey="scorePct"
                name="Your Score"
                stroke="#1D4ED8"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#0F2544', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                activeDot={{ r: 6, fill: '#1D4ED8' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function StudentSubjectStrengthsChart({ data }: { data: SubjectInsightRow[] }) {
  const chartData = data.map((item) => ({
    ...item,
    shortName: item.subject.length > 22 ? `${item.subject.slice(0, 20)}…` : item.subject,
  }));

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4">
        <h2 className="font-display text-base font-semibold text-foreground">
          Subject-Wise Strengths & Focus Areas
        </h2>
        <p className="text-xs text-muted-foreground">
          Your average score by subject relative to proficiency benchmarks
        </p>
      </div>

      {chartData.length === 0 ? (
        <EmptyState
          title="No subject insights"
          description="Try widening your date or assessment filter."
          className="py-10"
        />
      ) : (
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E3E6EC" />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: '#5C6678' }}
                axisLine={{ stroke: '#E3E6EC' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                width={150}
                tick={{ fontSize: 12, fill: '#141923' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={(_l, payload) => {
                  const first = payload?.[0]?.payload as SubjectInsightRow | undefined;
                  return first ? `${first.subject} (${first.courseCode})` : '';
                }}
                formatter={(value: unknown, _name: unknown, props: { payload?: SubjectInsightRow }) => [
                  `${Number(value ?? 0)}% · ${props.payload?.status ?? ''}`,
                  'Subject Avg',
                ]}
              />
              <ReferenceLine x={75} stroke="#94A3B8" strokeDasharray="4 4" />
              <Bar dataKey="averagePct" radius={[0, 4, 4, 0]} maxBarSize={28}>
                {chartData.map((entry, idx) => (
                  <Cell
                    key={`${entry.courseCode}-${idx}`}
                    fill={
                      entry.status === 'Strength'
                        ? '#15803D'
                        : entry.status === 'On Track'
                          ? '#1D4ED8'
                          : '#B45309'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
