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
  PageHeader,
  Select,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Tr,
} from '@x10/shared/ui';

import { NOTE_KIND_LABELS } from '../domain/config';
import { monthKey } from '../domain/rules';
import { createVarianceNote, loadTallyData } from '../domain/tally';
import { NOTE_KINDS, type NoteKind, type Schema } from '../model';

export function HarbourMasterPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadTallyData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const [centreId, setCentreId] = useState('');
  const [month, setMonth] = useState('');
  const [kind, setKind] = useState<NoteKind>('price');
  const [explanation, setExplanation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const months = useMemo(() => {
    if (!state.data) return [];
    return [...new Set(state.data.budgets.map((b) => monthKey(b.month)))].sort();
  }, [state.data]);

  const centresById = useMemo(
    () => new Map((state.data?.centres ?? []).map((c) => [c.id, c])),
    [state.data],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!state.data) return;
    const cid = centreId || state.data.centres[0]?.id;
    const mk = month || months[months.length - 3] || months[0];
    if (!cid || !mk) return;

    setError(null);
    setSaving(true);
    try {
      await createVarianceNote(store, me, { centreId: cid, month: mk, kind, explanation });
      setExplanation('');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save variance note.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Harbour master" />

        <DataState state={state}>
          {(data) => (
            <>
              <Card className="p-5">
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && <InlineError error={error} />}
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Cost centre" htmlFor="hm-centre">
                      <Select
                        id="hm-centre"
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
                    <Field label="Month" htmlFor="hm-month">
                      <Select
                        id="hm-month"
                        value={month || months[months.length - 3] || months[0] || ''}
                        onChange={(e) => setMonth(e.target.value)}
                      >
                        {months.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Driver kind" htmlFor="hm-kind">
                      <Select
                        id="hm-kind"
                        value={kind}
                        onChange={(e) => setKind(e.target.value as NoteKind)}
                      >
                        {NOTE_KINDS.map((k) => (
                          <option key={k} value={k}>
                            {NOTE_KIND_LABELS[k]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <Field label="Variance explanation" htmlFor="hm-note">
                    <TextArea
                      id="hm-note"
                      rows={2}
                      value={explanation}
                      onChange={(e) => setExplanation(e.target.value)}
                      placeholder="Explain the driver and whether it reverses or persists."
                      required
                    />
                  </Field>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={saving}>
                      {saving ? 'Logging note…' : 'Log variance note'}
                    </Button>
                  </div>
                </form>
              </Card>

              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Month</Th>
                      <Th>Centre</Th>
                      <Th>Driver</Th>
                      <Th>Explanation</Th>
                      <Th>Author</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {data.notes.map((n) => {
                      const c = centresById.get(n.centreId);
                      return (
                        <Tr key={n.id}>
                          <Td className="font-mono text-xs">{monthKey(n.month)}</Td>
                          <Td className="font-mono text-xs">{c ? `${c.code} · ${c.name}` : n.centreId}</Td>
                          <Td>
                            <Badge tone="info">{NOTE_KIND_LABELS[n.kind]}</Badge>
                          </Td>
                          <Td className="text-sm text-fg">{n.explanation}</Td>
                          <Td className="text-xs text-muted">{n.authorName}</Td>
                        </Tr>
                      );
                    })}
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
