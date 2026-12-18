const baseProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  viewBox: '0 0 24 24',
  'aria-hidden': 'true',
}

export function MarketIcon({ className = 'h-6 w-6' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M3 9.5 4.5 4h15L21 9.5" />
      <path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M5 12.5V20h14v-7.5" />
      <path d="M9.5 20v-4.5h5V20" />
    </svg>
  )
}

export function PlusCircleIcon({ className = 'h-6 w-6' }) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  )
}

export function ReceiptIcon({ className = 'h-6 w-6' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V3Z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
  )
}

export function ArrowLeftIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  )
}

export function SearchIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  )
}

export function MapPinIcon({ className = 'h-4 w-4' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  )
}

export function StarIcon({ className = 'h-4 w-4', filled = true }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 2.8 2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.8Z" />
    </svg>
  )
}

export function CheckIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}

export function ShieldIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M12 3 5 6v5.5c0 4.4 2.9 8 7 9.5 4.1-1.5 7-5.1 7-9.5V6l-7-3Z" />
      <path d="m9 12 2 2 4-4.5" />
    </svg>
  )
}

export function PhoneIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </svg>
  )
}

export function TruckIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7V9Z" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17" cy="18" r="2" />
    </svg>
  )
}

export function CloseIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

export function MinusIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M5 12h14" />
    </svg>
  )
}

export function PlusIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function ChevronRightIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="m9 5 7 7-7 7" />
    </svg>
  )
}

export function InfoIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.5h.01" />
    </svg>
  )
}

export function ClockIcon({ className = 'h-5 w-5' }) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  )
}

export function RefreshIcon({ className = 'h-4 w-4' }) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4" />
    </svg>
  )
}

export function GrainLogo({ className = 'h-6 w-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
      <path d="M16 29V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M16 14.5c-4.2 0-6.5-2.8-7-6.5 4.1 0 6.6 2.4 7 6.5Zm0 0c4.2 0 6.5-2.8 7-6.5-4.1 0-6.6 2.4-7 6.5Z" />
      <path d="M16 21.5c-4.2 0-6.5-2.8-7-6.5 4.1 0 6.6 2.4 7 6.5Zm0 0c4.2 0 6.5-2.8 7-6.5-4.1 0-6.6 2.4-7 6.5Z" />
      <path d="M16 28c-3.8 0-5.9-2.4-6.4-5.8 3.8 0 6 2.2 6.4 5.8Zm0 0c3.8 0 5.9-2.4 6.4-5.8-3.8 0-6 2.2-6.4 5.8Z" />
    </svg>
  )
}
