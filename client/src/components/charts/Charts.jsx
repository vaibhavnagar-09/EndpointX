import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #D3D9D4',
  borderRadius: '12px',
  boxShadow: '0 10px 25px -8px rgba(15, 23, 42, 0.14)',
  fontSize: '12px',
  color: '#212A31',
};

export function LatencyTrendChart({ data = [], dataKey = 'avgLatency', color = '#124E66' }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center rounded-xl border border-dashed border-[#D3D9D4] bg-[#F3F6F4] text-xs font-medium text-[#748D92]">
        No data recorded in this time window yet.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${dataKey}-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.24} />
              <stop offset="95%" stopColor={color} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#D3D9D4" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="bucket"
            stroke="#94A3B8"
            tick={{ fontSize: 11, fill: '#64748B' }}
            tickLine={false}
          />
          <YAxis
            stroke="#94A3B8"
            tick={{ fontSize: 11, fill: '#64748B' }}
            tickLine={false}
            unit=" ms"
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Area
            type="monotone"
            dataKey={dataKey}
            name="Avg Latency (ms)"
            stroke={color}
            strokeWidth={2.5}
            fill={`url(#grad-${dataKey}-${color.replace('#', '')})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDistributionChart({ data = [] }) {
  const nonZero = (data || []).filter((d) => d.value > 0);
  if (nonZero.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center rounded-xl border border-dashed border-[#D3D9D4] bg-[#F3F6F4] text-xs font-medium text-[#748D92]">
        No executions yet.
      </div>
    );
  }

  return (
    <div className="h-60 w-full flex flex-col">
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={nonZero}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={3}
              stroke="#FFFFFF"
              strokeWidth={3}
            >
              {nonZero.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap justify-center gap-4 pt-1 text-xs text-[#46575D]">
        {nonZero.map((entry) => (
          <span key={entry.name} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
            <span>
              {entry.name}: <strong className="font-mono text-[#212A31]">{entry.value}</strong>
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function EndpointComparisonChart({ data = [] }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center rounded-xl border border-dashed border-[#D3D9D4] bg-[#F3F6F4] text-xs font-medium text-[#748D92]">
        Add monitors and run checks to compare endpoint latency.
      </div>
    );
  }

  const chartData = data.slice(0, 8).map((item) => ({
    name: item.name.length > 16 ? `${item.name.slice(0, 14)}…` : item.name,
    avgLatencyMs: item.avgLatencyMs,
    maxLatencyMs: item.maxLatencyMs,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 12, left: -10, bottom: 8 }}>
          <CartesianGrid stroke="#D3D9D4" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="name"
            stroke="#748D92"
            tick={{ fontSize: 11, fill: '#46575D' }}
            tickLine={false}
          />
          <YAxis
            stroke="#748D92"
            tick={{ fontSize: 11, fill: '#46575D' }}
            tickLine={false}
            unit=" ms"
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="avgLatencyMs" name="Avg Latency (ms)" fill="#124E66" radius={[6, 6, 0, 0]} />
          <Bar dataKey="maxLatencyMs" name="Peak Latency (ms)" fill="#748D92" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
