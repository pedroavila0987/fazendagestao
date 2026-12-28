// FINANCEIRO: livro de lançamentos e classificação em lote (#financeiro-sem-categoria).
// O filtro trabalha nas PARTES do lançamento (Fin.filtra). Num rateio, só a parte que bate entra na linha e nos totais.
{
const VAZIO={busca:'',tipo:'',dep:'',cat:'',sit:'',origem:'',conta:''};
const st={...VAZIO,ordem:'data-',lim:80,filtrosAbertos:false,sel:new Set,novaCat:'',gravando:false};
const TIPOS={despesa:'Despesa',receita:'Receita',entrada:'Entrou no banco',saida:'Saiu do banco',transferencia:'Transferência'};
const ORIGEM={manual:'Digitado',ia:'Por frase',importacao:'Extrato importado'};
const temCat=id=>!!id&&Cad.cats().some(c=>c.id===id);
const semCat=p=>p.tipo!=='transferencia'&&!temCat(p.cat);
const soTipo=(ps,t)=>soma(ps.filter(p=>p.tipo===t),p=>p.valor);
const docsPorTx=()=>{const m=new Map,pos=(k,d)=>{const l=m.get(k)||[];if(!l.includes(d))m.set(k,[...l,d])};
 for(const d of DB.lista('documents'))if(d.tx)pos(d.tx,d);
 for(const t of Fin.todos())for(const i of t.docs||[]){const d=DB.pega('documents',i);if(d)pos(t.id,d)}return m};
const contasDe=t=>[...new Set([...(t.parcelas||[]).flatMap(p=>(p.pags||[]).map(g=>g.conta||'')),...(t.contaDest?[t.contaDest]:[])])];

// texto pesquisável de cada parte, refeito só quando o banco muda
let blobVer=-1,blobs=new WeakMap;
const blob=p=>{if(blobVer!==DB.ver){blobVer=DB.ver;blobs=new WeakMap}let b=blobs.get(p);
 if(!b){const t=p.tx,v=x=>R(x)+' '+x/100+' '+String(x/100).replace('.',',');b=low([t.desc,t.pessoa,t.obs,t.textoOriginal,Cad.cat(p.cat).nome,Cad.cat(p.cat).grupo,...Cad.vinculos(p),...contasDe(t).map(c=>Cad.conta(c)?.nome),D(p.data),v(p.valor),v(t.valor)].filter(Boolean).join(' '));blobs.set(p,b)}return b};

function partes(sem){const q=low(st.busca).split(/\s+/).filter(Boolean),f={...App.f(),tipo:st.tipo,dep:st.dep==='_sem'?'':st.dep,cat:st.cat==='_sem'?'':st.cat};
 return Fin.filtra(f).filter(p=>(!(sem||st.cat==='_sem')||semCat(p))&&(st.dep!=='_sem'||!DEPS[p.dep])&&(!st.sit||(st.sit==='falta'?Fin.aberto(p.tx)>0:Fin.status(p.tx)===st.sit))&&(!st.origem||(p.tx.origem||'manual')===st.origem)&&(!st.conta||contasDe(p.tx).includes(st.conta==='_sem'?'':st.conta))&&q.every(w=>blob(p).includes(w)))}
// uma linha por lançamento, com a soma das partes que bateram
function linhas(ps){const m=new Map;for(const p of ps){const l=m.get(p.tx.id);l?(l.ps.push(p),l.valor+=p.valor):m.set(p.tx.id,{tx:p.tx,data:p.data,tipo:p.tipo,valor:p.valor,ps:[p]})}
 const [k,s]=[st.ordem.slice(0,-1),st.ordem.endsWith('-')?-1:1],nova=(a,b)=>b.data.localeCompare(a.data)||(b.tx.criadoEm||'').localeCompare(a.tx.criadoEm||'');
 return[...m.values()].sort(k==='valor'?(a,b)=>s*(a.valor-b.valor)||nova(a,b):(a,b)=>-s*nova(a,b))}

const totais=ps=>{const rec=soTipo(ps,'receita'),des=soTipo(ps,'despesa'),inv=soma(ps.filter(p=>p.tipo==='despesa'&&p.dep==='patrimonio'),p=>p.valor),ent=soTipo(ps,'entrada'),sai=soTipo(ps,'saida'),tra=soTipo(ps,'transferencia');return{rec,des,inv,ent,sai,tra}};
const banco=t=>[t.ent&&'entrou '+R(t.ent),t.sai&&'saiu '+R(t.sai),t.tra&&'transferido '+R(t.tra)].filter(Boolean).join(', ');
const unicos=a=>[...new Set(a.filter(Boolean))].join(', ');

const COLS=sem=>[
 {t:'Data',c:l=>D(l.data)},
 {t:'Descrição',p:1,c:l=>{const tx=`<span>${esc(l.tx.desc)}<small>${esc(unicos(l.ps.map(p=>temCat(p.cat)||p.tipo!=='transferencia'?Cad.cat(p.cat).nome:'')))}${l.tx.pessoa?', '+esc(l.tx.pessoa):''}${l.tx.rateio?.length?', dividido em '+l.tx.rateio.length:''}</small></span>`;return sem?`<span class="marca"><label><input type="checkbox" data-s="${esc(l.tx.id)}" aria-label="Selecionar ${esc(l.tx.desc)}" ${st.sel.has(l.tx.id)?'checked':''}></label>${tx}</span>`:tx}},
 {t:'Vínculos',c:l=>esc(unicos(l.ps.flatMap(p=>Cad.vinculos(p))))},
 {t:'Situação',c:l=>UI.status(Fin.status(l.tx))},
 {t:'Valor',n:1,c:l=>`<b class="${l.tipo==='receita'||l.tipo==='entrada'?'pos':''}">${l.tipo==='receita'||l.tipo==='entrada'?'+ ':''}${R(l.valor)}</b>${l.valor!==l.tx.valor?`<small>parte de ${R(l.tx.valor)}</small>`:''}${l.tipo==='despesa'||l.tipo==='receita'?'':`<small>${TIPOS[l.tipo]}</small>`}`}];
const tab=(l,sem,id)=>UI.tabela(COLS(sem),l,{id,lim:1e9,ir:x=>'lancamento-'+x.tx.id});

function pintaLista(el,sem){const cx=$('.livro',el),ps=partes(sem),ls=linhas(ps),t=totais(ps),n=Object.keys(VAZIO).filter(k=>k!=='busca'&&st[k]).length;
 $('.nf',el).textContent=n?` (${n})`:'';$('[data-limpa]',el).hidden=!n&&!st.busca;$('[data-csv]',el).disabled=!ps.length;
 $('.tot',el).innerHTML=ls.length?`<p><b>${ls.length===1?'1 lançamento':ls.length+' lançamentos'}</b></p><p>Receitas <b class="pos">${R(t.rec)}</b></p><p>Despesas <b>${R(t.des)}</b></p>${t.rec&&t.des?`<p>Diferença <b class="${t.rec<t.des?'neg':'pos'}">${R(t.rec-t.des)}</b></p>`:''}${t.inv?`<small>As despesas incluem ${R(t.inv)} de investimento em patrimônio.</small>`:''}${banco(t)?`<small>Movimentos do banco, fora da soma: ${banco(t)}.</small>`:''}`:'';
 if(!ls.length){const algum=Fin.todos().length;cx.innerHTML=sem&&!n&&!st.busca?UI.vazio('Tudo classificado neste período.','<a class="bt" href="#financeiro">Voltar ao livro</a>'):algum?UI.vazio('Nada encontrado com esta busca, estes filtros e o período do topo.'):UI.vazio('Nenhum lançamento ainda. Escreva uma frase, como "paguei 500 reais de diesel", ou traga o extrato do banco.','<button class="go" data-novo>Lançar</button><a class="bt" href="#importar">Importar extrato</a>');const b=$('[data-novo]',cx);if(b)b.onclick=()=>Lanc.abrir();if(sem)barraSel(el,ls);return}
 const v=ls.slice(0,st.lim);
 if(st.ordem.startsWith('data')){const meses=new Map,tm=new Map;for(const p of ps){const k=p.data.slice(0,7);tm.has(k)?tm.get(k).push(p):tm.set(k,[p])}for(const l of v){const k=l.data.slice(0,7);meses.has(k)?meses.get(k).push(l):meses.set(k,[l])}
  cx.innerHTML=[...meses].map(([m,l])=>{const x=totais(tm.get(m));return`<section class="mes"><div class="mescab"><h2>${esc(nomeMes(m))}</h2><p>${[x.rec&&`Receitas <b class="pos">${R(x.rec)}</b>`,x.des&&`Despesas <b>${R(x.des)}</b>`,!x.rec&&!x.des&&'Só movimentos do banco'].filter(Boolean).join('<br>')}</p></div>${tab(l,sem,'m'+m)}</section>`}).join('')}
 else cx.innerHTML=tab(v,sem,'livro');
 if(ls.length>st.lim){cx.insertAdjacentHTML('beforeend',`<button class="mais">Mostrar mais ${Math.min(80,ls.length-st.lim)} de ${ls.length}</button>`);$('.mais',cx).onclick=()=>{st.lim+=80;pintaLista(el,sem)}}
 if(sem){$$('[data-s]',cx).forEach(c=>c.onchange=()=>{st.sel[c.checked?'add':'delete'](c.dataset.s);barraSel(el,ls)});barraSel(el,ls)}}
const nomeMes=m=>{const s=new Date(m+'-15T12:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});return s[0].toUpperCase()+s.slice(1)};

// ---------- classificação em lote ----------
function barraSel(el,ls){const b=$('.lote',el);b.hidden=!ls.length;if(!ls.length)return;
 const s=ls.filter(l=>st.sel.has(l.tx.id)),dir=new Set(s.map(l=>Fin.sinal(l.tx))),misto=dir.size>1,tipos=!s.length?null:[dir.has(1)?'receita':'despesa',...(s.some(l=>l.tx.rateio?.length)?[]:['neutro'])];
 if(tipos&&st.novaCat&&!tipos.includes(Cad.cat(st.novaCat).tipo))st.novaCat='';
 b.innerHTML=`<div class="ac"><button data-todos>${s.length===ls.length?'Tirar a seleção':'Selecionar '+(ls.length===1?'o único':'todos os '+ls.length)}</button><span class="mut">${s.length===1?'1 selecionado':s.length+' selecionados'}, ${R(soma(s,l=>l.valor))}</span></div>${misto?'<p class="ruim">Escolha só entradas ou só saídas de cada vez.</p>':`<div class="ac"><select aria-label="Categoria para os selecionados" ${s.length?'':'disabled'}>${UI.opsCat(st.novaCat,tipos)}</select><button class="go" ${s.length&&st.novaCat&&!st.gravando?'':'disabled'}>${st.gravando?'Salvando…':'Classificar'+(s.length?' '+s.length:'')}</button></div>`}`;
 $('[data-todos]',b).onclick=()=>{const tirar=s.length===ls.length;for(const l of ls)st.sel[tirar?'delete':'add'](l.tx.id);$$('[data-s]',el).forEach(c=>c.checked=!tirar);barraSel(el,ls)};
 const sel=$('select',b);if(!sel)return;sel.onchange=()=>{st.novaCat=sel.value;$('.go',b).disabled=!sel.value||st.gravando};
 $('.go',b).onclick=()=>classifica(s.map(l=>l.tx.id),st.novaCat,el,ls)}
async function classifica(ids,cat,el,ls){if(st.gravando)return;st.gravando=true;barraSel(el,ls);const c=Cad.cat(cat),antes=[];
 try{for(const id of ids){const t=Fin.pega(id);if(!t)continue;const n={...t},v={cat,dep:c.dep};
   if(t.rateio?.length)n.rateio=t.rateio.map(r=>temCat(r.cat??t.cat)?r:{...r,...v});
   else{Object.assign(n,v);n.tipo=c.tipo==='neutro'?(Fin.sinal(t)>0?'entrada':'saida'):c.tipo}
   if(!await Fin.lancar(n,{motivo:'Classificado como '+c.nome}))break;antes.push(t);st.sel.delete(id)}}
 finally{st.gravando=false}
 if(antes.length===ids.length)st.novaCat='';
 if(antes.length)UI.aviso((antes.length===1?'1 lançamento classificado':antes.length+' lançamentos classificados')+' em '+c.nome+(antes.length<ids.length?'. Os outros '+(ids.length-antes.length)+' não foram salvos.':'.'),antes.length<ids.length?'erro':'',{rot:'Desfazer',fn:async()=>{for(const t of antes)if(!await DB.salva('financial_transactions',t,{motivo:'Classificação desfeita'}))return;UI.aviso('Classificação desfeita.')}});
 App.pinta()}

// ---------- CSV: uma linha por parte, para o rateio não duplicar. Também usado por #categorias ----------
function csv(ps,nome){const dx=docsPorTx(),C=c=>Cad.conta(c)?.nome||'';return UI.csv(nome+'-'+hoje()+'.csv',[['Data','Tipo','Descrição','Pessoa','Categoria','Grupo','Departamento','Safra','Talhão','Máquina','Lote','Valor','Valor total do lançamento','Situação','Origem','Conta','Documento','Observação'],
 ...[...ps].sort((a,b)=>b.data.localeCompare(a.data)).map(p=>{const t=p.tx,c=Cad.cat(p.cat);return[D(p.data),TIPOS[p.tipo]||p.tipo,t.desc,t.pessoa||'',c.nome,c.grupo,DEPS[p.dep]?.n||'',p.safra?Cad.safra(p.safra)?.nome||p.safra:'',Cad.nome('fields',p.talhao),Cad.nome('machines',p.maquina),Cad.nome('livestock_lots',p.lote),p.valor/100,t.valor/100,Fin.STATUS[Fin.status(t)],ORIGEM[t.origem||'manual']||t.origem,unicos(contasDe(t).map(C)),(dx.get(t.id)||[]).map(d=>d.nome).join(', '),t.obs||'']})])}

Pag.reg('financeiro',{titulo:'Livro de lançamentos',menu:'financeiro',usaFiltro:true,csv,docsPorTx,TIPOS,render(el,arg){
 const sem=arg==='sem-categoria',f=App.f(),r=Fin.resumo(f),ob=Fin.obrigacoes(),ab=t=>soma(ob.filter(o=>o.tipo===t),o=>o.aberto),ns=new Set(Fin.filtra(f).filter(semCat).map(p=>p.tx.id)).size;
 const s=(k,rot,ops)=>`<label>${rot}<select data-f="${k}">${ops}</select></label>`;
 el.innerHTML=UI.cab(sem?'Sem categoria':'Livro de lançamentos',esc(App.fTexto())+(sem?'. Marque os que são do mesmo tipo e escolha a categoria. O departamento passa a ser o da categoria.':''),(sem?'<a class="bt" href="#financeiro">Voltar ao livro</a>':'<a class="bt" href="#categorias">Categorias</a>')+`<button data-csv>${ico('baixar')}Exportar</button>`)
 +(sem?'':UI.kpis([{rot:'Receitas',val:R(r.receitas),tom:'bom'},{rot:'Despesas',val:R(r.despesas),sub:'sem os investimentos'},{rot:'Resultado',val:R(r.resultado),tom:r.resultado<0?'ruim':'bom',sub:'receitas menos despesas'},{rot:'Investimentos',val:R(r.investimentos),sub:'terra, máquinas e obras',ir:'categorias-d-patrimonio'},{rot:'Falta pagar',val:R(ab('pagar')),sub:'todas as datas',ir:'contas',tom:'ouro'},{rot:'Falta receber',val:R(ab('receber')),sub:'todas as datas',ir:'contas'}])
  +(ns?`<a class="aviso-sem" href="#financeiro-sem-categoria">${ico('alerta')}<span><b>${ns===1?'1 lançamento sem categoria':ns+' lançamentos sem categoria'}</b><small>Classifique vários de uma vez</small></span>${ico('seta')}</a>`:''))
 +`<div class="cx ferr"><div class="linha"><input type="search" data-busca aria-label="Buscar no livro" placeholder="Buscar: descrição, pessoa, valor…" value="${esc(st.busca)}"><select data-f="ordem" aria-label="Ordem">${UI.ops([['data-','Mais novos primeiro'],['data+','Mais antigos primeiro'],['valor-','Maior valor primeiro'],['valor+','Menor valor primeiro']],st.ordem)}</select></div>
 <details ${st.filtrosAbertos?'open':''}><summary>Filtros<span class="nf"></span></summary><div class="grade">${s('tipo','Tipo',UI.ops(Object.entries(TIPOS),st.tipo,'Todos'))}${s('dep','Departamento',UI.ops([...Object.entries(DEPS).map(([k,d])=>[k,d.n]),['_sem','Sem departamento']],st.dep,'Todos'))}${sem?'':s('cat','Categoria',UI.opsCat(st.cat,null,'Todas').replace('</option>',`</option><option value="_sem" ${st.cat==='_sem'?'selected':''}>Sem categoria</option>`))}${s('sit','Situação',UI.ops([...Object.entries(Fin.STATUS),['falta','Tudo que falta quitar']],st.sit,'Todas'))}${s('origem','Origem',UI.ops(Object.entries(ORIGEM),st.origem,'Todas'))}${s('conta','Conta',UI.ops([...DB.lista('accounts').map(c=>[c.id,c.nome]),['_sem','Pago sem informar a conta']],st.conta,'Todas'))}</div></details>
 <button class="lk" data-limpa hidden>Limpar busca e filtros</button><div class="tot" aria-live="polite"></div></div>${sem?'<div class="cx lote"></div>':''}<div class="livro"></div>`;
 if(sem)st.cat='';
 const muda=()=>{st.lim=80;pintaLista(el,sem)};
 $('[data-busca]',el).oninput=e=>{st.busca=e.target.value;muda()};
 $$('[data-f]',el).forEach(e=>e.onchange=()=>{st[e.dataset.f]=e.value;muda()});
 $('details',el).ontoggle=e=>st.filtrosAbertos=e.target.open;
 $('[data-limpa]',el).onclick=()=>{Object.assign(st,VAZIO,{lim:80});App.pinta()};
 $('[data-csv]',el).onclick=()=>csv(partes(sem),sem?'sem-categoria':'lancamentos');
 pintaLista(el,sem)}});
}
