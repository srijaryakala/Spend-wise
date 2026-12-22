import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, CircleDollarSign, FileText, KeyRound, ShieldCheck, Sparkles, Target, Trash2 } from 'lucide-react'
import { apiError } from '../api/client'
import { useFinance } from '../context/FinanceContext'
import { Button, Modal, PageHeader, Panel, SelectField } from '../components/UI'

export function SettingsPage() {
  const { profile, setProfile, changePassword, deleteAccount, notify } = useFinance()
  const navigate = useNavigate()
  const [draft, setDraft] = useState(profile)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [deleteForm, setDeleteForm] = useState({ password: '', confirmation: '' })
  const change = event => setDraft(current => ({ ...current, [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }))
  const save = async event => {
    event.preventDefault()
    setSaving(true); setError('')
    try {
      await setProfile(draft)
      setEditing(false)
      notify('Your profile and preferences have been saved')
    } catch (failure) { setError(apiError(failure)) }
    finally { setSaving(false) }
  }
  const submitPassword = async event => {
    event.preventDefault()
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { setPasswordError('The new passwords do not match.'); return }
    setPasswordBusy(true); setPasswordError('')
    try {
      await changePassword({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword })
      setPasswordOpen(false); setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      notify('Your password has been changed')
    } catch (failure) { setPasswordError(apiError(failure)) }
    finally { setPasswordBusy(false) }
  }
  const submitDelete = async event => {
    event.preventDefault()
    if (deleteForm.confirmation !== 'DELETE') { setDeleteError('Type DELETE to confirm account removal.'); return }
    setDeleteBusy(true); setDeleteError('')
    try {
      await deleteAccount({ password: deleteForm.password })
      setDeleteOpen(false)
      navigate('/register', { replace: true })
    } catch (failure) { setDeleteError(apiError(failure)) }
    finally { setDeleteBusy(false) }
  }
  const setPasswordField = event => setPasswordForm(current => ({ ...current, [event.target.name]: event.target.value }))
  const setDeleteField = event => setDeleteForm(current => ({ ...current, [event.target.name]: event.target.value }))
  return <>
    <PageHeader eyebrow="MAKE IT YOURS" title="Settings" description="A few little details to make SpendWise feel like home." />
    <form onSubmit={save} className="settings-layout">
      <div className="settings-main">
        <Panel title="Your profile" subtitle="The basics, just for you." className="settings-panel"><div className="settings-profile"><div className="profile-avatar-large">{profile.name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()}</div><div><h3>{profile.name}</h3><p>{profile.email}</p></div><Button type="button" variant="secondary" size="small" onClick={() => { setDraft(profile); setEditing(value => !value); setError('') }}>{editing ? 'Cancel editing' : 'Edit profile'}</Button></div>
          {editing && <div className="settings-fields"><label className="field"><span>Full name</span><input required maxLength="80" name="name" value={draft.name} onChange={change} /></label><label className="field"><span>Email address</span><input required maxLength="254" name="email" type="email" value={draft.email} onChange={change} /></label></div>}
        </Panel>
        <Panel title="Preferences" subtitle="Small details, your way." className="settings-panel"><div className="setting-item"><div className="setting-item-icon"><CircleDollarSign size={17} /></div><div className="setting-item-copy"><strong>Currency</strong><span>Changes display formatting only.</span></div><SelectField aria-label="Currency preference" value={draft.currency} onChange={change} name="currency" options={[{ value: 'INR', label: 'INR · ₹' }, { value: 'USD', label: 'USD · $' }, { value: 'EUR', label: 'EUR · €' }, { value: 'GBP', label: 'GBP · £' }]} /></div>
          <div className="setting-item"><div className="setting-item-icon"><Sparkles size={17} /></div><div className="setting-item-copy"><strong>Appearance</strong><span>Choose light, dark, or follow your device.</span></div><SelectField aria-label="Theme preference" value={draft.theme} onChange={change} name="theme" options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System default' }]} /></div>
        </Panel>
        <Panel title="Notifications" subtitle="Choose which updates appear in your notification menu." className="settings-panel">
          <div className="setting-item"><div className="setting-item-icon"><Target size={17} /></div><div className="setting-item-copy"><strong>Budget alerts</strong><span>Approaching and exceeded budgets.</span></div><label className="switch"><input type="checkbox" name="budgetAlerts" checked={draft.budgetAlerts} onChange={change} /><span /></label></div>
          <div className="setting-item"><div className="setting-item-icon"><FileText size={17} /></div><div className="setting-item-copy"><strong>Transaction updates</strong><span>Confirmations when income or expenses are added.</span></div><label className="switch"><input type="checkbox" name="transactionAlerts" checked={draft.transactionAlerts} onChange={change} /><span /></label></div>
          <div className="setting-item"><div className="setting-item-icon"><CircleDollarSign size={17} /></div><div className="setting-item-copy"><strong>Monthly summaries</strong><span>A summary after you return at the start of a new month.</span></div><label className="switch"><input type="checkbox" name="monthlySummaryAlerts" checked={draft.monthlySummaryAlerts} onChange={change} /><span /></label></div>
        </Panel>
        <Panel title="Account security" subtitle="Protect or remove your SpendWise account." className="settings-panel"><div className="account-actions"><Button type="button" variant="secondary" onClick={() => { setPasswordError(''); setPasswordOpen(true) }}><KeyRound size={15} /> Change password</Button><Button type="button" variant="secondary" className="danger-button" onClick={() => { setDeleteError(''); setDeleteOpen(true) }}><Trash2 size={15} /> Delete account</Button></div></Panel>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="settings-save"><span>Profile and preferences are saved to your account.</span><Button type="submit" disabled={saving}><Check size={15} /> {saving ? 'Saving...' : 'Save changes'}</Button></div>
      </div>
      <aside className="settings-aside"><div className="settings-aside-icon"><ShieldCheck size={21} /></div><span className="eyebrow">YOUR DATA, YOURS</span><h3>A little peace of mind.</h3><p>Your financial records are stored in your SpendWise account and protected by sign-in.</p><div className="privacy-line"><Check size={14} /> Private by design</div><div className="privacy-line"><Check size={14} /> Linked to your account</div><div className="settings-aside-bottom">Sign out from the profile area when you’re done.</div></aside>
    </form>
    {passwordOpen && <Modal title="Change password" subtitle="Enter your current password and choose a new one." onClose={() => { if (!passwordBusy) setPasswordOpen(false) }}><form className="form-stack" onSubmit={submitPassword}><label className="field"><span>Current password</span><input autoComplete="current-password" required name="currentPassword" type="password" value={passwordForm.currentPassword} onChange={setPasswordField} /></label><label className="field"><span>New password</span><input autoComplete="new-password" required minLength="8" maxLength="72" name="newPassword" type="password" value={passwordForm.newPassword} onChange={setPasswordField} /></label><label className="field"><span>Confirm new password</span><input autoComplete="new-password" required minLength="8" maxLength="72" name="confirmPassword" type="password" value={passwordForm.confirmPassword} onChange={setPasswordField} /></label>{passwordError && <p className="form-error" role="alert">{passwordError}</p>}<div className="modal-actions"><Button type="button" variant="secondary" disabled={passwordBusy} onClick={() => setPasswordOpen(false)}>Cancel</Button><Button type="submit" disabled={passwordBusy}>{passwordBusy ? 'Updating...' : 'Update password'}</Button></div></form></Modal>}
    {deleteOpen && <Modal title="Delete your account?" subtitle="Your profile, transactions, budgets, and notifications will be permanently removed." onClose={() => { if (!deleteBusy) setDeleteOpen(false) }}><form className="form-stack" onSubmit={submitDelete}><label className="field"><span>Confirm your password</span><input autoComplete="current-password" required name="password" type="password" value={deleteForm.password} onChange={setDeleteField} /></label><label className="field"><span>Type DELETE to continue</span><input required name="confirmation" value={deleteForm.confirmation} onChange={setDeleteField} /></label>{deleteError && <p className="form-error" role="alert">{deleteError}</p>}<div className="modal-actions"><Button type="button" variant="secondary" disabled={deleteBusy} onClick={() => setDeleteOpen(false)}>Cancel</Button><Button type="submit" className="danger-button" disabled={deleteBusy}>{deleteBusy ? 'Deleting...' : 'Delete account'}</Button></div></form></Modal>}
  </>
}
