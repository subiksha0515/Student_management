import {
  CartesianGrid,
  Line,
  LineChart,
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
import type { StudentPerformancePoint } from '@/src/data/mockAdminDashboard';

interface StudentPerformanceLineChartProps {
  data: StudentPerformancePoint[];
}

export function StudentPerformanceLineChart({
  data,
}: StudentPerformanceLineChartProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle>Student performance trend</CardTitle>
        <CardDescription>
          Monthly average score and pass percentage across Fall 2026
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e3e6ec" vertical={false} />
              <XAxis
                dataKey="period"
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
                  `${Number(value).toFixed(1)}%`,
                  name === 'averageScore' ? 'Average score' : 'Pass rate',
                ]}
              />
              <Line
                type="monotone"
                dataKey="passRate"
                stroke="#0F2544"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 3, fill: '#0F2544' }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="averageScore"
                stroke="#1D4ED8"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#1D4ED8' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex items-center gap-5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 bg-[#1D4ED8]" aria-hidden="true" />
            Average score
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[#0F2544]" aria-hidden="true" />
            Pass percentage
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
