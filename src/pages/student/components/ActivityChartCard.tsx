import { useReducedMotion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';

export interface ActivityPoint {
  day: string;
  studied: number;
  practiced: number;
}

interface ChartTooltipEntry {
  dataKey?: string;
  name?: string;
  value?: number;
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipEntry[];
  label?: string;
}

function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card/95 px-3.5 py-2.5 text-xs shadow-card backdrop-blur-sm">
      <div className="mb-1.5 font-bold text-foreground">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center gap-2 py-0.5 font-medium text-foreground">
          <span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-bold">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

interface ActivityChartCardProps {
  data: ActivityPoint[];
}

/** Recharts AreaChart for weekly learning & practice activity. */
export function ActivityChartCard({ data }: ActivityChartCardProps) {
  const reduced = useReducedMotion();

  return (
    <Card className="flex h-full flex-col justify-between rounded-2xl p-5">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CardTitle>Hoạt động học tập</CardTitle>
          <span className="rounded-full bg-[var(--status-info-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand-deep)] dark:text-[var(--brand-primary)]">
            7 ngày gần nhất
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-primary)]" /> Đã học
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--cyan)]" /> Luyện tập
          </span>
        </div>
      </CardHeader>

      <div className="mt-2 h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="activityStudiedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--brand-primary)" stopOpacity={0.30} />
                <stop offset="95%" stopColor="var(--brand-primary)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="activityPracticedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--cyan)" stopOpacity={0.28} />
                <stop offset="95%" stopColor="var(--cyan)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="studied"
              name="Đã học"
              stroke="var(--brand-primary)"
              strokeWidth={2.5}
              fill="url(#activityStudiedGrad)"
              dot={{ r: 3.5, fill: 'var(--brand-primary)', strokeWidth: 0 }}
              activeDot={{ r: 6, fill: 'var(--brand-primary)', stroke: 'var(--card)', strokeWidth: 2 }}
              isAnimationActive={!reduced}
            />
            <Area
              type="monotone"
              dataKey="practiced"
              name="Luyện tập"
              stroke="var(--cyan)"
              strokeWidth={2.5}
              fill="url(#activityPracticedGrad)"
              dot={{ r: 3.5, fill: 'var(--cyan)', strokeWidth: 0 }}
              activeDot={{ r: 6, fill: 'var(--cyan)', stroke: 'var(--card)', strokeWidth: 2 }}
              isAnimationActive={!reduced}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
