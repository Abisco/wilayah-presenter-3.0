export type Tier = 'Live' | 'In context' | 'Setup' | 'Cut candidate'
export type Built = 'built' | 'mock' | 'not built' | 'dropped'

export interface InventoryRow {
  area: string
  control: string
  shipped: string
  tier: Tier
  where: string
  built: Built
  note?: string | undefined
}

export const row = (
  area: string,
  control: string,
  shipped: string,
  tier: Tier,
  where: string,
  built: Built,
  note?: string,
): InventoryRow => ({ area, control, shipped, tier, where, built, note })
