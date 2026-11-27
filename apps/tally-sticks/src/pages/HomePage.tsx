import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  EmptyState,
  FloatingPanel,
  Legend,
  LensBar,
  Select,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type TodayItem,
} from '@x10/shared/ui';

import { CATEGORY_LABELS } from '../domain/config';
import {
  computeForecastQuality,
  decomposeCentreMonth,
  monthKey,
} from '../domain/rules';
import { loadTallyData } from '../domain/tally';
import type { Schema } from '../model';
import { TallyRackScene, type TallyLens } from '../tally/TallyRackScene';

const LENSES: { value: TallyLens; label: string }[] = [
  { value: 'total', label: 'Total variance' },
  { value: 'price_volume', label: 'Price vs volume' },
  { value: 'controllable', label: 'Controllable' },
  { value: 'materiality', label: 'Materiality' },
  { value: 'centre', label: 'Cost centre' },
];

const ROLES: { value: 'finance' | 'owner'; label: string }[] = [
  { value: 'finance', label: 'Finance lead' },
  { value: 'owner', label: 'Cost-centre owner' },
];

function fmtUsd(n: number): string {
  const sign = n < 0 ? '-' : n > 0 ? '+' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<TallyLens>('total');
  const [role, setRole] = useState<'finance' | 'owner'>(me.isAdmin ? 'finance' : 'owner');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>('');

  const load = useCallback(() => loadTallyData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  useHotkeys({
    '1': () => setLens('total'),
    '2': () => setLens('price_volume'),
    '3': () => setLens('controllable'),
    '4': () => setLens('materiality'),
    '5': () => setLens('centre'),
    v: () => setRole((r) => (r === 'finance' ? 'owner' : 'finance')),
    Escape: () => setFocusedId(null),
  });

  const months = useMemo(() => {
    if (!state.data) return [];
    const set = new Set(state.data.budgets.map((b) => monthKey(b.month)));
    return [...set].sort();
  }, [state.data]);

  const activeMonth = selectedMonth || months[months.length - 3] || months[months.length - 1] || '';

  const visibleCentres = useMemo(() => {
    if (!state.data) return [];
    if (role === 'owner') {
      const owned = state.data.centres.filter((c) => c.ownerSub === me.sub);
      return owned.length > 0 ? owned : state.data.centres.slice(0, 6);
    }
    return state.data.centres;
  }, [state.data, role, me.sub]);

  const rows = useMemo(() => {
    if (!state.data || !activeMonth) return [];
    return visibleCentres.map((centre) => ({
      centre,
      decomp: decomposeCentreMonth(
        centre.id,
        activeMonth,
        state.data!.budgets,
        state.data!.actuals,
        state.data!.notes,
      ),
    }));
  }, [state.data, visibleCentres, activeMonth]);

  const totalVar = useMemo(() => rows.reduce((s, r) => s + r.decomp.totalVariance, 0), [rows]);

  const todayItems = useMemo<TodayItem[]>(() => {
    if (!state.data) return [];
    const items: TodayItem[] = [];

    const unexplained = [...rows]
      .filter((r) => r.decomp.material && !r.decomp.explained)
      .sort((a, b) => Math.abs(b.decomp.totalVariance) - Math.abs(a.decomp.totalVariance));

    if (unexplained[0]) {
      items.push({
        id: unexplained[0].centre.id,
        title: `Unexplained: ${unexplained[0].centre.code} (${fmtUsd(unexplained[0].decomp.totalVariance)})`,
        meta: `${unexplained[0].centre.name} · ${activeMonth}`,
        severity: 'bad',
      });
    }

    // Check recurring forecast bias
    for (const c of visibleCentres) {
      const cRefs = state.data.reforecasts.filter((r) => r.centreId === c.id);
      if (cRefs.length === 0) continue;
      const actualByMonth = new Map<string, number>();
      for (const a of state.data.actuals) {
        if (a.centreId !== c.id) continue;
        const mk = monthKey(a.month);
        actualByMonth.set(mk, (actualByMonth.get(mk) ?? 0) + a.actualQty * a.actualPrice);
      }
      const q = computeForecastQuality(cRefs, actualByMonth);
      if (q.biasFlag !== 'none') {
        items.push({
          id: c.id,
          title: `Forecast ${q.biasFlag} on ${c.code}`,
          meta: `${q.maxPositiveRun} consecutive months biased`,
          severity: 'warn',
        });
        break;
      }
    }

    const favourable = [...rows]
      .filter((r) => r.decomp.totalVariance < -1000)
      .sort((a, b) => a.decomp.totalVariance - b.decomp.totalVariance);
    if (favourable[0]) {
      items.push({
        id: favourable[0].centre.id,
        title: `Favourable offset: ${favourable[0].centre.code}`,
        meta: `${fmtUsd(favourable[0].decomp.totalVariance)} under plan`,
        severity: 'ok',
      });
    }

    if (unexplained.length > 1) {
      items.push({
        id: unexplained[1].centre.id,
        title: `${unexplained.length} material centres need notes`,
        meta: `Next: ${unexplained[1].centre.code} ${fmtUsd(unexplained[1].decomp.totalVariance)}`,
        severity: 'info',
      });
    }

    return items.slice(0, 5);
  }, [state.data, rows, visibleCentres, activeMonth]);

  const focusedRow = useMemo(
    () => rows.find((r) => r.centre.id === focusedId) ?? null,
    [rows, focusedId],
  );

  const legendItems = [
    { label: 'Price variance', color: '#2563eb' },
    { label: 'Pure volume', color: '#4f7cac' },
    { label: 'Mix / unexplained pin', color: '#a8742a' },
    { label: 'Favourable offset', color: '#2b7a78' },
  ];

  return (
    <AppShell immersive>
      <DataState
        state={state}
        isEmpty={(d) => d.centres.length === 0}
        empty={<EmptyState title="No cost centres loaded">Import budget and actuals to carve the tally rack.</EmptyState>}
      >
        {() => (
          <StagePage
            label="Tally Sticks"
            view={view}
            title="The Split Tally Rack"
            meta={`${rows.length} centres · ${activeMonth} · Net ${fmtUsd(totalVar)}`}
            breadcrumb={
              focusedRow
                ? [
                    { label: 'All sticks', onClick: () => setFocusedId(null) },
                    { label: focusedRow.centre.code },
                  ]
                : [{ label: 'All sticks' }]
            }
            topRight={
              <div className="flex items-center gap-2">
                <Select
                  aria-label="Month"
                  value={activeMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="h-8 text-xs font-mono"
                >
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
                <ViewToggle
                  value={view}
                  onChange={setView}
                  stageLabel="Rack"
                  glass={view === 'stage'}
                />
              </div>
            }
            lenses={<LensBar lenses={LENSES} value={lens} onChange={(v) => setLens(v as TallyLens)} />}
            legend={<Legend title="Split key" items={legendItems} collapsible />}
            bottomRight={<ViewAsSwitch options={ROLES} value={role} onChange={setRole} />}
            side={
              <TodayPanel
                bare
                items={todayItems}
                activeId={focusedId ?? undefined}
                onSelect={(item) => setFocusedId(item.id === focusedId ? null : item.id)}
              />
            }
            sideCount={todayItems.length}
            stage={
              <div className="relative h-full w-[calc(100%-var(--side-w,0px))]">
                <TallyRackScene
                  rows={rows}
                  lens={lens}
                  focusedCentreId={focusedId}
                  onSelectCentre={setFocusedId}
                  selectedMonth={activeMonth}
                />
                {focusedRow && (
                  <FloatingPanel className="absolute bottom-16 left-4 z-20 max-w-sm p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs text-muted">
                          {focusedRow.centre.code} · {CATEGORY_LABELS[focusedRow.centre.category]}
                        </p>
                        <h3 className="mt-0.5 text-sm font-semibold text-fg">
                          {focusedRow.centre.name}
                        </h3>
                      </div>
                      <Badge tone={focusedRow.decomp.totalVariance > 0 ? 'warn' : 'ok'}>
                        {fmtUsd(focusedRow.decomp.totalVariance)}
                      </Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs">
                      <div>
                        <div className="text-muted">Price</div>
                        <div className="font-semibold text-fg">{fmtUsd(focusedRow.decomp.priceVariance)}</div>
                      </div>
                      <div>
                        <div className="text-muted">Volume</div>
                        <div className="font-semibold text-fg">{fmtUsd(focusedRow.decomp.pureVolumeVariance)}</div>
                      </div>
                      <div>
                        <div className="text-muted">Mix</div>
                        <div className="font-semibold text-fg">{fmtUsd(focusedRow.decomp.mixVariance)}</div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-border pt-2 text-xs">
                      <span className="text-muted">
                        {focusedRow.decomp.material
                          ? focusedRow.decomp.explained
                            ? 'Material · explained'
                            : 'Material · unexplained'
                          : 'Within materiality'}
                      </span>
                      <Link to="/harbour" className="font-medium text-accent-11 hover:underline">
                        Harbour master →
                      </Link>
                    </div>
                  </FloatingPanel>
                )}
              </div>
            }
            list={
              <div className="mx-auto max-w-5xl p-4 sm:p-6">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Code</Th>
                        <Th>Cost centre</Th>
                        <Th>Category</Th>
                        <Th numeric>Budget</Th>
                        <Th numeric>Actual</Th>
                        <Th numeric>Price</Th>
                        <Th numeric>Volume</Th>
                        <Th numeric>Mix</Th>
                        <Th numeric>Total var</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <Tr
                          key={r.centre.id}
                          data-testid={`variance-row-${r.centre.code}`}
                          data-variance={Math.round(r.decomp.totalVariance)}
                        >
                          <Td className="font-mono text-xs">{r.centre.code}</Td>
                          <Td className="font-medium text-fg">{r.centre.name}</Td>
                          <Td>
                            <Badge tone="neutral">{CATEGORY_LABELS[r.centre.category]}</Badge>
                          </Td>
                          <Td numeric>${Math.round(r.decomp.budget).toLocaleString('en-US')}</Td>
                          <Td numeric>${Math.round(r.decomp.actual).toLocaleString('en-US')}</Td>
                          <Td numeric>{fmtUsd(r.decomp.priceVariance)}</Td>
                          <Td numeric>{fmtUsd(r.decomp.pureVolumeVariance)}</Td>
                          <Td numeric>{fmtUsd(r.decomp.mixVariance)}</Td>
                          <Td numeric className="font-semibold">
                            {fmtUsd(r.decomp.totalVariance)}
                          </Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>
            }
          />
        )}
      </DataState>
    </AppShell>
  );
}
