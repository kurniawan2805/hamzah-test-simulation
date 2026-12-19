// Local development (`npm run dev`) always runs the demo runtime: Clerk,
// PostHog, and the cloud app are disabled there even if a local .env file
// enables them, so local work needs no sign-in and sends no analytics.
// Production builds keep the env-driven behaviour.
export function resolveCloudEnabled(isDev: boolean, flag: string | undefined): boolean {
  return !isDev && flag === 'true'
}

export const isLocalDev = import.meta.env.DEV
export const cloudEnabled = resolveCloudEnabled(isLocalDev, import.meta.env.VITE_ENABLE_CLOUD)
