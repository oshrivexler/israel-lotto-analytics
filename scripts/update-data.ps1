# עדכון נתוני הלוטו: מושך מפיס → מנתח → דוחף לאתר.
# רץ מהמחשב הביתי (פיס חוסם את שרתי GitHub).
# מזהה "הגרלה חדשה" לפי קובץ המקור lotto.csv בלבד (מתעלם מחותמת-זמן).
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
Set-Location $repo

function Say($t, $c = 'White') { Write-Host $t -ForegroundColor $c }
function LastDraw { if (Test-Path 'data\lotto.csv') { $l = Get-Content 'data\lotto.csv' -TotalCount 2 -Encoding Default; if ($l.Count -ge 2) { return ($l[1] -split ',')[0] } } return '' }

Say "`n== עדכון לוטומטריקס ==`n" 'Cyan'
$before = LastDraw

try {
  Say "1/2  מושך תוצאות מפיס..." 'Yellow'
  node analysis/fetch.mjs
  if ($LASTEXITCODE -ne 0) { throw "משיכת הנתונים מפיס נכשלה (בדוק חיבור אינטרנט)." }
  $after = LastDraw

  # האם קובץ המקור באמת השתנה? (רק אז יש הגרלה חדשה)
  git diff --quiet -- data/lotto.csv
  $noChange = ($LASTEXITCODE -eq 0)

  if ($noChange) {
    Say "`n✓ אין הגרלה חדשה. האחרונה היא עדיין #$after — האתר כבר מעודכן.`n" 'Green'
    git checkout -- data 2>$null
  } else {
    Say "2/2  מנתח ודוחף לאתר..." 'Yellow'
    node analysis/analyze.mjs;  if ($LASTEXITCODE -ne 0) { throw "הניתוח נכשל." }
    node analysis/backtest.mjs; if ($LASTEXITCODE -ne 0) { throw "בדיקת הביצועים נכשלה." }
    git add data src/data
    git commit -q -m "data: עדכון נתונים — הגרלה #$after"
    git pull --rebase -q origin main
    git push -q origin main
    Say "`n✓ עודכן! הגרלה #$before ← #$after. האתר יתעדכן תוך דקה.`n" 'Green'
    Say "   https://oshrivexler.github.io/israel-lotto-analytics/" 'DarkGray'
  }
}
catch {
  Say "`n✗ שגיאה: $($_.Exception.Message)`n" 'Red'
}

Say "`nלחץ Enter לסגירה..." 'DarkGray'
Read-Host | Out-Null
