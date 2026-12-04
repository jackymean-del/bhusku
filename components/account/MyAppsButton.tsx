// "My apps": the same button as in every bhusku app, to the page where all
// the apps are. Inline styles, so it matches the apps exactly.

const ACCOUNT_URL = '/account'

export function MyAppsButton({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href={ACCOUNT_URL}
      title="My apps: open another bhusku app"
      aria-label="My apps"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        height: 32,
        padding: compact ? '0 9px' : '0 12px',
        borderRadius: 999,
        background: '#13111E',
        color: '#FFFFFF',
        fontSize: 12.5,
        fontWeight: 700,
        lineHeight: 1,
        textDecoration: 'none',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        fontFamily: 'inherit',
      }}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
        <rect x="0.5" y="0.5" width="5.5" height="5.5" rx="1.5" fill="currentColor" />
        <rect x="8" y="0.5" width="5.5" height="5.5" rx="1.5" fill="currentColor" opacity="0.65" />
        <rect x="0.5" y="8" width="5.5" height="5.5" rx="1.5" fill="currentColor" opacity="0.65" />
        <rect x="8" y="8" width="5.5" height="5.5" rx="1.5" fill="#B3A9FF" />
      </svg>
      {!compact && <span>My apps</span>}
    </a>
  )
}
