import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import type { AssessmentCompletionPoint } from '@/src/data/mockAdminDashboard';

interface AssessmentCompletionChartProps {
  data: AssessmentCompletionPoint[];
}

export function AssessmentCompletionChart({
  data,
}: AssessmentCompletionChartProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle>Assessment completion</CardTitle>
        <CardDescription>
          Completed, active, and pending assessments by format
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e3e6ec" vertical={false} />
              <XAxis
                dataKey="category"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#5c6678' }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#5c6678' }}
              />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e3e6ec',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
              />
              <Bar
                dataKey="completed"
                name="Completed"
                stackId="a"
                fill="#0F2544"
                radius={[0, 0, 0, 0]}
                maxBarSize={44}
              />
              <Bar
                dataKey="inProgress"
                name="In progress"
                stackId="a"
                fill="#1D4ED8"
                maxBarSize={44}
              />
              <Bar
                dataKey="pending"
                name="Pending"
                stackId="a"
                fill="#CBD5E1"
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0F2544]" aria-hidden="true" />
            Completed
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#1D4ED8]" aria-hidden="true" />
            In progress
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#CBD5E1]" aria-hidden="true" />
            Pending
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
