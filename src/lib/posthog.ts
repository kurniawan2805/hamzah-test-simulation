import { isLocalDev } from './runtime-mode'

// PostHog is disabled in local development: posthog-js is not even loaded
// there, and every call below is a no-op. In production it loads lazily
// (its own chunk) only when a project token is configured.
const token = (import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN || import.meta.env.VITE_POSTHOG_KEY) as
  | string
  | undefined
const host = (import.meta.env.VITE_PUBLIC_POSTHOG_HOST || import.meta.env.VITE_POSTHOG_HOST) as string | undefined

export function isPostHogEnabled(isDev: boolean, projectToken: string | undefined): boolean {
  return !isDev && Boolean(projectToken)
}

export const posthogEnabled = isPostHogEnabled(isLocalDev, token)

type PostHogClient = typeof import('posthog-js').default
type Properties = Record<string, unknown>

let clientPromise: Promise<PostHogClient | null> | null = null

function loadPostHog(): Promise<PostHogClient | null> {
  if (!posthogEnabled || !token) return Promise.resolve(null)
  clientPromise ??= import('posthog-js')
    .then((module) => {
      module.default.init(token, {
        api_host: host || 'https://us.i.posthog.com',
        defaults: '2026-01-30',
        capture_exceptions: true,
        person_profiles: 'identified_only',
      })
      return module.default
    })
    .catch(() => null)
  return clientPromise
}

export function initPostHog(): void {
  void loadPostHog()
}

export const posthog = {
  capture(event: string, properties?: Properties): void {
    void loadPostHog().then((client) => client?.capture(event, properties))
  },
  identify(userId: string, properties?: Properties): void {
    void loadPostHog().then((client) => client?.identify(userId, properties))
  },
  reset(): void {
    void loadPostHog().then((client) => client?.reset())
  },
  captureException(error: unknown): void {
    void loadPostHog().then((client) => client?.captureException(error))
  },
}
