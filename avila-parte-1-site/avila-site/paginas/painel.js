// PAINEL GERAL: página inicial. Só lê dados; todo total de dinheiro vem de Fin.
{
const val=c=>Math.abs(c)>=1e8?Rk(c):R(c);
const qt=(n,um,varios)=>n+' '+(n===1?um:varios);
const sec=(tit,corpo,{lk='',sub='',cx=true,cls=''}={})=>`<section class="${cx?'cx ':''}${cls}"><div class="tit"><h2>${tit}</h2>${lk}</div>${sub?`<p class="mut">${sub}</p>`:''}${corpo}</section>`;
const lk=(h,t)=>`<a href="#${esc(h)}">${t}</a>`;
const nums=l=>`<dl class="nums">${l.map(([n,v,tom])=>`<div><dt>${n}</dt><dd class="${tom||''}">${v}</dd></div>`).join('')}</dl>`;
const hashCat=c=>c?'categorias-'+c:'painel-classificar';

/* ---- topo ---- */
const topo=()=>{const s=Cad.safraAtiva();return`<header class="topo"><div class="txt"><h1>Painel geral</h1><p>Safra ${esc(s.nome)}. Hoje é ${D(hoje())}.</p></div><div class="lanc"></div></header>`};
function ligaTopo(el){const b=$('.lanc',el);try{Lanc.barra?.(b,{grande:true})}catch(e){console.warn(e)}
 if(!b.childElementCount){b.innerHTML=`<button class="go">${ico('add')}Lançar gasto ou venda</button>`;$('button',b).onclick=()=>Lanc.abrir()}}

/* ---- primeiros passos: cada um se marca sozinho pelos dados ---- */
function passos(){const s=Cad.safraAtiva();return[
 {ok:Fin.todos().length>0,t:'Lançar o primeiro gasto',d:'Escreva como fala: "paguei 500 de diesel".',ir:''},
 {ok:!s.virtual&&s.areaPlantada>0,t:'Confirmar a safra '+esc(s.nome)+' e a área',d:'Com a área plantada, aparece o custo por hectare.',ir:'lavouras-'+s.id},
 {ok:DB.lista('accounts').length>0,t:'Cadastrar suas contas e o caixa',d:'Só nome e saldo. Nunca pedimos senha.',ir:'bancos'},
 {ok:DB.lista('import_batches').length>0,t:'Trazer o extrato do banco',d:'Você confere cada linha antes de salvar.',ir:'importar'},
 {ok:DB.lista('machines').length>0,t:'Cadastrar as máquinas',d:'Para saber quanto cada uma gasta.',ir:'maquinas'}]}
function htmlPassos(temDados){const p=passos(),f=p.filter(x=>x.ok).length;if(f===p.length||(temDados&&DB.conf().painelPassos===false))return'';const prox=p.findIndex(x=>!x.ok);
 return sec(temDados?'Falta para completar':'Primeiros passos',`<ol class="passos">${p.map((x,i)=>{if(temDados&&x.ok)return'';const m=`<i>${x.ok?ico('ok'):i+1}</i><span><b>${x.t}</b><small>${x.ok?'Feito':x.d}</small></span>${x.ok?'':ico('seta')}`,c=x.ok?'ok':i===prox?'prox':'';
  return`<li class="${c}">${x.ir?`<a href="#${esc(x.ir)}">${m}</a>`:`<button data-lancar>${m}</button>`}</li>`}).join('')}</ol>`,
  {sub:`${f} de ${p.length} passos feitos. Faça na ordem que quiser.`,cls:'guia',lk:temDados?'<button class="lk" data-esconde>Esconder</button>':''})}

/* ---- indicadores ---- */
function kpisPeriodo(f){const r=Fin.resumo(f);return UI.kpis([
 {rot:'Receitas',val:val(r.receitas),tom:r.receitas?'bom':'',ir:'financeiro'},
 {rot:'Despesas',val:val(r.despesas),sub:r.investimentos?'Sem os investimentos':'',ir:'categorias'},
 {rot:'Resultado',val:val(r.resultado),sub:'Receitas menos despesas',tom:r.resultado<0?'ruim':r.resultado>0?'bom':'',ir:'relatorios'},
 ...(r.investimentos?[{rot:'Investimentos',val:val(r.investimentos),sub:'Terra, máquinas e obras',tom:'ouro',ir:'categorias-d-patrimonio'}]:[])])}
function kpisHoje(ob){const l=[],cs=DB.lista('accounts').filter(c=>c.tipo!=='cartao'&&!c.arquivado);
 if(cs.length){const s=soma(cs,c=>Fin.saldo(c.id,hoje()));l.push({rot:'Saldo nas contas',val:val(s),sub:cs.length===1?esc(cs[0].nome):cs.length+' contas, sem cartão',tom:s<0?'ruim':'',ir:'bancos'})}
 if(Fin.todos().length)for(const[tipo,rot,atras]of[['pagar','A pagar','vencidos'],['receber','A receber','atrasados']]){const a=ob.filter(o=>o.tipo===tipo),v=soma(a.filter(o=>o.status==='vencido'),o=>o.aberto);
  l.push({rot,val:val(soma(a,o=>o.aberto)),sub:v?`<em>${val(v)} ${atras}</em>`:a.length?qt(a.length,'parcela em aberto','parcelas em aberto'):'Nada em aberto',ir:'contas'})}
 return l.length?UI.kpis(l):''}

/* ---- precisa da sua atenção ---- */
const semCat=()=>{const ids=new Set(Cad.cats().map(c=>c.id));return[...new Set(Fin.filtra().filter(p=>p.tipo!=='transferencia'&&!ids.has(p.cat)).map(p=>p.tx))]};
// Revisões: agendadas, ou a próxima marcada numa manutenção feita, enquanto não houver outra que a substitua. Avisa com 30 dias ou 50 horas.
function revisoes(){const h=hoje(),out=[],regs=DB.lista('maintenance_records');for(const m of DB.lista('machines')){if(m.arquivado||/vendid|inativ/i.test(m.situacao||''))continue;
 const rs=regs.filter(r=>r.maquina===m.id),hor=Math.max(+m.horimetro||0,...rs.filter(r=>r.situacao!=='agendada').map(r=>+r.horimetro||0));let pior=null;
 for(const r of rs){const ag=r.situacao==='agendada',dt=ag?r.data||r.proximaData:r.proximaData,ph=+r.proximoHorimetro||0;if(!dt&&!ph)continue;
  if(!ag&&rs.some(q=>q!==r&&q.situacao!=='agendada'&&q.tipo==='preventiva'&&(q.data||'')>(r.data||'')&&(slugId(q.descricao)===slugId(r.descricao)||(dt&&q.data>=dt)||(ph&&+q.horimetro>=ph))))continue;
  const dias=dt?diasEntre(h,dt):Infinity,hs=ph&&hor?ph-hor:Infinity;if(dias>30&&hs>50)continue;
  const x={m,passou:dias<0||hs<0,txt:hs<=50?(hs<0?`passou ${N(-hs,1)} h`:`faltam ${N(hs,1)} h`):dias<0?'era para '+D(dt):'até '+D(dt)};if(!pior||(x.passou&&!pior.passou))pior=x}
 if(pior)out.push(pior)}return out}
function atencao(ob){const h=hoje(),l=[];
 // add: um só leva direto ao registro; vários levam à lista
 const add=(ic,ruim,a,tit,det,um,lista,valor)=>{if(a.length)l.push({ic,ruim,tit:tit(a.length),det:a.slice(0,2).map(det).join('; ')+(a.length>2?' e mais '+(a.length-2):''),ir:a.length===1?um(a[0]):lista,valor})};
 const conta=o=>esc(o.tx.desc)+(o.tx.parcelas.length>1?` (parcela ${o.p.n} de ${o.tx.parcelas.length})`:'')+', '+D(o.venc),tx=o=>'lancamento-'+o.tx.id;
 const ord=[...ob].sort((a,b)=>a.venc.localeCompare(b.venc)),venc=t=>ord.filter(o=>o.tipo===t&&o.status==='vencido'),perto=t=>ord.filter(o=>o.tipo===t&&o.status!=='vencido'&&o.venc<=maisDias(h,7)),contas=(ic,ruim,a,tit)=>add(ic,ruim,a,tit,conta,tx,'contas',soma(a,o=>o.aberto));
 contas('alerta',1,venc('pagar'),n=>qt(n,'conta vencida','contas vencidas'));
 contas('financeiro',1,venc('receber'),n=>qt(n,'recebimento atrasado','recebimentos atrasados'));
 contas('agenda',0,perto('pagar'),n=>qt(n,'conta vence','contas vencem')+' em até 7 dias');
 contas('financeiro',0,perto('receber'),n=>qt(n,'valor a receber','valores a receber')+' em até 7 dias');
 const ta=DB.lista('tasks').filter(t=>!t.feita&&t.data&&t.data<=h).sort((a,b)=>a.data.localeCompare(b.data));
 add('agenda',1,ta.filter(t=>t.data<h),n=>qt(n,'tarefa atrasada','tarefas atrasadas'),t=>esc(t.titulo)+', '+D(t.data),()=>'agenda','agenda');
 add('ok',0,ta.filter(t=>t.data===h),n=>qt(n,'tarefa','tarefas')+' para hoje',t=>esc(t.titulo)+(t.hora?', '+esc(t.hora):''),()=>'agenda','agenda');
 const rv=revisoes(),det=x=>esc(x.m.nome)+', '+x.txt,um=x=>'maquinas-'+x.m.id;
 add('maquinas',1,rv.filter(x=>x.passou),n=>qt(n,'máquina com revisão atrasada','máquinas com revisão atrasada'),det,um,'manutencoes');
 add('maquinas',0,rv.filter(x=>!x.passou),n=>qt(n,'máquina perto da revisão','máquinas perto da revisão'),det,um,'manutencoes');
 add('estoque',0,Est.baixo(),n=>qt(n,'item acabando','itens acabando')+' no estoque',x=>`${esc(x.item.nome)}, ${x.saldo>0?'restam '+N(x.saldo)+' '+esc(x.item.un||''):'sem saldo'}`,x=>'estoque-'+x.item.id,'estoque');
 // boleto e nota já aparecem pelas contas; aqui ficam licença, contrato, CAR e outros
 const dc=DB.lista('documents').filter(d=>d.venc&&!d.tx&&!['nota','comprovante','extrato'].includes(d.tipo)&&d.venc<=maisDias(h,30)).sort((a,b)=>a.venc.localeCompare(b.venc)),dd=d=>esc(d.nome)+', '+D(d.venc);
 add('doc',1,dc.filter(d=>d.venc<h),n=>qt(n,'documento vencido','documentos vencidos'),dd,d=>'documentos-'+d.id,'documentos');
 add('doc',0,dc.filter(d=>d.venc>=h),n=>qt(n,'documento vence','documentos vencem')+' em até 30 dias',dd,d=>'documentos-'+d.id,'documentos');
 add('lupa',0,semCat(),n=>qt(n,'lançamento','lançamentos')+' sem categoria',t=>esc(t.desc)+', '+R(t.valor),t=>'lancamento-'+t.id,'painel-classificar');
 return l.sort((a,b)=>b.ruim-a.ruim)}
const htmlAtencao=l=>l.length?sec('Precisa da sua atenção',`<ul class="avisos">${l.map(x=>`<li><a href="#${esc(x.ir)}" class="${x.ruim?'urg':''}">${ico(x.ic)}<span><b>${x.tit}</b><small>${x.det}</small></span>${x.valor?`<strong>${val(x.valor)}</strong>`:''}${ico('seta')}</a></li>`).join('')}</ul>`):'';

/* ---- gráfico por mês ---- */
function grafico(f){const per=App.filtro.per,atual=hoje().slice(0,7),usa=['ano','livre'].includes(per),b=usa?f:{...f,de:'',ate:''},soma_=t=>new Map(agrupa(Fin.filtra({...b,tipo:t,...(t==='despesa'?{inv:false}:{})}),p=>p.data.slice(0,7),p=>p.valor)),r=soma_('receita'),d=soma_('despesa'),com=[...r.keys(),...d.keys()].sort();if(!com.length)return'';
 let fim=usa?com.at(-1):atual,ini=usa?(f.de||com[0]).slice(0,7):maisMeses(atual+'-01',-11).slice(0,7);if(usa&&atual>fim&&(!f.ate||atual<=f.ate.slice(0,7)))fim=atual;
 let ms=[];for(let m=ini;m<=fim&&ms.length<600;m=maisMeses(m+'-01',1).slice(0,7))ms.push(m);const corta=ms.length>24;if(corta)ms=ms.slice(-24);
 if(!usa)while(ms.length>6&&!r.has(ms[0])&&!d.has(ms[0]))ms.shift();
 if(!ms.some(m=>r.has(m)||d.has(m)))return'';const R_=ms.map(m=>r.get(m)||0),D_=ms.map(m=>d.get(m)||0);
 return sec('Receitas e despesas por mês',UI.colunas(ms.map(mesNome),[{n:'Receitas',cor:'var(--verde2)',v:R_},{n:'Despesas',cor:'var(--ouro2)',v:D_}],{linha:{n:'Resultado',cor:'var(--ink)',v:R_.map((v,i)=>v-D_[i])}}),{lk:lk('fluxo','Fluxo de caixa'),sub:(usa&&!corta?mesNome(ms[0])+' a '+mesNome(ms.at(-1)):'Últimos '+ms.length+' meses')+', pela data da compra ou da venda.'})}

/* ---- para onde foi o dinheiro ---- */
function custos(f){const ps=Fin.filtra({...f,tipo:'despesa',inv:false}),tot=soma(ps,p=>p.valor);if(!tot)return'';
 const deps=agrupa(ps,p=>p.dep,p=>p.valor).map(([d,v])=>[DEPS[d]?.n||'Sem departamento',v,DEPS[d]?'categorias-d-'+d:'painel-classificar',DEPS[d]?.cor||'var(--borda)']);
 const cs=agrupa(ps,p=>p.cat,p=>p.valor),top=cs.slice(0,6).map(([c,v])=>[Cad.cat(c).nome,v,hashCat(Cad.cat(c).dep?c:''),DEPS[Cad.cat(c).dep]?.cor]),resto=soma(cs.slice(6),x=>x[1]);if(resto)top.push(['Outras categorias',resto,'categorias','var(--borda)']);
 return`<div class="duo">${sec('Despesas por área',deps.length>1?UI.rosca(deps,Rk(tot)):UI.barras(deps))}${sec('Maiores despesas',UI.barras(top),{lk:lk('categorias','Todas')})}</div>`}

/* ---- resumos de lavoura, pecuária e máquinas ---- */
function resSafra(f){const s=Cad.safra(f.safra)||Cad.safraAtiva(),c=Fin.custoSafra(s.id),r=Fin.receitaSafra(s.id),ir='lavouras-'+s.id,ha=+s.areaPlantada||0;
 if(!c.total&&!r&&s.virtual&&!f.safra)return'';
 const g=agrupa(c.partes,p=>{const k=Cad.cat(p.cat);return k.dep?Cad.grupoId(k.dep,k.grupo)+'|'+k.grupo:'|Sem categoria'},p=>p.valor).map(([k,v])=>{const[h,n]=k.split('|');return[n,v,h?'categorias-'+h:'painel-classificar']});if(c.consumo)g.push(['Insumos usados do estoque',c.consumo,'movimentos']);g.sort((a,b)=>b[1]-a[1]);
 const corpo=c.total||r?nums([['Custo',val(c.total)],['Receita',val(r),r?'pos':''],...(ha&&c.total?[['Custo por hectare',val(Math.round(c.total/ha))]]:[])])+(g.length?UI.barras(g.slice(0,4),{max:g[0][1]}):''):'<p class="mut">Nada lançado nesta safra ainda.</p>';
 const nota=ha?(c.total?`Custo dividido por ${N(ha)} ha plantados. Conta a safra inteira.`:N(ha)+' ha plantados.'):`${lk(ir,'Informe a área plantada')} para ver o custo por hectare.`;
 return sec(ico('lavoura')+'Safra '+esc(s.nome),corpo+`<p class="mut">${nota}</p>`,{lk:lk(ir,'Abrir')})}
const cabecas=id=>{if(typeof Reb!=='undefined'&&Reb.cabecas)return Reb.cabecas(id);const s={entrada:1,compra:1,nascimento:1,saida:-1,venda:-1,morte:-1,transferencia:-1};
 return(+Cad.lote(id)?.cabecas||0)+soma(DB.lista('livestock_events'),e=>(e.lote===id?(s[e.tipo]||0)*(e.cabecas||0):0)+(e.tipo==='transferencia'&&e.loteDest===id?e.cabecas||0:0))};
function resPec(f){const ls=DB.lista('livestock_lots').filter(l=>l.situacao!=='encerrado'&&!l.arquivado),c=Fin.total({...f,tipo:'despesa',dep:'pecuaria'}),r=Fin.total({...f,tipo:'receita',dep:'pecuaria'});if(!ls.length&&!c&&!r)return'';
 const lot=ls.map(l=>[l.nome,cabecas(l.id),'pecuaria-'+l.id,DEPS.pecuaria.cor]).sort((a,b)=>b[1]-a[1]);
 return sec(ico('pecuaria')+'Pecuária',nums([...(ls.length?[['Cabeças',N(soma(lot,x=>x[1]),0)]]:[]),['Custo',val(c)],['Receita',val(r),r?'pos':'']])+(lot.length?UI.barras(lot.slice(0,4),{fmt:n=>N(n,0)+' cab.'})+(lot.length>4?`<p class="mut">E mais ${qt(lot.length-4,'lote','lotes')}.</p>`:''):`<p class="mut">${lk('pecuaria','Cadastre os lotes')} para contar o rebanho.</p>`),{lk:lk('pecuaria','Abrir')})}
function resMaq(f){const ps=Fin.filtra({...f,tipo:'despesa',dep:'maquinas'}),t=soma(ps,p=>p.valor),n=DB.lista('machines').length;if(!t&&!n)return'';
 const por=agrupa(ps,p=>Cad.maquina(p.maquina)?p.maquina:'',p=>p.valor).map(([m,v])=>[m?Cad.maquina(m).nome:'Sem máquina informada',v,m?'maquinas-'+m:'categorias-d-maquinas',m?DEPS.maquinas.cor:'var(--borda)']);
 const comb=Fin.total({...f,tipo:'despesa',grupo:Cad.grupoId('maquinas',Cad.cat('maquinas-diesel').grupo)});
 return sec(ico('maquinas')+'Máquinas',t?nums([['Gasto total',val(t)],...(comb?[['Combustível',val(comb)]]:[])])+UI.barras(por.slice(0,4),{max:por[0][1]})+'<p class="mut">Por máquina, só os gastos da área Máquinas. A ficha de cada uma soma também o que foi ligado a ela em outras áreas.</p>':'<p class="mut">Nenhum gasto com máquinas neste período.</p>',{lk:lk('maquinas','Abrir')})}

const atalhos=()=>sec('Atalhos',`<nav class="atalhos" aria-label="Atalhos do painel">${[['importar','baixar','Importar extrato'],['ia','ia','Perguntar ao assistente'],['contas','agenda','Contas a pagar e receber'],['documentos','doc','Guardar documento']].map(([h,i,n])=>`<a href="#${h}">${ico(i)}<span>${n}</span></a>`).join('')}</nav>`,{cx:false});

function classificar(el){$('#filtros').hidden=true;const l=semCat();el.innerHTML=UI.cab('Lançamentos sem categoria','Abra cada um e escolha a categoria para ele entrar nas contas certas.','<a class="bt" href="#painel">'+ico('volta')+'Painel</a>')+UI.tabTx(l,{id:'semcat',vazio:'Tudo classificado. Nada pendente aqui.'})}

Pag.reg('painel',{titulo:'Painel geral',menu:'painel',usaFiltro:true,render(el,arg){
 if(arg==='classificar')return classificar(el);
 const f=App.f(),tem=Fin.todos().length>0,ob=Fin.obrigacoes().filter(o=>o.aberto>0),noPer=Fin.filtra(f),hojeK=kpisHoje(ob);if(!tem)$('#filtros').hidden=true;
 const ult=[...new Set(noPer.map(p=>p.tx))].sort((a,b)=>b.data.localeCompare(a.data)||(b.criadoEm||'').localeCompare(a.criadoEm||'')).slice(0,5);
 const res=[resSafra(f),resPec(f),resMaq(f)].filter(Boolean),filtrado=App.filtro.per!=='tudo'||f.safra||f.propriedade;
 el.innerHTML=[topo(),
  tem?'':htmlPassos(false),
  tem?sec('Resultado',noPer.length?kpisPeriodo(f):UI.vazio('Nenhum lançamento neste período.','<button data-tudo>Ver todo o período</button>'),{cx:false,sub:esc(App.fTexto())}):'',
  hojeK?sec('Situação hoje',hojeK,{cx:false,sub:filtrado?'A fazenda toda, sem os filtros do topo.':''}):'',
  htmlAtencao(atencao(ob)),
  tem?htmlPassos(true):'',
  tem?grafico(f)+custos(f):'',
  res.length?`<div class="resumos">${res.join('')}</div>`:'',
  ult.length?sec('Últimos lançamentos',UI.tabTx(ult,{id:'ult'}),{cx:false,lk:lk('financeiro','Ver todos')}):'',
  atalhos()].join('');
 ligaTopo(el);
 $$('[data-lancar]',el).forEach(b=>b.onclick=()=>Lanc.abrir());
 const t=$('[data-tudo]',el);if(t)t.onclick=()=>{Object.assign(App.filtro,{per:'tudo',safra:'',propriedade:''});try{sessionStorage.setItem('avila-f',JSON.stringify(App.filtro))}catch{}App.pinta()};
 const x=$('[data-esconde]',el);if(x)x.onclick=()=>DB.salvaConf({painelPassos:false})}});
}
