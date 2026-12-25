import React, { useState } from 'react';
import { Target, ChevronDown, Info } from 'lucide-react';
import { Panel, pad2 } from '../lib/ui.jsx';

/** בחינת ביצועים שקופה — כמה המודל באמת פגע בהגרלות האחרונות, מול מקריות. */
export default function ModelPerformance({ backtest }) {
  const [open, setOpen] = useState(false);
  const { window: win, perDraw, summary } = backtest;
  const chance = summary.chancePerTicket;
  const strat = Object.entries(summary.perStrategyAvg).sort((a, b) => b[1] - a[1]);
  const maxBar = Math.max(...strat.map(([, v]) => v), chance) * 1.15;

  const hitColor = (h) => (h >= 4 ? 'var(--color-accent)' : h === 3 ? 'var(--color-gold)' : h <= 1 ? 'var(--color-faint)' : 'var(--color-cold)');

  return (
    <Panel title="בחינת ביצועים — כמה המודל באמת פגע" subtitle={`שחזור אמיתי על ${win} ההגרלות האחרונות`} icon={Target} accent="var(--color-cold)">
      {/* שלוש אבני-מדד */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-line-soft bg-panel-2 p-3 text-center">
          <p className="tnum text-2xl font-black text-ink">{summary.avgBest.toFixed(2)}</p>
          <p className="text-[11px] text-muted">ממוצע הטור הטוב ביותר (מתוך 6)</p>
        </div>
        <div className="rounded-xl border border-line-soft bg-panel-2 p-3 text-center">
          <p className="tnum text-2xl font-black text-ink">{summary.maxEver}<span className="text-sm text-faint">/6</span></p>
          <p className="text-[11px] text-muted">המקסימום שהושג בטור בודד</p>
        </div>
        <div className="rounded-xl border border-line-soft bg-panel-2 p-3 text-center">
          <p className="tnum text-2xl font-black text-faint">{chance.toFixed(2)}</p>
          <p className="text-[11px] text-muted">מקריות (טור אקראי)</p>
        </div>
      </div>

      {/* ממוצע פגיעות לכל מודל מול קו המקריות */}
      <div className="mt-4">
        <p className="mb-2 text-[12px] font-bold text-ink">ממוצע פגיעות לטור — לכל מודל:</p>
        <div className="relative space-y-1.5">
          {strat.map(([k, v]) => (
            <div key={k} className="flex items-center gap-2">
              <span className="w-20 shrink-0 text-[12px] text-muted">{k}</span>
              <div className="relative h-5 flex-1 overflow-hidden rounded-md bg-base">
                <div className="h-full rounded-md bg-cold/70" style={{ width: `${(v / maxBar) * 100}%` }} />
              </div>
              <span className="tnum w-9 text-left text-[12px] font-bold text-ink">{v.toFixed(2)}</span>
            </div>
          ))}
          {/* קו מקריות */}
          <div className="pointer-events-none absolute inset-y-0" style={{ right: `calc(5rem + 0.5rem + (100% - 5rem - 0.5rem - 2.25rem) * ${1 - chance / maxBar})` }}>
            <div className="h-full border-r-2 border-dashed border-faint" />
          </div>
        </div>
        <p className="mt-1.5 text-[11px] text-faint">הקו המקווקו = רמת המקריות ({chance.toFixed(2)}). כל המודלים נעים סביבו — אין מודל שמנצח את המזל.</p>
      </div>

      {/* מסקנה כנה */}
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-line-soft bg-base/50 p-3 text-[12.5px] leading-relaxed text-muted">
        <Info size={15} className="mt-0.5 shrink-0 text-cold" />
        <span>
          לאורך {win} ההגרלות, הטור הכי טוב פגע בממוצע ב-<b className="text-ink">{summary.avgBest.toFixed(1)}</b> מספרים, ומעולם לא ב-4 ומעלה.
          זה בדיוק מה שמצופה מהגרלה אקראית — <b className="text-ink">שום מודל לא מגדיל את הסיכוי לזכות.</b> המספרים כאן להשראה ולמידה בלבד.
        </span>
      </div>

      {/* פירוט הגרלות (מתקפל) */}
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-line-soft py-2 text-[12px] font-semibold text-muted transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        {open ? 'הסתר פירוט' : 'הצג פירוט לכל הגרלה'}
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-2 space-y-1">
          {[...perDraw].reverse().map((d) => (
            <div key={d.id} className="flex items-center gap-2 rounded-lg bg-panel-2 px-2.5 py-1.5 text-[11.5px]">
              <span className="tnum w-12 shrink-0 text-faint">#{d.id}</span>
              <span className="tnum flex-1 text-muted">{d.result.map(pad2).join(' ')}</span>
              <span className="tnum shrink-0" style={{ color: hitColor(d.bestHit) }}>
                <b>{d.bestHit}</b>/6 <span className="text-faint">({d.bestStrategy})</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
