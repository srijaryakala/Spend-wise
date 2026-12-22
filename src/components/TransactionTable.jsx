import { useEffect, useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useFinance } from '../context/FinanceContext'
import { CategoryIcon, IconButton, money } from './UI'
import { TransactionForm } from './TransactionForm'
import { apiError } from '../api/client'
import { KawaiiMascot } from './KawaiiMascot'

export function TransactionTable({ rows, showActions = false, pageSize = 7, incomeMode = false, emptyTitle = 'No transactions found', emptyText = 'Try changing your search or filters.' }) {
  const { deleteTransaction, notify } = useFinance()
  const [editing, setEditing] = useState(null)
  const [page, setPage] = useState(1)
  const [deleting, setDeleting] = useState(null)
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  useEffect(() => { setPage(1) }, [rows, pageSize])
  const visible = useMemo(() => rows.slice((page - 1) * pageSize, page * pageSize), [rows, page, pageSize])
  const remove = async item => {
    if (window.confirm(`Delete "${item.title}"? This can't be undone.`)) {
      setDeleting(item.id)
      try { await deleteTransaction(item.id); notify('Transaction deleted') }
      catch (error) { notify(apiError(error), 'error') }
      finally { setDeleting(null) }
    }
  }
  return <>
    <div className="table-scroll"><table className="transaction-table"><thead><tr><th>Transaction</th><th>{incomeMode ? 'Source' : 'Category'}</th><th>Date</th>{!incomeMode && <th>Payment method</th>}<th>Amount</th>{!incomeMode && <th>Type</th>}{showActions && <th aria-label="Actions" />}</tr></thead>
      <tbody>{visible.map(item => <tr key={item.id}>
        <td><div className="transaction-name"><CategoryIcon category={item.category} /><div><strong>{item.title}</strong><span>{item.description || item.category}</span></div></div></td>
        <td><span className="table-category">{incomeMode ? item.payment : item.category}</span></td>
        <td className="muted-cell">{new Date(`${item.date}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
        {!incomeMode && <td className="muted-cell">{item.payment}</td>}
        <td className={`amount-cell ${item.type === 'income' ? 'amount-income' : ''}`}>{item.type === 'income' ? '+' : '−'}{money(item.amount)}</td>
        {!incomeMode && <td><span className={`type-badge ${item.type}`} >{item.type === 'income' ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}{item.type}</span></td>}
        {showActions && <td><div className="row-actions"><IconButton icon={Pencil} label="Edit transaction" disabled={deleting === item.id} onClick={() => setEditing(item)} /><IconButton icon={Trash2} label={deleting === item.id ? 'Deleting transaction' : 'Delete transaction'} disabled={deleting === item.id} onClick={() => remove(item)} /></div></td>}
      </tr>)}</tbody>
    </table></div>
    {rows.length === 0 && <div className="table-empty"><KawaiiMascot character={incomeMode ? 'sprout' : 'money'} animation="idle" size={56} className="table-empty-mascot" /><span>{emptyTitle}</span><small>{emptyText}</small></div>}
    {rows.length > pageSize && <div className="pagination"><span>Showing {Math.min((page - 1) * pageSize + 1, rows.length)}–{Math.min(page * pageSize, rows.length)} of {rows.length}</span><div><button disabled={page === 1} onClick={() => setPage(current => current - 1)}>Previous</button><button disabled={page === pageCount} onClick={() => setPage(current => current + 1)}>Next</button></div></div>}
    {editing && <TransactionForm transaction={editing} onClose={() => setEditing(null)} />}
  </>
}
