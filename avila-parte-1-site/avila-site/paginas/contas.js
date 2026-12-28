// A PAGAR E RECEBER: parcelas em aberto e quitadas, a partir de Fin.obrigacoes(). Registrar pagamento só dá baixa na parcela.
{
const ABAS=[['pagar','A pagar'],['receber','A receber'],['quitadas','Quitadas']];
const FORMAS=['Pix','Boleto','Transferência','Dinheiro','Cartão','Cheque'].map(x=>[x,x]);
const LIM=40;
let dia='',mes='',sel=new Set,abaAnt='',calAberto=null;
const chave=o=>o.tx.id+'|'+o.p.id;
const dias=n=>n+(n===1?' dia':' dias');
const parcela=o=>o.tx.parcelas.length>1?`Parcela ${o.p.n} de ${o.tx.parcelas.length}`:'Parcela única';
const prazo=o=>{const n=diasEntre(hoje(),o.venc);return n<0?dias(-n)+' de atraso':n?'vence em '+dias(n):'vence hoje'};
const ultimoPag=o=>(o.p.pags||[]).reduce((m,g)=>g.data>m?g.data:m,'');
const porVenc=(a,b)=>a.venc.localeCompare(b.venc)||a.tx.desc.localeCompare(b.tx.desc);
const falta=l=>soma(l,o=>o.aberto);

function grupos(l){
  const h=hoje(),s=maisDias(h,7),m=h.slice(0,7);
  const g=[['vencidas','Vencidas',[]],['hoje','Hoje',[]],['semana','Próximos 7 dias',[]],['mes','Este mês',[]],['depois','Depois',[]]];
  for(const o of l)g[o.venc<h?0:o.venc===h?1:o.venc<=s?2:o.venc.slice(0,7)===m?3:4][2].push(o);
  return g.filter(x=>x[2].length);
}

function item(o,rec){
  const k=esc(chave(o)),d=esc(o.tx.desc);
  return `<li><label class="sel"><input type="checkbox" data-s="${k}" ${sel.has(chave(o))?'checked':''} aria-label="Selecionar ${d}, ${parcela(o)}"></label>
    <div class="oque"><a href="#lancamento-${esc(o.tx.id)}">${d}</a><small>${o.tx.pessoa?esc(o.tx.pessoa)+', ':''}${parcela(o).toLowerCase()}</small>
    <small>${o.p.venc?'Vencimento':'Sem vencimento, vale a data do lançamento:'} ${D(o.venc)}, <span class="${o.status==='vencido'?'ruim':''}">${prazo(o)}</span></small></div>
    <div class="quanto"><b>${R(o.aberto)}</b><small>${o.pago?`falta, de ${R(o.valor)}<br>já ${rec?'recebido':'pago'} ${R(o.pago)}`:rec?'falta receber':'falta pagar'}</small></div>
    <button data-pg="${k}">${rec?'Registrar recebimento':'Registrar pagamento'}</button></li>`;
}

function grupo([id,nome,l],rec){
  const q=UI._lim?.['contas-'+id]||LIM,todas=l.every(o=>sel.has(chave(o)));
  return `<section><div class="tit"><h2>${nome}</h2><b class="${id==='vencidas'?'ruim':''}">${R(falta(l))}</b><button class="lk" data-todas="${id}">${todas?'Desmarcar':'Marcar'} ${l.length>1?'as '+l.length:'esta'}</button></div>
    <ul class="lista">${l.slice(0,q).map(o=>item(o,rec)).join('')}</ul>
    ${l.length>q?`<button class="mais" data-mais="contas-${id}" data-q="${q+LIM}">Mostrar mais ${Math.min(LIM,l.length-q)} de ${l.length}</button>`:''}</section>`;
}

function calendario(l,rec){
  const [a,m]=mes.split('-').map(Number),ini=new Date(a,m-1,1).getDay(),n=new Date(a,m,0).getDate(),h=hoje(),por=new Map;
  for(const o of l)if(o.venc.startsWith(mes))por.set(o.venc,[...(por.get(o.venc)||[]),o]);
  const cel=Array.from({length:n},(_,i)=>{
    const d=mes+'-'+String(i+1).padStart(2,'0'),x=por.get(d);
    const cls=[d===h?'hj':'',x?'tem':'',x&&d<h?'atraso':''].join(' ');
    return x?`<button class="${cls}" data-dia="${d}" aria-pressed="${d===dia}" aria-label="${D(d)}: ${x.length} para ${rec?'receber':'pagar'}, ${R(falta(x))}">${i+1}<small>${x.length}</small></button>`:`<span class="${cls}">${i+1}</span>`;
  }).join('');
  return `<details class="cal cx" ${calAberto?'open':''}><summary>Calendário de vencimentos</summary>
    <div class="nav"><button data-mes="-1" aria-label="Mês anterior">${ico('volta')}</button><b>${mesNome(mes+'-01')}</b><button data-mes="1" aria-label="Próximo mês">${ico('seta')}</button></div>
    <div class="dias">${['dom','seg','ter','qua','qui','sex','sáb'].map(x=>`<i>${x}</i>`).join('')}${'<span></span>'.repeat(ini)}${cel}</div>
    <small>${por.size?`Neste mês: ${R(falta([...por.values()].flat()))}. Toque num dia marcado para ver só ele.`:'Nada em aberto vence neste mês.'}</small></details>`;
}

// O banco avisa as mudanças com atraso: antes de mexer de novo no mesmo lançamento, espera a versão já gravada aparecer.
async function emDia(t){
  for(let i=0;t&&i<20&&(Fin.pega(t.id)?.atualizadoEm||'')<t.atualizadoEm;i++)await new Promise(r=>setTimeout(r,100));
}

function quitarJuntas(itens,rec){
  let resta=[...itens];
  const nome=n=>n+(rec?(n===1?' recebimento':' recebimentos'):(n===1?' pagamento':' pagamentos'));
  UI.form({titulo:rec?'Registrar recebimentos':'Registrar pagamentos',sub:`${nome(resta.length)}, total de <b>${R(falta(resta))}</b>. Cada conta é quitada pelo valor que falta.`,rotSalvar:'Conferir e registrar',
    campos:[{id:'data',rot:rec?'Data do recebimento':'Data do pagamento',tipo:'data',val:hoje(),obrig:1},{id:'conta',rot:rec?'Conta que recebeu':'Conta usada',tipo:'conta'},{id:'forma',rot:'Forma',tipo:'select',ops:FORMAS,vazio:'Não informada'}],
    async salvar(v,f){
      const erro=t=>{const e=$('.erro',f);e.textContent=t;e.hidden=false;return false};
      if(v.data>hoje())return erro('A data não pode ser depois de hoje.');
      const total=resta.length;
      if(!await UI.confirma('Registrar '+nome(total)+'?',`Total de ${R(falta(resta))}, em ${D(v.data)}, ${v.conta?'na conta '+Cad.nome('accounts',v.conta):'sem conta informada'}.`,'Registrar',false))return false;
      const feitos=new Map;
      while(resta.length){
        const o=resta[0];await emDia(feitos.get(o.tx.id));
        const r=await Fin.pagar(o.tx.id,o.p.id,{valor:o.aberto,data:v.data,conta:v.conta,forma:v.forma});
        if(!r)return erro(`${total-resta.length} de ${total} registrados. Faltam ${resta.length}, no total de ${R(falta(resta))}. Tente de novo para continuar.`);
        feitos.set(o.tx.id,r);sel.delete(chave(o));resta=resta.slice(1);
      }
      UI.aviso(nome(total)+(total===1?' registrado.':' registrados.'));App.atualiza();
    }});
}

function exportar(l,aba){
  const h=hoje();
  return UI.csv(`contas-${aba}-${h}.csv`,[['Tipo','Descrição','Pessoa','Categoria','Parcela','De','Vencimento','Dias de atraso','Valor','Já pago ou recebido','Falta','Situação','Último pagamento'],
    ...l.map(o=>[o.tipo==='pagar'?'A pagar':'A receber',o.tx.desc,o.tx.pessoa||'',Cad.cat(o.tx.cat).nome,o.p.n,o.tx.parcelas.length,D(o.venc),o.status==='vencido'?diasEntre(o.venc,h):0,o.valor/100,o.pago/100,o.aberto/100,Fin.STATUS[o.status],D(ultimoPag(o))])]);
}

Pag.reg('contas',{titulo:'A pagar e receber',menu:'financeiro',render(el,arg){
  const aba=ABAS.some(a=>a[0]===arg)?arg:'pagar',rec=aba==='receber',quit=aba==='quitadas',h=hoje();
  if(aba!==abaAnt){sel.clear();dia='';mes=h.slice(0,7);abaAnt=aba}
  calAberto??=matchMedia('(min-width:900px)').matches;
  const todas=Fin.obrigacoes(),lista=quit?todas.filter(o=>o.status==='pago').sort((a,b)=>ultimoPag(b).localeCompare(ultimoPag(a))):todas.filter(o=>o.tipo===aba&&o.aberto>0).sort(porVenc);
  if(dia&&!lista.some(o=>o.venc===dia))dia='';
  const vis=dia?lista.filter(o=>o.venc===dia):lista,porChave=new Map(vis.map(o=>[chave(o),o]));
  for(const k of sel)if(!porChave.has(k))sel.delete(k);
  const gs=quit?[]:grupos(vis),nova=`<button class="go" data-nova>${ico('add')}${rec?'Nova conta a receber':'Nova conta a pagar'}</button>`;
  const cab=UI.cab('A pagar e receber','Registrar pagamento só dá baixa na conta. Não cria outra despesa, porque a compra já está lançada.',(lista.length?`<button data-csv>${ico('baixar')}Exportar CSV</button>`:'')+nova);
  const abas=`<nav class="abas" aria-label="Situação das contas">${ABAS.map(([k,n])=>`<a href="#contas-${k}" ${k===aba?'aria-current="page"':''}>${n}</a>`).join('')}</nav>`;
  let corpo;
  if(quit)corpo=UI.tabela([
    {t:'Descrição',p:1,c:o=>`${esc(o.tx.desc)}<small>${o.tx.pessoa?esc(o.tx.pessoa)+', ':''}${parcela(o).toLowerCase()}</small>`},
    {t:'Situação',c:o=>UI.etq(o.tipo==='pagar'?'Paga':'Recebida','bom')},{t:'Vencimento',c:o=>D(o.venc)},{t:'Quitada em',c:o=>D(ultimoPag(o))},{t:'Valor',n:1,c:o=>`<b>${R(o.valor)}</b>`}],
    lista,{id:'contas-quitadas',ir:o=>'lancamento-'+o.tx.id,vazio:'Nenhuma conta quitada ainda. Quando você registrar um pagamento ou recebimento completo, ele aparece aqui.'});
  else if(!lista.length)corpo=UI.vazio(rec?'Nada a receber em aberto. Venda a prazo? Lance com a data combinada e ela aparece aqui.':'Nada a pagar em aberto. Comprou a prazo? Lance com o vencimento e a conta aparece aqui.');
  else{
    const at=lista.filter(o=>o.venc<h),px=lista.filter(o=>o.venc>=h&&o.venc<=maisDias(h,7)),n=l=>l.length+(l.length===1?' parcela':' parcelas');
    corpo=UI.kpis([{rot:'Vencidas',val:R(falta(at)),sub:n(at),tom:at.length?'ruim':''},{rot:'De hoje até 7 dias',val:R(falta(px)),sub:n(px)},{rot:rec?'Total a receber':'Total a pagar',val:R(falta(lista)),sub:n(lista)}])+
      `<div class="lado">${calendario(lista,rec)}<div class="grs">${dia?`<div class="filtro"><span>Só o que vence em <b>${D(dia)}</b></span><button data-limpa>Ver todas</button></div>`:''}${gs.map(g=>grupo(g,rec)).join('')}</div></div><div class="barra" hidden></div>`;
  }
  el.innerHTML=cab+abas+corpo;

  $('[data-nova]',el).onclick=()=>Lanc.form({tipo:rec?'receita':'despesa',pago:false});
  if(lista.length)$('[data-csv]',el).onclick=()=>exportar(lista,aba);
  if(quit||!lista.length)return;
  const barra=()=>{
    const l=[...sel].map(k=>porChave.get(k)),b=$('.barra',el);b.hidden=!l.length;if(!l.length)return;
    b.innerHTML=`<span role="status"><b>${R(falta(l))}</b> em ${l.length} ${l.length===1?'selecionada':'selecionadas'}</span><button data-desm>Limpar</button><button class="go" data-quitar>${rec?'Receber juntas':'Quitar juntas'}</button>`;
    $('[data-desm]',b).onclick=()=>{sel.clear();App.pinta()};
    $('[data-quitar]',b).onclick=()=>quitarJuntas(l,rec);
  };
  barra();
  $$('[data-s]',el).forEach(c=>c.onchange=()=>{c.checked?sel.add(c.dataset.s):sel.delete(c.dataset.s);barra()});
  $$('[data-todas]',el).forEach(b=>b.onclick=()=>{const ks=gs.find(g=>g[0]===b.dataset.todas)[2].map(chave),tem=ks.every(k=>sel.has(k));ks.forEach(k=>tem?sel.delete(k):sel.add(k));App.pinta()});
  $$('[data-pg]',el).forEach(b=>b.onclick=()=>{const o=porChave.get(b.dataset.pg);Lanc.pagar(o.tx.id,o.p.id)});
  $('.cal',el).ontoggle=e=>calAberto=e.target.open;
  $$('[data-mes]',el).forEach(b=>b.onclick=()=>{mes=maisMeses(mes+'-01',+b.dataset.mes).slice(0,7);App.pinta()});
  $$('[data-dia]',el).forEach(b=>b.onclick=()=>{dia=dia===b.dataset.dia?'':b.dataset.dia;App.pinta()});
  if(dia)$('[data-limpa]',el).onclick=()=>{dia='';App.pinta()};
}});
}
