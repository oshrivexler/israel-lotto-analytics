// פרימיטיבים משותפים ל-UI + פונקציות עזר
import React from 'react';

export const pad2 = (n) => String(n).padStart(2, '0');
export const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`;
export const heInt = (n) => new Intl.NumberFormat('he-IL').format(Math.round(n));

// כרטיס מבני (30% מהשטח)
export function Panel({ children, className = '', title, subtitle, icon: Icon, accent, action }) {
  return (
    <section
      className={`relative rounded-xl border border-line bg-panel card-shadow ${className}`}
    >
      {(title || Icon) && (
        <header className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            {Icon && (
              <span
                className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-panel-2"
                style={accent ? { color: accent } : undefined}
              >
                <Icon size={16} strokeWidth={2.2} />
              </span>
            )}
            <div>
              <h3 className="text-[15px] font-bold leading-tight text-ink">{title}</h3>
              {subtitle && <p className="text-[11px] leading-tight text-faint">{subtitle}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

// תווית קטגוריה
export function Tag({ children, color = 'var(--color-muted)', solid }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium tnum"
      style={
        solid
          ? { background: color, color: '#fff' }
          : { color, background: 'color-mix(in srgb, ' + color + ' 12%, transparent)', boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 30%, transparent)` }
      }
    >
      {children}
    </span>
  );
}

// צבע כדור לפי טווח המספר — מאורגן וידידותי (לא "קיר" של צבע אחד)
const RANGE_COLORS = [
  { key: 'teal', max: 9, light: '#7ce4f0', base: '#1cb4cb', dark: '#0c7b8d' },    // 1–9  טורקיז
  { key: 'violet', max: 18, light: '#bcb2ff', base: '#7a6ff0', dark: '#4f44b0' }, // 10–18 סגול
  { key: 'amber', max: 27, light: '#ffdf93', base: '#f0a52e', dark: '#bd7a12' }, // 19–27 ענבר
  { key: 'rose', max: 37, light: '#ffb0c7', base: '#ec5c86', dark: '#bf3b63' },   // 28–37 ורוד
];
const GOLD_BALL = { key: 'gold', light: '#ffe49a', base: '#f6b62e', dark: '#c6890f' };
export const ballColor = (n) => RANGE_COLORS.find((r) => n <= r.max) || RANGE_COLORS[3];

// הגדרות גרדיאנט משותפות לכל הכדורים (מרונדר פעם אחת ב-root)
export function BallDefs() {
  const sets = [...RANGE_COLORS, GOLD_BALL];
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        {sets.map((c) => (
          <radialGradient key={c.key} id={`ball-${c.key}`} cx="36%" cy="30%" r="72%">
            <stop offset="0%" stopColor={c.light} />
            <stop offset="52%" stopColor={c.base} />
            <stop offset="100%" stopColor={c.dark} />
          </radialGradient>
        ))}
        <radialGradient id="ball-shine" cx="34%" cy="26%" r="34%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
    </svg>
  );
}

// כדור-לוטו ריאליסטי (SVG) עם מספר חד
export function Ball({ n, size = 44, variant = 'default', delay = 0 }) {
  // וריאנטים פשוטים (צ'יפים קטנים) נשארים כעיגול מעוצב
  if (variant === 'hot' || variant === 'cold' || variant === 'default') {
    const c = variant === 'hot' ? 'var(--color-hot)' : variant === 'cold' ? 'var(--color-cold)' : null;
    return (
      <span className="tnum grid place-items-center rounded-full font-bold rise"
        style={{ width: size, height: size, fontSize: size * 0.4,
          background: c ? `color-mix(in srgb, ${c} 24%, var(--color-panel-2))` : 'rgba(255,255,255,0.09)',
          color: c || 'var(--color-ink)',
          boxShadow: `inset 0 0 0 1.5px ${c ? `color-mix(in srgb, ${c} 55%, transparent)` : 'rgba(255,255,255,0.16)'}`,
          animationDelay: `${delay}ms` }}>{pad2(n)}</span>
    );
  }
  const co = variant === 'gold' ? GOLD_BALL : ballColor(n);
  return (
    <svg className="rise shrink-0" width={size} height={size} viewBox="0 0 100 100"
      style={{ animationDelay: `${delay}ms`, filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.45))' }} role="img" aria-label={`כדור ${pad2(n)}`}>
      {/* כדור צבעוני מבריק */}
      <circle cx="50" cy="48" r="45" fill={`url(#ball-${co.key})`} />
      {/* ברק עליון על הטבעת הצבעונית */}
      <ellipse cx="37" cy="17" rx="18" ry="7.5" fill="url(#ball-shine)" />
      {/* עיגול לבן פנימי עם המספר — חתימת כדור הלוטו */}
      <circle cx="50" cy="49" r="29" fill="#fbfcff" />
      <circle cx="50" cy="49" r="29" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="1" />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
        fontFamily="'JetBrains Mono', monospace" fontWeight="800" fontSize="30"
        fill={co.dark} style={{ letterSpacing: '-0.04em' }}>
        {pad2(n)}
      </text>
      {/* טבעת-מתאר דקה */}
      <circle cx="50" cy="48" r="45" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="1" />
    </svg>
  );
}

// KPI יחיד
export function Kpi({ label, value, unit, hint, accent }) {
  return (
    <div className="rounded-xl border border-line bg-panel card-shadow px-4 py-3.5">
      <p className="text-[11px] font-medium text-faint">{label}</p>
      <p className="mt-1 flex items-baseline gap-1">
        <span className="tnum text-2xl font-extrabold tracking-tight" style={accent ? { color: accent } : undefined}>
          {value}
        </span>
        {unit && <span className="text-xs text-muted">{unit}</span>}
      </p>
      {hint && <p className="mt-0.5 text-[11px] text-faint">{hint}</p>}
    </div>
  );
}
