"""Teste do servidor próprio, de ponta a ponta, com navegador de verdade."""
import subprocess,re,os,shutil,json,time,urllib.request,urllib.error,sys
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),sys.argv[1] if len(sys.argv)>1 else 'projeto');D='/tmp/avila-teste';shutil.rmtree(D,ignore_errors=True);P='38123';U='http://localhost:'+P
env={**os.environ,'PORTA':P,'PASTA_DADOS':D,'URL_DO_SITE':U};env.pop('ANTHROPIC_API_KEY',None)
def sobe():
  p=subprocess.Popen(['node',R+'/servidor/iniciar.mjs'],env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True);t='';
  while 'Avila Rural em' not in t:t+=p.stdout.readline()
  return p
p=sobe();t='';time.sleep(.3)
while 'instalação' not in t:t=p.stdout.readline()
cod=re.search(r': (\w{10})',t)[1];ok=lambda n,c,x='':print(('ok ' if c else 'FALHOU ')+n,'' if c else x)
def ate(g,js):
  for _ in range(50):
    try:
      if g.evaluate(js):return
    except Exception:pass
    g.wait_for_timeout(100)
  raise SystemExit('nao chegou: '+js)
def http(u,m='GET',d=None,h={}):
  try:
    r=urllib.request.urlopen(urllib.request.Request(U+u,method=m,data=d,headers=h));return r.status,r.read(),r.headers
  except urllib.error.HTTPError as e:return e.code,e.read(),e.headers
try:
 ok('dados fechados sem login',http('/api/tudo')[0]==401 and http('/api/db?col=accounts')[0]==401)
 ok('nao sai da pasta',all(http(x)[0]==404 for x in ['/..%2fbanco%2fesquema.sql','/../dados/avila.db','/%2e%2e/.env','/servidor/servidor.mjs']))
 ok('origem de fora barrada',http('/api/entrar','POST',b'{}',{'content-type':'application/json','origin':'https://mau.example'})[0]==403)
 ok('codigo errado',http('/api/primeiro','POST',json.dumps({'codigo':'x'}).encode(),{'content-type':'application/json','origin':U})[0]==403)
 h=http('/')[2];ok('cabecalhos',"script-src 'self'" in h['content-security-policy'] and h['x-frame-options']=='DENY')
 with sync_playwright() as w:
  b=w.chromium.launch();er=[]
  def tela():
    c=b.new_context(locale='pt-BR');c.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('blob','data')) else r.abort());g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if m.type=='error' and 'ERR_FAILED' not in m.text and 'status of 4' not in m.text else None);return g
  g=tela();g.goto(U);g.wait_for_selector('form[data-primeiro]')
  for k,v in {'codigo':cod,'nome':'Dono Teste','email':'dono@exemplo.com','senha':'uma-senha-bem-longa'}.items():g.fill(f'[name={k}]',v)
  g.screenshot(path=os.path.dirname(os.path.abspath(__file__))+'/fotos/entrada.png');g.check('[name=aceite]');g.click('form button.go');g.wait_for_selector('.pag-painel');g.wait_for_timeout(500)
  ok('dono criado e aceite gravado',g.evaluate("DB.lista('terms_acceptances').length===1&&DB.modo==='nuvem'"))
  ok('lanca gasto',g.evaluate("(async()=>!!(await Fin.lancar({valor:240000,cat:'maquinas-filtros',desc:'Filtros'})))()"))
  ck=g.context.cookies()[0];ok('cookie fechado',ck['httpOnly'] and ck['sameSite']=='Strict')
  S='outra-senha-longa-1';g.evaluate("([s])=>AVILA.api('usuarios',{json:{nome:'Op',email:'op@exemplo.com',papel:'operador',senha:s}})",[S])
  o=tela();o.goto(U)
  o.wait_for_selector('form[data-entra]');o.fill('[name=email]','op@exemplo.com');o.fill('[name=senha]','errada-errada');o.click('form button.go');ate(o,"document.querySelector('.porta .erro').textContent.includes('não conferem')")
  o.fill('[name=senha]',S);o.click('form button.go');o.wait_for_selector('dialog[open] [name=atual]');ok('obriga trocar senha provisoria',o.evaluate("AVILA.api('tudo').then(()=>false,e=>e.status===403)"))
  o.fill('[name=atual]',S);o.fill('[name=nova]','minha-senha-nova-9');o.fill('[name=rep]','minha-senha-nova-9');o.click('dialog .go');o.wait_for_timeout(700);o.reload();ate(o,"typeof DB!=='undefined'&&DB.modo==='nuvem'")
  ok('operador ve o gasto',o.evaluate("Fin.total({tipo:'despesa'})===240000"))
  ok('operador lanca',o.evaluate("(async()=>!!(await Fin.lancar({valor:1000,cat:'maquinas-graxa',desc:'Graxa'})))()"));g.wait_for_timeout(500)
  ok('dono recebe ao vivo',g.evaluate("Fin.total({tipo:'despesa'})===241000"))
  ok('operador nao apaga nem muda config',o.evaluate("(async()=>!(await DB.apaga('financial_transactions',Fin.todos()[0].id))&&!(await DB.salvaConf({safraAtiva:'x'})))()") and g.evaluate("Fin.todos().length===2"))
  ok('operador nao ve nem cria acessos',o.evaluate("AVILA.api('usuarios').then(()=>false,e=>e.status===403)"))
  ok('historico nao se altera',o.evaluate("(async()=>{const l=await DB.auditoria();const d=l[0];await AVILA.api('db',{json:{op:'set',col:'audit_log',id:d.dia,data:{ev:{}}}});return (await DB.auditoria()).length>=l.length&&!!d.por})()"))
  a=g.evaluate("(async()=>{const c=document.createElement('canvas');c.width=c.height=4;const b=await new Promise(r=>c.toBlob(r));return (await (await claude.use('assets')).upload(b)).url})()");ok('foto so com login',http(a)[0]==401 and g.evaluate("u=>fetch(u).then(r=>r.status===200)",a))
  ok('html disfarcado barrado',g.evaluate("claude.use('assets').then(a=>a.upload(new Blob(['<script>'],{type:'image/png'}))).then(()=>false,()=>true)"))
  k=g.evaluate("AVILA.api('duas-etapas',{json:{}}).then(r=>r.chave)");import hmac,hashlib,base64,struct
  T=lambda n:'%06d'%((lambda h:(struct.unpack('>I',h[h[19]&15:(h[19]&15)+4])[0]&0x7fffffff)%10**6)(hmac.new(base64.b32decode(k),struct.pack('>Q',n),hashlib.sha1).digest()))
  n=int(time.time()//30);ok('liga 2 etapas',g.evaluate("c=>AVILA.api('duas-etapas',{json:{codigo:c}}).then(()=>true,()=>false)",T(n)))
  l=lambda c:http('/api/entrar','POST',json.dumps({'email':'dono@exemplo.com','senha':'uma-senha-bem-longa',**c}).encode(),{'content-type':'application/json','origin':U})
  ok('pede codigo, recusa repetido, aceita novo',b'precisa2fa' in l({})[1] and l({'codigo':T(n)})[0]==401 and l({'codigo':T(n+1)})[0]==200)
  for h in ['capa','financas','gado','fazenda','safra','estudio-grafico','equipe','termos','relatorios','importar','backup','talhoes','documentos']:g.goto(U+'/#'+h);g.wait_for_timeout(150)
  ok('telas sem erro (com a protecao CSP)',not er,er[:4])
  for i in range(9):r=http('/api/entrar','POST',b'{"email":"op@exemplo.com","senha":"zzzzzzzzzzzz"}',{'content-type':'application/json','origin':U})[0]
  ok('trava tentativas',r==429)
  p.terminate();p.wait();p=sobe();g.goto(U+'/#painel');g.reload();ate(g,"typeof DB!=='undefined'&&DB.modo==='nuvem'");ok('dados ficam apos reiniciar',g.evaluate("Fin.total({tipo:'despesa'})===241000"))
  ok('backup do dia',any(x.startswith('avila-') for x in os.listdir(D+'/backups')));b.close()
finally:p.kill()
