{
const dado=(r,v)=>`<div><dt>${r}</dt><dd>${v||'<span class="mut">Não informado</span>'}</dd></div>`;
const linha=(a,b)=>`<div class="ln"><div>${a}</div>${b?`<small>${b}</small>`:''}</div>`;
Tal.aba({id:'resumo',n:'Resumo',ordem:10,render(box,c){
 const{f,s,d,x,sn}=c,id=f.id,feitas=Tal.feitas(id,s),plOp=feitas.filter(o=>o.tipo==='plantio'&&o.data).at(-1)?.data,plantio=d.plantio||plOp,st=Tal.situacao(f,s);
 const rec=Fin.total({talhao:id,safra:s,tipo:'receita'}),inv=Fin.total({talhao:id,safra:s,tipo:'despesa',inv:true});
 const ultimas=Tal.eventos(f).filter(e=>(!e.safra||e.safra===s)&&!e.planejada&&e.tipo!=='tarefa'&&e.data<=hoje()).slice(0,5);
 const fut=[...DB.lista('tasks').filter(t=>t.talhao===id&&!t.feita).map(t=>({data:t.data,n:t.titulo||'Tarefa',href:'agenda',q:'Tarefa'})),...Tal.ops(id).filter(o=>o.situacao==='planejada'&&(!o.safra||o.safra===s)).map(o=>({data:o.data,n:o.descricao||Tal.OPN[o.tipo]||'Operação',href:'operacoes-'+o.id,q:'Operação planejada'}))].sort((a,b)=>(a.data||'9').localeCompare(b.data||'9'));
 const ch=Tal.chuvas(f),fim=Tal.fimSafra(id,s),desde=plantio?ch.l.filter(r=>r.data>=plantio&&(!fim||r.data<=fim)):null;
 const meta=d.meta>0?d.meta:0;
 const k=[{rot:'Custo acumulado na safra',val:x.c.total?Rk(x.c.total):'Sem gasto'}];
 if(x.ha!==null)k.push({rot:'Custo por hectare',val:R(Math.round(x.ha)),sub:'custo dividido por '+N(x.area)+' ha'});
 if(x.sc)k.push({rot:'Colheita',val:N(x.sc)+' sacas'});
 if(x.prod!==null)k.push({rot:'Produtividade',val:N(x.prod,1)+' sc/ha',sub:'sacas divididas por '+N(x.areaColhida)+' ha'+(meta?', meta '+N(meta,1):''),tom:meta&&x.prod>=meta?'bom':''});
 if(rec){k.push({rot:'Receita do talhão',val:Rk(rec)});k.push({rot:'Resultado do talhão',val:Rk(rec-x.c.total),sub:'receita ligada ao talhão menos o custo',tom:rec>=x.c.total?'bom':'ruim'})}
 const falta=[];if(!f.arquivado){
  if(!(f.area>0))falta.push(['Área do talhão, para o custo e as sacas por hectare','talhao','Informar área']);
  const sf=[!d.cultura&&'cultura',!d.variedade&&'variedade',!plantio&&'plantio',!d.emergencia&&'emergência',!meta&&'meta de sacas',!d.situacao&&'situação'].filter(Boolean);
  if(sf.length)falta.push(['Da safra: '+sf.join(', '),'safra','Informar dados da safra']);
  if(!x.c.total){falta.push(['Nenhum gasto da safra ligado a este talhão','ligar','Ligar gasto já lançado']);falta.push(['Ou lance um gasto novo','gasto','Lançar gasto'])}
  if(!x.sc)falta.push(['Colheita, para calcular a produtividade','colheita','Registrar carga'])}
 box.innerHTML=UI.kpis(k)+(inv?`<p class="mut">Investimentos ligados ao talhão, fora do custo: ${R(inv)}.</p>`:'')
 +`<div class="duo"><section class="cx"><div class="cab"><h2>Safra ${esc(sn)}</h2>${f.arquivado?'':'<button data-a="safra">Editar dados</button>'}</div><dl>${dado('Talhão',esc(f.nome))}${dado('Propriedade',esc(Cad.nome('properties',f.propriedade)))}${dado('Safra',esc(sn))}${dado('Cultura',esc(d.cultura))}${dado('Variedade',esc(d.variedade))}${dado('Área',f.area>0?N(f.area)+' ha':'')}${dado('Situação',st.v?esc(Tal.SITN[st.v]||st.v)+(st.deduzida?' <small>pelos registros</small>':''):'')}${dado('Plantio',plantio?D(plantio)+(d.plantio?'':' <small>pela operação de plantio</small>'):'')}${dado('Emergência',D(d.emergencia))}${dado('Meta',meta?N(meta,1)+' sacas/ha':'')}${dado('Produtividade',x.prod===null?'':N(x.prod,1)+' sacas/ha')}${d.obs?dado('Obs. da safra',esc(d.obs)):''}${f.obs?dado('Observações',esc(f.obs)):''}</dl>${Tal.tem(f)?`<div class="tal-croqui"><svg viewBox="${Tal.caixa(Tal.pts(f))}" role="img" aria-label="Croqui do talhão"><polygon points="${Tal.cam(Tal.pts(f))}"/></svg></div><p class="mut">Croqui feito à mão, não é medida oficial.</p>`:''}</section>
 <div>${falta.length?`<section class="cx"><h2>O que falta informar</h2>${falta.map(([t,a,r])=>`<div class="ln falta"><span>${esc(t)}</span><button data-a="${a}">${r}</button></div>`).join('')}</section>`:''}
 <section class="cx"><h2>Próximas tarefas e operações</h2>${fut.length?fut.map(q=>linha(`<a href="#${esc(q.href)}">${esc(q.n)}</a><br><small>${q.q}</small>`,`${D(q.data)||'Sem data'}${q.data&&q.data<hoje()?' <span class="ruim">atrasada</span>':''}`)).join(''):'<p class="mut">Nada planejado para este talhão.</p>'}<div class="ac"><a class="bt" href="#agenda">Abrir agenda</a></div></section></div></div>
 <div class="duo"><section class="cx"><h2>Últimas atividades</h2>${ultimas.length?ultimas.map(e=>linha(`<a href="#${esc(e.href)}">${esc(e.titulo)}</a><br><small>${esc(Tal.TIPOEV[e.tipo])}${e.valor!==null?', '+R(e.valor):''}</small>`,D(e.data))).join('')+`<div class="ac"><a class="bt" href="#talhoes-${esc(id)}-historico">Ver histórico</a></div>`:'<p class="mut">Nenhuma atividade nesta safra.</p>'}</section>
 <section class="cx"><h2>Chuvas</h2>${ch.l.length?`<p>${desde?`<b>${N(soma(desde,r=>r.mm),1)} mm</b> do plantio até ${fim?'a colheita':'hoje'}, medidos ${esc(ch.onde)}.`:'Medidas '+esc(ch.onde)+'. Informe o plantio para somar a chuva da safra.'}</p>${ch.l.slice(0,4).map(r=>linha(D(r.data),N(r.mm,1)+' mm')).join('')}`:'<p class="mut">Nenhuma chuva anotada para este local.</p>'}<div class="ac"><a class="bt" href="#chuvas">${ch.l.length?'Ver chuvas':'Anotar chuva'}</a></div></section></div>`;
 const faz={talhao:()=>Tal.formTalhao(Cad.talhao(id)),safra:()=>Tal.formSafra(Cad.talhao(id),s),ligar:()=>Tal.ligarGasto(id,s),
  gasto:()=>Lanc.form({tipo:'despesa',talhao:id,safra:s,cultura:d.cultura||'',...(f.propriedade?{propriedade:f.propriedade}:{})}),
  colheita:()=>Pag.m.operacoes.form({talhao:id,safra:s,tipo:'colheita'},{fixo:'colheita'})};
 $$('[data-a]',box).forEach(b=>b.onclick=()=>faz[b.dataset.a]())}});
}
