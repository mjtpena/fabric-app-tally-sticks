import { useCallback, useState, type FormEvent } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Button,
  Callout,
  Card,
  DataState,
  Field,
  InlineError,
  PageHeader,
  TextArea,
} from '@x10/shared/ui';

import { importActualsCsv, loadTallyData, type CsvImportResult } from '../domain/tally';
import type { Schema } from '../model';

const SAMPLE_CSV = `code,line,month,qty,price
CLD-01,GPU Clusters,2026-12,42,510
LIC-01,Core Productivity,2026-12,265,48`;

export function CargoManifestPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadTallyData(store), [store]);
  const state = useAsync(load, [load]);

  const [csv, setCsv] = useState(SAMPLE_CSV);
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleImport = async (e: FormEvent) => {
    e.preventDefault();
    if (!state.data) return;
    setError(null);
    setResult(null);
    setSaving(true);
    try {
      const res = await importActualsCsv(store, me, csv, state.data.centres);
      setResult(res);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Cargo manifest" />

        <DataState state={state}>
          {() => (
            <Card className="p-5">
              <form onSubmit={handleImport} className="space-y-4">
                {error && <InlineError error={error} />}
                <Field label="Actuals CSV (code,line,month,qty,price)" htmlFor="csv-input">
                  <TextArea
                    id="csv-input"
                    rows={7}
                    className="font-mono text-xs"
                    value={csv}
                    onChange={(e) => setCsv(e.target.value)}
                    required
                  />
                </Field>
                <div className="flex justify-end">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Importing…' : 'Import actuals'}
                  </Button>
                </div>
              </form>

              {result && (
                <div className="mt-4 space-y-2">
                  <Callout tone={result.errors.length === 0 ? 'ok' : 'warn'} title={`Imported ${result.imported} rows`}>
                    {result.errors.length === 0
                      ? 'All rows matched known cost centres and were recorded.'
                      : `${result.errors.length} row(s) skipped with validation errors.`}
                  </Callout>
                  {result.errors.map((err) => (
                    <p key={err.row} className="font-mono text-xs text-muted">
                      Row {err.row}: {err.message}
                    </p>
                  ))}
                </div>
              )}
            </Card>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
