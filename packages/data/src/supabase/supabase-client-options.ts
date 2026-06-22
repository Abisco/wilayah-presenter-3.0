export function createWilayahSupabaseClientOptions() {
  const isBrowser = 'window' in globalThis

  return {
    auth: {
      autoRefreshToken: isBrowser,
      detectSessionInUrl: isBrowser,
      persistSession: isBrowser,
      storageKey: 'wilayah-presenter:supabase-auth',
    },
    global: {
      headers: {
        'X-Client-Info': 'wilayah-presenter-web',
      },
    },
  } as const
}
