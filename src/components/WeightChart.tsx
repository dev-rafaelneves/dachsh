import { useMemo, useState } from 'react';
import type { WeightLog } from '../types/dachsh';
import { formatShortDateBr } from '../utils/dateHelpers';
import { formatKg } from '../utils/petHelpers';
import { DachshundMark } from './DachshundIllustrations';

interface WeightChartProps {
  logsAsc: WeightLog[];
  idealMinKg: number;
  idealMaxKg: number;
}

export function WeightChart({
  logsAsc,
  idealMinKg,
  idealMaxKg,
}: WeightChartProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const chartData = useMemo(() => {
    const recent = logsAsc.slice(-14);
    const allValues = [
      idealMinKg,
      idealMaxKg,
      ...recent.map((l) => l.weightKg),
    ];
    const rawMin = Math.min(...allValues);
    const rawMax = Math.max(...allValues);
    const span = Math.max(0.6, rawMax - rawMin);
    const yMin = Math.max(0, Math.floor((rawMin - span * 0.25) * 10) / 10);
    const yMax = Math.ceil((rawMax + span * 0.25) * 10) / 10;

    return { recent, yMin, yMax };
  }, [logsAsc, idealMinKg, idealMaxKg]);

  const { recent, yMin, yMax } = chartData;

  if (recent.length === 0) {
    return (
      <div
        className="py-10 px-4 rounded-2xl border border-dashed text-center flex flex-col items-center gap-2"
        style={{
          backgroundColor: 'var(--bg-surface-muted)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <DachshundMark
          className="w-16 h-8 opacity-40"
          style={{ color: 'var(--accent-terracotta)' }}
        />
        <div className="font-editorial text-base font-semibold">
          Nenhuma pesagem registrada ainda
        </div>
        <p className="text-xs max-w-xs" style={{ color: 'var(--text-secondary)' }}>
          Registre a primeira pesagem para acompanhar a curva em relação à faixa
          ideal ({idealMinKg.toFixed(1).replace('.', ',')}–
          {idealMaxKg.toFixed(1).replace('.', ',')} kg).
        </p>
      </div>
    );
  }

  const width = 620;
  const height = 224;
  const padLeft = 44;
  const padRight = 38;
  const padTop = 18;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const yScale = (val: number) => {
    const ratio = (val - yMin) / Math.max(0.01, yMax - yMin);
    return padTop + innerH - ratio * innerH;
  };

  const xScale = (index: number) => {
    if (recent.length === 1) return padLeft + innerW / 2;
    return padLeft + (index / (recent.length - 1)) * innerW;
  };

  const points = recent.map((log, idx) => ({
    log,
    x: xScale(idx),
    y: yScale(log.weightKg),
  }));

  const idealTopY = yScale(idealMaxKg);
  const idealBottomY = yScale(idealMinKg);
  const idealHeight = Math.max(4, idealBottomY - idealTopY);

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `M ${points[0].x} ${padTop + innerH} ` +
        points.map((p) => `L ${p.x} ${p.y}`).join(' ') +
        ` L ${points[points.length - 1].x} ${padTop + innerH} Z`
      : '';

  const activePoint =
    points.find((p) => p.log.id === selectedId) ?? points[points.length - 1];

  const yTicks = [yMin, (yMin + yMax) / 2, yMax];

  return (
    <div className="space-y-3">
      {/* Selected Point Readout */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs"
        style={{ backgroundColor: 'var(--bg-surface-muted)' }}
      >
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full inline-block"
            style={{ backgroundColor: 'var(--accent-terracotta)' }}
          />
          <strong className="text-sm tabular-nums">
            {formatKg(activePoint.log.weightKg)}
          </strong>
          <span style={{ color: 'var(--text-secondary)' }}>
            em {formatShortDateBr(activePoint.log.recordedAt)}
          </span>
        </div>
        {activePoint.log.notes && (
          <span
            className="truncate max-w-full sm:max-w-xs"
            style={{ color: 'var(--text-secondary)' }}
          >
            “{activePoint.log.notes}”
          </span>
        )}
      </div>

      {/* SVG Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[300px]"
          role="img"
          aria-label="Gráfico de evolução do peso comparado à faixa ideal"
        >
          <defs>
            <linearGradient id="dachshWeightFill" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--accent-terracotta)"
                stopOpacity="0.26"
              />
              <stop
                offset="100%"
                stopColor="var(--accent-terracotta)"
                stopOpacity="0.01"
              />
            </linearGradient>
          </defs>

          {/* Horizontal Y gridlines */}
          {yTicks.map((tick) => {
            const y = yScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={width - padRight}
                  y1={y}
                  y2={y}
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 4"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--text-tertiary)"
                  className="tabular-nums"
                >
                  {tick.toFixed(1).replace('.', ',')}
                </text>
              </g>
            );
          })}

          {/* Ideal weight range band (Sage Green) */}
          <rect
            x={padLeft}
            y={idealTopY}
            width={innerW}
            height={idealHeight}
            rx="6"
            fill="var(--accent-sage)"
            fillOpacity="0.16"
          />
          <line
            x1={padLeft}
            x2={width - padRight}
            y1={idealTopY}
            y2={idealTopY}
            stroke="var(--accent-sage)"
            strokeOpacity="0.55"
            strokeDasharray="4 4"
          />
          <line
            x1={padLeft}
            x2={width - padRight}
            y1={idealBottomY}
            y2={idealBottomY}
            stroke="var(--accent-sage)"
            strokeOpacity="0.55"
            strokeDasharray="4 4"
          />
          <text
            x={width - padRight - 6}
            y={idealTopY + 13}
            textAnchor="end"
            fontSize="10.5"
            fontWeight="600"
            fill="var(--accent-sage)"
          >
            Faixa ideal ({idealMinKg.toFixed(1).replace('.', ',')}–
            {idealMaxKg.toFixed(1).replace('.', ',')} kg)
          </text>

          {/* Area fill */}
          {areaPath && <path d={areaPath} fill="url(#dachshWeightFill)" />}

          {/* Trend polyline */}
          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="var(--accent-terracotta)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}

          {/* Data points & X labels */}
          {points.map((p, idx) => {
            const isSelected = p.log.id === activePoint.log.id;
            const inIdeal =
              p.log.weightKg >= idealMinKg && p.log.weightKg <= idealMaxKg;
            const showXLabel =
              recent.length <= 6 ||
              idx === 0 ||
              idx === recent.length - 1 ||
              idx % Math.ceil(recent.length / 5) === 0;

            return (
              <g key={p.log.id}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 7.5 : 5}
                  fill={inIdeal ? 'var(--accent-sage)' : 'var(--accent-terracotta)'}
                  stroke="var(--bg-surface)"
                  strokeWidth="2.5"
                  className="cursor-pointer transition-all"
                  onClick={() => setSelectedId(p.log.id)}
                  onMouseEnter={() => setSelectedId(p.log.id)}
                />
                {showXLabel && (
                  <text
                    x={p.x}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--text-tertiary)"
                  >
                    {formatShortDateBr(p.log.recordedAt)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
