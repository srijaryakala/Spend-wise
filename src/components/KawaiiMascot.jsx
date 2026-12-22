const palettes = {
  frog: { body: 'var(--color-primary)', shade: 'var(--color-dark)', cheeks: 'var(--color-earth)', kind: 'frog' },
  sprout: { body: 'var(--color-accent)', shade: 'var(--color-primary)', cheeks: 'var(--color-earth)', kind: 'sprout' },
  turtle: { body: 'var(--color-accent)', shade: 'var(--color-primary)', cheeks: 'var(--color-earth)', kind: 'turtle' },
  money: { body: 'var(--color-earth)', shade: 'var(--color-primary)', cheeks: 'var(--color-accent)', kind: 'money' },
}

export function KawaiiMascot({ character = 'frog', animation = 'idle', size = 48, className = '', delay = 0, label }) {
  const colors = palettes[character] || palettes.frog
  const decorative = !label
  return <span
    className={`kawaii-mascot mascot-${colors.kind} mascot-${animation} ${className}`.trim()}
    style={{ width: size, height: size, '--mascot-delay': `${delay}s` }}
    role={decorative ? undefined : 'img'}
    aria-label={label}
    aria-hidden={decorative ? 'true' : undefined}
  >
    <svg className={`mascot-art mascot-art-${character}`} viewBox="0 0 100 100" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
      {character === 'frog' && <>
        <ellipse className="mascot-body" cx="50" cy="59" rx="32" ry="29" fill={colors.body} />
        <circle cx="34" cy="35" r="13" fill={colors.body} /><circle cx="66" cy="35" r="13" fill={colors.body} />
        <g className="mascot-eyes"><ellipse cx="35" cy="36" rx="4" ry="6" fill="#fff" /><ellipse cx="65" cy="36" rx="4" ry="6" fill="#fff" /><circle cx="36" cy="37" r="2" fill={colors.shade} /><circle cx="64" cy="37" r="2" fill={colors.shade} /></g>
        <ellipse cx="26" cy="57" rx="5" ry="3" fill={colors.cheeks} /><ellipse cx="74" cy="57" rx="5" ry="3" fill={colors.cheeks} />
        <path d="M43 61c4 5 10 5 14 0" stroke={colors.shade} strokeWidth="3" strokeLinecap="round" />
        <ellipse className="mascot-foot mascot-foot-left" cx="32" cy="82" rx="10" ry="4" fill={colors.shade} /><ellipse className="mascot-foot mascot-foot-right" cx="68" cy="82" rx="10" ry="4" fill={colors.shade} />
        <path className="mascot-arm mascot-arm-wave" d="M19 57c-9-1-10-9-6-14" stroke={colors.body} strokeWidth="8" strokeLinecap="round" />
        <path className="mascot-arm" d="M81 57c8 0 10-5 9-9" stroke={colors.body} strokeWidth="8" strokeLinecap="round" />
      </>}
      {character === 'sprout' && <>
        <path className="mascot-leaf mascot-leaf-left" d="M47 31C27 30 25 16 29 12c13-1 21 6 18 19Z" fill={colors.body} />
        <path className="mascot-leaf mascot-leaf-right" d="M53 31c20-1 22-15 18-19-13-1-21 6-18 19Z" fill={colors.shade} />
        <path d="M50 34V23" stroke={colors.shade} strokeWidth="3" strokeLinecap="round" />
        <path className="mascot-body" d="M29 42h42l-5 43H34l-5-43Z" fill={colors.body} />
        <rect x="26" y="42" width="48" height="9" rx="4" fill={colors.shade} />
        <g className="mascot-eyes"><circle cx="42" cy="61" r="3" fill={colors.shade} /><circle cx="58" cy="61" r="3" fill={colors.shade} /></g>
        <ellipse cx="34" cy="68" rx="4" ry="2.5" fill={colors.cheeks} /><ellipse cx="66" cy="68" rx="4" ry="2.5" fill={colors.cheeks} />
        <path d="M45 71c3 4 7 4 10 0" stroke={colors.shade} strokeWidth="2.5" strokeLinecap="round" />
      </>}
      {character === 'turtle' && <>
        <ellipse className="mascot-body" cx="48" cy="58" rx="29" ry="24" fill={colors.body} />
        <path d="M25 56c2-19 42-26 48 0-4 10-13 15-25 15S29 66 25 56Z" fill={colors.shade} />
        <path d="m38 43 11 7 12-8M31 57h35M40 68l-4 9M59 68l5 9" stroke={colors.body} strokeWidth="2.5" strokeLinecap="round" />
        <path className="mascot-arm-wave" d="m27 61-9 5" stroke={colors.body} strokeWidth="5" strokeLinecap="round" />
        <circle cx="77" cy="54" r="13" fill={colors.body} />
        <g className="mascot-eyes"><circle cx="74" cy="52" r="2.5" fill={colors.shade} /><circle cx="82" cy="52" r="2.5" fill={colors.shade} /></g>
        <path d="M76 59c2 2 4 2 6 0" stroke={colors.shade} strokeWidth="2" strokeLinecap="round" />
      </>}
      {character === 'money' && <>
        <circle className="mascot-body" cx="50" cy="49" r="29" fill={colors.body} stroke={colors.shade} strokeWidth="4" />
        <path d="M56 34c-2-4-10-5-13-1-4 5 2 8 8 10 6 2 10 6 7 11-3 5-11 5-16 1M50 29v37" stroke={colors.shade} strokeWidth="3" strokeLinecap="round" />
        <g className="mascot-eyes"><circle cx="39" cy="48" r="2" fill={colors.shade} /><circle cx="61" cy="48" r="2" fill={colors.shade} /></g>
        <path className="mascot-arm" d="M20 51 11 58M80 51l9 7M39 77l-4 8M61 77l4 8" stroke={colors.shade} strokeWidth="4" strokeLinecap="round" />
      </>}
    </svg>
  </span>
}

export function WalkingMascot(props) { return <KawaiiMascot {...props} animation="walk" /> }
export function FloatingMascot(props) { return <KawaiiMascot {...props} animation="idle" /> }
export function SuccessMascot(props) { return <KawaiiMascot {...props} animation="success" /> }
export function EmptyStateMascot(props) { return <KawaiiMascot {...props} animation="idle" /> }
