import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getActiveUsers, type ActiveUsersUnit } from '@/services/admin-insights';

const PERIODS = [7, 30, 90] as const;

export function ActiveUsersCard({ reportDays }: { reportDays?: (typeof PERIODS)[number] } = {}) {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const period = reportDays ?? days;
  const [unit, setUnit] = useState<ActiveUsersUnit>('day');
  const query = useQuery({
    queryKey: ['admin-insights', 'active-users', period, unit],
    queryFn: () => getActiveUsers(period, unit),
  });
  const formatPeriod = (period: string) =>
    new Date(period).toLocaleDateString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      month: 'numeric',
      ...(unit === 'month' ? { year: 'numeric' } : { day: 'numeric' }),
    });

  return (
    <section className="rounded-card border border-border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Người dùng hoạt động</h2>
        {reportDays == null && <select
          aria-label="Khoảng thời gian hoạt động"
          className="rounded-control border border-border bg-card px-2 py-1 text-sm"
          value={days}
          onChange={(event) => {
            const period = PERIODS.find((item) => String(item) === event.target.value);
            if (period) setDays(period);
          }}
        >
          {PERIODS.map((period) => <option key={period} value={period}>{period} ngày</option>)}
        </select>}
      </div>
      <p className="mt-3 text-2xl font-bold" aria-live="polite">
        {query.isError ? '—' : query.data?.total.toLocaleString('vi-VN') ?? '…'}
      </p>
      {query.isError && <p role="alert" className="text-sm text-danger">Không tải được số liệu.</p>}
      <select
        aria-label="Gộp số liệu theo"
        className="mt-2 rounded-control border border-border bg-card px-2 py-1 text-sm"
        value={unit}
        onChange={(event) => {
          const value = event.target.value;
          if (value === 'day' || value === 'week' || value === 'month') setUnit(value);
        }}
      >
        <option value="day">Theo ngày</option>
        <option value="week">Theo tuần</option>
        <option value="month">Theo tháng</option>
      </select>
      {!!query.data?.series.length && (
        <div className="mt-4 h-48 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={query.data.series}>
              <XAxis dataKey="period" tickFormatter={formatPeriod} minTickGap={15} />
              <YAxis allowDecimals={false} width={34} />
              <Tooltip labelFormatter={(label) => (typeof label === 'string' ? formatPeriod(label) : label)} />
              <Bar dataKey="total" name="Người dùng" fill="var(--color-primary, #3979d2)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
