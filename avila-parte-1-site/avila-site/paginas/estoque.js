// ESTOQUE: lista de itens, ficha do item e os diálogos de entrada e saída. Movimento de estoque nunca cria despesa.
{
const TIPOS={sementes:'Sementes',fertilizantes:'Fertilizantes',defensivos:'Defensivos',combustiveis:'Combustíveis',pecas:'Peças',filtros:'Filtros',oleos:'Óleos e lubrificantes',outros:'Outros insumos'};
const UNID=['kg','g','t','L','mL','saca','un','galão','balde','tambor','caixa','dose','m'];
const REGRA='Compra, pagamento e consumo são coisas diferentes: a despesa é contada uma vez só.';
const EPS=1e-4,arr=n=>Math.round(n*1e4)/1e4;
const tipoDe=id=>{const c=Cad.cat(id),g=c.grupo;if(/sementes-de-pasto/.test(c.id)||g==='Plantio')return'sementes';if(/adubo-de-pasto/.test(c.id)||g==='Solo e adubação')return'fertilizantes';if(g==='Defensivos')return'defensivos';if(g==='Combustível')return'combustiveis';if(c.id==='maquinas-filtros')return'filtros';if(g==='Óleos e graxas')return'oleos';if(g==='Peças'||g==='Oficina e manutenção')return'pecas';return'outros'};
const qt=(n,un)=>N(n,3)+(un?' '+un:'');
const pegaItem=id=>DB.pega('inventory_items',id);
const situacao=(i,s)=>s<-EPS?['Negativo','ruim','negativo']:s<EPS?['Zerado','ruim','zerado']:i.min>0&&s<=i.min?['Baixo','ouro','baixo']:['Ok','bom','ok'];
const rotulo=m=>({entrada:m.tx?'Compra que chegou':'Entrada',saida:m.motivo==='fornecedor'?'Devolução ao fornecedor':'Consumo',perda:'Perda',devolucao:'Sobra que voltou ao estoque',ajuste:m.contagem?'Ajuste de inventário':'Ajuste de quantidade'}[m.tipo]||m.tipo);
const comSinal=m=>Est.ENTRA[m.tipo]*m.qtd;
const htmlQtd=m=>{const q=comSinal(m);return`<b class="${q<0?'neg':'pos'}">${q>0?'+ ':q<0?'- ':''}${esc(qt(Math.abs(q),pegaItem(m.item)?.un))}</b>`};
const detalhe=m=>{const t=m.tx&&Fin.pega(m.tx),v=Cad.vinculos(m).join(', ');return[t?`<a href="#lancamento-${esc(t.id)}">${esc(t.desc)}</a>`:'',m.op&&DB.pega('field_operations',m.op)?`<a href="#operacoes-${esc(m.op)}">Ver operação</a>`:'',esc(v),esc(m.obs)].filter(Boolean).join('<br>')};
const conv=(q,de,para)=>!q?null:!de||de===para?q:de==='t'&&para==='kg'?q*1000:de==='kg'&&para==='t'?q/1000:null;

/* Quanto de uma compra já entrou no estoque, em dinheiro. O que sobra é mercadoria que ainda não chegou. */
const compra=t=>{const ms=DB.lista('inventory_movements').filter(m=>m.tx===t.id&&m.tipo==='entrada'),sem=ms.some(m=>!(m.custoUn>0)),ent=soma(ms,m=>m.qtd*(m.custoUn||0)),falta=sem?0:Math.round(t.valor-ent);return{ms,falta:falta>t.valor*.005?falta:0}};
const faltaQtd=(t,item)=>{const c=compra(t),u=c.ms.filter(m=>m.item===item.id).at(-1);if(!c.falta)return 0;return u?arr(c.falta/u.custoUn):c.ms.length?null:conv(t.qtd,t.un,item.un)};
const consumos=id=>Est.movs(id).filter(m=>(m.tipo==='saida'&&m.motivo!=='fornecedor')||m.tipo==='devolucao');
const liq=m=>m.tipo==='devolucao'?-m.qtd:m.qtd;

/* ---------- cadastro ---------- */
function formItem(i={}){
 const novo=!i.id,un=[...new Set([...UNID,i.un].filter(Boolean))];
 UI.form({titulo:novo?'Novo item do estoque':'Editar item',campos:[
  {id:'nome',rot:'Nome do item',obrig:1,largo:1,val:i.nome,ph:'Ex.: Óleo 15W40'},
  {id:'cat',rot:'Categoria',tipo:'cat',cat:'despesa',val:i.cat,obrig:1},
  {id:'un',rot:'Unidade',tipo:'select',ops:un.map(u=>[u,u]),vazio:'Escolha',val:i.un,obrig:1,dica:!novo&&Est.movs(i.id).length?'Trocar a unidade não converte as quantidades já anotadas.':''},
  {id:'min',rot:'Avisar quando chegar em',tipo:'numero',val:i.min??'',dica:'Quantidade mínima, opcional.'},
  ...(novo?[{id:'saldo',rot:'Quanto tem hoje',tipo:'numero',dica:'Opcional. Não vira despesa.'}]:[]),
  {id:'local',rot:'Onde fica guardado',val:i.local,largo:!novo},{id:'obs',rot:'Observação',tipo:'area',val:i.obs,largo:1}],
  aoAbrir(f){if(novo)f.elements.nome.onchange=()=>{if(!f.elements.cat.value)f.elements.cat.value=achaCat(f.elements.nome.value,false)?.cat.id||''}},
  excluir:!novo&&!Est.movs(i.id).length&&!Fin.todos().some(t=>t.item===i.id)?async()=>{if(!await UI.confirma('Apagar '+i.nome+'?','O item não tem movimentações e sai da lista de vez.','Apagar'))return false;if(!await DB.apaga('inventory_items',i.id))return false;App.ir('estoque')}:null,rotExcluir:'Apagar',
  async salvar(v){const{saldo,...d}=v;if(v.min<0||saldo<0){UI.aviso('A quantidade não pode ser negativa.','erro');return false}
   if(DB.lista('inventory_items').some(x=>x.id!==i.id&&slugId(x.nome)===slugId(v.nome))){UI.aviso('Já existe um item com esse nome no estoque.','erro');return false}
   const r=await DB.salva('inventory_items',{...(novo?{}:{id:i.id}),...d});if(!r)return false;
   if(saldo>0&&!await Est.mover({item:r.id,tipo:'ajuste',qtd:saldo,obs:'Quantidade ao cadastrar'})){UI.aviso('O item foi salvo, mas a quantidade não. Use Entrada, Só ajustar a quantidade.','erro');return}
   UI.aviso('Item salvo.')}})}

/* ---------- entrada ---------- */
function entrada(id){const i=pegaItem(id);if(!i)return;
 const op=(k,ic,t,x)=>`<button type="button" class="card" style="text-align:left;justify-content:stretch;width:100%" data-e="${k}">${ico(ic)}<b>${t}</b><span class="mut">${x}</span></button>`;
 UI.dialogo(`<h2>Entrada de ${esc(i.nome)}</h2><p class="mut" style="margin:6px 0 16px">${REGRA}</p><div style="display:grid;gap:10px">
 ${op('nova','add','Comprei agora','Anota a despesa, à vista ou a prazo, e já coloca a mercadoria no estoque.')}
 ${op('chegou','estoque','Chegou mercadoria de uma compra já lançada','A despesa já está no financeiro. Aqui só entra a quantidade, toda ou uma parte.')}
 ${op('ajuste','editar','Só ajustar a quantidade','Corrige o saldo para o que tem de verdade no galpão. Não mexe em dinheiro.')}</div><div class="ac fim"><button data-c>Cancelar</button></div>`,
 d=>$$('[data-e]',d).forEach(b=>b.onclick=()=>({nova:comprei,chegou,ajuste}[b.dataset.e])(i)))}

const campoLote=i=>({id:'obs',rot:tipoDe(i.cat)==='defensivos'?'Lote e validade':'Observação',largo:1,ph:tipoDe(i.cat)==='defensivos'?'Ex.: lote 123, vence em 10/2027':''});

function comprei(i){
 UI.form({titulo:'Comprei '+i.nome,sub:'Na próxima tela você confere a despesa antes de salvar.',rotSalvar:'Conferir despesa',campos:[
  {id:'total',rot:`Quantidade comprada (${esc(i.un)})`,tipo:'numero',obrig:1},{id:'valor',rot:'Valor total da compra',tipo:'dinheiro',obrig:1},
  {id:'qtd',rot:`Quanto já chegou (${esc(i.un)})`,tipo:'numero',dica:'Em branco: chegou tudo. Se nada chegou, escreva 0.'},{id:'data',rot:'Data da compra',tipo:'data',val:hoje(),obrig:1},
  {id:'pg',rot:'Pagamento',tipo:'select',ops:[['vista','À vista, já paguei'],['prazo','A prazo, pago depois']]},{id:'n',rot:'Número de parcelas',tipo:'numero',val:1},{id:'venc',rot:'Primeiro vencimento',tipo:'data',val:maisMeses(hoje(),1)},campoLote(i)],
  aoAbrir(f){const m=()=>['n','venc'].forEach(k=>f.elements[k].closest('label').hidden=f.elements.pg.value!=='prazo');f.elements.pg.onchange=m;m()},
  async salvar(v){const chegou=v.qtd??v.total,prazo=v.pg==='prazo';
   if(!(v.total>0)||!(v.valor>0)){UI.aviso('Informe a quantidade e o valor da compra.','erro');return false}
   if(chegou<0||chegou>v.total){UI.aviso('O que chegou não pode passar do que foi comprado.','erro');return false}
   if(prazo&&(!v.venc||!(v.n>=1)||!Number.isInteger(v.n))){UI.aviso('Informe o vencimento e o número de parcelas.','erro');return false}
   const dep=Cad.cat(i.cat).dep;let feito=false;
   Lanc.form({tipo:'despesa',valor:v.valor,data:v.data,desc:'Compra de '+i.nome,cat:i.cat,dep,...(v.qtd==null||v.qtd>=v.total?{item:i.id}:{}),qtd:v.total,un:i.un,safra:safraPadrao(i),...(prazo?{pago:false,vencimento:v.venc,nParcelas:v.n}:{pago:true})},{aoSalvar:async tx=>{
    if(!tx?.id||feito)return;feito=true;
    if(DB.lista('inventory_movements').some(m=>m.tx===tx.id&&m.item===i.id))return;
    const total=tx.qtd>0?tx.qtd:v.total,q=v.qtd==null?total:Math.min(v.qtd,total);
    if(!(q>0)){await DB.salva('financial_transactions',{...tx,item:i.id},{motivo:'Ligado ao item do estoque'});return UI.aviso('Compra salva. Quando a mercadoria chegar, use Entrada, Chegou mercadoria.')}
    if(!tx.item)await DB.salva('financial_transactions',{...tx,item:i.id},{motivo:'Ligado ao item do estoque'});
    const r=await Est.mover({item:i.id,tipo:'entrada',qtd:q,data:tx.data,custoUn:arr(tx.valor/total),tx:tx.id,obs:v.obs});
    UI.aviso(r?`Compra salva e ${qt(q,i.un)} no estoque.`:'A compra foi salva, mas a entrada no estoque não. Use Entrada, Chegou mercadoria de uma compra já lançada.',r?'':'erro')}});
   return false}})} // false: o formulário da despesa já ocupou o mesmo diálogo
// Safra só vem preenchida para item de lavoura e se a pessoa deixou isso ligado nas configurações.
const safraPadrao=i=>{const d=Cad.cat(i.cat).dep;return DB.conf().autoSafra?.[d]?Cad.safraAtiva()?.id||'':''};

function comprasAbertas(i){const t0=tipoDe(i.cat);
 return Fin.todos().filter(t=>t.tipo==='despesa').map(t=>{const c=Cad.cat(t.cat),tp=tipoDe(t.cat);return{t,c,peso:t.item===i.id?3:t.cat===i.cat?2:tp===t0&&t0!=='outros'?1:0,serve:t.item===i.id||t.cat===i.cat||!t.cat||tp!=='outros'||t.rateio?.length||GRUPOS_ESTOQUE.includes(c.grupo)||c.grupo==='Galpão e ferramentas'||/-outros$/.test(c.id)}})
 .filter(x=>x.serve&&x.c.dep!=='patrimonio').map(x=>({...x,...compra(x.t)})).filter(x=>x.falta>0).sort((a,b)=>b.peso-a.peso||b.t.data.localeCompare(a.t.data))}
function chegou(i,txId){const l=comprasAbertas(i);
 if(!l.length)return UI.dialogo(`<h2>Chegou mercadoria</h2><p style="margin-top:12px">Não há compra lançada esperando entrada no estoque. Se a compra ainda não está no financeiro, use "Comprei agora".</p><div class="ac fim"><button data-c>Fechar</button><button class="go" data-n>Comprei agora</button></div>`,d=>$('[data-n]',d).onclick=()=>comprei(i));
 const ini=l.find(x=>x.t.id===txId)||(l[0].peso>1?l[0]:null);
 UI.form({titulo:'Chegou '+i.nome,sub:'Só a quantidade entra no estoque. Nenhuma despesa nova é criada.',rotSalvar:'Dar entrada',campos:[
  {id:'tx',rot:'De qual compra',tipo:'select',largo:1,obrig:1,vazio:'Escolha a compra',val:ini?.t.id,ops:l.map(x=>[x.t.id,`${D(x.t.data)}, ${x.t.desc.slice(0,60)}, ${R(x.t.valor)}${x.ms.length?' (falta '+R(x.falta)+')':''}`])},
  {id:'valor',rot:'Valor deste item',tipo:'dinheiro',obrig:1,dica:'Se a compra tem outros produtos, deixe só a parte deste.'},{id:'total',rot:`Quantidade comprada por esse valor (${esc(i.un)})`,tipo:'numero',obrig:1},
  {id:'qtd',rot:`Quanto chegou agora (${esc(i.un)})`,tipo:'numero',dica:'Em branco: chegou tudo.'},{id:'data',rot:'Data que chegou',tipo:'data',val:hoje(),obrig:1},campoLote(i)],
  aoAbrir(f){const e=f.elements,m=()=>{const x=l.find(x=>x.t.id===e.tx.value);e.valor.value=x?(x.falta/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):'';const q=x&&faltaQtd(x.t,i);e.total.value=q?String(q).replace('.',','):''};e.tx.onchange=m;m()},
  async salvar(v){const x=l.find(x=>x.t.id===v.tx),q=v.qtd??v.total,agora=x&&compra(Fin.pega(x.t.id)||x.t).falta;
   if(!x||!(v.total>0)||!(q>0)){UI.aviso('Informe a quantidade.','erro');return false}
   if(q>v.total){UI.aviso('O que chegou não pode passar do que foi comprado.','erro');return false}
   if(!(v.valor>0)||v.valor>agora){UI.aviso('O valor deste item pode ir até '+R(agora)+', que é o que falta entrar desta compra.','erro');return false}
   const t=Fin.pega(x.t.id),liga=t.item!==i.id&&!compra(t).ms.length; // compra passa a ser "de estoque" para o método de custo por consumo
   const r=await Est.mover({item:i.id,tipo:'entrada',qtd:q,data:v.data,custoUn:arr(v.valor/v.total),tx:t.id,obs:v.obs,...(liga?{ligou:t.item||'-'}:{})});if(!r)return false;
   if(liga&&!await DB.salva('financial_transactions',{...t,item:i.id},{motivo:'Ligado ao estoque: '+i.nome})){UI.aviso('A quantidade entrou, mas a compra não ficou marcada como estoque. Desfaça a entrada e tente de novo.','erro');return}
   UI.aviso(qt(q,i.un)+' no estoque. A despesa continua a mesma.')}})}

function ajuste(i){const s=Est.posicao(i.id).saldo;
 UI.form({titulo:'Ajustar '+i.nome,sub:`O sistema mostra ${esc(qt(s,i.un))}. Nada muda no financeiro.`,campos:[{id:'real',rot:`Quanto tem de verdade (${esc(i.un)})`,tipo:'numero'},{id:'custo',rot:`Quanto custou cada ${esc(i.un)}`,tipo:'dinheiro',dica:'Opcional. Só vale quando a quantidade aumenta.'},{id:'obs',rot:'Motivo',largo:1,ph:'Ex.: já tinha no galpão'}],
  async salvar(v){if(v.real==null||v.real<0){UI.aviso('Informe quanto tem de verdade.','erro');return false}const d=arr(v.real-Est.posicao(i.id).saldo);if(!d){UI.aviso('O saldo já é esse. Nada mudou.');return}
   const r=await Est.mover(d>0&&v.custo>0?{item:i.id,tipo:'entrada',qtd:d,custoUn:v.custo,obs:v.obs||'Ajuste de quantidade'}:{item:i.id,tipo:'ajuste',qtd:d,obs:v.obs});if(!r)return false;UI.aviso('Saldo ajustado para '+qt(v.real,i.un)+'.')}})}

/* ---------- saída ---------- */
function saida(id){const i=pegaItem(id);if(!i)return;const s=Est.posicao(id).saldo,VI=['safra','talhao','maquina','lote'];
 UI.form({titulo:'Saída de '+i.nome,sub:`Tem ${esc(qt(s,i.un))} no estoque. A saída não cria despesa, porque a compra já foi contada.`,rotSalvar:'Registrar saída',campos:[
  {id:'mot',rot:'O que aconteceu',tipo:'select',ops:[['saida','Usei (consumo)'],['perda','Perdi, venceu ou estragou'],['fornecedor','Devolvi ao fornecedor'],['devolucao','Sobrou do uso e voltou ao estoque']]},
  {id:'qtd',rot:`Quantidade (${esc(i.un)})`,tipo:'numero',obrig:1},{id:'data',rot:'Data',tipo:'data',val:hoje(),obrig:1},{id:'safra',rot:'Safra',tipo:'safra',val:safraPadrao(i)},
  {id:'talhao',rot:'Talhão',tipo:'talhao'},{id:'maquina',rot:'Máquina',tipo:'maquina'},{id:'lote',rot:'Lote de animais',tipo:'lote'},{id:'obs',rot:'Observação'}],
  extra:'<p class="mut" data-dep style="margin-top:14px" aria-live="polite"></p>',
  aoAbrir(f,d){const e=f.elements,m=()=>{const q=nume(e.qtd.value)||0,volta=e.mot.value==='devolucao',r=arr(s+(volta?q:-q)),p=$('[data-dep]',d);VI.forEach(k=>e[k].closest('label').hidden=e.mot.value==='fornecedor');
    p.className=r<0?'ruim':'mut';p.textContent=!q?'':r<0?`Passa do saldo: ficaria ${qt(r,i.un)}.`:`Depois desta saída: ${qt(r,i.un)}.`.replace('desta saída',volta?'desta volta':'desta saída')+(e.mot.value==='fornecedor'?' Se o fornecedor devolveu dinheiro, corrija também o lançamento da compra.':'')};f.oninput=m;e.mot.onchange=m;m()},
  async salvar(v){const at=Est.posicao(id).saldo,forn=v.mot==='fornecedor';if(!(v.qtd>0)){UI.aviso('A quantidade precisa ser maior que zero.','erro');return false}
   if(v.mot!=='devolucao'&&v.qtd>at+EPS&&!await UI.confirma('Passa do saldo',`Só tem ${qt(at,i.un)} e a saída é de ${qt(v.qtd,i.un)}. O estoque vai ficar negativo até você anotar a entrada que falta. Registrar mesmo assim?`,'Registrar assim'))return false;
   const m={item:id,tipo:forn?'saida':v.mot,qtd:v.qtd,data:v.data,obs:v.obs,...(forn?{motivo:'fornecedor'}:{})};if(!forn)for(const k of VI)if(v[k])m[k]=v[k];
   if(!await Est.mover(m))return false;UI.aviso('Registrado. Saldo: '+qt(Est.posicao(id).saldo,i.un)+'.')}})}

/* ---------- desfazer ---------- */
async function desfaz(id){const m=DB.pega('inventory_movements',id);if(!m)return;const i=pegaItem(m.item),r=arr(Est.posicao(m.item).saldo-comSinal(m));
 if(!await UI.confirma('Desfazer esta movimentação?',`${rotulo(m)} de ${qt(Math.abs(m.qtd),i?.un)}${i?' de '+i.nome:''} em ${D(m.data)}. O saldo volta para ${qt(r,i?.un)}.${m.tx?' A despesa da compra continua no financeiro.':''}${m.op?' A operação da lavoura continua anotada.':''}`,'Desfazer'))return;
 if(!await DB.apaga('inventory_movements',id,{motivo:'Movimentação desfeita'}))return;
 const t=m.ligou&&Fin.pega(m.tx);if(t&&t.item===m.item&&!compra(t).ms.length&&!await DB.salva('financial_transactions',{...t,item:m.ligou==='-'?undefined:m.ligou},{motivo:'Entrada no estoque desfeita'}))return;
 UI.aviso('Movimentação desfeita.')}
const liga=el=>{$$('[data-ent]',el).forEach(b=>b.onclick=()=>entrada(b.dataset.ent));$$('[data-sai]',el).forEach(b=>b.onclick=()=>saida(b.dataset.sai));$$('[data-desf]',el).forEach(b=>b.onclick=()=>desfaz(b.dataset.desf))};

/* ---------- lista ---------- */
let busca='',fTipo='',fSit='',arq=false;
function lista(el){
 const todos=DB.lista('inventory_items'),ativos=todos.filter(i=>!i.arquivado),nArq=todos.length-ativos.length;if(!nArq)arq=false;
 const L=(arq?todos.filter(i=>i.arquivado):ativos).map(i=>{const p=Est.posicao(i.id);return{i,...p,sit:situacao(i,p.saldo),tipo:tipoDe(i.cat)}}).sort((a,b)=>a.i.nome.localeCompare(b.i.nome,'pt-BR'));
 const cab=UI.cab('Estoque',REGRA,`<button class="go" data-novo>${ico('add')}Novo item</button>${ativos.length?'<a class="bt" href="#inventario">Fazer contagem</a>':''}`);
 if(!todos.length){el.innerHTML=cab+UI.vazio('Nenhum item no estoque ainda. Cadastre o que você guarda, como adubo, diesel, filtros e defensivos. Depois anote o que entra e o que sai.','<button class="go" data-novo>Cadastrar o primeiro item</button>');$$('[data-novo]',el).forEach(b=>b.onclick=()=>formItem());return}
 const baixo=L.filter(x=>x.sit[2]==='baixo').length,zero=L.filter(x=>x.sit[2]==='zerado').length,neg=L.filter(x=>x.sit[2]==='negativo').length,semC=L.filter(x=>x.saldo>0&&!x.custoMedio).length;
 el.innerHTML=cab+(arq?'':UI.kpis([{rot:'Itens',val:N(L.length)},{rot:'Estoque baixo',val:N(baixo),tom:baixo?'ouro':'',sub:'No mínimo ou abaixo dele'},{rot:'Zerados',val:N(zero),tom:zero?'ruim':'',sub:neg?`<span class="ruim">${N(neg)} com saldo negativo</span>`:''},{rot:'Valor parado',val:Rk(soma(L,x=>x.valor)),sub:'Saldo pelo custo médio das compras'+(semC?`. ${N(semC)} sem custo informado`:'')}]))
 +`<div class="filtro"><input type="search" id="es-b" placeholder="Buscar item" aria-label="Buscar item" value="${esc(busca)}"><select id="es-t" aria-label="Tipo">${UI.ops(Object.entries(TIPOS),fTipo,'Todos os tipos')}</select><select id="es-s" aria-label="Situação">${UI.ops([['baixo','Baixo'],['zerado','Zerado'],['negativo','Negativo'],['ok','Ok']],fSit,'Todas as situações')}</select></div><div id="es-l"></div>`
 +(nArq?`<button class="lk" id="es-a">${arq?'Voltar para os itens em uso':`Ver ${nArq} arquivado${nArq>1?'s':''}`}</button>`:'');
 const pinta=()=>{const b=slugId(busca),v=L.filter(x=>(!b||slugId(x.i.nome+' '+(x.i.local||'')+' '+Cad.cat(x.i.cat).nome).includes(b))&&(!fTipo||x.tipo===fTipo)&&(!fSit||x.sit[2]===fSit)),al=$('#es-l',el);
  al.innerHTML=Object.entries(TIPOS).map(([k,n])=>{const g=v.filter(x=>x.tipo===k);return g.length?`<section><h2>${n}</h2>${UI.tabela([
   {t:'Item',p:1,c:x=>`<a href="#estoque-${esc(x.i.id)}">${esc(x.i.nome)}</a>${x.i.local?`<small>${esc(x.i.local)}</small>`:''}`},{t:'Saldo',n:1,c:x=>`<b class="${x.saldo<0?'neg':''}">${esc(qt(x.saldo,x.i.un))}</b>`},{t:'Mínimo',n:1,c:x=>x.i.min>0?esc(qt(x.i.min,x.i.un)):''},{t:'Situação',c:x=>UI.etq(x.sit[0],x.sit[1])},
   {t:'Custo médio',n:1,c:x=>x.custoMedio?R(x.custoMedio):''},{t:'Valor parado',n:1,c:x=>x.custoMedio?R(x.valor):''},{t:'Anotar',c:x=>arq?'':`<div class="acoes"><button data-ent="${esc(x.i.id)}">Entrada</button><button data-sai="${esc(x.i.id)}">Saída</button></div>`}],g,{ir:x=>'estoque-'+x.i.id,id:'es-'+k})}</section>`:''}).join('')||UI.vazio('Nenhum item com esse filtro.');liga(al)};
 pinta();$('[data-novo]',el).onclick=()=>formItem();$('#es-b',el).oninput=e=>{busca=e.target.value;pinta()};$('#es-t',el).onchange=e=>{fTipo=e.target.value;pinta()};$('#es-s',el).onchange=e=>{fSit=e.target.value;pinta()};if(nArq)$('#es-a',el).onclick=()=>{arq=!arq;App.pinta()}}

/* ---------- ficha ---------- */
function grafico(hist,un,min){const dias=new Map;for(const h of hist)dias.set(h.m.data,h.saldo);const h=hoje(),p=[...dias];if(p.at(-1)[0]<h)p.push([h,p.at(-1)[1]]);if(p.length<2)return'<p class="mut">O gráfico aparece quando houver movimentação em mais de um dia.</p>';
 const a=p[0][0],T=Math.max(1,diasEntre(a,p.at(-1)[0])),vs=p.map(x=>x[1]),mx=Math.max(...vs,min||0,0)*1.08||1,mn=Math.min(0,...vs),X=d=>(diasEntre(a,d)/T*1000).toFixed(1),Y=v=>((mx-v)/(mx-mn)*200).toFixed(1);
 const l=p.map(([d,v],k)=>(k?`H${X(d)}V`:`M${X(d)} `)+Y(v)).join('');
 return`<div class="saldo"><div class="esc"><span>${esc(qt(Math.max(...vs),un))} no pico</span>${min>0?`<span class="min">Mínimo ${esc(qt(min,un))}</span>`:''}</div><svg viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label="Saldo de ${D(a)} a ${D(p.at(-1)[0])}, hoje ${esc(qt(vs.at(-1),un))}"><path class="ar" d="${l}V${Y(0)}H0Z"/><path class="ze" d="M0 ${Y(0)}H1000"/>${min>0?`<path class="mi" d="M0 ${Y(min)}H1000"/>`:''}<path class="li" d="${l}"/>${p.map(([d,v])=>`<path class="pt" d="M${X(d)} ${Y(v)}h.01"><title>${D(d)}: ${esc(qt(v,un))}</title></path>`).join('')}</svg><div class="esc"><span>${D(a)}</span><span>${D(p.at(-1)[0])}</span></div></div>`}

function ficha(el,id){const i=pegaItem(id);if(!i){el.innerHTML=UI.cab('Item não encontrado')+UI.vazio('Este item não está mais no estoque.','<a class="bt" href="#estoque">Voltar para o estoque</a>');return}
 const p=Est.posicao(id),sit=situacao(i,p.saldo),ms=Est.movs(id);let s=0;const hist=ms.map(m=>({m,id:m.id,saldo:s=arr(s+comSinal(m))}));
 const cs=consumos(id),usado=soma(cs,liq),pri=cs[0]?.data,dias=pri?diasEntre(pri,hoje()):0,mes=usado>0&&dias>=30?usado/(dias/30.44):0;
 const media=mes?{rot:'Consumo por mês',val:esc(qt(arr(mes),i.un)),sub:`Estimativa: ${esc(qt(usado,i.un))} usados desde ${D(pri)}, divididos pelos meses`+(p.saldo>0?`. Nesse ritmo dura uns ${N(p.saldo/mes*30.44,0)} dias`:'')}:{rot:'Consumo por mês',val:'Sem média',sub:cs.length?'Precisa de 30 dias desde o primeiro uso':'Nenhum consumo anotado'};
 const txs=Fin.todos().filter(t=>t.tipo==='despesa'&&(t.item===id||ms.some(m=>m.tx===t.id))).sort((a,b)=>b.data.localeCompare(a.data));
 const por=(k,nome,pre)=>{const g=agrupa(cs,m=>m[k]||'',liq).filter(x=>x[1]>EPS);return g.some(x=>x[0])?`<div><h3>${nome}</h3>${UI.barras(g.map(([q,v])=>[q?(k==='safra'?Cad.safra(q)?.nome:Cad.nome({maquina:'machines',talhao:'fields',lote:'livestock_lots'}[k],q))||'Removido':'Sem informar',v,q?pre+q:'']),{fmt:v=>esc(qt(v,i.un))})}</div>`:''};
 const cons=[por('safra','Por safra','lavouras-'),por('maquina','Por máquina','maquinas-'),por('talhao','Por talhão','talhoes-'),por('lote','Por lote de animais','pecuaria-')].filter(Boolean);
 const lotes=tipoDe(i.cat)==='defensivos'?ms.filter(m=>m.tipo==='entrada'&&m.obs).reverse():[];
 el.innerHTML=`<a href="#estoque">Voltar para o estoque</a>`+UI.cab(esc(i.nome),[`<a href="#categorias-${esc(i.cat)}">${esc(Cad.cat(i.cat).nome)}</a>`,i.local&&'guardado em '+esc(i.local),i.arquivado&&'arquivado'].filter(Boolean).join(', '),`${i.arquivado?'':`<button class="go" data-ent="${esc(id)}">Entrada</button><button data-sai="${esc(id)}">Saída</button>`}<button id="ed">Editar</button>${ms.length||txs.length||i.arquivado?`<button id="ar">${i.arquivado?'Voltar a usar':'Arquivar'}</button>`:''}`)
 +UI.kpis([{rot:'Saldo',val:esc(qt(p.saldo,i.un)),tom:sit[1]==='bom'?'':sit[1],sub:sit[0]+(i.min>0?`, mínimo ${esc(qt(i.min,i.un))}`:'')},{rot:'Custo médio',val:p.custoMedio?R(p.custoMedio):'Sem custo',sub:p.custoMedio?'Por '+esc(i.un)+', média das compras':'Aparece com uma compra ligada'},{rot:'Valor parado',val:p.custoMedio?Rk(p.valor):'Sem custo',sub:'Já contado na compra, não é gasto novo'},media])
 +(i.obs?`<p>${esc(i.obs)}</p>`:'')
 +(ms.length?`<section class="cx"><h2>Saldo no tempo</h2>${grafico(hist,i.un,i.min)}</section>`:'')
 +(lotes.length?`<section class="cx"><h2>Lotes e validades</h2>${lotes.map(m=>`<div class="ln"><span>${esc(m.obs)}</span><small>${esc(qt(m.qtd,i.un))} em ${D(m.data)}</small></div>`).join('')}</section>`:'')
 +(cons.length?`<section class="cx"><h2>Onde foi usado</h2><div class="duo">${cons.join('')}</div></section>`:'')
 +`<section><h2>Compras ligadas</h2><p class="mut">${REGRA}</p>${UI.tabela([{t:'Data',c:t=>D(t.data)},{t:'Compra',p:1,c:t=>`<a href="#lancamento-${esc(t.id)}">${esc(t.desc)}</a>`},{t:'Entrou no estoque',n:1,c:t=>{const e=soma(ms.filter(m=>m.tx===t.id&&m.tipo==='entrada'),m=>m.qtd);return e?esc(qt(e,i.un)):'Nada ainda'}},
   {t:'Falta chegar',c:t=>{const c=compra(t);if(!c.falta||(t.item!==id&&c.ms.some(m=>m.item!==id)))return'';const q=faltaQtd(t,i);return`${q?esc(qt(q,i.un))+' ':''}<button data-che="${esc(t.id)}">Chegou</button>`}},{t:'Pagamento',c:t=>UI.status(Fin.status(t))},{t:'Valor',n:1,c:t=>`<b>${R(t.valor)}</b>`}],txs,{ir:t=>'lancamento-'+t.id,id:'es-c',lim:20,vazio:'Nenhuma compra ligada. Use Entrada para ligar uma compra a este item.'})}</section>
 <section><h2>Histórico</h2>${UI.tabela([{t:'Data',c:h=>D(h.m.data)},{t:'O que foi',p:1,c:h=>`${esc(rotulo(h.m))}<small>${detalhe(h.m)}</small>`},{t:'Quantidade',n:1,c:h=>htmlQtd(h.m)},{t:'Saldo depois',n:1,c:h=>esc(qt(h.saldo,i.un))},{t:'Corrigir',c:h=>`<button class="lk" data-desf="${esc(h.id)}">Desfazer</button>`}],[...hist].reverse(),{id:'es-h',lim:30,vazio:'Nenhuma entrada ou saída ainda.'})}</section>`;
 liga(el);$$('[data-che]',el).forEach(b=>b.onclick=()=>chegou(i,b.dataset.che));$('#ed',el).onclick=()=>formItem(i);
 const ar=$('#ar',el);if(ar)ar.onclick=async()=>{if(!i.arquivado&&!await UI.confirma('Arquivar '+i.nome+'?',`O item sai das listas, mas o histórico fica guardado.${p.saldo?' Ainda tem '+qt(p.saldo,i.un)+' no saldo.':''} Dá para voltar a usar depois.`,'Arquivar'))return;if(await DB.salva('inventory_items',{...i,arquivado:!i.arquivado}))UI.aviso(i.arquivado?'Item de volta ao estoque.':'Item arquivado.')}}

Pag.reg('estoque',{titulo:'Estoque',menu:'estoque',render(el,arg){arg?ficha(el,arg):lista(el)},
 util:{qt,arr,rotulo,comSinal,htmlQtd,detalhe,liga,tipoDe,TIPOS,entrada,saida}}); // usado por movimentos.js e inventario.js
}
