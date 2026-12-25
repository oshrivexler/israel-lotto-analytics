// לוגיקת "לוטו שיטתי / גלגול": יצירת טורים והבטחות מתמטיות.
export const LINE_PRICE = 5.8; // מחיר טור משוער בש"ח
const PICK = 6;

/** מספר הצירופים C(n,k). */
export function nCr(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
}

/** כל תת-הקבוצות בגודל k מתוך arr. */
export function combinations(arr, k) {
  const res = [];
  const combo = [];
  (function rec(start) {
    if (combo.length === k) { res.push(combo.slice()); return; }
    for (let i = start; i < arr.length; i++) { combo.push(arr[i]); rec(i + 1); combo.pop(); }
  })(0);
  return res;
}

/** מערכת מלאה: כל הצירופים של 6 מתוך המספרים שנבחרו. */
export function fullWheel(nums) {
  return combinations([...nums].sort((a, b) => a - b), PICK);
}

const inter = (a, bSet) => { let c = 0; for (const x of a) if (bSet.has(x)) c++; return c; };

/**
 * מערכת מקוצרת (גלגול): סט טורים מצומצם שמבטיח — אם כל 6 הזוכים יהיו בין
 * המספרים שבחרת — לפחות טור אחד עם G פגיעות. (set-cover חמדני, כיסוי מאומת.)
 * מתאים ל-K עד ~11.
 */
export function abbreviatedWheel(nums, G) {
  const sorted = [...nums].sort((a, b) => a - b);
  const subs = combinations(sorted, PICK);          // כל אפשרויות הזוכים (וגם הטורים המועמדים)
  const sets = subs.map((s) => new Set(s));
  const N = subs.length;
  // לכל טור מועמד — אילו אפשרויות-זכייה הוא "מכסה" (חיתוך >= G)
  const covers = subs.map((line) => { const list = []; for (let j = 0; j < N; j++) if (inter(line, sets[j]) >= G) list.push(j); return list; });
  const covered = new Array(N).fill(false);
  let remaining = N;
  const chosen = [];
  while (remaining > 0) {
    let best = -1, gain = 0;
    for (let i = 0; i < N; i++) { let g = 0; for (const j of covers[i]) if (!covered[j]) g++; if (g > gain) { gain = g; best = i; } }
    if (best < 0) break;
    chosen.push(subs[best]);
    for (const j of covers[best]) if (!covered[j]) { covered[j] = true; remaining--; }
  }
  return { lines: chosen, fullyCovered: remaining === 0, guarantee: G };
}

/** טבלת הבטחות למערכת מלאה: אם m מהזוכים בין הנבחרים → מובטח טור עם m פגיעות. */
export function fullWheelGuarantees(K) {
  const rows = [];
  for (let m = PICK; m >= 3; m--) if (m <= K) rows.push({ ifIn: m, guarantee: m });
  return rows;
}
