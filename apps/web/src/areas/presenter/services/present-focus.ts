/** Focus follows a pointer click (`detail >= 1`), never Enter or Space (`detail === 0`). */
export function shouldMovePresentFocus(activation: { detail: number }): boolean {
  return activation.detail > 0
}
