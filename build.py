from pathlib import Path
p=Path(__file__).parent
css=(p/'src/style.css').read_text(); engine=(p/'src/engine.js').read_text(); app=(p/'src/app.js').read_text()
html='''<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#101820"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"><title>Volley:Tactics 0.4.0</title><style>'''+css+'''</style></head><body><header><div class="brand"><h1>VOLLEY<span>:</span>TACTICS</h1><small>PROTOTYPE 0.4.0 · <span id="storage"></span></small></div><nav id="nav" class="toolbar"></nav></header><main id="main"></main><div id="modal" class="modal hidden"></div><script>'''+engine+'\n'+app+'''</script></body></html>'''
(p/'classic.html').write_text(html)
