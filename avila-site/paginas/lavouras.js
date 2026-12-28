// LAVOURAS: lista de safras (#lavouras), comparação (#lavouras-comparar) e ficha da safra (#lavouras-<safra>).
{
const SITS=['planejamento','em andamento','concluída','arquivada'],TOM={'em andamento':'bom',planejamento:'ouro'};
const ETAPAS=[['Análise de solo',['analise']],['Preparo e correção',['preparo','calcario']],['Tratamento de sementes',['tratamento','inoculante']],['Adubação',['adubacao']],['Dessecação',['dessecacao']],['Plantio',['plantio']],['Aplicações e manejo',['pulverizacao','manejo']],['Colheita',['colheita']],['Frete',['frete']],['Outras',['outra']]];
const OPS={analise:'Análise de solo',preparo:'Preparo do solo',calcario:'Calcário e corretivos',tratamento:'Tratamento de sementes',inoculante:'Inoculante',adubacao:'Adubação',dessecacao:'Dessecação',plantio:'Plantio',pulverizacao:'Pulverização',manejo:'Manejo',colheita:'Colheita',frete:'Frete',outra:'Outra operação'};
const ABAS=[['resumo','Resumo'],['custos','Custos'],['operacoes','Operações'],['lancamentos','Lançamentos']];
let modo='cards',arquivadas=false,compara=null,aba='resumo',abaDe='';

const cap=s=>s?s[0].toUpperCase()+s.slice(1):'';
const etqSit=s=>UI.etq(cap(s.situacao||'planejamento'),TOM[s.situacao||'planejamento']||'');
const ehAtiva=s=>Cad.safraAtiva()?.id===s.id;
const ha=n=>N(n)+' ha';
const grava=(s,o)=>{const{virtual,...r}=s;return DB.salva('harvests',{...r,...o})};

/* ---------- contas da safra ---------- */
// Custo sem pecuária nem patrimônio, em itens {valor,data,cat,dep,talhao}. No método consumo, o que saiu do estoque entra pela categoria do item.
function custos(id){
 const c=Fin.custoSafra(id);
 return{metodo:c.metodo,itens:c.itens,total:c.total,pecuaria:Fin.total({tipo:'despesa',safra:id,dep:'pecuaria'}),patrimonio:Fin.total({tipo:'despesa',safra:id,inv:true})}}
function contas(s){
 const c=custos(s.id),receita=Fin.receitaSafra(s.id);
 const colhidas=soma(DB.lista('field_operations').filter(o=>o.safra===s.id&&o.tipo==='colheita'&&o.situacao==='feita'),o=>o.sacas);
 const area=s.areaPlantada||s.areaTotal||0,sacas=s.producaoSacas||colhidas||0;
 return{...c,receita,resultado:receita-c.total,temDinheiro:!!(c.itens.length||receita),area,areaNome:s.areaPlantada?'área plantada':'área total',sacas,
  sacasDe:s.producaoSacas?'informada na safra':'soma das colheitas feitas',parcial:!s.producaoSacas&&!['concluída','arquivada'].includes(s.situacao),
  porHa:area&&c.itens.length?Math.round(c.total/area):null,porSaca:sacas&&c.itens.length?Math.round(c.total/sacas):null,prod:area&&sacas?sacas/area:null}}
const METODO={compra:'Conta o gasto na data da compra.',consumo:'Conta o que foi usado do estoque, mais os gastos que não passam por ele.'};
const porGrupo=itens=>{const m=new Map;for(const p of itens){const k=Cad.cat(p.cat),g=k.grupo?Cad.grupoId(k.dep,k.grupo):'';const x=m.get(g)||{id:g,nome:k.grupo||'A classificar',valor:0};x.valor+=p.valor;m.set(g,x)}return[...m.values()].sort((a,b)=>b.valor-a.valor)};

/* ---------- gravações ---------- */
function proxima(){const a=Cad.safras().map(s=>/^(\d{4})\D+\d{4}/.exec(s.nome)?.[1]).filter(Boolean).map(Number),n=a.length?Math.max(...a)+1:new Date().getFullYear();return n+'/'+(n+1)}
const registrosDa=id=>Fin.filtra({safra:id}).length+Fin.todos().filter(t=>t.rateio?.length&&t.safra===id).length+['inventory_movements','field_operations','sale_contracts','budgets','tasks'].reduce((n,c)=>n+DB.lista(c).filter(x=>x.safra===id).length,0)+DB.lista('fields').filter(f=>f.safras?.[id]).length;
function formSafra(s){
 const nova=!s,antes=Cad.safras(),sugerida=antes.find(x=>x.virtual);s||={nome:proxima(),cultura:'Soja',situacao:'planejamento'};
 const culturas=[...new Set(['Soja',...DB.lista('crops').map(c=>c.nome),s.cultura].filter(Boolean))].map(c=>[c,c]);
 const talhoes=soma(DB.lista('fields'),f=>f.area);
 UI.form({titulo:nova?'Nova safra':'Safra '+s.nome,sub:nova&&sugerida?'A safra '+esc(sugerida.nome)+' também será gravada, para não sair da lista.':s.virtual?'Confira os dados e salve. Só o nome é obrigatório.':'',rotSalvar:s.virtual?'Confirmar safra':'Salvar',
  campos:[{id:'nome',rot:'Safra',obrig:1,val:s.nome,ph:'2027/2028'},{id:'situacao',rot:'Situação',tipo:'select',ops:SITS.map(x=>[x,cap(x)]),val:s.situacao||'planejamento'},
   ...(culturas.length>1?[{id:'cultura',rot:'Cultura',tipo:'select',ops:culturas,val:s.cultura||'Soja',largo:1}]:[]),
   {id:'areaTotal',rot:'Área total (ha)',tipo:'numero',val:s.areaTotal,dica:talhoes?'Soma dos talhões: '+ha(talhoes):''},{id:'areaPlantada',rot:'Área plantada (ha)',tipo:'numero',val:s.areaPlantada},
   {id:'inicio',rot:'Início',tipo:'data',val:s.inicio},{id:'fim',rot:'Fim',tipo:'data',val:s.fim},
   {id:'metaSacasHa',rot:'Meta (sacas por hectare)',tipo:'numero',val:s.metaSacasHa},{id:'producaoSacas',rot:'Produção total (sacas)',tipo:'numero',val:s.producaoSacas,dica:'Vazio: uso a soma das colheitas.'},
   {id:'obs',rot:'Observações',tipo:'area',val:s.obs,largo:1},...(nova?[{id:'ativa',rot:'Tornar esta a safra ativa',tipo:'check',largo:1}]:[])],
  salvar:async({ativa,...v})=>{
   const erro=t=>{UI.aviso(t,'erro');return false},sl=slugId(v.nome);
   if(!sl)return erro('Escreva o nome da safra, por exemplo 2027/2028.');
   if(antes.some(x=>x.id!==s.id&&slugId(x.nome)===sl))return erro('A safra '+v.nome+' já existe.');
   if(['areaTotal','areaPlantada','metaSacasHa','producaoSacas'].some(k=>v[k]!==null&&!(v[k]>=0)))return erro('Área, meta e produção precisam ser números positivos.');
   if(v.areaTotal&&v.areaPlantada>v.areaTotal)return erro('A área plantada não pode ser maior que a área total.');
   if(v.inicio&&v.fim&&v.fim<v.inicio)return erro('O fim precisa ser depois do início.');
   if(!nova){if(!await grava(s,v))return false;UI.aviso('Safra salva.');return}
   const ativaAntes=Cad.safraAtiva()?.id;
   if(sugerida&&!await grava(sugerida,{}))return false;
   const id=sl==='comparar'||DB.pega('harvests',sl)?sl+'-'+novoId():sl;
   if(!await DB.salva('harvests',{cultura:'Soja',...v,id}))return false;
   // sem escolha gravada, a safra nova passaria a ser a ativa sozinha
   let ok=true;if(ativa)ok=await DB.salvaConf({safraAtiva:id});else if(!Cad.safra(DB.conf().safraAtiva)&&ativaAntes)ok=await DB.salvaConf({safraAtiva:ativaAntes});
   if(ok)UI.aviso('Safra '+v.nome+' criada.');App.ir('lavouras-'+id)},
  excluir:nova||s.virtual?undefined:async()=>{
   const n=registrosDa(s.id);if(n){UI.aviso('Esta safra tem '+n+(n>1?' registros ligados':' registro ligado')+'. Mude a situação para arquivada em vez de excluir.','erro');return false}
   if(!await UI.confirma('Excluir a safra '+s.nome+'?','Ela não tem nenhum registro ligado.','Excluir')||!await DB.apaga('harvests',s.id))return false;UI.aviso('Safra excluída.');App.ir('lavouras')}})}
async function tornarAtiva(id){const s=Cad.safra(id);if(s?.virtual&&!await grava(s,{}))return;if(await DB.salvaConf({safraAtiva:id}))UI.aviso('A safra ativa agora é '+s.nome+'.')}

/* ---------- lançamentos sem safra ---------- */
const serve=(dep,safra)=>(dep==='lavoura'||dep==='maquinas')&&!safra;
function semSafra(){const m=new Map;for(const p of Fin.filtra())if((p.tipo==='despesa'||p.tipo==='receita')&&serve(p.dep,p.safra)){const x=m.get(p.tx.id)||{t:p.tx,valor:0,dep:p.dep};x.valor+=p.valor;m.set(p.tx.id,x)}return[...m.values()].sort((a,b)=>b.t.data.localeCompare(a.t.data))}
const comSafra=(t,id)=>t.rateio?.length?{id:t.id,rateio:t.rateio.map(r=>{const dep=r.dep||Cad.cat(r.cat||t.cat).dep||t.dep;return serve(dep,r.safra??t.safra)?{...r,safra:id}:r})}:{id:t.id,safra:id};
function vincular(s){
 const l=semSafra(),dentro=x=>!!s.inicio&&x.t.data>=s.inicio&&(!s.fim||x.t.data<=s.fim);
 UI.dialogo(`<h2>Lançamentos sem safra</h2><p class="mut esp">Marque os que são da safra ${esc(s.nome)}.${s.inicio?' Já marquei os que caem nas datas dela.':''}</p>
 <label class="lv-todos"><input type="checkbox" data-t><span>Marcar todos (${l.length})</span></label>
 <div class="lv-sel">${l.map(x=>`<label><input type="checkbox" value="${esc(x.t.id)}" ${dentro(x)?'checked':''}><span>${esc(x.t.desc)}<small>${D(x.t.data)}, ${esc(DEPS[x.dep].n)}${x.t.tipo==='receita'?', receita':''}</small></span><b>${R(x.valor)}</b></label>`).join('')}</div>
 <div class="ac fim"><button data-c>Cancelar</button><button class="go" data-v></button></div>`,d=>{
  const cx=$$('.lv-sel input',d),go=$('[data-v]',d),todos=$('[data-t]',d),conta=()=>{const n=cx.filter(c=>c.checked).length;go.textContent=n?'Vincular '+n:'Vincular';go.disabled=!n;todos.checked=n===cx.length};
  conta();cx.forEach(c=>c.onchange=conta);todos.onchange=()=>{cx.forEach(c=>c.checked=todos.checked);conta()};
  go.onclick=async()=>{
   const ids=new Set(cx.filter(c=>c.checked).map(c=>c.value)),sel=l.filter(x=>ids.has(x.t.id));
   if(!await UI.confirma('Vincular '+sel.length+(sel.length>1?' lançamentos?':' lançamento?'),'Eles somam '+R(soma(sel,x=>x.valor))+' e passam a contar na safra '+s.nome+'. O valor e a data não mudam.','Vincular',false))return;
   go.disabled=true;if(s.virtual&&!await grava(s,{})){conta();return}
   const feitos=[];for(const x of sel){const t=Fin.pega(x.t.id);if(!t)continue;if(!await DB.salva('financial_transactions',comSafra(t,s.id),{motivo:'Vinculado à safra '+s.nome}))break;feitos.push(t)}
   if(feitos.length<sel.length){d.close();UI.aviso('Vinculei '+feitos.length+' de '+sel.length+'. Confira a internet e tente o restante de novo.','erro');return}
   d.close();UI.aviso(feitos.length+(feitos.length>1?' lançamentos vinculados.':' lançamento vinculado.'),'',{rot:'Desfazer',fn:async()=>{let n=0;for(const t of feitos)if(await DB.salva('financial_transactions',t.rateio?.length?{id:t.id,rateio:t.rateio}:{id:t.id,safra:t.safra||''},{motivo:'Vínculo com a safra desfeito'}))n++;if(n===feitos.length)UI.aviso('Vínculo desfeito.')}})}})}

/* ---------- lista ---------- */
const kpisDinheiro=(c,h='')=>[{rot:'Custo da lavoura',val:Rk(c.total),ir:h},{rot:'Receita',val:Rk(c.receita),ir:h},{rot:'Resultado',val:Rk(c.resultado),tom:c.resultado<0?'ruim':c.resultado>0?'bom':''}];
function lista(el){
 const l=Cad.safras(),at=Cad.safraAtiva(),ca=contas(at),outras=l.filter(s=>s.id!==at.id),arq=outras.filter(s=>s.situacao==='arquivada'),v=outras.filter(s=>arquivadas||s.situacao!=='arquivada');
 const card=s=>{const c=contas(s);return`<div class="card" data-ir="lavouras-${esc(s.id)}"><div class="lv-tit"><a href="#lavouras-${esc(s.id)}"><b>${esc(s.nome)}</b></a>${etqSit(s)}</div>${c.area?`<small>${ha(c.area)} de ${c.areaNome}</small>`:'<small>Área não informada</small>'}
 ${c.temDinheiro?`<dl><dt>Custo</dt><dd>${R(c.total)}</dd><dt>Receita</dt><dd>${R(c.receita)}</dd><dt>Resultado</dt><dd class="${c.resultado<0?'neg':'pos'}">${R(c.resultado)}</dd>${c.porHa!==null?`<dt>Custo por hectare</dt><dd>${R(c.porHa)}</dd>`:''}</dl>`:'<p class="mut">Nenhum lançamento nesta safra.</p>'}<button data-ativa="${esc(s.id)}">Tornar ativa</button></div>`};
 const tabela=()=>UI.tabela([{t:'Safra',p:1,c:s=>`<a href="#lavouras-${esc(s.id)}">${esc(s.nome)}</a>`},{t:'Situação',c:etqSit},{t:'Área',n:1,c:s=>s.c.area?ha(s.c.area):''},{t:'Custo',n:1,c:s=>R(s.c.total)},{t:'Receita',n:1,c:s=>R(s.c.receita)},{t:'Resultado',n:1,c:s=>`<b class="${s.c.resultado<0?'neg':'pos'}">${R(s.c.resultado)}</b>`},{t:'Custo por hectare',n:1,c:s=>s.c.porHa!==null?R(s.c.porHa):''},{t:'',c:s=>`<button data-ativa="${esc(s.id)}">Tornar ativa</button>`}],v.map(s=>({...s,c:contas(s)})),{ir:s=>'lavouras-'+s.id,id:'safras'});
 el.innerHTML=UI.cab('Lavouras','Custos, receitas e andamento de cada safra.',`${l.length>1?'<a class="bt" href="#lavouras-comparar">Comparar safras</a>':''}<button class="go" data-nova>${ico('add')}Nova safra</button>`)+
 `<section class="lv-ativa"><div class="lv-tit"><h2>Safra ${esc(at.nome)}</h2>${UI.etq('Safra ativa','bom')}${etqSit(at)}</div>
 ${at.virtual?UI.vazio('Esta safra é uma sugestão e ainda não foi gravada. Confirme a área e as datas para começar.','<button class="go" data-conf>Confirmar dados da safra</button>'):''}
 ${UI.kpis([...kpisDinheiro(ca),...(ca.porHa!==null?[{rot:'Custo por hectare',val:R(ca.porHa),sub:ha(ca.area)+' de '+ca.areaNome}]:ca.area?[{rot:cap(ca.areaNome),val:ha(ca.area)}]:[])])}
 <div class="ac"><a class="bt" href="#lavouras-${esc(at.id)}">Abrir a safra</a>${ca.area||at.virtual?'':'<button class="lk" data-conf>Informar a área para ver o custo por hectare</button>'}</div></section>
 <section><div class="cab"><h2>Outras safras</h2>${v.length?`<div class="ac lv-abas" role="group" aria-label="Modo de ver">${[['cards','Cartões'],['lista','Lista']].map(([k,n])=>`<button data-modo="${k}" aria-pressed="${modo===k}">${n}</button>`).join('')}</div>`:''}</div>
 ${v.length?modo==='cards'?`<div class="cards">${v.map(card).join('')}</div>`:`<div class="lv-comp">${tabela()}</div>`:UI.vazio(arq.length?'As outras safras estão arquivadas.':'Cadastre outra safra para planejar a próxima ou guardar a anterior e comparar.')}
 ${arq.length?`<button class="lk" data-arq>${arquivadas?'Esconder arquivadas':'Mostrar arquivadas ('+arq.length+')'}</button>`:''}</section>`;
 $('[data-nova]',el).onclick=()=>formSafra();$$('[data-conf]',el).forEach(b=>b.onclick=()=>formSafra(at));
 $$('[data-modo]',el).forEach(b=>b.onclick=()=>{modo=b.dataset.modo;App.pinta()});$$('[data-ativa]',el).forEach(b=>b.onclick=()=>tornarAtiva(b.dataset.ativa));
 const a=$('[data-arq]',el);if(a)a.onclick=()=>{arquivadas=!arquivadas;App.pinta()}}

/* ---------- comparação ---------- */
function comparar(el){
 const l=Cad.safras().map(s=>({...s,c:contas(s)})),volta=`<a class="bt" href="#lavouras">${ico('volta')}Safras</a>`;
 if(l.length<2){el.innerHTML=UI.cab('Comparar safras','',volta)+UI.vazio('Para comparar, são precisas duas safras cadastradas.','<button class="go" data-nova>Nova safra</button>');$('[data-nova]',el).onclick=()=>formSafra();return}
 compara=(compara||[...l].sort((a,b)=>b.c.temDinheiro-a.c.temDinheiro).slice(0,2).map(s=>s.id)).filter(id=>l.some(s=>s.id===id));
 const v=l.filter(s=>compara.includes(s.id)),falta='<span class="mut">sem dado</span>',linhas=[];
 // f devolve null quando a safra não tem o dado; a linha some se nenhuma tiver
 const linha=(nome,f,fmt=R,tom)=>{const x=v.map(s=>f(s));if(x.some(k=>k!==null))linhas.push({nome,x:x.map(k=>k===null?falta:tom?`<b class="${k<0?'neg':'pos'}">${fmt(k)}</b>`:fmt(k))})};
 linha('Área plantada',s=>s.areaPlantada||null,ha);linha('Custo da lavoura',s=>s.c.itens.length?s.c.total:null);linha('Receita',s=>s.c.temDinheiro?s.c.receita:null);linha('Resultado',s=>s.c.temDinheiro?s.c.resultado:null,R,1);
 linha('Custo por hectare',s=>s.c.porHa);linha('Produção',s=>s.c.sacas||null,n=>N(n,0)+' sacas');linha('Produtividade',s=>s.c.prod,n=>N(n,1)+' sacas/ha');linha('Custo por saca',s=>s.c.porSaca);
 const gerais=linhas.splice(0),gs=v.map(s=>new Map(porGrupo(s.c.itens).map(g=>[g.id,g]))),ids=[...new Set(gs.flatMap(m=>[...m.keys()]))].sort((a,b)=>soma(gs,m=>m.get(b)?.valor)-soma(gs,m=>m.get(a)?.valor));
 for(const id of ids)linhas.push({nome:gs.find(m=>m.has(id)).get(id).nome,x:gs.map((m,i)=>m.has(id)?R(m.get(id).valor)+(v[i].c.porHa!==null?`<small>${R(Math.round(m.get(id).valor/v[i].c.area))} por ha</small>`:''):'<span class="mut">nada lançado</span>')});
 const tab=(t,ls,id)=>UI.tabela([{t,p:1,c:x=>esc(x.nome)},...v.map((s,i)=>({t:esc(s.nome),n:1,c:x=>x.x[i]}))],ls,{id});
 el.innerHTML=UI.cab('Comparar safras','Marque duas ou mais safras.',volta)+`<div class="ac lv-abas" role="group" aria-label="Safras comparadas">${l.map(s=>`<button data-s="${esc(s.id)}" aria-pressed="${compara.includes(s.id)}">${esc(s.nome)}</button>`).join('')}</div>`+
 (v.length<2?UI.vazio('Marque pelo menos duas safras.'):!gerais.length?UI.vazio('Estas safras ainda não têm área nem lançamentos para comparar.'):
 `<section class="lv-comp">${tab('Indicador',gerais,'comp')}<p class="mut">${METODO[v[0].c.metodo]} Por hectare usa a área plantada, ou a área total quando a plantada não foi informada.${v.some(s=>s.c.parcial&&s.c.sacas)?' Safra em andamento mostra a produção colhida até agora.':''}</p></section>${linhas.length?`<section class="lv-comp"><h2>Custo por grupo</h2>${tab('Grupo',linhas,'compg')}</section>`:''}`);
 $$('[data-s]',el).forEach(b=>b.onclick=()=>{const id=b.dataset.s;compara=compara.includes(id)?compara.filter(x=>x!==id):[...compara,id];App.pinta()})}

/* ---------- ficha ---------- */
function resumo(s,c){
 const ate=c.parcial?' até agora':'',info=k=>`<button class="lk" data-ed>${k}</button>`;
 const ks=[{...kpisDinheiro(c)[0],sub:c.metodo==='consumo'?'Pelo consumo do estoque':'Pela data da compra'},{rot:'Receita',val:Rk(c.receita),sub:'Recebida e a receber'},kpisDinheiro(c)[2]];
 if(c.porHa!==null)ks.push({rot:'Custo por hectare',val:R(c.porHa)});if(c.prod)ks.push({rot:'Produtividade'+ate,val:N(c.prod,1)+' sacas/ha',sub:s.metaSacasHa?'Meta de '+N(s.metaSacasHa,1):''});if(c.porSaca!==null)ks.push({rot:'Custo por saca'+ate,val:R(c.porSaca)});
 const semCusto='Falta lançar os gastos desta safra.',falta=[!c.area&&info('informar a área'),!c.sacas&&`<a href="#colheita">registrar a colheita</a> ou ${info('informar a produção')}`].filter(Boolean).join(' e ');
 const linhas=[['Custo da lavoura',`${METODO[c.metodo]} <a href="#config">Mudar o método</a>`],
  ['Custo por hectare',c.porHa!==null?`${R(c.total)} ÷ ${ha(c.area)} de ${c.areaNome} = ${R(c.porHa)}`:!c.area?'Falta '+info('informar a área')+'.':semCusto],
  ['Produtividade',c.prod?`${N(c.sacas,0)} sacas (${c.sacasDe}) ÷ ${ha(c.area)} de ${c.areaNome} = ${N(c.prod,1)} sacas/ha`:'Falta '+falta+'.'],
  ['Custo por saca',c.porSaca!==null?`${R(c.total)} ÷ ${N(c.sacas,0)} sacas = ${R(c.porSaca)}`:!c.sacas?`Falta <a href="#colheita">registrar a colheita</a> ou ${info('informar a produção')}.`:semCusto]];
 if(!c.sacas&&s.metaSacasHa&&c.area&&c.itens.length)linhas.push(['Custo por saca se bater a meta',`${R(c.total)} ÷ (${N(s.metaSacasHa,1)} sacas/ha × ${ha(c.area)}) = ${R(Math.round(c.total/(s.metaSacasHa*c.area)))}. Só com os gastos lançados até hoje.`]);
 const dados=[['Cultura',esc(s.cultura||'Soja')],['Área total',s.areaTotal?ha(s.areaTotal):''],['Área plantada',s.areaPlantada?ha(s.areaPlantada):''],['Início',D(s.inicio)],['Fim',D(s.fim)],['Meta',s.metaSacasHa?N(s.metaSacasHa,1)+' sacas/ha':''],['Produção',c.sacas?N(c.sacas,0)+' sacas':''],['Observações',esc(s.obs||'')]].filter(x=>x[1]);
 const fora=[c.pecuaria&&R(c.pecuaria)+' de pecuária',c.patrimonio&&R(c.patrimonio)+' de patrimônio'].filter(Boolean).join(' e ');
 return UI.kpis(ks)+(fora?`<p class="mut">Fora do custo da lavoura: ${fora}, marcados nesta safra.</p>`:'')+
 `<div class="duo"><section class="cx"><h2>Como a conta é feita</h2><dl class="lv-contas">${linhas.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></section><section class="cx"><div class="cab"><h2>Dados da safra</h2><button data-ed>${ico('editar')}Editar</button></div><dl class="lv-dados">${dados.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></section></div>`}
function abaCustos(s,c){
 if(!c.itens.length)return UI.vazio('Nenhum gasto da lavoura nesta safra ainda.','<button class="go" data-gasto>Lançar gasto nesta safra</button>');
 const cats=agrupa(c.itens,p=>p.cat,p=>p.valor),porMes=new Map(agrupa(c.itens,p=>p.data.slice(0,7),p=>p.valor)),ms=[...porMes.keys()].sort(),meses=[];
 for(let m=ms[0];m<=ms.at(-1);m=maisMeses(m+'-01',1).slice(0,7))meses.push(m);
 const tal=agrupa(c.itens.filter(p=>p.talhao),p=>p.talhao,p=>p.valor),resto=c.total-soma(tal,x=>x[1]);
 return`<p class="mut">Total de ${R(c.total)}. ${METODO[c.metodo]}</p><div class="duo"><section class="cx"><h2>Por grupo</h2>${UI.barras(porGrupo(c.itens).map(g=>[g.nome,g.valor,g.id?'categorias-'+g.id:'']))}</section>
 <section class="cx"><h2>Por categoria</h2>${UI.barras(cats.map(([id,v])=>[Cad.cat(id).nome,v,id?'categorias-'+id:'']))}</section></div>
 <section class="cx"><h2>Custo por mês</h2>${UI.colunas(meses.map(mesNome),[{n:'Custo da lavoura',cor:'var(--verde2)',v:meses.map(m=>porMes.get(m)||0)}],{alt:220})}</section>
 ${tal.length?`<section><h2>Por talhão</h2>${UI.tabela([{t:'Talhão',p:1,c:x=>x.id?`<a href="#talhoes-${esc(x.id)}">${esc(x.nome)}</a>`:x.nome},{t:'Área',n:1,c:x=>x.area?ha(x.area):''},{t:'Custo',n:1,c:x=>R(x.v)},{t:'Custo por hectare',n:1,c:x=>x.area?R(Math.round(x.v/x.area)):''}],[...tal.map(([id,v])=>{const f=Cad.talhao(id);return{id:f?id:'',nome:f?f.nome:'Talhão removido',area:f?.area,v}}),...(resto?[{nome:'Sem talhão informado',v:resto}]:[])],{ir:x=>x.id?'talhoes-'+x.id:'',id:'tal'})}<p class="mut">Só entra no talhão o gasto que foi marcado nele.</p></section>`:''}`}
function abaOperacoes(s){
 const ops=DB.lista('field_operations').filter(o=>o.safra===s.id).sort((a,b)=>(a.data||'9').localeCompare(b.data||'9')),feita=o=>o.situacao==='feita';
 const et=ETAPAS.map(([n,t])=>{const l=ops.filter(o=>t.includes(o.tipo)||(t[0]==='outra'&&!OPS[o.tipo]));return{n,f:l.filter(feita).length,p:l.filter(o=>!feita(o)).length}}).filter((e,i)=>i<8||e.f||e.p);
 const det=o=>[o.talhao&&Cad.nome('fields',o.talhao)&&'Talhão '+Cad.nome('fields',o.talhao),o.area&&ha(o.area),(o.produtos||[]).map(p=>p.nome||Cad.nome('inventory_items',p.item)).filter(Boolean).join(', '),o.sacas&&N(o.sacas,0)+' sacas'].filter(Boolean).join(', ');
 return`<section><div class="cab"><h2>Etapas da safra</h2><button data-op>Registrar ou planejar operação</button></div><ol class="lv-etapas">${et.map(e=>`<li class="${e.f?'feita':e.p?'plan':''}"><b>${e.n}</b><small>${[e.f&&e.f+(e.f>1?' feitas':' feita'),e.p&&e.p+(e.p>1?' planejadas':' planejada')].filter(Boolean).join(', ')||'Sem registro'}</small></li>`).join('')}</ol></section>
 <section><h2>Linha do tempo</h2>${ops.length?`<ol class="lv-tempo">${ops.map(o=>`<li class="${feita(o)?'feita':''}"><a href="#operacoes-${esc(o.id)}"><span><small>${D(o.data)||'Sem data'}</small><b>${esc(OPS[o.tipo]||cap(o.tipo))}</b>${det(o)?`<small>${esc(det(o))}</small>`:''}</span>${feita(o)?UI.etq('Feita','bom'):o.data&&o.data<hoje()?UI.etq('Atrasada','ruim'):UI.etq('Planejada','ouro')}</a></li>`).join('')}</ol>`:UI.vazio('Nenhuma operação nesta safra. Registre o que já foi feito ou planeje o que vem pela frente.','<button data-op>Registrar operação</button>')}</section>`}
function ficha(el,id){
 const s=Cad.safra(id);if(!s){el.innerHTML=UI.cab('Safra')+UI.vazio('Esta safra não foi encontrada.','<a class="bt" href="#lavouras">Ver todas as safras</a>');return}
 if(abaDe!==id){abaDe=id;aba='resumo'}
 const c=contas(s),sem=semSafra(),corpo={resumo:()=>resumo(s,c),custos:()=>abaCustos(s,c),operacoes:()=>abaOperacoes(s),lancamentos:()=>`<section><h2>Lançamentos da safra</h2>${UI.tabTx(Fin.filtra({safra:id}),{id:'lv-tx',vazio:'Nenhum lançamento nesta safra ainda.'})}</section>`}[aba]();
 el.innerHTML=`<a class="lv-volta" href="#lavouras">${ico('volta')}Safras</a>`+UI.cab('Safra '+esc(s.nome),'',`${ehAtiva(s)?UI.etq('Safra ativa','bom'):'<button data-at>Tornar ativa</button>'}<button class="go" data-gasto>${ico('add')}Lançar gasto nesta safra</button>`)+
 `<label class="lv-sit"><span>Situação</span><select data-sit>${UI.ops(SITS.map(x=>[x,cap(x)]),s.situacao||'planejamento')}</select></label>`+
 (s.virtual?UI.vazio('Esta safra é uma sugestão e ainda não foi gravada. Confirme a área, as datas e a meta.','<button class="go" data-ed>Confirmar dados da safra</button>'):'')+
 `<div class="lv-abas lv-quatro" role="group" aria-label="Partes da safra">${ABAS.map(([k,n])=>`<button data-aba="${k}" aria-pressed="${aba===k}">${n}</button>`).join('')}</div>`+corpo+
 (sem.length&&aba!=='operacoes'?`<section class="cx lv-sem"><p>${sem.length>1?sem.length+' lançamentos':'1 lançamento'} de Lavoura e Máquinas ${sem.length>1?'estão':'está'} sem safra.</p><button data-vinc>Escolher os que são desta safra</button></section>`:'');
 $$('[data-op]',el).forEach(b=>b.onclick=()=>Pag.m.operacoes.form({safra:id}));$$('[data-ed]',el).forEach(b=>b.onclick=()=>formSafra(s));$$('[data-gasto]',el).forEach(b=>b.onclick=()=>Lanc.form({tipo:'despesa',safra:id,dep:'lavoura',cultura:s.cultura||'Soja'}));
 $$('[data-aba]',el).forEach(b=>b.onclick=()=>{aba=b.dataset.aba;App.pinta()});
 const at=$('[data-at]',el),v=$('[data-vinc]',el);if(at)at.onclick=()=>tornarAtiva(id);if(v)v.onclick=()=>vincular(s);
 $('[data-sit]',el).onchange=async e=>{const x=e.target.value;e.target.blur();if(await grava(s,{situacao:x}))UI.aviso('Situação: '+x+'.');else App.pinta()}}

Pag.reg('lavouras',{titulo:'Lavouras',menu:'lavouras',render(el,arg){arg==='comparar'?comparar(el):arg?ficha(el,arg):lista(el)}});
}
