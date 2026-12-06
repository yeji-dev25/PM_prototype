import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { formatWon } from '../../utils/fare'

export default function CostComparisonChart({ directCost, discountCost }: { directCost: number; discountCost: number }) {
  const comparison = [
    { id: 'direct', label: '직원 직접 재배치 예상 비용', amount: directCost, color: '#b45309' },
    { id: 'discount', label: '사용자 할인 지급 비용', amount: discountCost, color: '#15803d' },
  ]
  const scale = Math.max(directCost, discountCost, 1)

  return (
    <div className="admin-cost-chart">
      {comparison.map(({ id, label, amount, color }) => (
        <div key={id}>
          <div className="sr-cost-value"><span>{label}</span><strong className="sr-money">{formatWon(amount)}</strong></div>
          <div className="sr-cost-bar-track" aria-hidden="true">
            <ResponsiveContainer width="100%" height={10}>
              <BarChart data={[{ amount }]} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <XAxis type="number" domain={[0, scale]} hide />
                <YAxis type="category" hide />
                <Bar dataKey="amount" fill={color} barSize={10} radius={8} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ))}
    </div>
  )
}
