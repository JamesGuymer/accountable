import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { STAGES } from './lib/stages'

const css = readFileSync(join(import.meta.dirname, 'theme.css'), 'utf8')

/** The color a token has in a mode. One written without `light-dark()` is the same in both. */
function read(token: string, mode: string, from = css) {
  const value = from.match(new RegExp(`${token}: ([^;]+);`))?.[1]
  if (!value) throw new Error(`theme.css has no ${token}`)
  const [light, dark = light] = value.match(/#[0-9a-f]{6}/g)!
  return mode === 'dark' ? dark : light
}

const stageBlock = (stage: string) => css.split(`[data-stage='${stage}'] {`)[1].split('}')[0]

/** How bright a color looks, from 0 to 1, as WCAG defines it. */
function luminance(color: string) {
  const [red, green, blue] = [1, 3, 5]
    .map((start) => parseInt(color.slice(start, start + 2), 16) / 255)
    .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(one: string, other: string) {
  const [dark, light] = [luminance(one), luminance(other)].sort((a, b) => a - b)
  return (light + 0.05) / (dark + 0.05)
}

test('contrast is calculated as WCAG does', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
  expect(contrast('#ffffff', '#047a5c')).toBeCloseTo(5.33, 2)
})

describe.each(['light', 'dark'])('in %s mode', (mode) => {
  const color = (name: string) => read(`--color-${name}`, mode)

  test.each([
    ['ink', ['page', 'panel', 'raised', 'line'], 4.5],
    ['muted', ['page', 'panel', 'raised'], 4.5],
    ['alert-text', ['panel', 'line', 'alert-tint'], 4.5],
    ['on-ink', ['ink'], 4.5],
    ['on-green', ['green', 'green-hover'], 4.5],
    ['on-alert', ['alert', 'alert-hover'], 3],
  ] as const)('%s can be read on %j', (text, surfaces, least) => {
    for (const surface of surfaces) {
      expect(contrast(color(text), color(surface)), surface).toBeGreaterThanOrEqual(least)
    }
  })

  test.each(STAGES)("%s's text can be read", (stage) => {
    const stageColor = (name: string) => read(`--${name}`, mode, stageBlock(stage))
    const [tint, small] = [stageColor('stage-tint'), stageColor('stage-text')]
    expect(contrast(color('ink'), tint), 'ink on the tint').toBeGreaterThanOrEqual(4.5)
    expect(contrast(small, tint), 'small text on the tint').toBeGreaterThanOrEqual(4.5)
    expect(contrast(small, color('panel')), 'small text on a panel').toBeGreaterThanOrEqual(4.5)
    expect(contrast(stageColor('stage-on'), stageColor('stage')), 'text on the main color').toBeGreaterThanOrEqual(3)
  })
})
