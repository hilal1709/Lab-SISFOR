'use client'

import { useState, type FormEvent } from 'react'
import { requestJson, useRemote } from '@/lib/client-data'
import { Banner } from '@/components/ui/banner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Account = { id: string; username: string }
type Setup = { username: string; secret: string }

export function AdminAccounts() {
  const accounts = useRemote<Account[]>('/api/admin/accounts')
  const [setup, setSetup] = useState<Setup | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetId, setResetId] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>, reset: boolean) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    setBusy(true)
    setError('')
    setSetup(null)
    try {
      const data = reset ? { password: fields.get('password') } : { username: fields.get('username'), password: fields.get('password') }
      const url = reset ? `/api/admin/accounts/${encodeURIComponent(resetId)}/reset` : '/api/admin/accounts'
      const result = await requestJson<Setup>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      setSetup(result)
      form.reset()
      accounts.retry()
    } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

  async function remove(account: Account) {
    if (!window.confirm(`Hapus akun ${account.username}? Akun ini tidak dapat masuk lagi.`)) return
    setBusy(true)
    setError('')
    try {
      await requestJson(`/api/admin/accounts/${encodeURIComponent(account.id)}`, { method: 'DELETE' })
      setResetId('')
      accounts.retry()
    } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

  return <section className="desk-section" aria-labelledby="accounts-heading">
    <div className="section-head"><h2 id="accounts-heading">Akun admin</h2></div>
    <div className="paper form-stack">
      <p>Setiap admin memiliki ID, kata sandi, dan authenticator sendiri. Semua admin memiliki akses yang sama.</p>
      <form className="form-stack" onSubmit={(event) => void submit(event, false)}>
        <label>ID admin baru<Input name="username" required minLength={3} maxLength={64} autoComplete="off" placeholder="Contoh: admin.laboratorium" /></label>
        <label>Kata sandi awal<Input name="password" type="password" required minLength={15} maxLength={256} autoComplete="new-password" /><small>Minimal 15 karakter, unik untuk akun ini.</small></label>
        <Button type="submit" disabled={busy}>Buat akun admin</Button>
      </form>
      {accounts.error && <Banner retry={accounts.retry}>{accounts.error}</Banner>}
      {accounts.data && accounts.data.length > 0 && <div>
        <h3>Admin terdaftar</h3>
        <ul>{accounts.data.map((account) => <li key={account.id}>{account.username}{' '}
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void remove(account)}>Hapus</Button>
        </li>)}</ul>
      </div>}
      {accounts.data && accounts.data.length > 0 && <form className="form-stack" onSubmit={(event) => void submit(event, true)}>
        <h3>Pulihkan akun</h3>
        <p>Atur ulang kata sandi dan authenticator jika admin kehilangan akses. Sesi akun tersebut akan berakhir.</p>
        <label>Akun<select value={resetId} required onChange={(event) => setResetId(event.target.value)}>
          <option value="">Pilih akun</option>{accounts.data.map((account) => <option value={account.id} key={account.id}>{account.username}</option>)}
        </select></label>
        <label>Kata sandi baru<Input name="password" type="password" required minLength={15} maxLength={256} autoComplete="new-password" /></label>
        <Button type="submit" disabled={busy || !resetId}>Pulihkan akun</Button>
      </form>}
      {error && <Banner>{error}</Banner>}
      {setup && <div role="status" className="form-stack">
        <h3>Siapkan authenticator untuk {setup.username}</h3>
        <p>Di aplikasi authenticator, pilih tambah akun dengan kunci penyiapan, lalu masukkan kunci di bawah. Bagikan kata sandi dan kunci melalui saluran yang aman dan terpisah. Kunci hanya ditampilkan sekarang.</p>
        <code>{setup.secret}</code>
        <Button type="button" onClick={() => setSetup(null)}>Saya sudah menyimpan kunci</Button>
      </div>}
    </div>
  </section>
}
