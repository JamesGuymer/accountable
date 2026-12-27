import { expect, test } from 'vitest'
import { bandPath, halfWidths, labelFits } from './funnelShape'

const band = (values: number[], i: number) =>
  bandPath({ center: 100, top: 0, height: 60, half: halfWidths(values, 200) }, i)

test('each band starts as wide as its value and ends as wide as the next', () => {
  const path = band([100, 80, 40, 20], 1)
  expect(path).toMatch(/^M20,0/)
  expect(path).toContain(' 60,60H140C')
  expect(path).toContain(' 180,0')
})

test('the last band is straight', () => {
  const path = band([100, 80, 40, 20], 3)
  expect(path).toMatch(/^M80,0V/)
  expect(path).toMatch(/V0Z$/)
  expect(path).not.toContain('C')
})

test('one curve runs through the join of two bands', () => {
  const half = halfWidths([100, 80, 40, 20], 200)
  const steepness = (path: string, control: number, end: number) => {
    const points = path
      .match(/C([^H]+)H/)![1]
      .split(' ')
      .map((point) => point.split(',').map(Number))
    return (points[end][0] - points[control][0]) / (points[end][1] - points[control][1])
  }
  const upper = bandPath({ center: 100, top: 0, height: 60, half }, 1)
  const lower = bandPath({ center: 100, top: 60, height: 60, half }, 2)
  const start = lower
    .match(/^M([\d.]+),([\d.]+)C([\d.]+),([\d.]+)/)!
    .slice(1)
    .map(Number)
  expect((start[2] - start[0]) / (start[3] - start[1])).toBeCloseTo(steepness(upper, 1, 2))
})

test.each([[[0, 0, 0, 0, 0]], [[100, 50, 0, 0, 0]]])('values of 0 leave no NaN in %j', (values) => {
  for (const i of values.keys()) expect(band(values, i)).not.toMatch(/NaN|Infinity/)
})

test('a label goes inside a band that is wide enough for it, and beside a narrower one', () => {
  const half = halfWidths([100, 60, 50, 35, 10], 288)
  const fits = (i: number, name: string, value: string) => labelFits(half, i, name, value)
  expect(fits(0, 'New', '$2.26M')).toBe(true)
  // 122 pixels wide halfway down
  expect(fits(2, 'Negotiation', '$1.18M')).toBe(true)
  // 65 pixels and 29 pixels
  expect(fits(3, 'Negotiation', '$790k')).toBe(false)
  expect(fits(4, 'Won', '$90k')).toBe(false)
  // 101 pixels wide, as in the mockup in a window 1280 pixels wide
  const spout = halfWidths([100, 35], 288)
  expect(labelFits(spout, 1, 'Won', '$790k')).toBe(true)
  expect(labelFits(spout, 1, 'Negotiation', '$790k')).toBe(false)
})

test('a steep drop narrows steadily, without crossing over or bulging out', () => {
  const half = halfWidths([100, 5, 4, 3, 3], 200)
  for (const i of [0, 1, 2, 3]) {
    const [, curve] = band([100, 5, 4, 3, 3], i).match(/C([^H]+)H/)!
    const widths = curve.split(' ').map((point) => 100 - Number(point.split(',')[0]))
    for (const width of widths) {
      expect(width).toBeLessThanOrEqual(half[i])
      expect(width).toBeGreaterThanOrEqual(half[i + 1])
    }
  }
})
