interface AdminMetricsProps {
  items: { label: string; value: string }[]
  cards?: boolean
}

export function AdminMetrics({ items, cards = false }: AdminMetricsProps) {
  return (
    <dl className={cards ? 'admin-metrics admin-metrics--cards' : 'admin-metrics'}>
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
