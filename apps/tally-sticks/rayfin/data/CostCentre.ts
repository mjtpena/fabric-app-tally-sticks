import { entity, role, set, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  include: ['name'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class CostCentre {
  @uuid()
  id!: string;

  @text({ min: 1, max: 12 })
  code!: string;

  @text({ min: 1, max: 80 })
  name!: string;

  @set('people', 'cloud', 'licences', 'vendors', 'travel', 'training')
  category!: 'people' | 'cloud' | 'licences' | 'vendors' | 'travel' | 'training';

  @text({ min: 1, max: 60 })
  ownerSub!: string;

  @text({ min: 1, max: 100 })
  ownerName!: string;
}
