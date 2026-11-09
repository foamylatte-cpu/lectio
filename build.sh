#!/bin/sh
# claude.ai 아티팩트 원본(iliad-guide.html)을 사이트용 페이지로 감싼다
SRC=${1:-/home/claude/iliad-guide.html}
OUT=$(dirname "$0")/iliad/index.html
{
printf '%s' '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px/1.5 system-ui,-apple-system,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style></head><body>'
cat "$SRC"
cat <<'TAIL'
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
<script>window.LECTIO_GUIDE='iliad';window.LECTIO_BASE='../';window.LECTIO_KEYS=['il-plan','il-done','il-lens','il-quiz','il-bq','il-bqd','il-cl','il-sel'];</script>
<script src="../assets/lectio-auth.js"></script>
</body></html>
TAIL
} > "$OUT"
