import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';

interface StudentProgressPoint {
  term: string;
  studentScore: number;
  cohortAvg: number;
}

export function StudentProgressChart({ data }: { data: StudentProgressPoint[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Personal score trajectory</CardTitle>
        <CardDescription>Compared against cohort average across Fall 2026</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e3e6ec" vertical={false} />
              <XAxis
                dataKey="term"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#5c6678' }}
              />
              <YAxis
                domain={[65, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#5c6678' }}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e3e6ec',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
                formatter={(value: unknown, name: unknown) => [
                  `${value}%`,
                  name === 'studentScore' ? 'Your score' : 'Cohort average',
                ]}
              />
              <Line
                type="monotone"
                dataKey="cohortAvg"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="studentScore"
                stroke="#1d4ed8"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#1d4ed8' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex items-center gap-5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 bg-[#1d4ed8]" aria-hidden="true" />
            Your score
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[#94a3b8]" aria-hidden="true" />
            Cohort average
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
