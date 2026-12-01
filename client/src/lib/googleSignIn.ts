const SCRIPT_URL = 'https://accounts.google.com/gsi/client'

export interface GoogleButtonOptions {
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'continue_with'
  shape?: 'rectangular' | 'pill'
  width?: number
  locale?: string
}

/** The slice of Google Identity Services this app uses. */
export interface GoogleIdentity {
  initialize(config: { client_id: string; callback: (response: { credential: string }) => void }): void
  renderButton(parent: HTMLElement, options: GoogleButtonOptions): void
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdentity } }
  }
}

export function googleClientId(): string {
  return import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
}

let loading: Promise<GoogleIdentity> | null = null

/**
 * Injects Google's script on first call. Called only from the signed-out Account section, so a
 * device that never opens it never contacts Google — the same promise the app makes about its own
 * server. A failed load is forgotten, so reopening the section offline-then-online tries again.
 */
export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (loading) return loading

  loading = new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => {
      const identity = window.google?.accounts?.id
      if (identity) resolve(identity)
      else reject(new Error('Google Identity Services loaded without its API.'))
    }
    script.onerror = () => {
      script.remove()
      reject(new Error('Google Identity Services failed to load.'))
    }
    document.head.appendChild(script)
  }).catch((error: unknown) => {
    loading = null
    throw error
  })

  return loading
}
