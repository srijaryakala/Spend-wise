import { Area, AreaChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Bar, BarChart, Line, LineChart } from 'recharts'
import { brandColors, categoryColors } from '../data/categoryColors'
import { money } from './UI'

const axis = { fontSize: 13, fill: 'var(--chart-text)', fontFamily: 'Inter, sans-serif' }
const tooltipStyle = { border: '1px solid #e8ece6', borderRadius: 12, boxShadow: '0 8px 24px rgba(34,49,39,.08)', fontSize: 14, color: 'var(--text)' }

export function IncomeExpenseChart({ data = [], height = 250 }) {
  return <div className="chart-area" style={{ height }}><ResponsiveContainer width="100%" height="100%">
    <BarChart data={data} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} barGap={5}>
      <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={axis} dy={9} />
      <YAxis axisLine={false} tickLine={false} tick={axis} tickFormatter={value => `₹${value / 1000}k`} />
      <Tooltip contentStyle={tooltipStyle} formatter={value => money(value)} cursor={{ fill: '#f6f8f4' }} />
      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13, color: brandColors.dark, paddingTop: 16 }} />
      <Bar dataKey="income" name="Income" fill={brandColors.accent} radius={[4, 4, 0, 0]} maxBarSize={24} />
      <Bar dataKey="expenses" name="Expenses" fill={brandColors.primary} radius={[4, 4, 0, 0]} maxBarSize={24} />
    </BarChart>
  </ResponsiveContainer></div>
}

export function CategoryChart({ transactions, height = 230, showLegend = true }) {
  const data = Object.entries((transactions || []).reduce((result, item) => {
    if (item.type === 'expense') result[item.category] = (result[item.category] || 0) + Number(item.amount)
    return result
  }, {})).map(([name, value]) => ({ name, value }))
  const colors = data.map(item => categoryColors[item.name] || brandColors.accent)
  if (!data.length) return <div className="chart-empty">Add an expense to see your breakdown.</div>
  return <div className="category-chart-wrap">
    <div className="chart-area" style={{ height }}><ResponsiveContainer width="100%" height="100%">
      <PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="84%" paddingAngle={4} stroke="none">{data.map((entry, index) => <Cell key={entry.name} fill={colors[index]} />)}</Pie><Tooltip contentStyle={tooltipStyle} formatter={value => money(value)} /></PieChart>
    </ResponsiveContainer><div className="donut-center"><span>This month</span><strong>{money(data.reduce((sum, item) => sum + item.value, 0), true)}</strong></div></div>
    {showLegend && <div className="chart-legend">{data.sort((a, b) => b.value - a.value).slice(0, 5).map(item => <div key={item.name}><i style={{ background: categoryColors[item.name] || brandColors.accent }} /><span>{item.name}</span><strong>{money(item.value)}</strong></div>)}</div>}
  </div>
}

export function WeeklyChart({ data = [], height = 230 }) {
  return <div className="chart-area" style={{ height }}><ResponsiveContainer width="100%" height="100%">
    <LineChart data={data} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={axis} dy={9} />
      <YAxis axisLine={false} tickLine={false} tick={axis} tickFormatter={value => `₹${value / 1000}k`} />
      <Tooltip contentStyle={tooltipStyle} formatter={value => money(value)} />
      <Line type="monotone" dataKey="amount" name="Spending" stroke={brandColors.primary} strokeWidth={2.5} dot={{ r: 3, fill: brandColors.primary, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 5 }} />
    </LineChart>
  </ResponsiveContainer></div>
}

export function DailyExpenseChart({ data = [], height = 250 }) {
  if (!data.some(row => row.amount > 0)) return <div className="chart-empty">No expenses recorded for this month.</div>
  return <div className="chart-area" style={{ height }}><ResponsiveContainer width="100%" height="100%">
    <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={axis} dy={9} interval="preserveStartEnd" />
      <YAxis axisLine={false} tickLine={false} tick={axis} tickFormatter={value => `₹${value / 1000}k`} />
      <Tooltip contentStyle={tooltipStyle} formatter={value => money(value)} labelFormatter={day => `Day ${day}`} />
      <Line type="monotone" dataKey="amount" name="Expenses" stroke={brandColors.primary} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
    </LineChart>
  </ResponsiveContainer></div>
}

export function AnalyticsCategoryChart({ data = [], height = 240 }) {
  const spending = data.filter(row => row.amount > 0)
  if (!spending.length) return <div className="chart-empty">Add an expense to see your category breakdown.</div>
  const colors = spending.map(row => categoryColors[row.category] || brandColors.accent)
  return <div className="chart-area" style={{ height }}><ResponsiveContainer width="100%" height="100%">
    <PieChart><Pie data={spending} dataKey="amount" nameKey="category" innerRadius="52%" outerRadius="80%" paddingAngle={3} stroke="none">{spending.map((row, index) => <Cell key={row.category} fill={colors[index]} />)}</Pie><Tooltip contentStyle={tooltipStyle} formatter={(value, name, item) => [`${money(value)} (${item.payload.percentage}%)`, name]} /><Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11 }} /></PieChart>
  </ResponsiveContainer></div>
}

export function SavingsTrendChart({ data = [], height = 250 }) {
  if (!data.some(row => row.income || row.expenses)) return <div className="chart-empty">No income or expenses in this date range.</div>
  return <div className="chart-area" style={{ height }}><ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={axis} dy={9} minTickGap={24} />
      <YAxis axisLine={false} tickLine={false} tick={axis} tickFormatter={value => `₹${value / 1000}k`} />
      <Tooltip contentStyle={tooltipStyle} formatter={value => money(value)} />
      <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11 }} />
      <Area type="monotone" dataKey="income" name="Income" stroke={brandColors.accent} fill={brandColors.mint} fillOpacity={0.75} connectNulls isAnimationActive />
      <Area type="monotone" dataKey="expenses" name="Expenses" stroke={brandColors.primary} fill={brandColors.primary} fillOpacity={0.12} connectNulls isAnimationActive />
      <Line type="monotone" dataKey="savings" name="Savings" stroke={brandColors.dark} strokeWidth={2} dot={false} connectNulls />
    </AreaChart>
  </ResponsiveContainer></div>
}
