import { useCallback, useMemo, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { CATEGORY_LABELS } from '../domain/config';
import { classifyTiming, decomposeCentreMonth, monthKey } from '../domain/rules';
import { loadTallyData } from '../domain/tally';
import type { Schema } from '../model';

function fmtUsd(n: number): string {
  const sign = n < 0 ? '-' : n > 0 ? '+' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

export function SurveyPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadTallyData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const [centreId, setCentreId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');

  const months = useMemo(() => {
    if (!state.data) return [];
    return [...new Set(state.data.budgets.map((b) => monthKey(b.month)))].sort();
  }, [state.data]);

  const activeCentre = useMemo(
    () => state.data?.centres.find((c) => c.id === centreId) ?? state.data?.centres[0] ?? null,
    [state.data, centreId],
  );
  const activeMonth = selectedMonth || months[months.length - 3] || months[months.length - 1] || '';

  const decomp = useMemo(() => {
    if (!state.data || !activeCentre || !activeMonth) return null;
    return decomposeCentreMonth(
      activeCentre.id,
      activeMonth,
      state.data.budgets,
      state.data.actuals,
      state.data.notes,
    );
  }, [state.data, activeCentre, activeMonth]);

  const timingClass = useMemo(() => {
    if (!state.data || !activeCentre || !activeMonth) return 'immaterial';
    const ordered = months.map((m) => {
      const d = decomposeCentreMonth(
        activeCentre.id,
        m,
        state.data!.budgets,
        state.data!.actuals,
        state.data!.notes,
      );
      return { month: m, budget: d.budget, actual: d.actual, material: d.material };
    });
    const idx = ordered.findIndex((x) => x.month === activeMonth);
    return idx >= 0 ? classifyTiming(ordered, idx) : 'immaterial';
  }, [state.data, activeCentre, activeMonth, months]);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader
          title="Survey"
          actions={
            state.data && (
              <div className="flex flex-wrap gap-2">
                <Select
                  aria-label="Cost centre"
                  value={activeCentre?.id ?? ''}
                  onChange={(e) => setCentreId(e.target.value)}
                >
                  {state.data.centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Month"
                  value={activeMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                >
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </div>
            )
          }
        />

        <DataState state={state}>
          {() =>
            activeCentre &&
            decomp && (
              <>
                <StatStrip>
                  <Stat
                    label="Total variance"
                    value={fmtUsd(decomp.totalVariance)}
                    hint={`${CATEGORY_LABELS[activeCentre.category]} · ${timingClass}`}
                  />
                  <Stat label="Price variance" value={fmtUsd(decomp.priceVariance)} />
                  <Stat label="Pure volume" value={fmtUsd(decomp.pureVolumeVariance)} />
                  <Stat label="Mix variance" value={fmtUsd(decomp.mixVariance)} />
                </StatStrip>

                <Section title="Line-item workings">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Line</Th>
                          <Th numeric>Plan qty</Th>
                          <Th numeric>Plan price</Th>
                          <Th numeric>Actual qty</Th>
                          <Th numeric>Actual price</Th>
                          <Th numeric>Price var</Th>
                          <Th numeric>Volume var</Th>
                          <Th numeric>Total var</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {decomp.lines.map((l) => (
                          <Tr key={l.lineName}>
                            <Td className="font-medium text-fg">{l.lineName}</Td>
                            <Td numeric>{l.plannedQty}</Td>
                            <Td numeric>${l.plannedPrice.toLocaleString('en-US')}</Td>
                            <Td numeric>{l.actualQty}</Td>
                            <Td numeric>${l.actualPrice.toLocaleString('en-US')}</Td>
                            <Td numeric>{fmtUsd(l.priceVariance)}</Td>
                            <Td numeric>{fmtUsd(l.volumeVariance)}</Td>
                            <Td numeric className="font-semibold">
                              {fmtUsd(l.totalVariance)}
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                  <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                    <Badge tone={decomp.material ? 'warn' : 'ok'}>
                      {decomp.material ? 'Material' : 'Within threshold'}
                    </Badge>
                    <span>
                      Price ({fmtUsd(decomp.priceVariance)}) + Pure volume ({fmtUsd(decomp.pureVolumeVariance)}) + Mix (
                      {fmtUsd(decomp.mixVariance)}) = {fmtUsd(decomp.totalVariance)}
                    </span>
                  </div>
                </Section>
              </>
            )
          }
        </DataState>
      </div>
    </AppShell>
  );
}
