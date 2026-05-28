import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Card } from './Card';

interface StatDelta {
  value: string;
  trend: 'up' | 'down';
  label?: string;
}

export interface StatCardProps {
  label: string;
  value: string;
  subLabel?: string;
  icon?: ReactNode;
  delta?: StatDelta;
  className?: string;
}

const trendColors: Record<StatDelta['trend'], string> = {
  up: 'text-emerald-hover',
  down: 'text-danger',
};

const trendIcons: Record<StatDelta['trend'], string> = {
  up: '▲',
  down: '▼',
};

export function StatCard({ label, value, subLabel, icon, delta, className }: StatCardProps) {
  return (
    <Card className={cn('relative overflow-hidden p-6 transition-all hover:-translate-y-0.5', className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-muted">{label}</p>
          <p className="mt-3 text-3xl font-semibold text-text">{value}</p>
          {subLabel ? <p className="mt-2 text-sm text-muted">{subLabel}</p> : null}
        </div>
        {icon ? (
          <div className="rounded-2xl bg-emerald-primary/10 p-3 text-emerald-hover">{icon}</div>
        ) : null}
      </div>
      {delta ? (
        <div className={cn('mt-4 flex items-center gap-2 text-sm font-medium', trendColors[delta.trend])}>
          <span>{trendIcons[delta.trend]}</span>
          <span>{delta.value}</span>
          {delta.label ? <span className="text-muted">{delta.label}</span> : null}
        </div>
      ) : null}
    </Card>
  );
}
