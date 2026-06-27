/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENABLE_SMOKE_ROUTES?: string
  readonly VITE_FEEDBACK_NOTIFICATION_ENDPOINT?: string
  readonly VITE_POSTHOG_HOST?: string
  readonly VITE_POSTHOG_KEY?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_WORKSPACE_INVITATION_NOTIFICATION_ENDPOINT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
