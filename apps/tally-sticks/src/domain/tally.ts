import { RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import {
  limits,
  type ActualLine,
  type BudgetLine,
  type CostCentre,
  type NoteKind,
  type Reforecast,
  type Schema,
  type VarianceNote,
} from '../model';

export interface TallyData {
  centres: CostCentre[];
  budgets: BudgetLine[];
  actuals: ActualLine[];
  notes: VarianceNote[];
  reforecasts: Reforecast[];
}

export async function loadTallyData(store: DataStore<Schema>): Promise<TallyData> {
  const [centres, budgets, actuals, notes, reforecasts] = await Promise.all([
    store.repo('CostCentre').list(),
    store.repo('BudgetLine').list(),
    store.repo('ActualLine').list(),
    store.repo('VarianceNote').list(),
    store.repo('Reforecast').list(),
  ]);
  centres.sort((a, b) => a.code.localeCompare(b.code));
  return { centres, budgets, actuals, notes, reforecasts };
}

export async function createVarianceNote(
  store: DataStore<Schema>,
  me: Person,
  input: { centreId: string; month: string; kind: NoteKind; explanation: string },
): Promise<VarianceNote> {
  const explanation = input.explanation.trim();
  if (explanation.length < limits.explanation.min || explanation.length > limits.explanation.max) {
    throw new RuleError(
      `Explanation must be ${limits.explanation.min}–${limits.explanation.max} characters.`,
    );
  }
  const monthIso = input.month.length === 7 ? `${input.month}-01T00:00:00.000Z` : input.month;
  return store.repo('VarianceNote').create({
    centreId: input.centreId,
    month: monthIso,
    kind: input.kind,
    explanation,
    authorSub: me.sub,
    authorName: me.displayName,
  });
}

export async function createReforecast(
  store: DataStore<Schema>,
  me: Person,
  input: { centreId: string; month: string; forecastAmount: number; madeOn?: string },
): Promise<Reforecast> {
  if (!Number.isFinite(input.forecastAmount) || input.forecastAmount < 0) {
    throw new RuleError('Forecast amount must be a non-negative number.');
  }
  const monthIso = input.month.length === 7 ? `${input.month}-01T00:00:00.000Z` : input.month;
  return store.repo('Reforecast').create({
    centreId: input.centreId,
    madeOn: input.madeOn ?? new Date().toISOString(),
    month: monthIso,
    forecastAmount: input.forecastAmount,
    ownerSub: me.sub,
  });
}

export interface CsvImportResult {
  imported: number;
  errors: { row: number; message: string }[];
}

/**
 * Parses and imports actuals CSV: `code,line,month,qty,price`
 */
export async function importActualsCsv(
  store: DataStore<Schema>,
  me: Person,
  csvText: string,
  centres: CostCentre[],
): Promise<CsvImportResult> {
  if (!me.isAdmin) {
    throw new RuleError('Only the finance partner can import actuals.');
  }

  const byCode = new Map(centres.map((c) => [c.code.toUpperCase(), c]));
  const rawLines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const errors: { row: number; message: string }[] = [];
  let imported = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const rowNum = i + 1;
    const parts = rawLines[i].split(',').map((s) => s.trim());
    if (i === 0 && parts[0]?.toLowerCase() === 'code') continue;
    if (parts.length < 5) {
      errors.push({ row: rowNum, message: 'Expected 5 columns: code,line,month,qty,price' });
      continue;
    }

    const [code, lineName, monthStr, qtyStr, priceStr] = parts;
    const centre = byCode.get(code.toUpperCase());
    if (!centre) {
      errors.push({ row: rowNum, message: `Unknown cost centre code "${code}"` });
      continue;
    }
    if (!/^\d{4}-\d{2}$/.test(monthStr)) {
      errors.push({ row: rowNum, message: `Invalid month "${monthStr}" (expected YYYY-MM)` });
      continue;
    }
    const actualQty = Number(qtyStr);
    const actualPrice = Number(priceStr);
    if (!Number.isFinite(actualQty) || !Number.isFinite(actualPrice)) {
      errors.push({ row: rowNum, message: 'Quantity and price must be numeric' });
      continue;
    }

    await store.repo('ActualLine').create({
      centreId: centre.id,
      lineName: lineName.slice(0, limits.lineName.max),
      month: `${monthStr}-01T00:00:00.000Z`,
      actualQty,
      actualPrice,
    });
    imported++;
  }

  return { imported, errors };
}
