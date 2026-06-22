import { createWilayahSupabaseClientOptions } from './supabase-client-options'
import type { SupabaseClientConfig } from './supabase-config'

export interface WilayahSupabaseDatabase {
  public: {
    Tables: Record<string, never>
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

export type WilayahSupabaseClientOptions = ReturnType<
  typeof createWilayahSupabaseClientOptions
>

export interface WilayahSupabaseClientCreator<TClient> {
  (url: string, publishableKey: string, options: WilayahSupabaseClientOptions): TClient
}

export function createWilayahSupabaseClient<TClient>(
  createClient: WilayahSupabaseClientCreator<TClient>,
  config: SupabaseClientConfig,
): TClient {
  return createClient(
    config.url,
    config.publishableKey,
    createWilayahSupabaseClientOptions(),
  )
}
