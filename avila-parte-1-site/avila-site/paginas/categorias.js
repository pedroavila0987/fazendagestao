// CATEGORIAS: visão de todas (#categorias) e página própria de departamento (d-), grupo (g-) ou categoria.
// Departamento vale o do lançamento (p.dep), igual ao resto do aplicativo. Assim a soma das linhas é sempre Fin.total do período.
{
const st={busca:'',soMov:false,dep:'',depDe:'',valor:'',det:'',sent:'',de:''};
const NOMES={despesa:'Despesas',receita:'Receitas',entrada:'Entrou no banco',saida:'Saiu do banco',transferencia:'Transferido entre contas'};
const CORES={despesa:'var(--verde2)',receita:'var(--ouro2)',entrada:'var(--verde2)',saida:'var(--ouro2)',transferencia:'var(--mut)'};
const catOk=id=>!!id&&Cad.cats().some(c=>c.id===id),depOk=d=>DEPS[d]?d:'';
const sm=ps=>soma(ps,p=>p.valor),pct=(v,t)=>t?N(v/t*100,1)+'%':'';
const linkCat=id=>id?'categorias-'+id:'financeiro-sem-categoria';
const nomeCat=id=>id?Cad.cat(id).nome:'Sem categoria';
const barras=(l,t)=>UI.barras(l,{max:Math.max(1,t),fmt:v=>`${R(v)} <small>${pct(v,t)}</small>`});
const porCat=ps=>agrupa(ps,p=>p.cat||'',p=>p.valor);

// ---------- visão geral ----------
// Blocos: cada parte do período cai em exatamente um bloco.
function blocos(ps){const cats=Cad.cats().filter(c=>!c.oculta),b=[];
 for(const d of[...Object.keys(DEPS),'']){const l=ps.filter(p=>p.tipo==='despesa'&&depOk(p.dep)===d);if(!d&&!l.length)continue;b.push({id:d,nome:d?DEPS[d].n:'Sem departamento',ir:d&&'categorias-d-'+d,ps:l,cats:cats.filter(c=>c.dep===d&&c.tipo!=='receita'&&c.tipo!=='neutro'),nota:d==='patrimonio'?'Investimento. Fica fora das despesas do dia a dia.':d?'':'Escolha a categoria destes lançamentos para eles irem para a área certa.'})}
 b.push({id:'receita',nome:'Receitas',ps:ps.filter(p=>p.tipo==='receita'),cats:cats.filter(c=>c.tipo==='receita'),nota:'O que a fazenda vendeu ou recebeu. Não entra na soma das despesas.'});
 b.push({id:'banco',nome:'Movimentos do banco',ps:ps.filter(p=>!['despesa','receita'].includes(p.tipo)),cats:cats.filter(c=>c.tipo==='neutro'),nota:'Dinheiro que passou pela conta sem ser gasto nem venda, como empréstimo e transferência. Não muda o resultado.'});
 return b}
function pintaGeral(el){const q=low(st.busca).split(/\s+/).filter(Boolean),bate=(id,b)=>{const c=Cad.cat(id),t=low([nomeCat(id),c.grupo,b.nome,...(c.pal||[])].join(' '));return q.every(w=>t.includes(w))};
 const h=blocos(Fin.filtra(App.f())).map(b=>{const tot=sm(b.ps),val=new Map(porCat(b.ps)),casa=b.cats.map(c=>c.id),g=new Map;
  const poe=(k,id)=>{if(bate(id,b)&&(!st.soMov||val.get(id)))g.set(k,[...(g.get(k)||[]),id])};
  for(const c of b.cats)poe(c.grupo||'Outros',c.id);
  for(const id of val.keys())if(!casa.includes(id)){const c=Cad.cat(id);poe(catOk(id)?(c.dep===b.id?c.grupo:'Categorias de outras áreas'):'Falta classificar',id)}
  if(!g.size)return'';
  const unico=b.id==='receita'||b.id==='banco';
  return`<section class="cx dep"><div class="depcab"><div><h2>${b.ir?`<a href="#${b.ir}">${esc(b.nome)}</a>`:esc(b.nome)}</h2>${b.nota?`<small>${b.nota}</small>`:''}</div><b>${R(tot)}</b></div><div class="grupos">${[...g].map(([k,ids])=>{const com=ids.filter(i=>val.get(i)).sort((x,y)=>val.get(y)-val.get(x)),semv=ids.filter(i=>!val.get(i)).sort((x,y)=>nomeCat(x).localeCompare(nomeCat(y),'pt-BR')),proprio=b.ir&&Cad.cat(ids[0]).dep===b.id&&catOk(ids[0]);
   return`<div class="grupo">${unico?'':`<h3>${proprio?`<a href="#categorias-${Cad.grupoId(b.id,k)}">${esc(k)}</a>`:esc(k)}<span>${com.length?R(soma(com,i=>val.get(i))):''}</span></h3>`}${barras(com.map(i=>[nomeCat(i),val.get(i),linkCat(i)]),tot)}${semv.length?`<div class="semmov">${semv.map(i=>`<a href="#${esc(linkCat(i))}">${esc(nomeCat(i))}</a>`).join('')}</div>`:''}</div>`}).join('')}</div></section>`}).join('');
 $('.lista',el).innerHTML=h||UI.vazio(q.length?'Nenhuma categoria com esse nome.':'Nenhum movimento neste período.')}
function geral(el){const f=App.f(),d=Fin.total({...f,tipo:'despesa'}),r=Fin.total({...f,tipo:'receita'}),inv=Fin.total({...f,tipo:'despesa',inv:true});
 el.innerHTML=UI.cab('Categorias',esc(App.fTexto())+'. A barra mostra o peso de cada categoria dentro da área.','<a class="bt" href="#config">Criar ou mudar categorias</a>')
 +UI.kpis([{rot:'Total de despesas',val:R(d),sub:inv?'inclui '+R(inv)+' de investimento':''},{rot:'Total de receitas',val:R(r),tom:'bom'}])
 +`<div class="busca"><input type="search" aria-label="Buscar categoria" placeholder="Buscar categoria, como filtro ou adubo" value="${esc(st.busca)}"><label class="ck"><input type="checkbox" ${st.soMov?'checked':''}><span>Só com movimento</span></label></div><div class="lista"></div>`;
 $('[type=search]',el).oninput=e=>{st.busca=e.target.value;pintaGeral(el)};$('[type=checkbox]',el).onchange=e=>{st.soMov=e.target.checked;pintaGeral(el)};pintaGeral(el)}

// ---------- página própria ----------
function escopo(arg){const cats=Cad.cats();
 if(arg.startsWith('d-')&&DEPS[arg.slice(2)]){const dep=arg.slice(2);return{k:'d',nome:DEPS[dep].n,sub:dep==='patrimonio'?'Departamento, tratado como investimento':'Departamento',f:{dep},tipo:'despesa',dep}}
 const g=arg.startsWith('g-')&&cats.find(c=>Cad.grupoId(c.dep,c.grupo)===arg);
 if(g)return{k:'g',nome:g.grupo,sub:'Grupo de '+(DEPS[g.dep]?.n||'categorias'),f:{grupo:arg},tipo:g.tipo,dep:g.dep};
 const c=cats.find(c=>c.id===arg);if(c)return{k:'c',nome:c.nome,sub:c.tipo==='neutro'?'Movimento do banco. Não é gasto nem venda.':(c.tipo==='receita'?'Receita, ':'')+(DEPS[c.dep]?.n||'')+(c.tipo==='receita'?'':', '+c.grupo),f:{cat:arg},tipo:c.tipo,dep:c.dep,cat:c};
 if(Fin.filtra({cat:arg}).length)return{k:'c',nome:'Categoria removida',sub:'Os lançamentos continuam guardados. Escolha outra categoria para eles.',f:{cat:arg},tipo:'despesa',dep:'',removida:true};
 return null}
const ymMais=(ym,n)=>maisMeses(ym+'-01',n).slice(0,7),nMeses=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+ +b.slice(5,7)-+a.slice(5,7)+1;
// Meses do cálculo: do começo do período (ou do primeiro lançamento) até hoje (ou o fim do período)
function meses(ps,f){if(!ps.length)return[];const ds=ps.map(p=>p.data).sort(),h=hoje(),fim=f.ate&&f.ate<h?f.ate:h,a=(f.de||ds[0]).slice(0,7),z=[fim,ds.at(-1)].sort()[1].slice(0,7);return Array.from({length:Math.max(1,nMeses(a,z))},(_,i)=>ymMais(a,i))}

function ficha(el,arg){const e=escopo(arg);if(!e){el.innerHTML=UI.cab('Categoria')+UI.vazio('Esta categoria não existe mais.','<a class="bt" href="#categorias">Ver todas as categorias</a>');return}
 if(st.de!==arg)Object.assign(st,{de:arg,dep:'',valor:'',det:'',sent:''});
 const neutro=e.tipo==='neutro',f=App.f(),todas=Fin.filtra({...f,...e.f}),pri=ps=>neutro?ps:ps.filter(p=>p.tipo===e.tipo),ps=pri(todas),sempre=pri(Fin.filtra(e.f)),nTx=new Set(sempre.map(p=>p.tx.id)).size,tot=sm(ps),ms=meses(ps,f),extra=neutro?[]:todas.filter(p=>p.tipo!==e.tipo);
 // participação: a parte desta categoria que está no departamento dela, sobre o total do departamento
 const [num,den,onde]=neutro||e.removida?[0,0,'']:e.tipo==='receita'?[tot,Fin.total({...f,tipo:'receita'}),'de todas as receitas']:e.k==='d'?[tot,Fin.total({...f,tipo:'despesa'}),'de todas as despesas']:[Fin.total({...f,...e.f,dep:e.dep,tipo:'despesa'}),Fin.total({...f,dep:e.dep,tipo:'despesa'}),'das despesas de '+DEPS[e.dep]?.n];
 const k=[{rot:'Desde sempre',val:R(sm(sempre)),sub:nTx===1?'1 lançamento':nTx+' lançamentos'},{rot:'No período',val:R(tot),sub:esc(App.fTexto())}];
 if(neutro)for(const t of['entrada','saida','transferencia']){const x=ps.filter(p=>p.tipo===t);if(x.length)k.push({rot:NOMES[t],val:R(sm(x)),sub:'no período'})}
 if(den)k.push({rot:'Participação',val:pct(num,den),sub:esc(onde)});
 if(ms.length)k.push({rot:'Média por mês',val:R(Math.round(tot/ms.length)),sub:`total dividido por ${ms.length===1?'1 mês':ms.length+' meses'}`});
 const tipos=neutro?['entrada','saida','transferencia'].filter(t=>ps.some(p=>p.tipo===t)):[e.tipo],mg=ms.slice(-24);
 const quebra=(tit,campo,nome,ir,sem)=>{if(!ps.some(p=>campo(p)))return'';return`<section class="cx"><h2>${tit}</h2>${barras(agrupa(ps,campo,p=>p.valor).map(([i,v])=>[i?nome(i):sem,v,i&&ir?ir(i):'']),tot)}</section>`};
 const dentro=e.k==='d'?`<section class="cx"><h2>Por grupo</h2>${barras([...agrupa(ps,p=>{const c=Cad.cat(p.cat);return catOk(p.cat)?Cad.grupoId(c.dep,c.grupo):''},p=>p.valor)].map(([g,v])=>{const c=g&&Cad.cats().find(c=>Cad.grupoId(c.dep,c.grupo)===g);return[g?c.grupo+(c.dep===e.dep?'':' ('+(DEPS[c.dep]?.n||'outra área')+')'):'Sem categoria',v,g?'categorias-'+g:'financeiro-sem-categoria']}),tot)}</section>`:'';
 const cats=e.k==='c'?'':`<section class="cx"><h2>Por categoria</h2>${barras(porCat(ps).map(([i,v])=>[nomeCat(i),v,linkCat(i)]),tot)}</section>`;
 const depsL=[...new Set(todas.map(p=>depOk(p.dep)))],voltar=e.k==='c'&&e.cat&&e.tipo==='despesa'?['categorias-'+Cad.grupoId(e.dep,e.cat.grupo),e.cat.grupo]:e.k==='g'&&e.tipo==='despesa'?['categorias-d-'+e.dep,DEPS[e.dep]?.n]:null;
 el.innerHTML=`<nav class="trilha"><a href="#categorias">Categorias</a>${voltar?` / <a href="#${esc(voltar[0])}">${esc(voltar[1])}</a>`:''}</nav>`
 +UI.cab(esc(e.nome),esc(e.sub),`<button data-csv ${todas.length?'':'disabled'}>${ico('baixar')}Exportar</button>`)+UI.kpis(k)
 +(extra.length?`<p class="mut">Também há aqui ${Object.keys(NOMES).filter(t=>extra.some(p=>p.tipo===t)).map(t=>NOMES[t].toLowerCase()+' de '+R(sm(extra.filter(p=>p.tipo===t)))).join(' e ')}. Aparece na lista, mas não entra nos totais acima.</p>`:'')
 +(e.cat&&!e.cat.oculta?aqui(e):'')
 +(ps.length?`<section class="cx"><h2>Mês a mês</h2>${UI.colunas(mg.map(mesNome),tipos.map(t=>({n:NOMES[t],cor:CORES[t],v:mg.map(m=>sm(ps.filter(p=>p.tipo===t&&p.data.startsWith(m))))})))}${ms.length>24?'<small>Mostra os últimos 24 meses. A média usa todos.</small>':''}</section>`:'')
 +`<div class="duo">${ps.length?dentro+cats:''}${e.k==='d'||depsL.length<2?'':quebra('Por departamento',p=>depOk(p.dep),d=>DEPS[d].n,d=>'categorias-d-'+d,'Sem departamento')}${quebra('Por safra',p=>p.safra,i=>Cad.safra(i)?.nome||i,i=>'lavouras-'+i,'Sem safra')}${quebra('Por máquina',p=>p.maquina,i=>Cad.nome('machines',i)||'Máquina removida',i=>'maquinas-'+i,'Sem máquina informada')}${quebra('Por pessoa',p=>(p.tx.pessoa||'').trim(),i=>i,null,'Sem pessoa informada')}</div>`
 +`<section><div class="listacab"><h2>Lançamentos</h2>${depsL.length>1?`<select aria-label="Departamento" data-dep>${UI.ops(depsL.map(d=>[d||'_sem',DEPS[d]?.n||'Sem departamento']),st.dep,'Todos os departamentos')}</select>`:''}</div><div class="lista"></div></section>`+(e.cat?chaves(e.cat):'');
 const visiveis=()=>todas.filter(p=>!st.dep||(depOk(p.dep)||'_sem')===st.dep),dx=Pag.m.financeiro.docsPorTx();
 if(st.dep&&!depsL.some(d=>(d||'_sem')===st.dep))st.dep='';
 const lista=()=>{const l=visiveis().sort((a,b)=>b.data.localeCompare(a.data));
  $('.lista',el).innerHTML=UI.tabela([{t:'Data',c:p=>D(p.data)},{t:'Descrição',p:1,c:p=>`${esc(p.tx.desc)}${e.k==='c'?p.tx.pessoa?`<small>${esc(p.tx.pessoa)}</small>`:'':`<small>${esc(nomeCat(p.cat))}</small>`}`},{t:'Departamento',c:p=>esc(DEPS[p.dep]?.n||'')},{t:'Máquina',c:p=>esc(Cad.nome('machines',p.maquina))},{t:'Safra',c:p=>p.safra?esc(Cad.safra(p.safra)?.nome||p.safra):''},{t:'Documento',c:p=>(dx.get(p.tx.id)||[]).map(d=>`<a href="#documentos-${esc(d.id)}">${esc(d.nome||'Ver documento')}</a>`).join('<br>')},{t:'Valor',n:1,c:p=>`<b>${R(p.valor)}</b>${p.valor!==p.tx.valor?`<small>parte de ${R(p.tx.valor)}</small>`:''}${p.tipo===e.tipo?'':`<small>${esc(Pag.m.financeiro.TIPOS[p.tipo]||'')}</small>`}`}],l,{id:'cat',ir:p=>'lancamento-'+p.tx.id,vazio:sempre.length?'Nenhum lançamento neste período. Mude o período no topo para ver os outros.':'Nenhum lançamento aqui ainda.',rodape:`<td class="p" colspan="6">Total</td><td class="n">${R(sm(pri(l)))}</td>`})};
 lista();const sd=$('[data-dep]',el);if(sd)sd.onchange=()=>{st.dep=sd.value;UI._lim={};lista()};
 $('[data-csv]',el).onclick=()=>Pag.m.financeiro.csv(visiveis(),slugId(e.nome));
 if(e.cat&&!e.cat.oculta)ligaAqui(el,e)}

// ---------- lançar aqui ----------
const TRANSF='banco-transferencia-entre-contas';
function aqui(e){const c=e.cat,sent=st.sent||(c.id==='banco-pagamento-de-financiamento'?'saida':'entrada');
 return`<form class="cx aqui" novalidate><h2>Lançar aqui</h2><div class="campos">${UI.campo({id:'aquiValor',rot:'Valor em reais',tipo:'dinheiro'})}${UI.campo({id:'aquiDet',rot:'Detalhe (opcional)',ph:'O que foi, de quem'})}${c.tipo==='neutro'&&c.id!==TRANSF?UI.campo({id:'aquiSent',rot:'O dinheiro',tipo:'select',ops:[['entrada','Entrou na conta'],['saida','Saiu da conta']],val:sent}):''}<button class="go">Continuar</button></div><p class="erro" role="alert" hidden></p></form>`}
function ligaAqui(el,e){const f=$('.aqui',el),x=f.elements,c=e.cat;x.aquiValor.value=st.valor;x.aquiDet.value=st.det;
 f.oninput=()=>{st.valor=x.aquiValor.value;st.det=x.aquiDet.value;if(x.aquiSent)st.sent=x.aquiSent.value};
 f.onsubmit=ev=>{ev.preventDefault();const valor=Math.round(nume(x.aquiValor.value)*100),er=$('.erro',f);er.hidden=valor>0;if(!(valor>0)){er.textContent='Informe o valor.';x.aquiValor.focus();return}
  const tipo=c.tipo!=='neutro'?c.tipo:c.id===TRANSF?'transferencia':x.aquiSent.value;
  Lanc.form({tipo,cat:c.id,dep:c.dep,valor,desc:x.aquiDet.value.trim()},{aoSalvar(){st.valor=st.det='';const g=$('.pag-categorias .aqui');if(g){g.elements.aquiValor.value='';g.elements.aquiDet.value=''}}})}}
function chaves(c){const r=DB.lista('classification_rules').filter(r=>r.cat===c.id&&r.ativa!==false&&r.pal).map(r=>r.pal),l=[...new Set([...r,...(c.pal||[])].map(x=>String(x).trim()).filter(Boolean))];
 return`<section class="cx chaves"><h2>Palavras que trazem para cá</h2>${l.length?`<p>${l.map(p=>UI.etq(p)).join(' ')}</p>`:'<p class="mut">Nenhuma palavra cadastrada.</p>'}<small>Quando a frase ou o extrato tem uma destas palavras, o aplicativo sugere esta categoria.</small><a class="bt" href="#config">Mudar as palavras</a></section>`}

Pag.reg('categorias',{titulo:'Categorias',menu:'financeiro',usaFiltro:true,blocos,render(el,arg){arg?ficha(el,arg):geral(el)}});
}
