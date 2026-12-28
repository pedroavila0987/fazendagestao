#!/usr/bin/env python3
"""Abre páginas do site com banco de mentira, lista erros e tira fotos.
uso: ver.py painel categoria-... [--cel] [--escuro] [--vazio] [--js 'código async rodado depois; return x'] [--sem-foto] [--nome x]"""
import sys,argparse,http.server,threading,functools,os,json
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('pags',nargs='+');a.add_argument('--cel',action='store_true');a.add_argument('--escuro',action='store_true');a.add_argument('--vazio',action='store_true');a.add_argument('--js',default='');a.add_argument('--sem-foto',action='store_true');a.add_argument('--nome',default='');a=a.parse_args()
B=os.path.dirname(os.path.abspath(__file__));S=os.path.join(os.path.dirname(B),'publico')
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*x):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=S));threading.Thread(target=srv.serve_forever,daemon=True).start()

os.makedirs(B+'/fotos',exist_ok=True);ruim=0
with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844} if a.cel else {'width':1280,'height':860},color_scheme='dark' if a.escuro else 'light',locale='pt-BR')
  c.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith(('blob','data')) else r.abort())
  if not a.vazio:c.add_init_script(path=B+'/seed.js')
  c.add_init_script(path=B+'/mock.js')
  for pg in a.pags:
    t=c.new_page();er=[];t.on('pageerror',lambda e:er.append('ERRO '+(e.stack or str(e))[:400]));t.on('console',lambda m:er.append('console '+m.text[:300]) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
    t.goto(f'http://127.0.0.1:{srv.server_port}/index.html#{pg}');t.wait_for_timeout(300);t.wait_for_function("typeof DB==='undefined'||DB.modo!=='espera'",timeout=15000);t.wait_for_timeout(200);r=None
    if a.js:
      try:r=t.evaluate('async()=>{'+a.js+'}')
      except Exception as e:er.append('JS '+str(e)[:600])
      t.wait_for_timeout(300)
    larg=t.evaluate("()=>document.documentElement.scrollWidth-innerWidth")
    f=''
    if not a.sem_foto:
      f=f"{B}/fotos/{a.nome or pg}{'-cel' if a.cel else ''}{'-escuro' if a.escuro else ''}{'-vazio' if a.vazio else ''}.png";t.screenshot(path=f,full_page=not t.evaluate("()=>!!document.querySelector('dialog[open]')"))
    print(json.dumps({'pag':pg,'erros':er,'rolagemLateral':larg,'retorno':r,'foto':f},ensure_ascii=False));ruim|=bool(er) or larg>0;t.close()
  b.close()
sys.exit(1 if ruim else 0)
