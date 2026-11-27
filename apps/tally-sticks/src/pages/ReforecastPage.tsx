import { useCallback, useMemo, useState, type FormEvent } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Card,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { computeForecastQuality, monthKey } from '../domain/rules';
import { createReforecast, loadTallyData } from '../domain/tally';
import type { Schema } from '../model';

export function ReforecastPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadTallyData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const [centreId, setCentreId] = useState('');
  const [month, setMonth] = useState('');
  const [amount, setAmount] = useState('22000');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const months = useMemo(() => {
    if (!state.data) return [];
    return [...new Set(state.data.budgets.map((b) => monthKey(b.month)))].sort();
  }, [state.data]);

  const qualityRows = useMemo(() => {
    if (!state.data) return [];
    return state.data.centres.map((centre) => {
      const refs = state.data!.reforecasts.filter((r) => r.centreId === centre.id);
      const actualByMonth = new Map<string, number>();
      for (const a of state.data!.actuals) {
        if (a.centreId !== centre.id) continue;
        const mk = monthKey(a.month);
        actualByMonth.set(mk, (actualByMonth.get(mk) ?? 0) + a.actualQty * a.actualPrice);
      }
      return { centre, quality: computeForecastQuality(refs, actualByMonth) };
    });
  }, [state.data]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!state.data) return;
    const cid = centreId || state.data.centres[0]?.id;
    const mk = month || months[months.length - 1] || '';
    if (!cid || !mk) return;

    setError(null);
    setSaving(true);
    try {
      await createReforecast(store, me, {
        centreId: cid,
        month: mk,
        forecastAmount: Number(amount),
      });
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save reforecast.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Reforecast" />

        <DataState state={state}>
          {(data) => (
            <>
              <Card className="p-5">
                <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-4 sm:items-end">
                  {error && (
                    <div className="sm:col-span-4">
                      <InlineError error={error} />
                    </div>
                  )}
                  <Field label="Cost centre" htmlFor="rf-centre">
                    <Select
                      id="rf-centre"
                      value={centreId || data.centres[0]?.id || ''}
                      onChange={(e) => setCentreId(e.target.value)}
                    >
                      {data.centres.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} · {c.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Target month" htmlFor="rf-month">
                    <Select
                      id="rf-month"
                      value={month || months[months.length - 1] || ''}
                      onChange={(e) => setMonth(e.target.value)}
                    >
                      {months.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Forecast amount (USD)" htmlFor="rf-amt">
                    <Input
                      id="rf-amt"
                      type="number"
                      min={0}
                      step="100"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </Field>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving…' : 'Record reforecast'}
                  </Button>
                </form>
              </Card>

              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Code</Th>
                      <Th>Cost centre</Th>
                      <Th numeric>Points</Th>
                      <Th numeric>MAPE</Th>
                      <Th numeric>Mean bias</Th>
                      <Th>Bias flag (4m run)</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {qualityRows.map(({ centre, quality }) => (
                      <Tr key={centre.id}>
                        <Td className="font-mono text-xs">{centre.code}</Td>
                        <Td className="font-medium text-fg">{centre.name}</Td>
                        <Td numeric>{quality.points.length}</Td>
                        <Td numeric>
                          {quality.mape !== null ? `${(quality.mape * 100).toFixed(1)}%` : '—'}
                        </Td>
                        <Td numeric>
                          {quality.meanBias !== null
                            ? `${quality.meanBias > 0 ? '+' : ''}${(quality.meanBias * 100).toFixed(1)}%`
                            : '—'}
                        </Td>
                        <Td>
                          <Badge
                            tone={
                              quality.biasFlag === 'padding'
                                ? 'warn'
                                : quality.biasFlag === 'optimism'
                                  ? 'bad'
                                  : 'ok'
                            }
                          >
                            {quality.biasFlag === 'none' ? 'Balanced' : quality.biasFlag}
                          </Badge>
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
