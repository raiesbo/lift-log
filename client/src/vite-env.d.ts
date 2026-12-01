/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Base URL of the Lift Log sync server, baked in at build time. When it's absent the app
   * ships with no account or sync UI at all — the offline-only build.
   */
  readonly VITE_API_URL?: string
  /**
   * The Google OAuth web client ID that sign-in runs under. Sync needs both: without it there is no
   * way to sign in, so the build is offline-only exactly as it is without `VITE_API_URL`.
   */
  readonly VITE_GOOGLE_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
