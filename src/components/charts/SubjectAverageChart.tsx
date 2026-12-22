import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import type { SubjectMetric } from '@/src/types';

export function SubjectAverageChart({ data }: { data: SubjectMetric[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Course averages vs. target benchmark</CardTitle>
        <CardDescription>Current term performance across enrolled courses</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e3e6ec" horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#5c6678' }}
                tickFormatter={(v) => `${v}%`}
              />
              <YAxis
                type="category"
                dataKey="courseCode"
                width={72}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#141923', fontFamily: 'IBM Plex Mono, monospace' }}
              />
              <Tooltip
                cursor={{ fill: '#f1f4f9' }}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e3e6ec',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
                formatter={(value: unknown, name: unknown) => [
                  `${Number(value).toFixed(1)}%`,
                  name === 'average' ? 'Course average' : 'Target benchmark',
                ]}
              />
              <Bar dataKey="target" fill="#cbd5e1" radius={[0, 3, 3, 0]} barSize={10} />
              <Bar dataKey="average" fill="#1d4ed8" radius={[0, 3, 3, 0]} barSize={10} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex items-center gap-5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#1d4ed8]" aria-hidden="true" />
            Course average
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#cbd5e1]" aria-hidden="true" />
            Target benchmark
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
