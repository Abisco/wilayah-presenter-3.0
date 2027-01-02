import { softSelected } from './ui'

const onAirBar = 'shadow-[inset_4px_0_0_var(--color-green)]'

// A row or entry's colour state: blue-grey when selected, a green 4px bar when on air, and both when it is both.
export function rowTone(selected: boolean, onAir: boolean, idle: string): string {
  if (selected) {
    return onAir ? softSelected.replace(/shadow-\[[^\]]+\]/, onAirBar) : softSelected
  }

  return onAir ? `${onAirBar} ${idle}` : idle
}
