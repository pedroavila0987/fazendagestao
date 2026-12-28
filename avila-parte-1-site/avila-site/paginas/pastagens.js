// PASTAGENS: pastos e piquetes, lote atual, ocupação, descanso e lotação. As mudanças são gravadas por Reb.moverPasto.
{
const dias=n=>N(n,0)+(n===1?' dia':' dias'),lk=(h,t)=>`<a href="#${h}">${t}</a>`;
// situação de um pasto hoje
function sit(p){const l=Cad.lote(p.lote),oc=Reb.ocupacoes(p.id),saiu=oc.map(o=>o.ate).filter(Boolean).sort().at(-1),n=l?Reb.cabecas(l.id):0,ua=l?Reb.ua(l.id):null;
 return{l,oc,n,ocup:l&&p.entradaLote?diasEntre(p.entradaLote,hoje()):null,desc:!l&&saiu?diasEntre(saiu,hoje()):null,cabHa:l&&p.area>0?n/p.area:null,uaHa:p.area>0&&ua!==null?ua/p.area:null}}
const falta=(p,s,ua)=>!s.l?'':!(p.area>0)?'Falta a área':ua&&s.uaHa===null?lk('pesagens','Falta pesar o lote'):'';
const METODO='Cabeças por hectare: cabeças do lote divididas pela área do pasto. 1 UA (unidade animal) = 450 kg de peso vivo. UA por hectare: cabeças vezes o último peso médio, dividido por 450 e pela área.';

function formPasto(p){UI.form({titulo:p?'Editar pasto':'Novo pasto',campos:[
  {id:'nome',rot:'Nome do pasto ou piquete',tipo:'texto',val:p?.nome,obrig:1},{id:'area',rot:'Área (ha)',tipo:'numero',val:p?.area,dica:'Sem a área não dá para calcular a lotação.'},
  {id:'capim',rot:'Capim',tipo:'texto',val:p?.capim,ph:'Ex.: braquiária'},{id:'propriedade',rot:'Propriedade',tipo:'propriedade',val:p?.propriedade},{id:'obs',rot:'Observação',tipo:'area',val:p?.obs,largo:1}],
  excluir:p&&(async()=>{if(Cad.lote(p.lote)){UI.aviso('Tire o lote deste pasto antes de excluir.','erro');return false}
   if(!await UI.confirma('Excluir o pasto '+p.nome+'?','As mudanças antigas continuam na história dos lotes.','Excluir')||!await DB.apaga('pastures',p.id))return false;App.ir('pastagens')}),
  salvar:async v=>{if(v.area!==null&&!(v.area>0)){UI.aviso('Confira a área.','erro');return false}if(!await DB.salva('pastures',{...(p?{id:p.id}:{}),...v}))return false;UI.aviso('Pasto salvo.')}})}

function lista(el){const ps=DB.lista('pastures').filter(p=>Faz.do(p)).sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR',{numeric:true})),s=new Map(ps.map(p=>[p.id,sit(p)])),oc=ps.filter(p=>s.get(p.id).l),area=soma(ps,p=>p.area),semArea=ps.filter(p=>!(p.area>0)).length,sem=Reb.ativos().filter(l=>!Reb.pasto(l.id));
 el.innerHTML=UI.cab('Pastagens','Onde cada lote está, há quantos dias e quanto o pasto descansou.',`${ps.length&&Reb.ativos().length?'<button data-mover>Mudar lote de pasto</button>':''}${ps.length?`<button class="go" data-novo>${ico('add')}Novo pasto</button>`:''}`)
 +(ps.length?UI.kpis([{rot:'Pastos',val:N(ps.length,0)},{rot:'Área de pasto',val:area?N(area)+' ha':'Não informada',sub:semArea?semArea+' sem área':''},{rot:'Com gado',val:N(oc.length,0)},{rot:'Sem gado',val:N(ps.length-oc.length,0)}])
  +`<section>${UI.tabela([{t:'Pasto',p:1,c:p=>`${esc(p.nome)}<small>${esc(p.capim||'Capim não informado')}</small>`},{t:'Área',n:1,c:p=>p.area>0?N(p.area)+' ha':'Não informada'},
   {t:'Lote',c:p=>{const x=s.get(p.id);return x.l?lk('pecuaria-'+esc(x.l.id),esc(x.l.nome))+`<small>${N(x.n,0)} cabeças</small>`:'Vazio'}},
   {t:'Ocupado há',n:1,c:p=>{const x=s.get(p.id);return x.ocup!==null?dias(x.ocup):x.l?'Sem data':''}},{t:'Descanso',n:1,c:p=>{const x=s.get(p.id);return x.desc!==null?dias(x.desc):x.l?'':'Sem registro'}},
   {t:'Cabeças/ha',n:1,c:p=>s.get(p.id).cabHa!==null?N(s.get(p.id).cabHa):falta(p,s.get(p.id))},{t:'UA/ha',n:1,c:p=>s.get(p.id).uaHa!==null?N(s.get(p.id).uaHa):falta(p,s.get(p.id),1)}],ps,{ir:p=>'pastagens-'+p.id,id:'pastos'})}<p class="mut">${METODO}</p></section>`
  :UI.vazio('Nenhum pasto cadastrado. Comece com o nome e, se souber, a área.','<button class="go" data-novo>Cadastrar pasto</button>'))
 +(ps.length&&sem.length?`<section class="cx"><h2>Lotes sem pasto</h2><div>${sem.map(l=>`<div class="ln"><span>${lk('pecuaria-'+esc(l.id),esc(l.nome))} <small>${N(Reb.cabecas(l.id),0)} cabeças</small></span><button data-por="${esc(l.id)}">Escolher pasto</button></div>`).join('')}</div></section>`:'');
 $$('[data-novo]',el).forEach(b=>b.onclick=()=>formPasto());$$('[data-por]',el).forEach(b=>b.onclick=()=>Reb.formMover({lote:b.dataset.por}));const m=$('[data-mover]',el);if(m)m.onclick=()=>Reb.formMover()}

// Desfaz a última mudança do lote que está neste pasto e devolve o lote para onde estava
async function desfaz(p,e){const de=DB.pega('pastures',e.pastoDe);if(de&&Cad.lote(de.lote))return UI.aviso('O pasto '+de.nome+' já está com outro lote. Faça uma nova mudança.','erro');
 if(!await UI.confirma('Desfazer esta mudança?',de?'O lote volta para '+de.nome+'.':'O lote fica sem pasto.','Desfazer'))return;
 if(await Reb.juntos([...(de?[['pastures',{id:de.id,lote:e.lote,entradaLote:e.desde||''}]]:[]),['pastures',{id:p.id,lote:'',entradaLote:''}],['livestock_lots',{id:e.lote,pasto:de?.id||''}]])&&await DB.apaga('livestock_events',e.id,{motivo:'Mudança de pasto desfeita'}))UI.aviso('Mudança desfeita.')}

function ficha(el,id){const p=DB.pega('pastures',id);if(!p){el.innerHTML=UI.cab('Pasto')+UI.vazio('Este pasto não foi encontrado.','<a class="bt" href="#pastagens">Ver todos os pastos</a>');return}
 const s=sit(p),ult=s.l&&Reb.mudancas().filter(e=>e.lote===s.l.id).at(-1),pode=ult?.pasto===id;
 el.innerHTML=`<a class="lk" href="#pastagens">${ico('volta')}Todos os pastos</a>`+UI.cab(esc(p.nome),[p.capim,p.area>0?N(p.area)+' ha':'área não informada',Cad.nome('properties',p.propriedade)].filter(Boolean).map(esc).join(', '),`<button class="go" data-mover>${s.l?'Tirar ou mudar o lote':'Colocar lote'}</button>${pode?'<button data-desfaz>Desfazer mudança</button>':''}<button data-edita>Editar</button>`)
 +UI.kpis([{rot:'Lote atual',val:s.l?esc(s.l.nome):'Vazio',sub:s.l?N(s.n,0)+' cabeças':'',...(s.l?{ir:'pecuaria-'+s.l.id}:{})},s.l?{rot:'Ocupado há',val:s.ocup!==null?dias(s.ocup):'Sem data',sub:s.ocup!==null?'desde '+D(p.entradaLote):'A entrada não foi registrada'}:{rot:'Descanso',val:s.desc!==null?dias(s.desc):'Sem registro',sub:s.desc!==null?'sem gado':'Conta a partir da próxima saída'},
  ...(s.l?[{rot:'Cabeças por hectare',val:s.cabHa!==null?N(s.cabHa):'Falta a área'},{rot:'UA por hectare',val:s.uaHa!==null?N(s.uaHa):!(p.area>0)?'Falta a área':'Falta o peso',...(p.area>0&&s.uaHa===null?{sub:'Registre uma pesagem do lote',ir:'pesagens'}:{})}]:[])])
 +(s.l?`<p class="mut">${METODO}</p>`:'')+(p.obs?`<p>${esc(p.obs)}</p>`:'')
 +`<section><h2>Quem passou por este pasto</h2>${UI.tabela([{t:'Lote',p:1,c:o=>Cad.lote(o.lote)?lk('pecuaria-'+esc(o.lote),esc(Cad.nome('livestock_lots',o.lote))):'Lote removido'},{t:'Entrou',c:o=>D(o.de)||'Sem data'},{t:'Saiu',c:o=>D(o.ate)||'Está no pasto'},{t:'Tempo',n:1,c:o=>o.de?dias(diasEntre(o.de,o.ate||hoje())):''}],[...s.oc].reverse(),{id:'ocup',vazio:'Nenhum lote passou por aqui ainda.'})}</section>`;
 $('[data-mover]',el).onclick=()=>Reb.formMover(s.l?{lote:s.l.id}:{pasto:id});$('[data-edita]',el).onclick=()=>formPasto(p);if(pode)$('[data-desfaz]',el).onclick=()=>desfaz(p,ult)}

Pag.reg('pastagens',{usaFazenda:true,titulo:'Pastagens',menu:'pecuaria',render(el,arg){arg?ficha(el,arg):lista(el)}});
}
