type Props = { figures: Record<string, string>; className?: string }

/** A row of large figures, each with its name above. */
export const Figures = ({ figures, className = '' }: Props) => (
  <dl className={`grid ${className}`}>
    {Object.entries(figures).map(([name, value]) => (
      <div key={name}>
        <dt className="text-[13px] text-muted">{name}</dt>
        <dd className="num mt-1 text-[25px] leading-[1.1] font-medium tracking-[-0.07em]">{value}</dd>
      </div>
    ))}
  </dl>
)
