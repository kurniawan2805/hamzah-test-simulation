import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock posthog-js so the test can prove it is never loaded/initialized
// in local development (Vitest runs with import.meta.env.DEV = true).
vi.mock('posthog-js', () => {
  const mockPostHog = {
    init: vi.fn(),
    capture: vi.fn(),
    identify: vi.fn(),
    reset: vi.fn(),
    captureException: vi.fn(),
  }
  return {
    default: mockPostHog,
    posthog: mockPostHog,
  }
})

import posthogJs from 'posthog-js'
import { initPostHog, isPostHogEnabled, posthog, posthogEnabled } from './posthog'
import { resolveCloudEnabled } from './runtime-mode'

describe('PostHog in local development', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('is disabled in local dev even with a token', () => {
    expect(posthogEnabled).toBe(false)
    expect(isPostHogEnabled(true, 'phc_test_key')).toBe(false)
  })

  it('is enabled in production only with a token', () => {
    expect(isPostHogEnabled(false, 'phc_test_key')).toBe(true)
    expect(isPostHogEnabled(false, undefined)).toBe(false)
    expect(isPostHogEnabled(false, '')).toBe(false)
  })

  it('does not load or initialize posthog-js in local dev', async () => {
    initPostHog()
    posthog.capture('test_event', { foo: 'bar' })
    posthog.identify('user-1')
    await Promise.resolve()
    expect(posthogJs.init).not.toHaveBeenCalled()
    expect(posthogJs.capture).not.toHaveBeenCalled()
    expect(posthogJs.identify).not.toHaveBeenCalled()
  })
})

describe('cloud runtime gating', () => {
  it('disables the cloud runtime (Clerk) in local dev', () => {
    expect(resolveCloudEnabled(true, 'true')).toBe(false)
  })

  it('enables the cloud runtime in production only when flagged', () => {
    expect(resolveCloudEnabled(false, 'true')).toBe(true)
    expect(resolveCloudEnabled(false, 'false')).toBe(false)
    expect(resolveCloudEnabled(false, undefined)).toBe(false)
  })
})
