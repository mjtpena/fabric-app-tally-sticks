import { useCallback, useMemo } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Button,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { computeExitGap, decomposeCentreMonth, monthKey } from '../domain/rules';
import { loadTallyData } from '../domain/tally';
import type { Schema } from '../model';

function fmtUsd(n: number): string {
  const sign = n < 0 ? '-' : n > 0 ? '+' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

export function PostVoyageReportPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadTallyData(store), [store]);
  const state = useAsync(load, [load]);

  const summary = useMemo(() => {
    if (!state.data) return null;
    const months = [...new Set(state.data.budgets.map((b) => monthKey(b.month)))].sort();
    const q4Months = months.slice(-3);

    const rows = state.data.centres.map((c) => {
      let budget = 0;
      let actual = 0;
      let price = 0;
      let pureVol = 0;
      let mix = 0;
      const q4Actuals: number[] = [];

      for (const m of months) {
        const d = decomposeCentreMonth(c.id, m, state.data!.budgets, state.data!.actuals, state.data!.notes);
        budget += d.budget;
        actual += d.actual;
        price += d.priceVariance;
        pureVol += d.pureVolumeVariance;
        mix += d.mixVariance;
        if (q4Months.includes(m)) q4Actuals.push(d.actual);
      }

      const exitGap = computeExitGap(q4Actuals, budget);
      return { centre: c, budget, actual, total: actual - budget, price, pureVol, mix, exitGap };
    });

    const totalBudget = rows.reduce((s, r) => s + r.budget, 0);
    const totalActual = rows.reduce((s, r) => s + r.actual, 0);
    const totalExitGap = rows.reduce((s, r) => s + r.exitGap, 0);

    return { rows, totalBudget, totalActual, totalVar: totalActual - totalBudget, totalExitGap };
  }, [state.data]);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-8 p-4 sm:p-6">
        <PageHeader
          title="Post-voyage report"
          actions={
            <Button variant="secondary" onClick={() => window.print()}>
              Print post-mortem
            </Button>
          }
        />

        <DataState state={state}>
          {() =>
            summary && (
              <>
                <StatStrip>
                  <Stat
                    label="Annual budget"
                    value={`$${Math.round(summary.totalBudget).toLocaleString('en-US')}`}
                  />
                  <Stat
                    label="Annual actual"
                    value={`$${Math.round(summary.totalActual).toLocaleString('en-US')}`}
                  />
                  <Stat label="Full-year variance" value={fmtUsd(summary.totalVar)} />
                  <Stat label="Q4 run-rate exit gap" value={fmtUsd(summary.totalExitGap)} />
                </StatStrip>

                <Section title="Full-year variance decomposition by cost centre">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Code</Th>
                          <Th>Cost centre</Th>
                          <Th numeric>Price</Th>
                          <Th numeric>Pure vol</Th>
                          <Th numeric>Mix</Th>
                          <Th numeric>Total var</Th>
                          <Th numeric>Exit gap</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {summary.rows.map((r) => (
                          <Tr key={r.centre.id}>
                            <Td className="font-mono text-xs">{r.centre.code}</Td>
                            <Td className="font-medium text-fg">{r.centre.name}</Td>
                            <Td numeric>{fmtUsd(r.price)}</Td>
                            <Td numeric>{fmtUsd(r.pureVol)}</Td>
                            <Td numeric>{fmtUsd(r.mix)}</Td>
                            <Td numeric className="font-semibold">
                              {fmtUsd(r.total)}
                            </Td>
                            <Td numeric>{fmtUsd(r.exitGap)}</Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </>
            )
          }
        </DataState>
      </div>
    </AppShell>
  );
}
