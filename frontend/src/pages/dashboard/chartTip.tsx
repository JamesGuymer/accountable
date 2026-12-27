type Props = { active?: boolean; payload?: readonly { payload?: unknown }[] }

/** A chart's tooltip, which says one line about the part under the pointer. */
export const chartTip =
  <Row,>(text: (row: Row) => string) =>
  ({ active, payload }: Props) =>
    active && payload?.length ? <p className="tip">{text(payload[0].payload as Row)}</p> : null
