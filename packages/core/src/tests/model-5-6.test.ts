import { expect, test } from 'bun:test'
import { isFastModeSupportedModel } from '../constants.ts'
import {
  PER_TURN_CONTROL_BETA,
  resolveClaudeModelCapabilities,
} from '../model-capabilities.ts'

for (const [id, name, family, pricing] of [
  [
    'claude-opus-5-6',
    'Claude Opus 5.6',
    'opus',
    { input: 4, output: 20, cacheRead: 0.2, cacheWrite5m: 5, cacheWrite1h: 8 },
  ],
  [
    'claude-sonnet-5-6',
    'Claude Sonnet 5.6',
    'sonnet',
    {
      input: 2,
      output: 10,
      cacheRead: 0.1,
      cacheWrite5m: 2.5,
      cacheWrite1h: 4,
    },
  ],
] as const) {
  test(`${id} has its own catalogue and adaptive-only capabilities`, () => {
    const row = resolveClaudeModelCapabilities(id)
    expect(row?.id).toBe(id)
    expect(row).toMatchObject({
      name,
      family,
      catalogue: {
        releaseDate: '2026-12-21',
        contextWindow: 1_000_000,
        maxOutputTokens: 128_000,
        pricing,
      },
      thinkingModes: ['adaptive'],
      rejectsForcedToolChoice: true,
      efforts: {
        default: 'medium',
        variants: ['low', 'medium', 'high', 'xhigh', 'max'],
      },
      effortMarkers: 'with-adaptive-thinking',
      turnEndNote: true,
      thinkingBindingControls: true,
      serverSideFallback: false,
      fastMode: false,
    })
    expect(row?.claudeCodeBetas.main).not.toContain(PER_TURN_CONTROL_BETA)
    expect(row?.claudeCodeBetas.main).toContain(
      'mid-conversation-output-config-2026-07-01',
    )
    expect(resolveClaudeModelCapabilities(`${id}[1m]`)?.id).toBe(id)
    expect(isFastModeSupportedModel(id)).toBe(false)
  })
}

for (const id of [
  'claude-opus-5-7',
  'claude-sonnet-5-7[1m]',
  'claude-fable-5-3-20261221',
]) {
  test(`${id} does not inherit an older capability row`, () => {
    expect(resolveClaudeModelCapabilities(id)?.id).toBeUndefined()
  })
}

test('known fast and date suffixes still resolve to their capability rows', () => {
  expect(resolveClaudeModelCapabilities('claude-opus-5-5-fast')?.id).toBe(
    'claude-opus-5-5',
  )
  expect(resolveClaudeModelCapabilities('claude-opus-5-20261221')?.id).toBe(
    'claude-opus-5',
  )
})
