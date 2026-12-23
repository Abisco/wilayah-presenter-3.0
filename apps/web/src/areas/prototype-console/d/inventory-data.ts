import { consoleRows } from './inventory-rows-console'
import { libraryRows } from './inventory-rows-library'
import { noticesRows } from './inventory-rows-notices'

export type { Built, InventoryRow, Tier } from './inventory-types'

export const inventory = [...libraryRows, ...consoleRows, ...noticesRows]
