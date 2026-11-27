import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';

const COLORS = {
  fake: '#E53935',
  genuine: '#269B62',
  orange: '#F28C28',
  neutral: '#777777',
  grid: '#EFE4D8',
};

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-[#E6D9CB] rounded-lg px-3 py-2 shadow-sm text-xs text-[#242424]">
      {label && <p className="font-semibold mb-1">{label}</p>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-[#555555]">
            <span
              className="w-2 h-2 rounded-sm inline-block"
              style={{ backgroundColor: entry.color || COLORS.orange }}
            />
            {entry.name}
          </span>
          <span className="font-mono font-semibold tabular-nums">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

// 1. Fake vs Genuine Donut Chart
export function FakeVsGenuineDonutChart({
  fakeValue,
  genuineValue,
  uncertainValue = 0,
  unit = '%',
}: {
  fakeValue: number;
  genuineValue: number;
  uncertainValue?: number;
  unit?: string;
}) {
  const rawData = [
    { name: 'Fake / Spam', value: fakeValue, color: COLORS.fake },
    { name: 'Genuine / Human', value: genuineValue, color: COLORS.genuine },
  ];
  if (uncertainValue > 0) {
    rawData.push({ name: 'Uncertain', value: uncertainValue, color: COLORS.orange });
  }
  const total = rawData.reduce((acc, d) => acc + d.value, 0);

  if (total === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-xs text-[#777777] border border-dashed border-[#E6D9CB] rounded-xl">
        No review data available yet.
      </div>
    );
  }

  return (
    <div className="h-[230px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={rawData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="48%"
            innerRadius={56}
            outerRadius={82}
            paddingAngle={2}
          >
            {rawData.map((entry, idx) => (
              <Cell key={idx} fill={entry.color} stroke="none" />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => [`${value ?? 0}${unit}`, 'Score']}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E6D9CB',
              borderRadius: '8px',
              fontSize: '12px',
            }}
          />
          <Legend
            verticalAlign="bottom"
            height={28}
            iconType="square"
            wrapperStyle={{ fontSize: '12px', color: '#242424' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

// 2. Detection Confidence Bar Chart
export function DetectionConfidenceBarChart({
  fakeConfidence,
  genuineConfidence,
}: {
  fakeConfidence: number;
  genuineConfidence: number;
}) {
  const data = [
    { label: 'Fake / Spam', confidence: fakeConfidence, fill: COLORS.fake },
    { label: 'Genuine / Human', confidence: genuineConfidence, fill: COLORS.genuine },
  ];

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 16, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#242424' }} axisLine={false} tickLine={false} />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: '#777777' }}
            axisLine={false}
            tickLine={false}
            unit="%"
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="confidence" name="Confidence (%)" radius={[6, 6, 0, 0]} barSize={48}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 3. Review Distribution Bar Chart (Dashboard & Analytics)
export function ReviewDistributionBarChart({
  fakeCount,
  genuineCount,
  uncertainCount,
}: {
  fakeCount: number;
  genuineCount: number;
  uncertainCount: number;
}) {
  const total = fakeCount + genuineCount + uncertainCount;
  if (total === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-xs text-[#777777] border border-dashed border-[#E6D9CB] rounded-xl">
        Analyze reviews to populate distribution chart.
      </div>
    );
  }

  const data = [
    { category: 'Fake / Spam', count: fakeCount, fill: COLORS.fake },
    { category: 'Genuine / Human', count: genuineCount, fill: COLORS.genuine },
    { category: 'Uncertain', count: uncertainCount, fill: COLORS.orange },
  ];

  return (
    <div className="h-[230px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 16, left: -16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#242424' }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#777777' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="count" name="Reviews" radius={[6, 6, 0, 0]} barSize={44}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 4. Sentiment Distribution Chart
export function SentimentDistributionChart({
  positive,
  negative,
  neutral,
}: {
  positive: number;
  negative: number;
  neutral: number;
}) {
  const data = [
    { name: 'Positive', score: positive, fill: COLORS.genuine },
    { name: 'Neutral', score: neutral, fill: COLORS.neutral },
    { name: 'Negative', score: negative, fill: COLORS.fake },
  ];

  return (
    <div className="h-[210px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#242424' }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#777777' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="score" name="Share (%)" radius={[6, 6, 0, 0]} barSize={44}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 5. TF-IDF Important Words Horizontal Bar Chart
export function TfidfImportantWordsChart({
  terms,
}: {
  terms: Array<{ term: string; tfidf: number }>;
}) {
  if (!terms || terms.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-xs text-[#777777] border border-dashed border-[#E6D9CB] rounded-xl">
        No fitted vocabulary terms matched this short text.
      </div>
    );
  }

  const data = terms.slice(0, 8).map((t) => ({
    term: t.term.replace(/_/g, ' '),
    tfidf: Number(t.tfidf.toFixed(3)),
  }));

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 6, right: 20, left: 20, bottom: 6 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 11, fill: '#777777' }} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="term"
            width={110}
            tick={{ fontSize: 11, fill: '#242424' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="tfidf" name="TF-IDF Weight" fill={COLORS.orange} radius={[0, 6, 6, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 6. Historical Detection Trend Chart
export function HistoricalDetectionTrendChart({
  dailyActivity,
}: {
  dailyActivity: Array<{ day: string; total: number; fake: number; genuine: number }>;
}) {
  if (!dailyActivity || dailyActivity.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-xs text-[#777777] border border-dashed border-[#E6D9CB] rounded-xl">
        Daily detection trends will appear once reviews are analyzed.
      </div>
    );
  }

  return (
    <div className="h-[230px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={dailyActivity} margin={{ top: 12, right: 16, left: -16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#777777' }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#777777' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Legend verticalAlign="bottom" height={24} wrapperStyle={{ fontSize: '12px' }} />
          <Area
            type="monotone"
            dataKey="fake"
            name="Fake / Spam"
            stroke={COLORS.fake}
            fill={COLORS.fake}
            fillOpacity={0.14}
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="genuine"
            name="Genuine / Human"
            stroke={COLORS.genuine}
            fill={COLORS.genuine}
            fillOpacity={0.14}
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
