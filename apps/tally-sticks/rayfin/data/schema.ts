import { ActualLine } from './ActualLine.js';
import { AppMarker } from './AppMarker.js';
import { BudgetLine } from './BudgetLine.js';
import { CostCentre } from './CostCentre.js';
import { Person } from './Person.js';
import { Reforecast } from './Reforecast.js';
import { VarianceNote } from './VarianceNote.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  CostCentre: CostCentre;
  BudgetLine: BudgetLine;
  ActualLine: ActualLine;
  VarianceNote: VarianceNote;
  Reforecast: Reforecast;
};

export const schema = [
  Person,
  AppMarker,
  CostCentre,
  BudgetLine,
  ActualLine,
  VarianceNote,
  Reforecast,
];
