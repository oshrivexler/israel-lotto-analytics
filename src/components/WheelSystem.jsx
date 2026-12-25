import React, { useMemo, useState } from 'react';
import { Layers, Info, Copy, Check, ShieldCheck, ChevronDown, Pencil } from 'lucide-react';
import { Panel, pad2 } from '../lib/ui.jsx';
import { fullWheel, abbreviatedWheel, nCr, fullWheelGuarantees, LINE_PRICE } from '../lib/wheel.js';

const MAIN_MAX = 37, PICK = 6;

export default function WheelSystem({ systematic }) {
  const pool = systematic.pool || systematic.s8.numbers;
  const [k, setK] = useState(8);
  const [mode, setMode] = useState('full'); // full | abbrev
  const [g, setG] = useState(5); // הבטחה למערכת מקוצרת
  const [editing, setEditing] = useState(false);
  const [ownRaw, setOwnRaw] = useState('');
  const [showLines, setShowLines] = useState(false);
  const [copied, setCopied] = useState(false);

  // המספרים לשחק: מומלצים (מאגר) או משלי
  const own = useMemo(() => {
    const parts = ownRaw.split(/[^0-9]+/).map((x) => parseInt(x, 10)).filter(Number.isFinite);
    const uniq = [...new Set(parts)].filter((n) => n >= 1 && n <= MAIN_MAX);
    return uniq;
  }, [ownRaw]);
  const ownValid = editing && own.length === k;
  const numbers = (ownValid ? own : pool.slice(0, k)).slice().sort((a, b) => a - b);

  const abbrevAllowed = k <= 10;
  const effMode = mode === 'abbrev' && !abbrevAllowed ? 'full' : mode;

  const result = useMemo(() => {
    if (effMode === 'abbrev') {
      const res = abbreviatedWheel(numbers, g);
      return { lines: res.lines, count: res.lines.length, guarantee: g, covered: res.fullyCovered };
    }
    const lines = fullWheel(numbers);
    return { lines, count: lines.length, guarantee: null };
  }, [numbers.join(','), effMode, g]);

  const cost = Math.round(result.count * LINE_PRICE);

  const copyAll = () => {
    const txt = result.lines.map((l) => l.map(pad2).join(' ')).join('\n');
    navigator.clipboard?.writeText(txt).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); });
  };

  return (
    <Panel title="לוטו שיטתי / גלגול — כיסוי עם הבטחה" subtitle="בוחרים יותר מ-6 מספרים, והמערכת משחקת צירופים — עם הבטחה מתמטית" icon={Layers} accent="var(--color-accent)">
      {/* הסבר */}
      <div className="mb-4 flex items-start gap-2 rounded-lg border border-line-soft bg-base/50 p-3 text-[12.5px] leading-relaxed text-muted">
        <Info size={15} className="mt-0.5 shrink-0 text-accent" />
        <span>
          בוחרים כמה מספרים (למשל 8), והמערכת מרכיבה טורים כך ש<b className="text-ink">אם כל 6 הזוכים יהיו בין המספרים שבחרת</b> — מובטחת לך זכייה.
          זה לא משפר טור בודד — אלא <b className="text-ink">מכסה יותר צירופים</b> (ועולה יותר, ביחס ישר).
        </span>
      </div>

      {/* בורר כמות מספרים */}
      <div className="mb-3">
        <p className="mb-1.5 text-[12px] font-bold text-ink">כמה מספרים לשחק?</p>
        <div className="flex flex-wrap gap-1.5">
          {[7, 8, 9, 10, 11, 12].map((n) => (
            <button key={n} onClick={() => setK(n)}
              className={`tnum h-9 w-12 rounded-lg border text-[14px] font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${k === n ? 'border-accent bg-accent text-white' : 'border-line bg-base text-muted hover:border-accent/50'}`}>
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* המספרים */}
      <div className="mb-3 rounded-xl border border-line-soft bg-panel-2 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[12px] font-bold text-ink">{ownValid ? 'המספרים שלך' : 'מספרים מומלצים'} ({k})</span>
          <button onClick={() => setEditing((v) => !v)} className="flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline focus:outline-none">
            <Pencil size={12} /> {editing ? 'חזרה למומלצים' : 'ערוך מספרים משלי'}
          </button>
        </div>
        {editing ? (
          <>
            <input value={ownRaw} onChange={(e) => setOwnRaw(e.target.value)} placeholder={`הזן ${k} מספרים (1–37), מופרדים ברווח`} inputMode="numeric"
              className="tnum h-10 w-full rounded-lg border border-line bg-base px-3 text-[14px] text-ink outline-none placeholder:text-faint focus:border-accent/60 focus:ring-2 focus:ring-accent/30" />
            <p className={`mt-1 text-[11px] ${ownValid ? 'text-green-600' : 'text-faint'}`}>
              {own.length}/{k} מספרים תקינים {ownValid ? '✓' : `— נדרשים בדיוק ${k} מספרים שונים`}
            </p>
          </>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {numbers.map((n) => (
              <span key={n} className="tnum grid h-9 w-9 place-items-center rounded-full text-[14px] font-bold" style={{ background: 'radial-gradient(circle at 35% 28%, #e23351, #a8123a)', color: '#fff' }}>{pad2(n)}</span>
            ))}
          </div>
        )}
      </div>

      {/* סוג המערכת */}
      <div className="mb-3 flex items-center gap-2">
        <div className="flex rounded-lg border border-line bg-base p-0.5">
          <button onClick={() => setMode('full')} className={`rounded-md px-3 py-1.5 text-[12px] font-bold transition-colors ${effMode === 'full' ? 'bg-accent text-white' : 'text-muted'}`}>מלאה</button>
          <button onClick={() => setMode('abbrev')} disabled={!abbrevAllowed} className={`rounded-md px-3 py-1.5 text-[12px] font-bold transition-colors disabled:opacity-40 ${effMode === 'abbrev' ? 'bg-accent text-white' : 'text-muted'}`}>מקוצרת (זול יותר)</button>
        </div>
        {effMode === 'abbrev' && (
          <div className="flex items-center gap-1 text-[12px] text-muted">
            הבטח
            <select value={g} onChange={(e) => setG(Number(e.target.value))} className="rounded-md border border-line bg-base px-1.5 py-1 text-[12px] font-bold text-ink">
              <option value={3}>3</option><option value={4}>4</option><option value={5}>5</option>
            </select>
            אם 6
          </div>
        )}
        {!abbrevAllowed && <span className="text-[11px] text-faint">(מקוצרת זמינה עד 10 מספרים)</span>}
      </div>

      {/* תוצאה */}
      <div className="rounded-xl border border-accent/25 bg-panel-2 p-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="tnum text-3xl font-black text-accent">{result.count.toLocaleString('he-IL')} <span className="text-base font-bold text-muted">טורים</span></p>
            <p className="tnum text-[13px] text-muted">עלות מוערכת <b className="text-ink">{cost.toLocaleString('he-IL')} ₪</b> (לפי ~{LINE_PRICE}₪ לטור)</p>
          </div>
          {result.count <= 120 && (
            <button onClick={copyAll} className="flex items-center gap-1.5 rounded-lg border border-accent/40 px-3 py-2 text-[13px] font-bold text-accent transition-colors hover:bg-accent hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              {copied ? <Check size={14} /> : <Copy size={14} />} העתק טורים
            </button>
          )}
        </div>

        {/* הבטחה */}
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-line-soft bg-base/60 p-3">
          <ShieldCheck size={16} className="mt-0.5 shrink-0" style={{ color: '#1f8a5b' }} />
          <div className="text-[12.5px] leading-relaxed text-ink">
            {effMode === 'full' ? (
              <>
                <b>הבטחה (מערכת מלאה):</b> אם כל 6 הזוכים יהיו בין {k} המספרים שבחרת — מובטחת <b className="text-accent">זכייה בקופה (6/6)</b>!
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-muted">
                  {fullWheelGuarantees(k).map((r) => (
                    <span key={r.ifIn} className="tnum">אם {r.ifIn} מהזוכים → <b className="text-ink">{r.guarantee}/6</b> מובטח</span>
                  ))}
                </div>
              </>
            ) : (
              <><b>הבטחה (מערכת מקוצרת):</b> אם כל 6 הזוכים יהיו בין {k} המספרים שבחרת — מובטח <b className="text-accent">לפחות טור אחד עם {g} פגיעות</b>. {result.covered ? '' : '(כיסוי חלקי)'} בתמורה לפחות טורים ועלות נמוכה יותר.</>
            )}
          </div>
        </div>

        {/* הטורים */}
        {result.count <= 120 && (
          <>
            <button onClick={() => setShowLines((v) => !v)} aria-expanded={showLines}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-line-soft py-2 text-[12px] font-semibold text-muted transition-colors hover:text-ink focus:outline-none">
              {showLines ? 'הסתר טורים' : `הצג את ${result.count} הטורים`}
              <ChevronDown size={14} className={`transition-transform ${showLines ? 'rotate-180' : ''}`} />
            </button>
            {showLines && (
              <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                {result.lines.map((l, i) => (
                  <div key={i} className="tnum flex items-center gap-1 rounded-md bg-base px-2 py-1 text-[12px]">
                    <span className="w-5 text-faint">{i + 1}.</span>
                    {l.map((n) => <span key={n} className="grid h-6 w-6 place-items-center rounded bg-panel-2 font-bold text-ink">{pad2(n)}</span>)}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-faint">
        <Info size={13} className="mt-0.5 shrink-0" />
        גלגול מגדיל כיסוי ועלות — אך לא את ההסתברות של כל מספר בודד. עדיין צריך שהזוכים יפלו בין המספרים שבחרת. שחקו באחריות.
      </p>
    </Panel>
  );
}
