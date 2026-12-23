/** Why a set cannot be saved to the cloud right now, or '' when it can. */
export function getCloudDeckSaveMessage(input: {
  setupOk: boolean
  signedIn: boolean
}): string {
  if (!input.setupOk) {
    return 'Cloud saves are not configured in this environment.'
  }

  if (!input.signedIn) {
    return 'Sign in to save recitation sets across devices.'
  }

  return ''
}
