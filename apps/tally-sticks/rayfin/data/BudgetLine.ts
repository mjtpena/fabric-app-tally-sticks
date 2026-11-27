import { date, decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
export class BudgetLine {
  @uuid()
  id!: string;

  @uuid()
  centreId!: string;

  @text({ min: 1, max: 60 })
  lineName!: string;

  @date()
  month!: Date;

  @decimal()
  plannedQty!: number;

  @decimal()
  plannedPrice!: number;
}
