"""Site sozinho: aberto direto do arquivo e numa hospedagem comum. Grava, recarrega e confere."""
import sys,threading,http.server,functools,tempfile
from playwright.sync_api import sync_playwright
P=sys.argv[1];H=type('H',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None});s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=P));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as w:
 for nome,u in [('arquivo','file://'+P+'/index.html'),('hospedagem',f'http://127.0.0.1:{s.server_port}/index.html')]:
  c=w.chromium.launch_persistent_context(tempfile.mkdtemp(),viewport={'width':390,'height':844});er=[]
  def ab():
   g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(u);g.wait_for_function("typeof DB!=='undefined'&&DB.modo!=='espera'");g.wait_for_timeout(300);return g
  g=ab();print(nome,g.evaluate("[DB.modo,DB.txt,App.rota[0]]"));g.click('[data-in]');g.wait_for_selector('.pag-painel')
  print(' faixa:',g.inner_text('#faixa')[:60]);pass
  g.fill('textarea,.lanc-cx input, #view input[type=text]','paguei 2.400 em filtros') if g.query_selector('#view textarea') else None
  g.evaluate("Lanc.abrir({texto:'paguei 2.400 em filtros'})");g.wait_for_timeout(300)
  for _ in range(4):
   if g.evaluate("Fin.todos().length"):break
   g.evaluate("[...document.querySelectorAll('#dlg button')].find(b=>/Confirmar|^Lançar|Gravar/i.test(b.textContent))?.click()");g.wait_for_timeout(300)
  g.evaluate("(async()=>{const c=document.createElement('canvas');c.width=c.height=9;const b=await new Promise(r=>c.toBlob(r));const a=await (await claude.use('assets')).upload(b);await DB.salva('documents',{id:'d1',nome:'Nota',tipo:'nota',arquivo:a.id,mime:'image/png',data:hoje()})})()");g.wait_for_timeout(300);g.close()
  g=ab();print(' depois de fechar e abrir:',g.evaluate("[Fin.total({tipo:'despesa'}),DB.lista('documents').length,App.rota[0]]"))
  g.evaluate("App.ir('documentos-d1')");g.wait_for_timeout(600);print(' foto abre:',g.evaluate("[...document.querySelectorAll('#view img')].map(i=>i.naturalWidth)"))
  h=ab();h.evaluate("Fin.lancar({valor:1000,cat:'maquinas-graxa',desc:'Graxa'})");g.wait_for_timeout(500);print(' outra aba:',g.evaluate("Fin.total({tipo:'despesa'})"))
  for p in g.evaluate("Object.keys(Pag.m)"):
   g.evaluate("p=>{App.ir(p)}",p);g.wait_for_timeout(40)
   if 'encontrou um erro' in g.inner_text('#view'):er.append('pagina '+p)
  with g.expect_download() as d:g.evaluate("UI.csv('t.csv',[['a',1]])")
  print(' baixa arquivo:',d.value.suggested_filename,'erros:',er);c.close()
