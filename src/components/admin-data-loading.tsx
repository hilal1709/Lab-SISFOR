export function AdminDataLoading({ label, variant }: { label: string; variant: 'queue' | 'settings' | 'gallery' }) {
  return (
    <div className={`admin-data-loading admin-data-loading-${variant}`} role="status" aria-live="polite">
      <div className="admin-loading-message"><span className="admin-loading-pulse" aria-hidden="true"><i /><i /><i /></span>{label}</div>
      <div className="admin-loading-skeleton" aria-hidden="true">
        {variant === 'queue' ? (
          <><div className="admin-loading-row admin-loading-row-head"><i /><i /><i /></div><div className="admin-loading-row"><i /><i /><i /></div><div className="admin-loading-row"><i /><i /><i /></div><div className="admin-loading-row"><i /><i /><i /></div></>
        ) : variant === 'settings' ? (
          <div className="admin-loading-form"><i /><i /><i /></div>
        ) : (
          <div className="admin-loading-photo"><i /><span><i /><i /></span></div>
        )}
      </div>
    </div>
  )
}
