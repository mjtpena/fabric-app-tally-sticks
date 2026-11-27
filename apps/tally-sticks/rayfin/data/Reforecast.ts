import { date, decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Reforecast {
  @uuid()
  id!: string;

  @uuid()
  centreId!: string;

  @date()
  madeOn!: Date;

  @date()
  month!: Date;

  @decimal()
  forecastAmount!: number;

  @text({ min: 1, max: 60 })
  ownerSub!: string;
}
