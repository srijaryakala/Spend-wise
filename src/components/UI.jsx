import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Banknote, Bus, Check, ChevronDown, CircleHelp, CreditCard, Ellipsis, GraduationCap, Heart, House, MoreHorizontal, Receipt, ShoppingBag, Sparkles, Utensils, X } from 'lucide-react'
import { KawaiiMascot } from './KawaiiMascot'

export const money = (amount, compact = false, currency) => {
  let selected = currency
  if (!selected && typeof window !== 'undefined') {
    try { selected = JSON.parse(window.localStorage.getItem('spendwise-preferences') || '{}').currency } catch { selected = 'INR' }
  }
  selected = ['INR', 'USD', 'EUR', 'GBP'].includes(selected) ? selected : 'INR'
  const locale = selected === 'INR' ? 'en-IN' : selected === 'EUR' ? 'de-DE' : selected === 'GBP' ? 'en-GB' : 'en-US'
  return new Intl.NumberFormat(locale, { style: 'currency', currency: selected, maximumFractionDigits: compact ? 1 : 2, notation: compact ? 'compact' : 'standard' }).format(Number(amount) || 0)
}

export function Logo({ light = false, size = 'normal' }) {
  return <a className={`brand ${light ? 'brand-light' : ''} ${size === 'large' ? 'brand-large' : ''}`} href="/" aria-label="SpendWise home">
    <span className="brand-mark"><span /></span><span>spend<span className="brand-weight">wise</span></span>
  </a>
}

export function Button({ children, variant = 'primary', size = '', className = '', ...props }) {
  return <button className={`button button-${variant} ${size ? `button-${size}` : ''} ${className}`} {...props}>{children}</button>
}

export function IconButton({ icon: Icon, label, className = '', ...props }) {
  return <button className={`icon-button ${className}`} aria-label={label} title={label} {...props}><Icon size={18} strokeWidth={1.8} /></button>
}

export function PageHeader({ eyebrow, title, description, action }) {
  return <div className="page-header"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

export function SummaryCard({ label, value, icon: Icon, tone = 'sage', change, note = 'vs. last month', mascot, mascotAnimation = 'idle' }) {
  const positive = change?.startsWith('+')
  const noComparison = change?.startsWith('No ')
  return <article className="summary-card">
    <div className="summary-top"><span className={`summary-icon tone-${tone}`}><Icon size={19} strokeWidth={1.8} /></span>{mascot && <KawaiiMascot character={mascot} animation={mascotAnimation} size={34} className="summary-mascot" />}{change && <span className={`change-pill ${noComparison || tone === 'orange' ? 'change-neutral' : positive ? 'change-up' : 'change-down'}`}>{!noComparison && (positive ? <ArrowUpRight size={13} /> : <ArrowDownLeft size={13} />)}{noComparison ? change : change.replace(/[+-]/, '')}</span>}</div>
    <p className="summary-label">{label}</p><p className="summary-value">{value}</p>{change && <p className="summary-note">{note}</p>}
  </article>
}

export function Panel({ title, subtitle, action, children, className = '' }) {
  return <section className={`panel ${className}`}><div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>
}

export function Modal({ title, subtitle, onClose, children, wide = false }) {
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-header"><div><h2 id="modal-title">{title}</h2>{subtitle && <p>{subtitle}</p>}</div><IconButton icon={X} label="Close dialog" onClick={onClose} /></div>{children}
    </section>
  </div>
}

export function Toast() {
  const { toast } = useToastState()
  return toast ? <div className={`toast toast-${toast.kind}`} role="status">{toast.kind === 'success' ? <KawaiiMascot key={toast.id} character="sprout" animation="success" size={32} className="toast-mascot" /> : <span className="toast-check"><Check size={15} /></span>}{toast.message}</div> : null
}

import { useFinance } from '../context/FinanceContext'
function useToastState() { return useFinance() }

export function CategoryIcon({ category }) {
  const icons = { Food: Utensils, Shopping: ShoppingBag, Transport: CreditCard, Transportation: Bus, Education: GraduationCap, Entertainment: Sparkles, Utilities: House, Bills: Receipt, Health: Heart, Healthcare: Heart, Income: Banknote }
  const Icon = icons[category] || CircleHelp
  return <span className={`category-icon category-${(category || 'other').toLowerCase()}`}><Icon size={17} strokeWidth={1.8} /></span>
}

export function SelectField({ label, value, onChange, options, ...props }) {
  return <label className="field"><span>{label}</span><div className="select-wrap"><select value={value} onChange={onChange} {...props}>{options.map(option => <option key={option.value ?? option} value={option.value ?? option}>{option.label ?? option}</option>)}</select><ChevronDown size={16} /></div></label>
}

export function EmptyState({ title = 'Nothing here yet', text = 'Try adjusting your filters.', icon: Icon = MoreHorizontal, mascot = 'money' }) {
  return <div className="empty-state">{mascot ? <KawaiiMascot character={mascot} animation="idle" size={64} className="empty-state-mascot" /> : <span><Icon size={20} /></span>}<strong>{title}</strong><p>{text}</p></div>
}
