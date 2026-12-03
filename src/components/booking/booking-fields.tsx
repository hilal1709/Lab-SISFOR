'use client'
import { BOOKING_TEXT_LIMITS, borrowerLabels, type BorrowerType } from '@/lib/booking'
import { LAB_TIME_SLOT_OPTIONS } from '@/lib/lab-time-slots'
import { Input } from '../ui/input'
import { ScheduleCalendar } from '../schedule-calendar'

const programs = [
  'Akuntansi',
  'Manajemen Bisnis Islam',
  'Manajemen',
  'Manajemen Rekayasa',
  'Teknik Logistik',
  'Teknik Kimia',
  'Teknologi Agroindustri',
  'Desain Komunikasi Visual',
  'Informatika',
  'Sistem Informasi',
]

export function BorrowerFields({ busy, borrowerType, onBorrowerTypeChange }: {
  busy: boolean
  borrowerType: BorrowerType | ''
  onBorrowerTypeChange: (value: BorrowerType | '') => void
}) {
  return (
    <fieldset disabled={busy}>
      <legend><span className="booking-step" data-aos="booking-stamp">01</span> Identitas peminjam</legend>
      <div className="field-grid">
        <label>
          Nama lengkap
          <Input autoComplete="name" name="fullName" maxLength={BOOKING_TEXT_LIMITS.fullName} required />
        </label>
        <label>
          Jenis peminjam
          <select
            name="borrowerType"
            required
            value={borrowerType}
            onChange={(e) => onBorrowerTypeChange(e.target.value as BorrowerType | '')}
          >
            <option value="">Pilih jenis peminjam</option>
            {Object.entries(borrowerLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        {borrowerType && (
          <label>
            {borrowerType === 'dosen' ? 'NIDN atau NIP' : 'NIM'}
            <Input key={borrowerType} name="borrowerId" maxLength={BOOKING_TEXT_LIMITS.studentId} required />
          </label>
        )}
        <label>
          Program studi
          <select required name="prodi">
            <option value="">Pilih program studi</option>
            {programs.map((p) => (
              <option key={p} value={p.toLowerCase().replace(/ /g, '-')}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>
    </fieldset>
  )
}

export function SessionFields({ busy, date, today, times, occupied, loading, error, onDateChange, onTimeChange }: {
  busy: boolean
  date: string
  today: string
  times: string[]
  occupied: Set<string>
  loading: boolean
  error?: string
  onDateChange: (date: string) => void
  onTimeChange: (value: string, checked: boolean, element: HTMLElement | null) => void
}) {
  return (
    <fieldset disabled={busy}>
      <legend><span className="booking-step" data-aos="booking-stamp">02</span> Sesi peminjaman</legend>
      <div className="field-grid">
        <div className="booking-date-field">
          <span className="booking-date-label">Tanggal</span>
          <input type="hidden" name="date" value={date} />
          <ScheduleCalendar date={date} today={today} booking onSelect={onDateChange} />
        </div>
        <div className="wide" role="group" aria-labelledby="booking-sessions-label">
          <p className="slot-picker-label" id="booking-sessions-label">Pilih satu atau beberapa sesi</p>
          {loading && <p className="slot-picker-status booking-inline-status" role="status"><span className="booking-spinner" aria-hidden="true" /> Memuat ketersediaan sesi…</p>}
          <div className={`slot-picker${!loading && !error ? ' slots-ready' : ''}`} aria-busy={loading}>
            {LAB_TIME_SLOT_OPTIONS.map(({ value, label }) => {
              const checked = times.includes(value)
              const taken = occupied.has(value)
              return (
                <label key={value} className="slot-choice">
                  <input
                    type="checkbox"
                    name="timeSlots"
                    value={value}
                    checked={checked}
                    disabled={!date || loading || !!error || (taken && !checked)}
                    onChange={(e) => {
                      onTimeChange(value, e.currentTarget.checked, e.currentTarget.closest('label'))
                    }}
                  />
                  <span>{label} {taken && <small>Terisi</small>}</span>
                </label>
              )
            })}
          </div>
        </div>
        <label className="wide">
          Keperluan
          <textarea
            name="purpose"
            rows={3}
            maxLength={BOOKING_TEXT_LIMITS.purpose}
            required
            placeholder="Kegiatan yang akan dilakukan di lab"
          />
        </label>
      </div>
    </fieldset>
  )
}

export function AttachmentFields({ busy, borrowerType }: { busy: boolean; borrowerType: BorrowerType | '' }) {
  return (
    <fieldset disabled={busy}>
      <legend><span className="booking-step" data-aos="booking-stamp">03</span> Lampiran</legend>
      <div className="field-grid">
        {borrowerType === 'mahasiswa' && (
          <label className="wide">
            Foto KTM <small>Opsional · JPG atau PNG · maksimal 2 MB</small>
            <Input type="file" name="ktm" accept=".jpg,.jpeg,.png" />
          </label>
        )}
        <label className="wide">
          Surat Korin <small>Opsional · PDF, DOC, atau DOCX · maksimal 2 MB</small>
          <Input type="file" name="korin" accept=".pdf,.doc,.docx" />
        </label>
      </div>
    </fieldset>
  )
}
