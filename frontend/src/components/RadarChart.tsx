import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip
} from 'recharts';
import type { RadarDataPoint } from '../types';

interface Props {
  data: RadarDataPoint[];
  height?: number;
}

export default function SkillRadarChart({ data, height = 300 }: Props) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-zinc-500 text-sm">
        No skill data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
        <PolarGrid stroke="#27272A" />
        <PolarAngleAxis
          dataKey="skill"
          tick={{ fill: '#A1A1AA', fontSize: 11, fontFamily: 'Inter' }}
        />
        <PolarRadiusAxis
          angle={90}
          domain={[0, 100]}
          tick={{ fill: '#52525B', fontSize: 10 }}
          axisLine={false}
        />
        <Radar
          name="Target"
          dataKey="target"
          stroke="#6366F1"
          fill="#6366F1"
          fillOpacity={0.1}
          strokeWidth={2}
          strokeDasharray="4 4"
        />
        <Radar
          name="Current"
          dataKey="current"
          stroke="#10B981"
          fill="#10B981"
          fillOpacity={0.2}
          strokeWidth={2}
        />
        <Legend
          formatter={(value) => (
            <span style={{ color: value === 'Current' ? '#10B981' : '#6366F1', fontSize: 12 }}>
              {value}
            </span>
          )}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#18181B',
            border: '1px solid #27272A',
            borderRadius: '8px',
            color: '#E4E4E7',
            fontSize: 12,
          }}
          formatter={(value: number, name: string) => [`${value}%`, name]}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
