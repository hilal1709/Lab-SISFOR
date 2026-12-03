import type { FormEvent } from 'react'
import { Button } from '../ui/button'
import { Icon } from '../ui/icon'
import { Input } from '../ui/input'

export function StatusForm({ input, loading, onChange, onFocus, onSubmit }: {
  input: string
  loading: boolean
  onChange: (value: string) => void
  onFocus: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  return (
    <form className="status-search status-entrance" onSubmit={onSubmit}>
      <div className="status-form-heading">
        <div>
          <span className="status-icon"><Icon name="search" size={23} /></span>
          <h2>Temukan pengajuanmu</h2>
        </div>
        <span className="status-form-tag">CEK STATUS</span>
      </div>
      <label htmlFor="booking-id">ID peminjaman</label>
      <div className="status-input-row">
        <Input
          id="booking-id"
          required
          value={input}
          onChange={(event) => onChange(event.target.value)}
          onFocus={onFocus}
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Masukkan ID peminjaman"
          aria-describedby="status-id-help"
        />
        <Button type="submit" disabled={loading}>
          <span>{loading ? 'Mencari…' : 'Cari pengajuan'}</span>
          <Icon name="arrow" size={19} />
        </Button>
      </div>
      <p id="status-id-help" className="status-help">
        <Icon name="notice" size={16} /> ID bisa kamu temukan di bukti pengajuan yang tersimpan.
      </p>
    </form>
  )
}
