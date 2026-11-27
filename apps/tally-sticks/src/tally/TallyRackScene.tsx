import { useMemo } from 'react';

import { useThemeColors } from '@x10/shared/ui';

import { CONTROLLABLE_CATEGORIES } from '../domain/config';
import type { CentreMonthDecomposition } from '../domain/rules';
import type { CostCentre } from '../model';

export type TallyLens = 'total' | 'price_volume' | 'controllable' | 'materiality' | 'centre';

export interface TallyStickRow {
  centre: CostCentre;
  decomp: CentreMonthDecomposition;
}

export interface TallyRackSceneProps {
  rows: TallyStickRow[];
  lens: TallyLens;
  focusedCentreId: string | null;
  onSelectCentre: (id: string | null) => void;
  selectedMonth: string;
}

function fmtUsd(n: number): string {
  const sign = n < 0 ? '-' : n > 0 ? '+' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

export function TallyRackScene({
  rows,
  lens,
  focusedCentreId,
  onSelectCentre,
  selectedMonth,
}: TallyRackSceneProps) {
  const colors = useThemeColors();
  const isDark = colors.dark;

  const maxAbsBudget = useMemo(
    () => Math.max(10000, ...rows.map((r) => Math.max(r.decomp.budget, r.decomp.actual))),
    [rows],
  );
  const maxAbsVar = useMemo(
    () => Math.max(4000, ...rows.map((r) => Math.abs(r.decomp.totalVariance))),
    [rows],
  );

  const bgTop = isDark ? '#11161f' : '#f3f5f8';
  const bgBottom = isDark ? '#0b0f17' : '#e6ebf2';
  const rackWood = isDark ? '#3a2d22' : '#7c5d43';
  const stockWood = isDark ? '#8b6f52' : '#cfa87c';
  const foilWood = isDark ? '#6f5841' : '#b89066';
  const labelColor = isDark ? '#d8e1ee' : '#1f2937';
  const mutedColor = isDark ? '#8b99ad' : '#5b6778';
  const priceColor = isDark ? '#60a5fa' : '#2563eb';
  const volumeColor = isDark ? '#93c5fd' : '#4f7cac';
  const mixColor = isDark ? '#d4a359' : '#a8742a';
  const favColor = isDark ? '#5eb0a8' : '#2b7a78';

  const rowOpacity = (r: TallyStickRow): number => {
    if (focusedCentreId && r.centre.id !== focusedCentreId) return 0.3;
    if (lens === 'controllable') return CONTROLLABLE_CATEGORIES.has(r.centre.category) ? 1 : 0.28;
    if (lens === 'materiality') return r.decomp.material ? 1 : 0.28;
    return 1;
  };

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
      style={{ background: `linear-gradient(180deg, ${bgTop} 0%, ${bgBottom} 100%)` }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelectCentre(null);
      }}
    >
      <svg
        role="img"
        aria-label="Exchequer split tally rack"
        viewBox="0 0 1040 620"
        className="h-full max-h-[680px] w-full max-w-[1100px]"
        data-testid="tally-rack-svg"
      >
        <defs>
          <linearGradient id="hazel-stock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stockWood} />
            <stop offset="100%" stopColor={foilWood} />
          </linearGradient>
          <linearGradient id="winter-wash" x1="0" y1="0" x2="1" y2="0.7">
            <stop offset="0%" stopColor={isDark ? '#93c5fd' : '#ffffff'} stopOpacity={isDark ? '0.07' : '0.45'} />
            <stop offset="65%" stopColor={isDark ? '#93c5fd' : '#ffffff'} stopOpacity="0" />
          </linearGradient>
          <filter id="stick-shadow" x="-10%" y="-20%" width="125%" height="160%">
            <feDropShadow dx="2" dy="3" stdDeviation="2.2" floodColor="#000000" floodOpacity={isDark ? '0.45' : '0.16'} />
          </filter>
        </defs>

        {/* Winter raking light */}
        <rect x="0" y="0" width="1040" height="620" fill="url(#winter-wash)" pointerEvents="none" />

        {/* Left & right Exchequer wooden rack stiles */}
        <rect x="26" y="34" width="18" height="552" rx="4" fill={rackWood} filter="url(#stick-shadow)" />
        <rect x="996" y="34" width="18" height="552" rx="4" fill={rackWood} filter="url(#stick-shadow)" />

        {/* Column headers */}
        <text x="64" y="42" fill={mutedColor} fontSize="11" fontWeight="600">
          COST CENTRE
        </text>
        <text x="270" y="42" fill={mutedColor} fontSize="11" fontWeight="600">
          STOCK (BUDGET) / FOIL (ACTUAL) SPLIT
        </text>
        <text x="976" y="42" textAnchor="end" fill={mutedColor} fontSize="11" fontFamily="var(--font-mono, monospace)">
          MONTH {selectedMonth}
        </text>

        {/* Flush plan reference guide */}
        <line
          x1="270"
          y1="54"
          x2="270"
          y2="578"
          stroke={mutedColor}
          strokeWidth="1"
          strokeDasharray="3 5"
          opacity="0.45"
        />

        {rows.map((r, idx) => {
          const y = 66 + idx * 42;
          const isFocused = focusedCentreId === r.centre.id;
          const opacity = rowOpacity(r);
          const baseLen = 190 + (r.decomp.budget / maxAbsBudget) * 340;
          const slidePx = Math.max(-90, Math.min(140, (r.decomp.totalVariance / maxAbsVar) * 115));
          const stockW = Math.round(baseLen);
          const foilW = Math.max(60, Math.round(baseLen + slidePx));

          const gapStart = Math.min(stockW, foilW);
          const gapWidth = Math.abs(foilW - stockW);
          const absP = Math.abs(r.decomp.priceVariance);
          const absV = Math.abs(r.decomp.pureVolumeVariance);
          const absM = Math.abs(r.decomp.mixVariance);
          const driverSum = Math.max(1, absP + absV + absM);
          const pW = (absP / driverSum) * gapWidth;
          const vW = (absV / driverSum) * gapWidth;
          const mW = Math.max(0, gapWidth - pW - vW);

          return (
            <g
              key={r.centre.id}
              transform={`translate(0, ${y})`}
              opacity={opacity}
              className="cursor-pointer transition-opacity duration-200"
              role="button"
              tabIndex={0}
              aria-label={`${r.centre.code} ${r.centre.name}, variance ${fmtUsd(r.decomp.totalVariance)}`}
              data-testid={`tally-stick-${r.centre.code}`}
              data-variance={Math.round(r.decomp.totalVariance)}
              onClick={(e) => {
                e.stopPropagation();
                onSelectCentre(isFocused ? null : r.centre.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCentre(isFocused ? null : r.centre.id);
                }
              }}
            >
              {/* Subtle highlight bar when focused */}
              {isFocused && (
                <rect
                  x="52"
                  y="-4"
                  width="934"
                  height="36"
                  rx="6"
                  fill={priceColor}
                  opacity="0.1"
                />
              )}

              {/* Centre code & name */}
              <text
                x="64"
                y="12"
                fill={labelColor}
                fontSize="11.5"
                fontWeight="600"
                fontFamily="var(--font-mono, monospace)"
              >
                {r.centre.code}
              </text>
              <text x="64" y="25" fill={mutedColor} fontSize="10.5">
                {r.centre.name.slice(0, 24)}
              </text>

              {/* Top half: Stock (Budget) */}
              <g filter="url(#stick-shadow)">
                <rect
                  x="270"
                  y="1"
                  width={stockW}
                  height="12"
                  rx="2.5"
                  fill="url(#hazel-stock)"
                  stroke={isFocused ? priceColor : rackWood}
                  strokeWidth={isFocused ? '1.3' : '0.7'}
                />
                {/* Carved budget notches */}
                {Array.from({ length: Math.min(8, Math.max(2, Math.floor(stockW / 55))) }).map((_, nIdx) => {
                  const nx = 292 + nIdx * 48;
                  return (
                    <path
                      key={nIdx}
                      d={`M ${nx} 1 L ${nx + 3} 5 L ${nx + 6} 1`}
                      fill={isDark ? '#1a1410' : '#5e432d'}
                      opacity="0.65"
                    />
                  );
                })}
              </g>

              {/* Bottom half: Foil (Actual) */}
              <g filter="url(#stick-shadow)">
                <rect
                  x="270"
                  y="15"
                  width={foilW}
                  height="12"
                  rx="2.5"
                  fill={foilWood}
                  stroke={isFocused ? priceColor : rackWood}
                  strokeWidth={isFocused ? '1.3' : '0.7'}
                />
                {/* Carved actual notches */}
                {Array.from({ length: Math.min(8, Math.max(2, Math.floor(foilW / 55))) }).map((_, nIdx) => {
                  const nx = 292 + nIdx * 48;
                  return (
                    <path
                      key={nIdx}
                      d={`M ${nx} 27 L ${nx + 3} 23 L ${nx + 6} 27`}
                      fill={isDark ? '#1a1410' : '#5e432d'}
                      opacity="0.65"
                    />
                  );
                })}
              </g>

              {/* Stepped variance gap segmented by Price / Volume / Mix */}
              {gapWidth > 2 && (
                <g transform={`translate(${270 + gapStart}, 1)`}>
                  {r.decomp.totalVariance > 0 ? (
                    <>
                      <rect x="0" y="0" width={pW} height="26" rx="2" fill={priceColor} opacity={lens === 'price_volume' ? 0.92 : 0.72} />
                      <rect x={pW} y="0" width={vW} height="26" rx="2" fill={volumeColor} opacity={lens === 'price_volume' ? 0.92 : 0.72} />
                      <rect x={pW + vW} y="0" width={mW} height="26" rx="2" fill={mixColor} opacity={lens === 'price_volume' ? 0.92 : 0.72} />
                    </>
                  ) : (
                    <rect x="0" y="0" width={gapWidth} height="26" rx="2" fill={favColor} opacity="0.78" />
                  )}
                </g>
              )}

              {/* Materiality brass pin when material & unexplained */}
              {r.decomp.material && !r.decomp.explained && (
                <circle cx="256" cy="14" r="4.5" fill={mixColor} stroke={isDark ? '#11161f' : '#ffffff'} strokeWidth="1.2">
                  <title>Material unexplained variance</title>
                </circle>
              )}

              {/* Right-hand variance readout */}
              <text
                x="976"
                y="18"
                textAnchor="end"
                fill={r.decomp.totalVariance > 0 ? labelColor : favColor}
                fontSize="11.5"
                fontWeight="600"
                fontFamily="var(--font-mono, monospace)"
              >
                {fmtUsd(r.decomp.totalVariance)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
