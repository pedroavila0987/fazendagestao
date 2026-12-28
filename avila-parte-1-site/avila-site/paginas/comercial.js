// VENDA DA SOJA: contratos, entregas, recebimentos, vendas à vista e a conta do empate por safra.
// #comercial | #comercial-<safra> | #comercial-<contrato> | #comercial-simular
{
const CAT='receita-venda-de-soja',KG=60;
let saf='';                 // safra escolhida na página
const cen={};               // cenários digitados, por safra: {falta, c:[{preco,prod} x3]} (texto como a pessoa escreveu)
const sc=n=>N(n,1)+' sc';
const emSacas=(q,un)=>!q?0:/^(sacas?|sacos?|sc)$/i.test(un||'')?+q:/^(t|ton)$/i.test(un||'')?q*1000/KG:/^kg$/i.test(un||'')?q/KG:0;
const sit={aberto:['Aberto',''],entregue:['Entregue','bom'],cancelado:['Cancelado','ruim']};

/* ---- contas de cada contrato ---- */
// A ligação fica nos dois lados (contrato.tx e receita.contrato): se uma gravação falhar, a receita não vira venda à vista nem se repete.
const receitas=c=>Fin.todos().filter(t=>t.tipo==='receita'&&(t.contrato===c.id||(c.tx||[]).includes(t.id)));
const entregue=c=>soma(c.entregas||[],e=>e.sacas)||(c.situacao==='entregue'?c.sacas:0);
const sacasRec=c=>soma(receitas(c),t=>emSacas(t.qtd,t.un));
const compromisso=c=>c.situacao==='cancelado'?Math.max(entregue(c),sacasRec(c)):c.situacao==='entregue'?entregue(c):Math.max(c.sacas,entregue(c));
const recebido=c=>soma(receitas(c),t=>Fin.pago(t)),aReceber=c=>soma(receitas(c),t=>Fin.aberto(t));
const atrasado=c=>c.situacao==='aberto'&&c.entrega&&c.entrega<hoje();
const etqC=c=>atrasado(c)?UI.etq('Entrega atrasada','ruim'):UI.etq(...(sit[c.situacao]||sit.aberto));

/* ---- contas da safra ---- */
function conta(id){
 const s=Cad.safra(id),ops=DB.lista('field_operations').filter(o=>o.tipo==='colheita'&&o.situacao==='feita'&&o.safra===id);
 const contratos=DB.lista('sale_contracts').filter(c=>c.safra===id).sort((a,b)=>(a.entrega||'9').localeCompare(b.entrega||'9'));
 const ligadas=new Set(DB.lista('sale_contracts').flatMap(c=>receitas(c).map(t=>t.id)));
 const vista=Fin.filtra({tipo:'receita',safra:id,cat:CAT}).filter(p=>!ligadas.has(p.tx.id)).map(p=>({...p,sacas:emSacas(p.tx.qtd,p.tx.un)*p.valor/p.tx.valor}));
 const comQtd=vista.filter(v=>v.sacas),comPreco=contratos.filter(c=>c.precoSaca>0&&compromisso(c));
 const colhidas=+s?.producaoSacas||soma(ops,o=>o.sacas),contratadas=soma(contratos,compromisso),aVista=soma(comQtd,v=>v.sacas);
 const qP=soma(comPreco,compromisso)+aVista,vP=soma(comPreco,c=>compromisso(c)*c.precoSaca)+soma(comQtd,v=>v.valor);
 return{s,contratos,vista,colhidas,informada:!!+s?.producaoSacas,contratadas,entregues:soma(contratos,entregue),aVista,saldo:colhidas-contratadas-aVista,medio:qP?vP/qP:0,
  semQtd:vista.length-comQtd.length,semPreco:contratos.filter(c=>!c.precoSaca&&compromisso(c)).length,custo:Fin.custoSafra(id).total,area:+s?.areaPlantada||0}
}

/* ---- formulários ---- */
const formContrato=c=>UI.form({titulo:c?'Editar contrato':'Novo contrato',campos:[
  {id:'comprador',rot:'Comprador',obrig:1,val:c?.comprador,largo:1,ph:'Cooperativa, cerealista…'},
  {id:'sacas',rot:'Quantidade (sacas de 60 kg)',tipo:'numero',obrig:1,val:c?.sacas},{id:'precoSaca',rot:'Preço por saca',tipo:'dinheiro',val:c?.precoSaca,dica:'Deixe vazio se ainda não foi fixado.'},
  {id:'data',rot:'Data do contrato',tipo:'data',val:c?.data||hoje()},{id:'entrega',rot:'Entregar até',tipo:'data',val:c?.entrega},
  {id:'safra',rot:'Safra',tipo:'safra',val:c?c.safra:saf},{id:'situacao',rot:'Situação',tipo:'select',ops:Object.entries(sit).map(([k,v])=>[k,v[0]]),val:c?.situacao||'aberto'},
  {id:'obs',rot:'Observação',tipo:'area',val:c?.obs,largo:1}],
 async salvar(v){if(!(v.sacas>0)||v.precoSaca<0){UI.aviso('Confira a quantidade e o preço.','erro');return false}
  const r=await DB.salva('sale_contracts',{entregas:[],tx:[],...(c?DB.pega('sale_contracts',c.id):{}),...v});if(!r)return false;UI.aviso('Contrato salvo.');if(!c)App.ir('comercial-'+r.id)},
 excluir:c&&(async()=>{const n=receitas(c).length;
  if(!await UI.confirma('Excluir contrato?',`O contrato com ${c.comprador} e as entregas dele serão apagados.${n?' O dinheiro já lançado continua no Financeiro, como venda à vista.':''}`,'Excluir'))return false;
  if(!await DB.apaga('sale_contracts',c.id))return false;App.ir('comercial')})});

const formEntrega=c=>{const falta=Math.max(0,c.sacas-soma(c.entregas||[],e=>e.sacas));UI.form({titulo:'Registrar entrega',sub:`${esc(c.comprador)}. Faltam ${sc(falta)}.`,campos:[
  {id:'data',rot:'Data',tipo:'data',obrig:1,val:hoje()},{id:'sacas',rot:'Sacas entregues',tipo:'numero',obrig:1},{id:'ticket',rot:'Número do ticket ou romaneio',largo:1}],
 async salvar(v){if(!(v.sacas>0)){UI.aviso('Informe quantas sacas foram entregues.','erro');return false}
  const a=DB.pega('sale_contracts',c.id);if(!a)return false;const entregas=[...(a.entregas||[]),v],tot=soma(entregas,e=>e.sacas);
  if(tot>a.sacas&&!await UI.confirma('Passou do contrato',`Com esta carga são ${sc(tot)} entregues, e o contrato é de ${sc(a.sacas)}. Está certo?`,'Está certo',false))return false;
  if(!await DB.salva('sale_contracts',{...a,entregas,situacao:a.situacao==='aberto'&&tot>=a.sacas?'entregue':a.situacao},{motivo:'Entrega de '+sc(v.sacas)}))return false;UI.aviso('Entrega registrada.')}})};

async function tiraEntrega(c,i){const e=c.entregas[i];if(!await UI.confirma('Apagar entrega?',`${D(e.data)}, ${sc(e.sacas)}.`,'Apagar'))return;
 const a=DB.pega('sale_contracts',c.id),j=(a?.entregas||[]).findIndex(x=>JSON.stringify(x)===JSON.stringify(e));if(j<0)return;
 const entregas=a.entregas.filter((_,k)=>k!==j);await DB.salva('sale_contracts',{...a,entregas,situacao:a.situacao==='entregue'&&soma(entregas,x=>x.sacas)<a.sacas?'aberto':a.situacao},{motivo:'Entrega apagada'})}

// Liga uma receita que já existe ao contrato, sem criar outra.
async function liga(c,txId,mais={}){const t=Fin.pega(txId),a=DB.pega('sale_contracts',c.id);if(!t||!a)return false;
 const n={...t,contrato:a.id};if(!n.safra&&!n.rateio?.length&&a.safra)n.safra=a.safra;if(!n.qtd&&mais.qtd){n.qtd=mais.qtd;n.un='saca'}
 if(!await DB.salva('financial_transactions',n,{motivo:'Ligada ao contrato de '+a.comprador}))return false;
 return!!await DB.salva('sale_contracts',{...a,tx:[...new Set([...(a.tx||[]),txId])]})}
async function desliga(c,txId){const t=Fin.pega(txId);if(!t||!await UI.confirma('Desligar do contrato?','O recebimento continua no Financeiro e passa a contar como venda à vista.','Desligar',false))return;
 const a=DB.pega('sale_contracts',c.id);if(await DB.salva('sale_contracts',{...a,tx:(a.tx||[]).filter(x=>x!==txId)}))await DB.salva('financial_transactions',{...t,contrato:''},{motivo:'Desligada do contrato'})}

const repetido=(p,c)=>new Promise(ok=>{const d=$('#dlg2');let r='';d.innerHTML=`<h2>Será que já foi lançado?</h2><p>${esc(p.motivo)} Lançamento: <b>${esc(p.tx.desc)}</b>.</p><div class="ac fim"><button data-r="">Voltar</button><button data-r="outro">É outra venda</button><button class="go" data-r="mesmo">É a mesma</button></div>`;
 $$('[data-r]',d).forEach(b=>b.onclick=()=>{r=b.dataset.r;d.close()});d.onclose=()=>ok(r);d.showModal()});

// Recebimento de contrato (c) ou venda à vista (sem c). Cria UMA receita pelo Fin.lancar.
function formVenda(c){
 const jaSc=c?sacasRec(c):0,sug=c?Math.max(0,(entregue(c)>jaSc?entregue(c):c.sacas)-jaSc):null,val=c?.precoSaca&&sug?Math.round(sug*c.precoSaca):'';
 UI.form({titulo:c?'Registrar recebimento':'Venda à vista',sub:c?`${esc(c.comprador)}. Entra uma vez só no Financeiro, ligado a este contrato.`:'Entra uma vez só no Financeiro, como venda de soja.',campos:[
  ...(c?[]:[{id:'pessoa',rot:'Comprador',largo:1}]),
  {id:'data',rot:'Data',tipo:'data',obrig:1,val:hoje()},{id:'sacas',rot:'Sacas (60 kg)',tipo:'numero',obrig:!c,val:sug||''},
  {id:'preco',rot:'Preço por saca',tipo:'dinheiro',val:c?.precoSaca||''},{id:'valor',rot:'Valor total',tipo:'dinheiro',obrig:1,val,dica:'Se houve desconto, corrija para o valor recebido.'},
  ...(c?[]:[{id:'safra',rot:'Safra',tipo:'safra',val:saf}]),{id:'conta',rot:'Conta',tipo:'conta'},
  {id:'pago',rot:'O dinheiro já entrou',tipo:'check',val:true,largo:1},{id:'vencimento',rot:'Receber em',tipo:'data',val:c?.entrega>hoje()?c.entrega:hoje()}],
 aoAbrir(f){let mexeu=false;const e=f.elements,calc=()=>{const v=Math.round(nume(e.sacas.value)*nume(e.preco.value)*100);if(!mexeu&&v>0)e.valor.value=(v/100).toLocaleString('pt-BR',{minimumFractionDigits:2})};
  e.valor.oninput=()=>mexeu=!!e.valor.value.trim();e.sacas.oninput=e.preco.oninput=calc;const p=()=>{e.vencimento.closest('label').hidden=e.pago.checked;e.conta.closest('label').hidden=!e.pago.checked};e.pago.onchange=p;p()},
 async salvar(v){if(!(v.valor>0)||v.sacas<0){UI.aviso('Confira a quantidade e o valor.','erro');return false}
  if(c&&jaSc+(v.sacas||0)>Math.max(c.sacas,entregue(c))+.001&&!await UI.confirma('Passou do contrato',`Já foram lançadas ${sc(jaSc)} neste contrato de ${sc(c.sacas)}. Lançar mais ${sc(v.sacas)}?`,'Lançar mesmo assim',false))return false;
  const p=Fin.parecidos({valor:v.valor,data:v.data,tipo:'receita'}).find(x=>x.tx.tipo==='receita'&&(!x.tx.cat||x.tx.cat===CAT)&&!(c&&x.tx.contrato&&x.tx.contrato!==c.id));
  if(p){const r=await repetido(p,c);if(!r)return false;if(r==='mesmo'){if(!c||receitas(c).some(t=>t.id===p.tx.id)){UI.aviso('Certo, nada novo foi lançado.');return}if(!await liga(c,p.tx.id,{qtd:v.sacas}))return false;UI.aviso(Fin.aberto(p.tx)?'Ligado ao contrato. Falta registrar que o dinheiro entrou.':'Ligado ao contrato, sem lançar de novo.');return}}
  const pessoa=c?c.comprador:v.pessoa;
  const t=await Fin.lancar({tipo:'receita',valor:v.valor,data:v.data,desc:'Venda de soja'+(pessoa?', '+pessoa:''),cat:CAT,dep:'lavoura',cultura:'Soja',safra:c?c.safra||'':v.safra,pessoa,...(v.sacas?{qtd:v.sacas,un:'saca'}:{}),...(c?{contrato:c.id}:{}),pago:v.pago,...(v.pago?{conta:v.conta}:{vencimento:v.vencimento||v.data})});
  if(!t)return false;if(c){const a=DB.pega('sale_contracts',c.id);if(a)await DB.salva('sale_contracts',{...a,tx:[...new Set([...(a.tx||[]),t.id])]},{quieto:true})}
  UI.aviso(v.pago?'Recebimento registrado.':'Valor a receber registrado.')}})}

const formLigar=(c,l)=>UI.form({titulo:'Ligar receita já lançada',sub:'Use quando o dinheiro já está no Financeiro, por exemplo vindo do extrato.',rotSalvar:'Ligar',campos:[{id:'tx',rot:'Receita de soja',tipo:'select',obrig:1,largo:1,vazio:'Escolha',ops:l.map(t=>[t.id,`${D(t.data)}, ${R(t.valor)}, ${t.desc}`])}],
 async salvar(v){if(!await liga(c,v.tx))return false;UI.aviso('Receita ligada ao contrato.')}});

/* ---- telas ---- */
const abas=on=>`<nav class="abas" aria-label="Partes desta página"><a href="#comercial" ${on?'':'aria-current="page"'}>Vendas</a><a href="#comercial-simular" ${on?'aria-current="page"':''}>Preço de empate</a></nav>`;
const escolheSafra=()=>`<label class="saf">Safra <select data-saf>${UI.opsSafra(saf).replace(/^<option value="">.*?<\/option>/,'')}</select></label>`;
const linkSafra=(t,id=saf)=>`<a href="#lavouras-${esc(id)}">${t}</a>`;

function vendas(el){
 const k=conta(saf),soltos=DB.lista('sale_contracts').filter(c=>!c.safra),semSafra=Fin.filtra({tipo:'receita',cat:CAT}).filter(p=>!p.safra&&!p.tx.contrato).length;
 const tem=k.colhidas>0,porSaca=tem&&k.custo?k.custo/k.colhidas:0;
 const colC=[{t:'Comprador',p:1,c:c=>esc(c.comprador)},{t:'Sacas',n:1,c:c=>N(c.sacas,1)},{t:'Preço por saca',n:1,c:c=>c.precoSaca?R(c.precoSaca):'A fixar'},{t:'Entregar até',c:c=>D(c.entrega)||'Sem data'},{t:'Entregue',n:1,c:c=>sc(entregue(c))},{t:'Recebido',n:1,c:c=>R(recebido(c))},{t:'Situação',c:etqC}];
 el.innerHTML=UI.cab('Venda da soja','Do que foi colhido até o dinheiro na conta.',`<button class="go" data-a="contrato">Novo contrato</button><button data-a="vista">Venda à vista</button>`)
 +`<div class="barra">${abas(false)}${escolheSafra()}</div>`
 +UI.kpis([
  {rot:'Colhidas',val:tem?sc(k.colhidas):'Sem colheita',sub:tem?(k.informada?'informado na safra':'soma das colheitas'):'registre em Colheita',ir:'colheita'},
  {rot:'Em contratos',val:sc(k.contratadas),sub:sc(k.entregues)+' entregues'},
  {rot:'Vendidas à vista',val:sc(k.aVista),sub:k.semQtd?`${k.semQtd} sem a quantidade`:''},
  ...(tem?[{rot:k.saldo<0?'Falta colher':'Saldo para vender',val:sc(Math.abs(k.saldo)),sub:k.saldo<0?'para cobrir o que foi vendido':'colhidas menos vendidas',tom:k.saldo<0?'ruim':'ouro'}]:[]),
  {rot:'Preço médio de venda',val:k.medio?R(k.medio):'Sem venda',sub:k.medio?'por saca vendida':'com preço e quantidade',tom:k.medio?'bom':''}])
 +`<section class="cx cadeia"><h2>Do gasto à venda</h2>${k.custo?`<dl><div><dt>Custo da safra</dt><dd>${R(k.custo)}</dd></div>${porSaca?`<div><dt>Custo por saca</dt><dd>${R(porSaca)}</dd></div>`:''}${porSaca&&k.medio?`<div><dt>Preço médio de venda</dt><dd>${R(k.medio)}</dd></div><div><dt>${k.medio>=porSaca?'Sobra por saca vendida':'Falta por saca vendida'}</dt><dd class="${k.medio>=porSaca?'pos':'neg'}">${R(Math.abs(k.medio-porSaca))}</dd></div>`:''}</dl><p class="mut">${porSaca?`Custo por saca = ${R(k.custo)} ÷ ${sc(k.colhidas)} colhidas. Conta os gastos lançados até hoje, sem compra de terra, máquina e obra.`:`O custo por saca aparece quando houver sacas colhidas. Registre em <a href="#colheita">Colheita</a> ou informe na ${linkSafra('safra')}.`}</p>`:`<p class="mut">Nenhum gasto lançado nesta safra ainda. Lance os gastos para ver o custo por saca.</p>`}
  <p class="ac"><a href="#lavouras-${esc(saf)}">Ver a safra</a><a href="#mapa">Mapa do dinheiro</a></p></section>`
 +`<section><h2>Contratos</h2>${UI.tabela(colC,k.contratos,{id:'ct',ir:c=>'comercial-'+c.id,vazio:'Nenhum contrato nesta safra. Toque em Novo contrato para registrar o primeiro.'})}</section>`
 +(soltos.length?`<section><h2>Contratos sem safra</h2><p class="mut">Ficam fora das contas acima. Abra e escolha a safra.</p>${UI.tabela(colC,soltos,{id:'cs',ir:c=>'comercial-'+c.id})}</section>`:'')
 +`<section><h2>Vendas à vista</h2>${UI.tabela([{t:'Descrição',p:1,c:v=>esc(v.tx.desc)},{t:'Data',c:v=>D(v.data)},{t:'Sacas',n:1,c:v=>v.sacas?N(v.sacas,1):'Não informado'},{t:'Por saca',n:1,c:v=>v.sacas?R(v.valor/v.sacas):''},{t:'Situação',c:v=>UI.status(Fin.status(v.tx))},{t:'Valor',n:1,c:v=>`<b>${R(v.valor)}</b>`}],[...k.vista].sort((a,b)=>b.data.localeCompare(a.data)),{id:'av',ir:v=>'lancamento-'+v.tx.id,vazio:'Nenhuma venda de soja fora de contrato nesta safra.'})}
  ${k.semQtd?`<p class="mut">Venda sem quantidade de sacas não entra no preço médio nem baixa o saldo. Abra o lançamento e informe as sacas.</p>`:''}${k.semPreco?`<p class="mut">Contrato sem preço fixado não entra no preço médio.</p>`:''}${semSafra?`<p class="mut">Há ${semSafra} ${semSafra>1?'vendas':'venda'} de soja sem safra, fora desta conta. <a href="#categorias-${CAT}">Ver vendas de soja</a></p>`:''}
  <p class="mut">Preço médio = soma de (sacas × preço) ÷ sacas vendidas. Contratos pelo preço combinado, vendas à vista pelo valor lançado.</p></section>`;
 $('[data-a=contrato]',el).onclick=()=>formContrato();$('[data-a=vista]',el).onclick=()=>formVenda();
}

function simular(el){
 const k=conta(saf),g=DB.conf().cenarios?.[saf],E=cen[saf]??=g?JSON.parse(JSON.stringify(g)):{falta:'',c:[0,1,2].map(()=>({preco:'',prod:''}))};
 const inp=(i,c,rot,ph)=>`<input inputmode="decimal" autocomplete="off" data-i="${i}" data-c="${c}" aria-label="${rot}, cenário ${i+1}" value="${esc(E.c[i][c])}" placeholder="${ph}">`;
 const lin=(rot,cel,cl='')=>`<div class="lin ${cl}"><span>${rot}</span>${[0,1,2].map(i=>`<div>${cel(i)}</div>`).join('')}</div>`;
 const saida=(id,rot,cl)=>lin(rot,i=>`<output data-o="${id}${i}"></output>`,cl);
 el.innerHTML=UI.cab('Preço de empate','Quanto a saca precisa valer, e quantas sacas por hectare pagam a safra.')
 +`<div class="barra">${abas(true)}${escolheSafra()}</div>`
 +UI.kpis([{rot:'Custo da safra até hoje',val:R(k.custo),sub:'ver lançamentos',ir:'lavouras-'+saf},{rot:'Área plantada',val:k.area?N(k.area)+' ha':'Não informada',sub:k.area?(k.custo?R(k.custo/k.area)+' por hectare':''):'informe na safra',ir:'lavouras-'+saf},
  k.colhidas&&k.custo?{rot:'Preço mínimo por saca',val:R(k.custo/k.colhidas),sub:`com as ${sc(k.colhidas)} colhidas`,tom:'ouro'}:{rot:'Preço mínimo por saca',val:'Sem conta',sub:k.colhidas?'faltam os gastos':'aparece depois da colheita',ir:k.colhidas?'':'colheita'}])
 +(k.area?'':UI.vazio('Para simular é preciso saber a área plantada desta safra.',linkSafra('Informar a área')))
 +`<section class="cx"><h2>Simulador</h2><p class="mut">Escreva os preços e as produtividades que você quer testar. O sistema não busca nem sugere cotação.</p>
  <label class="falta">Gastos que ainda faltam até vender (opcional)<input inputmode="decimal" autocomplete="off" data-falta value="${esc(E.falta)}" placeholder="0,00"></label>
  <div class="sim">${lin('<span class="so">Cenário</span>',i=>'Cenário '+(i+1),'topo')}${lin('Preço que você quer testar (R$ por saca)',i=>inp(i,'preco','Preço por saca','R$'))}${lin('Produtividade (sacas por hectare)',i=>inp(i,'prod','Sacas por hectare','sc/ha'))}
  ${saida('min','Preço mínimo por saca')}${saida('emp','Sacas por hectare para empatar')}${saida('tot','Produção total')}${saida('rec','Receita com a venda')}${saida('res','Sobra ou falta','fim')}</div>
  <div class="ac"><button data-guarda>Guardar cenários</button><button class="lk" data-limpa>Limpar</button></div></section>
  <section class="formula"><h2>Como a conta é feita</h2><p data-f></p><ul><li>Preço mínimo por saca = custo ÷ (área × sacas por hectare)</li><li>Sacas por hectare para empatar = (custo ÷ área) ÷ preço testado</li><li>Sobra ou falta = área × sacas por hectare × preço testado, menos o custo</li></ul><p class="mut">Vale como se todas as sacas fossem vendidas pelo preço testado. Compra de terra, máquina e obra não entra no custo da safra.</p></section>`;
 const calc=()=>{const falta=Math.round(nume(E.falta)*100),custo=k.custo+falta,a=k.area;
  $('[data-f]',el).textContent=`Custo usado: ${R(k.custo)} lançados`+(falta?` + ${R(falta)} que faltam = ${R(custo)}`:'')+(a?`. Área: ${N(a)} ha. Custo por hectare: ${R(custo/a)}.`:'. Falta a área plantada.');
  E.c.forEach((c,i)=>{const p=Math.round(nume(c.preco)*100),q=nume(c.prod),ok=custo>0&&a>0,o=(id,v,t='')=>{const e=$(`[data-o=${id}${i}]`,el);e.textContent=v||'…';e.className=t};
   o('min',ok&&q>0&&R(custo/(a*q)));o('emp',ok&&p>0&&N(custo/a/p,1)+' sc');o('tot',a>0&&q>0&&N(a*q,0)+' sc');o('rec',a>0&&q>0&&p>0&&Rk(Math.round(a*q*p)));
   const s=Math.round(a*q*p-custo),t=ok&&p>0&&q>0;o('res',t&&(s<0?'Falta ':'Sobra ')+Rk(Math.abs(s)).replace(/ /g,'\u00a0'),t?(s<0?'neg':'pos'):'')})};
 $$('[data-i]',el).forEach(e=>e.oninput=()=>{E.c[e.dataset.i][e.dataset.c]=e.value;calc()});$('[data-falta]',el).oninput=e=>{E.falta=e.target.value;calc()};calc();
 $('[data-guarda]',el).onclick=async()=>{if(await DB.salvaConf({cenarios:{...(DB.conf().cenarios||{}),[saf]:E}}))UI.aviso('Cenários guardados.')};
 $('[data-limpa]',el).onclick=()=>{cen[saf]={falta:'',c:[0,1,2].map(()=>({preco:'',prod:''}))};App.pinta()};
}

function ficha(el,c){
 const l=receitas(c),ent=entregue(c),rec=recebido(c),ab=aReceber(c),total=c.precoSaca?Math.round(compromisso(c)*c.precoSaca):0;
 const usadas=new Set(DB.lista('sale_contracts').flatMap(x=>receitas(x).map(t=>t.id))),livres=Fin.todos().filter(t=>t.tipo==='receita'&&t.cat===CAT&&!usadas.has(t.id)).sort((a,b)=>b.data.localeCompare(a.data));
 const aberta=l.find(t=>Fin.aberto(t)>0),falta=total-rec-ab;
 el.innerHTML=`<a href="#comercial${c.safra?'-'+esc(c.safra):''}">Voltar para Venda da soja</a>`+UI.cab(esc(c.comprador),`Contrato ${c.data?'de '+D(c.data):''}${c.safra?', safra '+esc(Cad.safra(c.safra)?.nome||''):', sem safra'} ${etqC(c)}`,`<button class="go" data-a="entrega">Registrar entrega</button><button data-a="receber">Registrar recebimento</button><button data-a="editar">Editar</button>`)
 +UI.kpis([{rot:'Contratado',val:sc(c.sacas),sub:c.entrega?'entregar até '+D(c.entrega):'sem data de entrega'},{rot:'Entregue',val:sc(ent),sub:c.situacao==='cancelado'?'':ent>=c.sacas?'completo':'faltam '+sc(c.sacas-ent),tom:ent>=c.sacas?'bom':''},
  {rot:'Preço por saca',val:c.precoSaca?R(c.precoSaca):'A fixar',sub:total?'total '+R(total):''},{rot:'Recebido',val:R(rec),sub:ab?R(ab)+' a receber lançado':'',tom:rec?'bom':''}])
 +(c.obs?`<p>${esc(c.obs)}</p>`:'')
 +`<section><h2>Entregas</h2>${UI.tabela([{t:'Data',p:1,c:e=>D(e.data)},{t:'Sacas',n:1,c:e=>N(e.sacas,1)},{t:'Ticket',c:e=>esc(e.ticket||'')},{t:'Apagar',c:e=>`<button class="lk" data-e="${e.i}">Apagar</button>`}],(c.entregas||[]).map((e,i)=>({...e,i})),{id:'en',vazio:'Nenhuma carga entregue ainda.'})}</section>
 <section><h2>Dinheiro deste contrato</h2>${UI.tabela([{t:'Descrição',p:1,c:t=>esc(t.desc)},{t:'Data',c:t=>D(t.data)},{t:'Sacas',n:1,c:t=>emSacas(t.qtd,t.un)?N(emSacas(t.qtd,t.un),1):'Não informado'},{t:'Situação',c:t=>UI.status(Fin.status(t))},{t:'Valor',n:1,c:t=>`<b>${R(t.valor)}</b>`},{t:'Ligação',c:t=>`<button class="lk" data-d="${esc(t.id)}">Desligar</button>`}],l,{id:'re',ir:t=>'lancamento-'+t.id,vazio:'Nenhum recebimento lançado para este contrato.'})}
 ${total&&l.length?`<p class="mut">${falta>0?`Ainda não lançado: ${R(falta)}`:falta<0?`Lançado ${R(-falta)} acima do combinado`:'Todo o valor combinado já foi lançado'}. Combinado = ${sc(compromisso(c))} × ${R(c.precoSaca)}.</p>`:''}
 ${livres.length?'<button class="lk" data-a="ligar">O dinheiro já está lançado? Ligar ao contrato</button>':''}</section>`;
 $$('[data-a]',el).forEach(b=>b.onclick=async()=>{const a=b.dataset.a;if(a==='entrega')formEntrega(c);else if(a==='editar')formContrato(c);else if(a==='ligar')formLigar(c,livres);
  // Já existe valor a receber lançado: dar baixa nele, em vez de criar outra receita.
  else if(aberta&&await UI.confirma('Já existe valor a receber',`${R(Fin.aberto(aberta))} deste contrato já está lançado como a receber. Registrar o recebimento dele?`,'Registrar',false))Lanc.pagar(aberta.id,aberta.parcelas.find(p=>Fin.pagoP(p)<p.valor)?.id);
  else if(!aberta||falta>0)formVenda(c)});
 $$('[data-e]',el).forEach(b=>b.onclick=()=>tiraEntrega(c,+b.dataset.e));$$('[data-d]',el).forEach(b=>b.onclick=()=>desliga(c,b.dataset.d));
}

Pag.reg('comercial',{conta,titulo:'Venda da soja',menu:'lavouras',render(el,arg){
 const c=arg&&DB.pega('sale_contracts',arg);if(c)return ficha(el,c);
 const sim=arg==='simular',sf=!sim&&arg&&Cad.safra(arg);if(sf)saf=sf.id;if(!Cad.safra(saf))saf=Cad.safraAtiva().id;
 if(arg&&!sim&&!sf){el.innerHTML=UI.cab('Venda da soja')+UI.vazio('Este contrato não foi encontrado.','<a href="#comercial">Ver todos os contratos</a>');return}
 (sim?simular:vendas)(el);
 $('[data-saf]',el).onchange=e=>{saf=e.target.value;e.target.blur();App.ir(sf?'comercial-'+saf:App.rota.filter(Boolean).join('-'))};
}});
}
