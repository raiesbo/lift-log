/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Base URL of the Lift Log sync server, baked in at build time. When it's absent the app
   * ships with no account or sync UI at all — the offline-only build.
   */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
