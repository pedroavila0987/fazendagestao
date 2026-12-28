// Aba Operações do talhão: tudo da safra, feito e planejado, em linha do tempo.
{
let tipo='';
Tal.aba({id:'operacoes',n:'Operações',ordem:20,render(box,{f,s,sn}){
 const P=Pag.m.operacoes,todas=Tal.ops(f.id,s),sem=Tal.ops(f.id,'').length;
 if(tipo&&!todas.some(o=>o.tipo===tipo))tipo='';
 const l=todas.filter(o=>!tipo||o.tipo===tipo).sort((a,b)=>(b.data||'').localeCompare(a.data||'')||(b.criadoEm||'').localeCompare(a.criadoEm||'')),at=l.filter(P.atrasada).length;
 const item=o=>{const plan=o.situacao==='planejada',extra=[o.area?N(o.area)+' ha':'',Cad.nome('machines',o.maquina),o.responsavel,o.tipo==='colheita'&&o.sacas?N(o.sacas)+' sacas':'',o.variedade].filter(Boolean).join(', ');
  return`<li class="${plan?'plan':''} ${P.atrasada(o)?'atrasada':''}"><time>${D(o.data)||'Sem data'}</time><div><a href="#operacoes-${esc(o.id)}">${esc(P.nomeTipo(o))}</a> ${P.sitEtq(o)}${o.descricao&&o.tipo!=='outra'?`<small>${esc(o.descricao)}</small>`:''}${(o.produtos||[]).map(p=>`<small>${Tal.produto(p)}</small>`).join('')}${extra?`<small>${esc(extra)}</small>`:''}${o.obs?`<small>${esc(o.obs)}</small>`:''}${plan?`<button data-feita="${esc(o.id)}">Marcar como feita</button>`:''}</div></li>`};
 box.innerHTML=(f.arquivado?'':`<div class="ac"><button class="go" data-novo>${ico('add')}Registrar operação</button><button data-plan>Planejar operação</button></div>`)
 +(todas.length?`<div class="ac"><label class="cor">Tipo<select data-tipo>${UI.ops(Object.entries(P.TIPOS).filter(([k])=>todas.some(o=>o.tipo===k)),tipo,'Todos')}</select></label></div>`
  +(at?`<p class="ruim">${at===1?'1 operação atrasada':at+' operações atrasadas'}.</p>`:'')+`<ol class="tempo">${l.map(item).join('')}</ol>`
  :UI.vazio('Nenhuma operação deste talhão na safra '+esc(sn)+'. Anote o que foi feito ou o que está planejado.'))
 +(sem?`<p class="mut">${sem===1?'Há 1 operação':'Há '+sem+' operações'} deste talhão sem safra. <a href="#operacoes">Ver em Operações</a></p>`:'');
 const novo=o=>P.form({talhao:f.id,safra:s,...(tipo?{tipo}:{}),...o});
 const on=(q,fn)=>$$(q,box).forEach(b=>b.onclick=()=>fn(b));on('[data-novo]',()=>novo());on('[data-plan]',()=>novo({situacao:'planejada'}));on('[data-feita]',b=>P.concluir(b.dataset.feita));
 const t=$('[data-tipo]',box);if(t)t.onchange=()=>{tipo=t.value;App.pinta()}}});
}
