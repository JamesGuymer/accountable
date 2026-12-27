/** `half` is half the width of each band at its top, from the first stage to the last. */
type Funnel = { center: number; top: number; height: number; half: number[] }

const CORNER = 12

/** The first stage fills the width, and the others are in proportion to it. */
export const halfWidths = (values: number[], width: number) =>
  values.map((value) => ((value / Math.max(1, values[0])) * width) / 2)

/** About how wide a label is, with some room at its sides. The value's letters are wider than the name's. */
const labelWidth = (name: string, value: string) => Math.max(name.length * 8.5, value.length * 10.5) + 16

/** Whether a band is wide enough, halfway down, to hold its name and value. */
export const labelFits = (half: number[], i: number, name: string, value: string) =>
  half[i] + (half[i + 1] ?? half[i]) >= labelWidth(name, value)

/**
 * The outline of one band. It is as wide as its own value at the top and as the next value at the bottom, and one
 * smooth curve runs down each side of the whole funnel. The last band is straight.
 */
export function bandPath({ center, top, height, half }: Funnel, i: number) {
  const bottom = top + height
  const [w, next] = [half[i], half[i + 1]]
  const [left, right] = [center - w, center + w]
  const last = half.length - 1

  if (i === last) {
    const r = Math.min(CORNER, w)
    return `M${left},${top}V${bottom - r}q0,${r} ${r},${r}H${right - r}q${r},0 ${r},${-r}V${top}Z`
  }

  // Holding a join to three times the gentler side keeps a steep drop from crossing over or bulging out.
  const slope = (n: number) => {
    if (n === last) return 0
    const below = half[n + 1] - half[n]
    const above = n === 0 ? below : half[n] - half[n - 1]
    return Math.max((above + below) / 2, 3 * above, 3 * below)
  }
  const [upper, lower] = [w + slope(i) / 3, next - slope(i + 1) / 3]
  const [y1, y2] = [top + height / 3, bottom - height / 3]

  // Only the top of the funnel has corners, which start a little way down the curve.
  const r = i === 0 ? Math.min(CORNER, w) : 0
  const inset = (-slope(i) * r) / height
  const start = r ? `M${left + r},${top}q${-r},0 ${inset - r},${r}` : `M${left},${top}`
  const end = r ? `q${inset},${-r} ${inset - r},${-r}Z` : 'Z'
  return (
    `${start}C${center - upper},${y1} ${center - lower},${y2} ${center - next},${bottom}` +
    `H${center + next}C${center + lower},${y2} ${center + upper},${y1} ${right - inset},${top + r}${end}`
  )
}
