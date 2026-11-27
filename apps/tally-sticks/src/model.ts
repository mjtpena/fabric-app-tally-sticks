import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export const CATEGORIES = ['people', 'cloud', 'licences', 'vendors', 'travel', 'training'] as const;
export type Category = (typeof CATEGORIES)[number];

export const NOTE_KINDS = ['price', 'volume', 'mix', 'timing', 'one_off', 'forecast_error'] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

export const limits = {
  code: { min: 1, max: 12 },
  centreName: { min: 1, max: 80 },
  lineName: { min: 1, max: 60 },
  explanation: { min: 3, max: 400 },
} as const;

export interface CostCentre {
  id: string;
  code: string;
  name: string;
  category: Category;
  ownerSub: string;
  ownerName: string;
}

export interface BudgetLine {
  id: string;
  centreId: string;
  lineName: string;
  month: string;
  plannedQty: number;
  plannedPrice: number;
}

export interface ActualLine {
  id: string;
  centreId: string;
  lineName: string;
  month: string;
  actualQty: number;
  actualPrice: number;
}

export interface VarianceNote {
  id: string;
  centreId: string;
  month: string;
  kind: NoteKind;
  explanation: string;
  authorSub: string;
  authorName: string;
}

export interface Reforecast {
  id: string;
  centreId: string;
  madeOn: string;
  month: string;
  forecastAmount: number;
  ownerSub: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  CostCentre: CostCentre;
  BudgetLine: BudgetLine;
  ActualLine: ActualLine;
  VarianceNote: VarianceNote;
  Reforecast: Reforecast;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  CostCentre: {
    name: 'CostCentre',
    fields: {
      id: 'uuid',
      code: 'text',
      name: 'text',
      category: 'text',
      ownerSub: 'text',
      ownerName: 'text',
    },
  },
  BudgetLine: {
    name: 'BudgetLine',
    fields: {
      id: 'uuid',
      centreId: 'uuid',
      lineName: 'text',
      month: 'date',
      plannedQty: 'decimal',
      plannedPrice: 'decimal',
    },
  },
  ActualLine: {
    name: 'ActualLine',
    fields: {
      id: 'uuid',
      centreId: 'uuid',
      lineName: 'text',
      month: 'date',
      actualQty: 'decimal',
      actualPrice: 'decimal',
    },
  },
  VarianceNote: {
    name: 'VarianceNote',
    fields: {
      id: 'uuid',
      centreId: 'uuid',
      month: 'date',
      kind: 'text',
      explanation: 'text',
      authorSub: 'text',
      authorName: 'text',
    },
  },
  Reforecast: {
    name: 'Reforecast',
    fields: {
      id: 'uuid',
      centreId: 'uuid',
      madeOn: 'date',
      month: 'date',
      forecastAmount: 'decimal',
      ownerSub: 'text',
    },
  },
};
