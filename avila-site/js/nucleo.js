// NÚCLEO: utilidades, banco de dados e regras financeiras. Nenhuma página grava ou soma dinheiro por fora daqui.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const soma=(a,f=x=>x)=>a.reduce((s,x)=>s+(+f(x)||0),0);
const novoId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const isoD=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoje=()=>isoD(new Date());
const maisDias=(iso,n)=>{const [y,m,d]=iso.split('-').map(Number);return isoD(new Date(y,m-1,d+n))};
const maisMeses=(iso,n)=>{const [y,m,d]=iso.split('-').map(Number),u=new Date(y,m+n,0).getDate();return isoD(new Date(y,m-1+n,Math.min(d,u)))};
const diasEntre=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
// Dinheiro é sempre INTEIRO EM CENTAVOS. R(123456) = "R$ 1.234,56"
const R=c=>((+c||0)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const Rk=c=>{const v=(+c||0)/100,a=Math.abs(v);return a>=1e6?'R$ '+(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:2})+' mi':a>=1e4?'R$ '+(v/1e3).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil':R(c)};
const N=(n,c=2)=>(+n||0).toLocaleString('pt-BR',{maximumFractionDigits:c});
const D=s=>/^\d{4}-\d\d-\d\d/.test(s||'')?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
const MESES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const mesNome=ym=>MESES[+ym.slice(5,7)-1]+'/'+ym.slice(2,4);
const agrupa=(a,k,v=()=>1)=>{const m=new Map;for(const x of a){const q=k(x);m.set(q,(m.get(q)||0)+(+v(x)||0))}return[...m].sort((x,y)=>y[1]-x[1])};
const slugId=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

/* ================= BANCO DE DADOS =================
   DB.lista('machines') -> array vivo de objetos {id,...}
   DB.pega('machines',id) -> objeto ou null
   await DB.salva('machines',{id?,...}) -> objeto salvo (gera id, criadoEm, atualizadoEm, auditoria) ou null se falhou
   await DB.apaga('machines',id) -> true/false                                                                        */
const DB={
 COLS:['financial_transactions','categories','harvests','crops','properties','fields','machines','livestock_lots','inventory_items','inventory_movements','documents','accounts','maintenance_records','field_operations','field_notes','livestock_events','pastures','classification_rules','import_batches','tasks','rain_records','budgets','sale_contracts','assets_farm','studio_charts','studio_tables','team_members','terms_acceptances','settings'],
 S:{},ver:0,modo:'espera',db:null,ouv:[],
 lista(c){return this.S[c]||[]},
 pega(c,id){return this.lista(c).find(x=>x.id===id)||null},
 pronto(){if(this.modo==='nuvem'||this.modo==='memoria')return true;UI.aviso(this.modo==='erro'?'Sem acesso ao banco de dados. Nada foi salvo.':'Ainda conectando ao banco de dados. Tente em instantes.');return false},
 limpa(o){const r={};for(const[k,v]of Object.entries(o))if(v!==undefined&&typeof v!=='function')r[k]=v;return JSON.parse(JSON.stringify(r))},
 async salva(c,o,op={}){ // op.motivo: texto para a auditoria; op.quieto: não audita
  if(!this.pronto())return null;const antes=o.id?this.pega(c,o.id):null,ag=new Date().toISOString();
  const n=this.limpa({...(antes||{}),...o,id:o.id||novoId(),criadoEm:op.exato?o.criadoEm:antes?.criadoEm||o.criadoEm||ag,atualizadoEm:op.exato?o.atualizadoEm:ag}); // op.exato: restauração mantém as datas do backup
  try{if(this.db){const{id,...corpo}=n;await this.db.doc(c+'/'+id).set(corpo)}}catch(e){this.falha(e);return null}
  const l=this.S[c]=[...this.lista(c)],i=l.findIndex(x=>x.id===n.id);i<0?l.push(n):l[i]=n;this.mudou();
  if(!op.quieto)this.audita(antes?'alterou':'criou',c,n,antes,op.motivo);return n},
 async apaga(c,id,op={}){if(!this.pronto())return false;const antes=this.pega(c,id);
  try{if(this.db)await this.db.doc(c+'/'+id).delete()}catch(e){this.falha(e);return false}
  this.S[c]=this.lista(c).filter(x=>x.id!==id);this.mudou();if(antes&&!op.quieto)this.audita('apagou',c,antes,antes,op.motivo);return true},
 falha(e){UI.aviso(e?.code==='sem_permissao'?'O seu tipo de acesso não permite esta mudança. Peça a um diretor.':e?.code==='quota_exceeded'?'O banco de dados está cheio. Faça um backup e apague registros antigos.':e?.code==='resource_exhausted'?'Muitas gravações ao mesmo tempo. Espere alguns segundos e tente de novo.':'Não consegui salvar. Confira a internet e tente de novo.','erro')},
 mudou(){this.ver++;Fin._c=null;for(const f of this.ouv)f()},
 // Auditoria: um documento por dia em audit_log, cada evento em ev.<id>
 _fila:Promise.resolve(),
 audita(acao,col,o,antes,motivo){const dif={};if(antes&&acao==='alterou')for(const k of new Set([...Object.keys(o),...Object.keys(antes)])){if(['atualizadoEm','criadoEm'].includes(k))continue;const a=JSON.stringify(antes[k])??'',b=JSON.stringify(o[k])??'';if(a!==b)dif[k]=[a.slice(0,300),b.slice(0,300)]}
  const ev={em:new Date().toISOString(),acao,col,reg:o.id,nome:String(o.desc||o.nome||o.titulo||o.id).slice(0,120),valor:o.valor??null,dif,motivo:motivo||'',copia:acao==='apagou'?JSON.stringify(antes).slice(0,6000):''};
  const dia=hoje(),id=novoId();(this.S.audit_log??={}) [dia]??={};this.S.audit_log[dia][id]=ev;if(!this.db)return;
  this._fila=this._fila.then(async()=>{const r=this.db.doc('audit_log/'+dia);try{await r.update({ev:{[id]:ev}})}catch{try{const s=await r.get();s.exists?await r.update({ev:{[id]:ev}}):await r.set({ev:{[id]:ev}})}catch{}}})},
 async auditoria(){ // -> [{id,dia,em,acao,col,reg,nome,valor,dif,motivo,copia}] mais novo primeiro
  let m={...(this.S.audit_log||{})};if(this.db)try{const s=await this.db.collection('audit_log').get();for(const d of s.docs)m[d.id]={...(m[d.id]||{}),...(d.data().ev||{})}}catch{}
  return Object.entries(m).flatMap(([dia,ev])=>Object.entries(ev).map(([id,e])=>({id,dia,...e}))).sort((a,b)=>b.em.localeCompare(a.em))},
 async liga(){
  const lento=setTimeout(()=>{if(this.modo==='espera'){this.txt='A conexão está demorando…';App.estado()}},10000);let d=null;
  try{d=window.claude?.use?await window.claude.use('db'):null}catch{}
  if(!d){clearTimeout(lento);this.modo='memoria';this.txt='Sem banco: nada fica salvo';for(const c of this.COLS)this.S[c]=[];this.mudou();App.estado();return}
  this.db=d;const ok=new Set,cai=new Set;
  // Cada coleção se liga sozinha e tenta de novo se cair. Só vira erro quando uma delas falha várias vezes seguidas.
  const liga=(c,n=0)=>{const falhou=e=>{this.erro=(e?.code||'')+' '+(e?.message||e||'')+' ('+c+')';if(n<6&&e?.code!=='revoked'&&e?.code!=='not_granted')return setTimeout(()=>liga(c,n+1),600*1.8**n+Math.random()*400);clearTimeout(lento);cai.add(c);this.modo='erro';this.txt='Sem acesso ao banco';App.estado()};
   try{d.collection(c).onSnapshot(s=>{n=0;cai.delete(c);this.S[c]=s.docs.map(x=>({...x.data(),id:x.id}));ok.add(c);
    if(ok.size===this.COLS.length&&!cai.size&&this.modo!=='nuvem'){clearTimeout(lento);this.modo='nuvem';this.txt=window.AVILA_LOCAL?'Salvo só neste aparelho':'Salvo no banco de dados';App.estado()}
    if(this.modo==='nuvem')this.mudou()},falhou)}catch(e){falhou(e)}};
  this.religa=()=>{this.modo='espera';this.txt='Conectando…';for(const c of this.COLS)if(!ok.has(c)||cai.has(c)){cai.delete(c);liga(c)}if(ok.size===this.COLS.length)this.modo='nuvem';App.estado();App.pinta()};
  this.COLS.forEach((c,i)=>setTimeout(()=>liga(c),i*6))},
 conf(){return{id:'geral',safraAtiva:'',proprietario:'',autoSafra:{lavoura:true,maquinas:true},metodoEstoque:'compra',iaDocs:false,iaConversa:false,...(this.pega('settings','geral')||{})}},
 salvaConf(o){return this.salva('settings',{...this.conf(),...o,id:'geral'})}
};

/* ================= CADASTROS DERIVADOS ================= */
const Cad={
 _v:-1,_l:[],
 // categorias: {id,nome,dep,grupo,tipo,pal:[...],oculta,propria}. A coleção categories guarda só as criadas ou alteradas pelo usuário.
 cats(){if(this._v===DB.ver)return this._l;const m=new Map(CATALOGO.map(([id,nome,dep,grupo,tipo,p])=>[id,{id,nome,dep,grupo,tipo,pal:p.split(',')}]));
  for(const c of DB.lista('categories'))m.set(c.id,{...(m.get(c.id)||{dep:'administrativo',grupo:'Outros',tipo:'despesa',pal:[],propria:true}),...c});this._v=DB.ver;return this._l=[...m.values()]},
 cat(id){return this.cats().find(c=>c.id===id)||{id:id||'',nome:id?'Categoria removida':'A classificar',dep:'',grupo:'',tipo:'',pal:[]}},
 grupoId:(dep,g)=>'g-'+dep+'-'+slugId(g),
 // safras: sem nenhuma cadastrada, oferece a 2026/2027 (virtual:true) até a primeira edição gravar.
 safras(){const l=DB.lista('harvests');return(l.length?[...l]:[{id:'2026-2027',nome:'2026/2027',cultura:'Soja',situacao:'planejamento',virtual:true}]).sort((a,b)=>b.nome.localeCompare(a.nome))},
 safra(id){return this.safras().find(s=>s.id===id)||null},
 safraAtiva(){return this.safra(DB.conf().safraAtiva)||this.safras().find(s=>s.situacao==='em andamento')||this.safras()[0]},
 nome(col,id){return DB.pega(col,id)?.nome||''},
 maquina:id=>DB.pega('machines',id),talhao:id=>DB.pega('fields',id),lote:id=>DB.pega('livestock_lots',id),conta:id=>DB.pega('accounts',id),
 vinculos(x){const p=[];if(x.dep)p.push(DEPS[x.dep]?.n);if(x.safra)p.push('Safra '+(this.safra(x.safra)?.nome||x.safra));if(x.talhao)p.push('Talhão '+this.nome('fields',x.talhao));if(x.maquina)p.push(this.nome('machines',x.maquina));if(x.lote)p.push('Lote '+this.nome('livestock_lots',x.lote));const fz=(x.tx||x).propriedade;if(fz&&DB.lista('properties').length>1)p.push(this.nome('properties',fz));return p.filter(Boolean)}
};

/* ================= FINANCEIRO =================
 financial_transactions (o registro ÚNICO):
 {id, tipo:'despesa'|'receita'|'entrada'|'saida'|'transferencia', valor(centavos), data, desc, descNorm, cat, dep, cultura, safra, talhao, maquina, lote, propriedade,
  pessoa (para quem foi / de quem veio, opcional), qtd, un, forma, obs, docs:[idDocumento], origem:'manual'|'ia'|'importacao', textoOriginal,
  contaDest (só transferência), item (id do estoque), rateio:[{valor,cat,dep,safra,talhao,maquina,lote}] (soma == valor),
  parcelas:[{id,n,venc,valor,pags:[{id,data,valor,conta,forma,fit,doc,conciliado}]}] (soma == valor)}
 'entrada'/'saida' = dinheiro que passa pelo banco mas não é receita nem despesa (empréstimo, amortização, aplicação).
 Compra e obrigação são o mesmo registro (parcelas em aberto = conta a pagar). Pagamento só acrescenta um item em pags: NUNCA cria outra despesa. */
const Fin={
 _c:null,
 todos(){return DB.lista('financial_transactions')},
 pega:id=>DB.pega('financial_transactions',id),
 pagoP:p=>soma(p.pags||[],x=>x.valor),
 pago(t){return soma(t.parcelas||[],p=>this.pagoP(p))},
 aberto(t){return Math.max(0,t.valor-this.pago(t))},
 sinal:t=>t.tipo==='receita'||t.tipo==='entrada'?1:-1,
 status(t){const a=this.aberto(t);if(!a)return'pago';if((t.parcelas||[]).some(p=>this.pagoP(p)<p.valor&&p.venc&&p.venc<hoje()))return'vencido';return this.pago(t)?'parcial':'aberto'},
 STATUS:{pago:'Quitado',parcial:'Parcial',aberto:'Em aberto',vencido:'Vencido'},
 // Partes de um lançamento para custo: cada parte tem valor e vínculos. A soma das partes é SEMPRE o valor do lançamento.
 partes(t){const base={cat:t.cat||'',dep:t.dep||Cad.cat(t.cat).dep||'',safra:t.safra||'',talhao:t.talhao||'',maquina:t.maquina||'',lote:t.lote||'',tipo:t.tipo,data:t.data,tx:t};
  const fz=p=>{p.propriedade=Cad.talhao(p.talhao)?.propriedade||Cad.lote(p.lote)?.propriedade||t.propriedade||Cad.maquina(p.maquina)?.propriedade||'';return p};
  return t.rateio?.length?t.rateio.map(r=>fz({...base,...r,dep:r.dep||Cad.cat(r.cat||t.cat).dep||base.dep,tipo:t.tipo,data:t.data,tx:t})):[fz({...base,valor:t.valor})]},
 // f: {tipo,de,ate,safra,dep,cat,grupo,maquina,talhao,lote,inv:false|true} -> partes que batem. Use para QUALQUER soma por categoria, safra, máquina etc.
 filtra(f={}){if(!this._c)this._c=this.todos().flatMap(t=>this.partes(t));
  return this._c.filter(p=>(!f.tipo||p.tipo===f.tipo)&&(!f.de||p.data>=f.de)&&(!f.ate||p.data<=f.ate)&&(!f.safra||p.safra===f.safra)&&(!f.dep||p.dep===f.dep)&&(!f.cat||p.cat===f.cat)&&(!f.grupo||Cad.grupoId(Cad.cat(p.cat).dep,Cad.cat(p.cat).grupo)===f.grupo)&&(!f.maquina||p.maquina===f.maquina)&&(!f.talhao||p.talhao===f.talhao)&&(!f.lote||p.lote===f.lote)&&(!f.propriedade||p.propriedade===f.propriedade)&&(f.inv===undefined||(p.dep==='patrimonio')===f.inv))},
 total(f){return soma(this.filtra(f),p=>p.valor)},
 // Resumo do período. despesas = operacionais; investimentos = departamento Patrimônio (terra, máquina nova, obra), mostrados à parte.
 resumo(f={}){const r=this.total({...f,tipo:'receita'}),d=this.total({...f,tipo:'despesa',inv:false}),i=this.total({...f,tipo:'despesa',inv:true});return{receitas:r,despesas:d,investimentos:i,resultado:r-d}},
 // Custo da safra (sem pecuária nem patrimônio). Método 'compra': a despesa entra na data da compra. Método 'consumo': compras ligadas ao estoque saem e entra o que foi consumido, pelo custo médio.
 // itens = tudo o que forma o total (partes de lançamento e, no consumo, usos do estoque com {valor,data,cat,dep,talhao,maquina,mov}).
 custoSafra(id){const ps=this.filtra({tipo:'despesa',safra:id,inv:false}).filter(p=>p.dep!=='pecuaria'),met=DB.conf().metodoEstoque;if(met!=='consumo')return{total:soma(ps,p=>p.valor),partes:ps,itens:ps,consumo:0,metodo:'compra'};
  const noEst=new Set(DB.lista('inventory_movements').filter(m=>m.tipo==='entrada'&&m.tx).map(m=>m.tx)),cont=ps.filter(p=>!noEst.has(p.tx.id)),
   usos=DB.lista('inventory_movements').filter(m=>m.safra===id&&!m.lote&&(m.tipo==='saida'||m.tipo==='devolucao')).map(m=>{const cat=DB.pega('inventory_items',m.item)?.cat||'';return{valor:Math.round((m.tipo==='saida'?1:-1)*(m.qtd||0)*(m.custoUn||0)),data:m.data,cat,dep:Cad.cat(cat).dep,safra:id,talhao:m.talhao||'',maquina:m.maquina||'',mov:m}}).filter(u=>u.dep!=='pecuaria'),
   cons=soma(usos,u=>u.valor);return{total:soma(cont,p=>p.valor)+cons,partes:cont,itens:[...cont,...usos],consumo:cons,metodo:'consumo'}},
 // Receita da lavoura na safra: sem venda de gado (é da pecuária) nem venda de patrimônio. Mesma regra em toda tela.
 receitaSafra(id){return soma(this.filtra({tipo:'receita',safra:id,inv:false}).filter(p=>p.dep!=='pecuaria'),p=>p.valor)},
 // Obrigações abertas e quitadas. -> [{tx,p,tipo:'pagar'|'receber',valor,pago,aberto,venc,status:'pago'|'aberto'|'parcial'|'vencido'}]
 obrigacoes(){return this.todos().filter(t=>t.tipo!=='transferencia').flatMap(t=>(t.parcelas||[]).map(p=>{const pg=this.pagoP(p),ab=Math.max(0,p.valor-pg);return{tx:t,p,tipo:this.sinal(t)>0?'receber':'pagar',valor:p.valor,pago:pg,aberto:ab,venc:p.venc||t.data,status:!ab?'pago':(p.venc||t.data)<hoje()?'vencido':pg?'parcial':'aberto'}}))},
 // Movimentos reais de caixa (só o que foi pago ou recebido). -> [{tx,p,pag,data,valor(+/-),conta}]
 caixa(){return this.todos().flatMap(t=>(t.parcelas||[]).flatMap(p=>(p.pags||[]).flatMap(g=>t.tipo==='transferencia'?[{tx:t,p,pag:g,data:g.data,valor:-g.valor,conta:g.conta||''},{tx:t,p,pag:g,data:g.data,valor:g.valor,conta:t.contaDest||''}]:[{tx:t,p,pag:g,data:g.data,valor:this.sinal(t)*g.valor,conta:g.conta||''}]))).sort((a,b)=>a.data.localeCompare(b.data))},
 saldo(conta,ate){const c=Cad.conta(conta);return(c?.saldoInicial||0)+soma(this.caixa().filter(m=>m.conta===conta&&(!ate||m.data<=ate)&&(!c?.saldoData||m.data>=c.saldoData)),m=>m.valor)},
 parcelar(valor,n,venc,passoMeses=1){const b=Math.floor(valor/n);return Array.from({length:n},(_,i)=>({id:novoId()+i,n:i+1,venc:maisMeses(venc,i*passoMeses),valor:i===n-1?valor-b*(n-1):b,pags:[]}))},
 valida(t){const e=[];if(!(t.valor>0)||!Number.isInteger(t.valor))e.push('Informe o valor.');if(!/^\d{4}-\d\d-\d\d$/.test(t.data||''))e.push('Informe a data.');
  if(t.tipo==='transferencia'&&t.contaDest&&t.contaDest===t.parcelas?.[0]?.pags?.[0]?.conta)e.push('A conta de destino precisa ser diferente da conta de origem.');
  if(t.rateio?.length&&soma(t.rateio,r=>r.valor)!==t.valor)e.push('A soma da divisão ('+R(soma(t.rateio,r=>r.valor))+') precisa ser igual ao valor ('+R(t.valor)+').');
  if(t.parcelas?.length&&soma(t.parcelas,p=>p.valor)!==t.valor)e.push('A soma das parcelas ('+R(soma(t.parcelas,p=>p.valor))+') precisa ser igual ao valor ('+R(t.valor)+').');
  for(const p of t.parcelas||[])if(this.pagoP(p)>p.valor)e.push('A parcela '+p.n+' tem pagamento maior que o valor dela.');return e},
 // Cria ou altera. Atalhos aceitos em d: pago:true|false, conta, forma, vencimento, nParcelas. Devolve o registro ou null (já avisa o erro).
 async lancar(d,op={}){const{pago,conta,forma,vencimento,nParcelas,fit,...t}=d;t.tipo||='despesa';t.data||=hoje();t.valor=Math.round(t.valor||0);t.origem||='manual';t.desc=String(t.desc||Cad.cat(t.cat).nome).trim();t.descNorm=slugId(t.desc).replace(/-/g,' ');if(forma)t.forma=forma;
  const antigo=t.id?this.pega(t.id):null;if(!t.dep)t.dep=Cad.cat(t.cat).dep||'';if(!antigo&&!t.propriedade){const p=Faz.sugere(t);if(p)t.propriedade=p}if(t.rateio&&!t.rateio.length)delete t.rateio;
  if(!t.parcelas){if(antigo&&antigo.valor===t.valor&&pago===undefined)t.parcelas=antigo.parcelas;
   else if(antigo&&this.pago(antigo)&&pago===undefined){if(antigo.parcelas.length===1&&this.aberto(antigo)===0)t.parcelas=[{...antigo.parcelas[0],valor:t.valor,pags:antigo.parcelas[0].pags.length===1?[{...antigo.parcelas[0].pags[0],valor:t.valor}]:antigo.parcelas[0].pags}];else t.parcelas=antigo.parcelas}
   else{t.parcelas=this.parcelar(t.valor,Math.max(1,nParcelas||1),vencimento||t.data);if(pago!==false&&!(nParcelas>1))t.parcelas[0].pags=[{id:novoId(),data:t.data,valor:t.valor,conta:conta||'',forma:forma||'',fit:fit||'',conciliado:!!fit}]}}
  const e=this.valida(t);if(e.length){UI.aviso(e[0],'erro');return null}return DB.salva('financial_transactions',t,op)},
 // Registra pagamento/recebimento numa parcela. juros (centavos) vira um lançamento próprio de Juros, porque é outro custo.
 async pagar(txId,parcelaId,{valor,data,conta='',forma='',fit='',doc='',juros=0}={}){const t=this.pega(txId);if(!t)return null;const p=t.parcelas.find(p=>p.id===parcelaId)||t.parcelas.find(p=>this.pagoP(p)<p.valor);if(!p)return null;const ab=p.valor-this.pagoP(p);valor=Math.round(valor??ab);
  if((data||hoje())>hoje()){UI.aviso('A data do pagamento não pode ser no futuro. Se ainda não foi pago, deixe a conta em aberto.','erro');return null}if(valor<=0||valor>ab){UI.aviso('O pagamento precisa ficar entre R$ 0,01 e '+R(ab)+', que é o que falta nesta parcela.','erro');return null}
  const r=await DB.salva('financial_transactions',{...t,parcelas:t.parcelas.map(q=>q.id===p.id?{...q,pags:[...(q.pags||[]),{id:novoId(),data:data||hoje(),valor,conta,forma,fit,doc,conciliado:!!fit}]}:q)},{motivo:'Pagamento de '+R(valor)});
  if(r&&juros>0)await this.lancar({tipo:'despesa',valor:juros,data:data||hoje(),desc:'Juros de '+t.desc,cat:'administrativo-juros',conta,forma,ligado:t.id});return r},
 async estornarPag(txId,pagId){const t=this.pega(txId);return t&&DB.salva('financial_transactions',{...t,parcelas:t.parcelas.map(q=>({...q,pags:(q.pags||[]).filter(g=>g.id!==pagId)}))},{motivo:'Pagamento desfeito'})},
 // Apaga o lançamento e desfaz a entrada de estoque ligada a ele.
 async excluir(id,motivo){for(const m of DB.lista('inventory_movements').filter(m=>m.tx===id))await DB.apaga('inventory_movements',m.id,{motivo:'Lançamento apagado'});return DB.apaga('financial_transactions',id,{motivo})},
 // Possíveis repetidos: mesmo valor e mesma direção em até 5 dias. -> [{tx,motivo}]
 parecidos({valor,data,tipo,fit,id}){const s=tipo==='receita'||tipo==='entrada'?1:-1;const out=[];for(const t of this.todos()){if(t.id===id||t.tipo==='transferencia')continue;if(this.sinal(t)!==s)continue;
   const g=(t.parcelas||[]).flatMap(p=>(p.pags||[]).map(x=>({...x,p})));if(fit&&g.some(x=>x.fit===fit)){out.push({tx:t,certo:true,motivo:'Mesmo código do banco: este movimento já foi importado.'});continue}
   const gp=g.find(x=>x.valor===valor&&Math.abs(diasEntre(x.data,data))<=5&&!(fit&&x.fit));if(gp){out.push({tx:t,p:gp.p,pag:gp,motivo:'Já existe um pagamento de '+R(valor)+' em '+D(gp.data)+'.'});continue}
   const pp=(t.parcelas||[]).find(p=>p.valor-this.pagoP(p)===valor&&Math.abs(diasEntre(p.venc||t.data,data))<=20);if(pp)out.push({tx:t,p:pp,aberto:true,motivo:'Há uma conta em aberto de '+R(valor)+' com vencimento em '+D(pp.venc||t.data)+'.'})}
  return out.sort((a,b)=>(b.certo?1:0)-(a.certo?1:0))}
};

/* ================= ESTOQUE =================
 inventory_items {id,nome,cat,un,min,local}  |  inventory_movements {id,item,tipo:'entrada'|'saida'|'ajuste'|'perda'|'devolucao',qtd,data,custoUn(centavos),tx,safra,talhao,maquina,lote,op,obs}
 'ajuste' usa qtd com sinal (inventário). Movimento de estoque nunca cria despesa. */
const Est={
 ENTRA:{entrada:1,devolucao:1,saida:-1,perda:-1,ajuste:1},
 movs(item){return DB.lista('inventory_movements').filter(m=>m.item===item).sort((a,b)=>a.data.localeCompare(b.data)||(a.criadoEm||'').localeCompare(b.criadoEm||''))},
 posicao(item){let q=0,c=0;for(const m of this.movs(item)){const s=this.ENTRA[m.tipo]*m.qtd;if(m.tipo==='entrada'){if(m.custoUn>0){const base=Math.max(q,0);c=(base*c+m.qtd*m.custoUn)/(base+m.qtd)}}q+=s}return{saldo:Math.round(q*1e4)/1e4,custoMedio:c,valor:Math.round(Math.max(q,0)*c)}},
 baixo(){return DB.lista('inventory_items').map(i=>({item:i,...this.posicao(i.id)})).filter(x=>x.item.min>0&&x.saldo<=x.item.min)},
 async mover(m){if(!m.item||!(m.tipo==='ajuste'?m.qtd:m.qtd>0)){UI.aviso('Informe o item e a quantidade.','erro');return null}
  if((m.tipo==='saida'||m.tipo==='perda')&&m.custoUn===undefined)m.custoUn=this.posicao(m.item).custoMedio;return DB.salva('inventory_movements',{data:hoje(),...m})}
};
