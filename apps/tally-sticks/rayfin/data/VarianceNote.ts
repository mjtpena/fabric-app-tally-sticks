import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.authorSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.authorSub),
  exclude: ['authorSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.authorSub) })
export class VarianceNote {
  @uuid()
  id!: string;

  @uuid()
  centreId!: string;

  @date()
  month!: Date;

  @set('price', 'volume', 'mix', 'timing', 'one_off', 'forecast_error')
  kind!: 'price' | 'volume' | 'mix' | 'timing' | 'one_off' | 'forecast_error';

  @text({ min: 3, max: 400 })
  explanation!: string;

  @text({ min: 1, max: 60 })
  authorSub!: string;

  @text({ min: 1, max: 100 })
  authorName!: string;
}
