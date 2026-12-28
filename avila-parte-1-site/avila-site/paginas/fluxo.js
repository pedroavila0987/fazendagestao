// FLUXO DE CAIXA: realizado (o que já foi pago ou recebido) e previsto (parcelas em aberto, pelo vencimento).
{
const ABAS=[['realizado','Realizado'],['previsto','Previsto']],NOGRAF={mes:12,semana:13},MAXPER=600;
let por='mes';
const inicioDe=d=>{if(por==='mes')return d.slice(0,7)+'-01';const [a,m,x]=d.split('-').map(Number);return maisDias(d,-((new Date(a,m-1,x).getDay()+6)%7))};
const seguinte=d=>por==='mes'?maisMeses(d,1):maisDias(d,7);
const nomePer=d=>por==='mes'?mesNome(d):D(d).slice(0,5)+' a '+D(maisDias(d,6));
const curto=d=>por==='mes'?mesNome(d):D(d).slice(0,5);

// Dinheiro que já andou, com as mesmas regras de Fin.saldo: movimento anterior à data do saldo informado da conta já está dentro dele.
// -> {movs:[{data,valor,neutro,tx}], aberturas:[{data,valor,nome}], fora, semConta}
function realizado(){
  const movs=[],transf=new Map;let fora=0,semConta=0;
  for(const m of Fin.caixa()){
    const c=Cad.conta(m.conta);
    if(c?.saldoData&&m.data<c.saldoData){fora++;continue}
    if(!c)semConta+=m.valor;
    if(m.tx.tipo!=='transferencia'){movs.push({data:m.data,valor:m.valor,neutro:m.tx.tipo==='entrada'||m.tx.tipo==='saida',tx:m.tx});continue}
    const k=m.tx.id+'|'+m.pag.id,t=transf.get(k)||{data:m.data,valor:0,neutro:true,tx:m.tx};t.valor+=m.valor;transf.set(k,t);
  }
  // As duas pontas da transferência se anulam. Só sobra valor quando uma das contas ainda não tinha saldo informado naquele dia.
  movs.push(...[...transf.values()].filter(t=>t.valor));
  return{movs:movs.sort((a,b)=>a.data.localeCompare(b.data)),aberturas:DB.lista('accounts').filter(c=>c.saldoInicial).map(c=>({data:c.saldoData||'',valor:c.saldoInicial,nome:c.nome})),fora,semConta};
}

// Períodos de `de` até `ate`. Em toda linha: inicial + entradas - saídas = final. Saldo informado de conta entra no inicial do período da data dele.
function serie(movs,aberturas,de,ate,base){
  let ps=[];for(let d=inicioDe(de);d<=ate&&ps.length<=MAXPER;d=seguinte(d))ps.push(d);
  if(ps.length>MAXPER)ps=[...new Set([...movs,...aberturas.filter(a=>a.data>=inicioDe(de))].map(x=>inicioDe(x.data)))].sort();
  const linhas=new Map(ps.map(d=>[d,{d,ini:0,ent:0,sai:0,neuE:0,neuS:0,abre:[],fim:0}]));let s=base;
  for(const a of aberturas){const l=a.data&&linhas.get(inicioDe(a.data));l?l.abre.push(a):s+=a.valor}
  for(const m of movs){const l=linhas.get(inicioDe(m.data)),e=m.valor>0;l[e?'ent':'sai']+=Math.abs(m.valor);if(m.neutro)l[e?'neuE':'neuS']+=Math.abs(m.valor)}
  for(const l of linhas.values()){l.ini=s+soma(l.abre,a=>a.valor);s=l.fim=l.ini+l.ent-l.sai}
  return[...linhas.values()];
}

function calcula(){
  const h=hoje(),r=realizado(),ate=x=>x.data<=h,dep=x=>x.data>h;
  const feitos=r.movs.filter(ate),abFeitas=r.aberturas.filter(ate);
  const saldo=soma(feitos,m=>m.valor)+soma(abFeitas,a=>a.valor);
  const abertas=Fin.obrigacoes().filter(o=>o.aberto>0);
  // Previsto: vencida conta como hoje. Pagamento já registrado com data futura entra no dia dele.
  const prev=[...abertas.map(o=>({data:o.venc<h?h:o.venc,valor:(o.tipo==='receber'?1:-1)*o.aberto,neutro:o.tx.tipo==='entrada'||o.tx.tipo==='saida',tx:o.tx})),...r.movs.filter(dep)].sort((a,b)=>a.data.localeCompare(b.data));
  const abPrev=r.aberturas.filter(dep);
  const real=serie(feitos,abFeitas,feitos[0]?.data||h,h,0);
  const fut=serie(prev,abPrev,h,[h,...prev,...abPrev].map(x=>x.data||x).sort().pop(),saldo);
  // Primeiro dia em que o saldo previsto fica abaixo de zero
  let s=saldo,neg=saldo<0?{data:h,valor:saldo,ja:true}:null;const porDia=new Map;
  for(const x of [...abPrev,...prev])porDia.set(x.data,(porDia.get(x.data)||0)+x.valor);
  if(!neg)for(const[d,v]of[...porDia].sort((a,b)=>a[0].localeCompare(b[0]))){s+=v;if(s<0){neg={data:d,valor:s};break}}
  return{h,r,feitos,saldo,abertas,prev,real,fut,neg,vencidas:abertas.filter(o=>o.venc<h)};
}

const parte=(v,txt)=>v?`<small>${R(v)} ${txt}</small>`:'';
const cols=[
  {t:'Período',p:1,c:l=>nomePer(l.d)+(l.abre.length?`<small>O saldo inicial inclui o saldo informado de ${esc(l.abre.map(a=>a.nome+' ('+R(a.valor)+')').join(', '))}</small>`:'')},
  {t:'Saldo inicial',n:1,c:l=>R(l.ini)},
  {t:'Entradas',n:1,c:l=>R(l.ent)+parte(l.neuE,'não é venda')},
  {t:'Saídas',n:1,c:l=>R(l.sai)+parte(l.neuS,'não é gasto')},
  {t:'Saldo final',n:1,c:l=>`<b class="${l.fim<0?'neg':''}">${R(l.fim)}</b>`}];

function exportar(c){
  const f=(n,l)=>l.map(x=>[n,nomePer(x.d),D(x.d),x.ini/100,x.ent/100,x.neuE/100,x.sai/100,x.neuS/100,x.fim/100]);
  return UI.csv(`fluxo-de-caixa-${c.h}.csv`,[['Situação','Período','Início','Saldo inicial','Entradas','Entradas que não são venda','Saídas','Saídas que não são gasto','Saldo final'],...f('Realizado',c.real),...f('Previsto',c.fut)]);
}

Pag.reg('fluxo',{titulo:'Fluxo de caixa',menu:'financeiro',render(el,arg){
  const aba=arg==='previsto'?'previsto':'realizado',prev=aba==='previsto',c=calcula(),contas=DB.lista('accounts');
  if(!contas.length&&!c.r.movs.length&&!c.abertas.length){
    el.innerHTML=UI.cab('Fluxo de caixa')+UI.vazio('Ainda não há dinheiro lançado. Lance um gasto ou uma venda, ou cadastre sua conta com o saldo de hoje.','<button class="go" data-novo>Novo lançamento</button><a class="bt" href="#bancos">Cadastrar conta</a>');
    $('[data-novo]',el).onclick=()=>Lanc.abrir();return;
  }
  const ent=soma(c.prev.filter(m=>m.valor>0),m=>m.valor),sai=-soma(c.prev.filter(m=>m.valor<0),m=>m.valor),fim=c.fut[c.fut.length-1].fim;
  const linhas=prev?c.fut:c.real,q=NOGRAF[por],g=prev?linhas.slice(0,q):linhas.slice(-q),temDado=prev?c.prev.length:c.feitos.length;
  const alerta=!c.neg?'':`<p class="alerta" role="status">${ico('alerta')}<span>${c.neg.ja?`<b>O saldo já está negativo hoje: ${R(c.neg.valor)}.</b> Confira se falta lançar algum recebimento ou o saldo inicial da conta.`:`<b>Em ${mesNome(c.neg.data)} o saldo previsto fica negativo.</b> No dia ${D(c.neg.data)} chega a ${R(c.neg.valor)}.`}</span></p>`;
  const arq=soma(contas.filter(a=>a.arquivado),a=>Fin.saldo(a.id));
  const notas=[
    !contas.length&&'Sem conta cadastrada, o saldo começa em zero. <a href="#bancos">Cadastre a conta com o saldo inicial</a> para ver o valor certo.',
    contas.length&&c.r.semConta&&`Há movimentos sem conta informada, que somam ${R(c.r.semConta)}. Eles também entram neste saldo.`,
    arq&&`O saldo inclui ${R(arq)} de contas arquivadas, que não entram no total de Bancos e caixa.`,
    c.r.fora&&`${c.r.fora} ${c.r.fora===1?'movimento é anterior':'movimentos são anteriores'} à data do saldo informado da conta. Já estão dentro daquele saldo e não contam de novo.`,
    prev&&c.vencidas.length&&`${c.vencidas.length} ${c.vencidas.length===1?'parcela vencida conta':'parcelas vencidas contam'} como se fosse hoje.`].filter(Boolean);
  el.innerHTML=UI.cab('Fluxo de caixa','Realizado é o dinheiro que já entrou ou saiu. Previsto é o que ainda falta pagar e receber.',`<button data-csv>${ico('baixar')}Exportar CSV</button>`)+alerta+
    UI.kpis([{rot:'Saldo hoje (realizado)',val:R(c.saldo),tom:c.saldo<0?'ruim':''},{rot:'Falta receber',val:R(ent),ir:'contas-receber'},{rot:'Falta pagar',val:R(sai),ir:'contas-pagar'},{rot:'Saldo previsto no fim',val:R(fim),tom:fim<0?'ruim':'',sub:'se tudo for pago e recebido'}])+
    (notas.length?`<div class="notas">${notas.map(n=>`<p class="mut">${n}</p>`).join('')}</div>`:'')+
    `<div class="topo"><nav class="abas" aria-label="Realizado ou previsto">${ABAS.map(([k,n])=>`<a href="#fluxo-${k}" ${k===aba?'aria-current="page"':''}>${n}</a>`).join('')}</nav><select data-por aria-label="Agrupar por">${UI.ops([['mes','Por mês'],['semana','Por semana']],por)}</select></div>`+
    (!temDado?UI.vazio(prev?'Nenhuma conta em aberto. Lance compras e vendas a prazo com o vencimento para ver a previsão.':'Nenhum pagamento ou recebimento registrado ainda.','<a class="bt" href="#contas">Ver contas a pagar e receber</a>'):
    `<section class="cx"><h2>${prev?'Previsto: o que ainda vai acontecer':'Realizado: o que já aconteceu'}</h2><p class="mut">${prev?'Parte do saldo de hoje e soma as parcelas em aberto, pelo vencimento.':'Só pagamentos e recebimentos registrados. Transferência entre contas não muda o total.'}${linhas.length>g.length?` O gráfico mostra ${prev?'os próximos':'os últimos'} ${q} períodos.`:''}</p>
     ${UI.colunas(g.map(l=>curto(l.d)),[{n:'Entradas',cor:'var(--verde2)',v:g.map(l=>l.ent)},{n:'Saídas',cor:'var(--ouro2)',v:g.map(l=>l.sai)}],{linha:{n:prev?'Saldo final previsto':'Saldo final',cor:'var(--ink)',v:g.map(l=>l.fim)}})}</section>
     <section><h2>${prev?'Previsto':'Realizado'} por ${por==='mes'?'mês':'semana'}</h2>${UI.tabela(cols,prev?linhas:[...linhas].reverse(),{id:'fluxo-'+aba+por,lim:24})}</section>`)+neutros(prev?c.prev:c.feitos,prev);
  $('[data-csv]',el).onclick=()=>exportar(c);
  $('[data-por]',el).onchange=e=>{por=e.target.value;e.target.blur();App.pinta()};
}});

function neutros(movs,prev){
  const l=movs.filter(m=>m.neutro);if(!l.length)return'';
  return `<section><h2>Não é gasto nem venda</h2><p class="mut">Empréstimo, financiamento e aplicação ${prev?'vão mexer':'mexem'} no saldo, mas não entram no resultado da fazenda.</p>${UI.tabela([
    {t:'Data',c:m=>D(m.data)},{t:'Descrição',p:1,c:m=>`${esc(m.tx.desc)}<small>${esc(Cad.cat(m.tx.cat).nome)}</small>`},{t:'Valor',n:1,c:m=>`<b class="${m.valor>0?'pos':''}">${m.valor>0?'+ ':''}${R(m.valor)}</b>`}],
    prev?l:[...l].reverse(),{id:'fluxo-neutros',lim:20,ir:m=>'lancamento-'+m.tx.id})}</section>`;
}
}
