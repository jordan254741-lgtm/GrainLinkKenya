export function LoadingCard({ label = 'Loading...' }) {
  return (
    <div className="card mx-auto mt-4 flex max-w-md flex-col items-center justify-center gap-3 p-8 text-center">
      <span
        className="h-8 w-8 animate-spin rounded-full border-[3px] border-brand-100 border-t-brand-700"
        aria-hidden="true"
      />
      <p className="text-sm font-semibold text-slate-600">{label}</p>
    </div>
  )
}

export function ErrorCard({
  message,
  onRetry,
  title = 'Could not load data',
  actionLabel = 'Try again',
}) {
  return (
    <div className="card mx-auto mt-4 max-w-md p-6 text-center">
      <span className="text-3xl" aria-hidden="true">
        ⚠️
      </span>
      <h2 className="mt-2 text-lg font-extrabold text-brand-900">{title}</h2>
      <p className="mt-1 break-words text-sm leading-relaxed text-slate-600">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-primary mt-5 w-full">
          {actionLabel}
        </button>
      )}
    </div>
  )
}
