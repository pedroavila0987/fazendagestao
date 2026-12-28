// REBANHO: contas de cabeças, peso e pasto usadas por todas as páginas da pecuária.
// Cabeças atuais = cabeças do cadastro + entradas - saídas. Transferência é UM evento: lote (origem) e loteDest (destino).
const Reb={
 SOMA:{entrada:1,compra:1,nascimento:1,saida:-1,venda:-1,morte:-1},
 TIPOS:{compra:'Compra',venda:'Venda',nascimento:'Nascimento',morte:'Morte',transferencia:'Transferência',entrada:'Entrada',saida:'Saída',pesagem:'Pesagem',vacina:'Vacina',medicamento:'Medicamento',vermifugo:'Vermífugo',suplementacao:'Suplementação',manejo:'Manejo',ocorrencia:'Ocorrência'},
 CAT:{compra:'pecuaria-compra-de-animais',venda:'receita-venda-de-animais'},
 ordem:(a,b)=>(a.data||'').localeCompare(b.data||'')||(a.criadoEm||'').localeCompare(b.criadoEm||''),
 // quanto o evento soma ou tira de um lote
 efeito(e,id){const n=+e.cabecas||0;return e.tipo==='transferencia'?(e.loteDest===id?n:0)-(e.lote===id?n:0):e.lote===id?(this.SOMA[e.tipo]||0)*n:0},
 eventos(id){return DB.lista('livestock_events').filter(e=>e.lote===id||e.loteDest===id).sort(this.ordem)},
 cabecas(id,ate){const l=Cad.lote(id);if(!l)return 0;return(!ate||!l.data||l.data<=ate?+l.cabecas||0:0)+soma(DB.lista('livestock_events'),e=>!ate||e.data<=ate?this.efeito(e,id):0)},
 ativos(){return DB.lista('livestock_lots').filter(l=>l.situacao!=='encerrado'&&Faz.do(l)).sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR',{numeric:true}))},
 total(){return soma(this.ativos(),l=>this.cabecas(l.id))},
 pesos(id){return DB.lista('livestock_events').filter(e=>e.tipo==='pesagem'&&e.lote===id&&e.pesoMedio>0).sort(this.ordem)},
 pesoAtual(id){return this.pesos(id).at(-1)?.pesoMedio??null},
 gmd(id){const p=this.pesos(id);if(p.length<2)return null;const a=p[0],b=p.at(-1),dias=diasEntre(a.data,b.data);return dias>0?{kgDia:(b.pesoMedio-a.pesoMedio)/dias,dias,de:a.data,ate:b.data}:null},
 ua(id){const p=this.pesoAtual(id);return p?this.cabecas(id)*p/450:null},
 // onde o lote está agora: vale o campo lote do pasto
 pasto(id){return DB.lista('pastures').find(p=>p.lote===id)||null},
 // cabeças dia a dia: [{data,cab,ev}]. No mesmo dia, entradas antes de saídas.
 linha(id,evs=DB.lista('livestock_events'),l=Cad.lote(id)){let c=+l?.cabecas||0;const r=[{data:l?.data||'',cab:c}];
  for(const e of evs.filter(e=>this.efeito(e,id)).sort((a,b)=>(a.data||'').localeCompare(b.data||'')||this.efeito(b,id)-this.efeito(a,id)))r.push({data:e.data,cab:c+=this.efeito(e,id),ev:e});return r},
 // '' se a história do lote fecha; senão, a explicação do problema
 confere(id,evs,l=Cad.lote(id)){if(!l)return'';let antes=0;for(const x of this.linha(id,evs,l)){if(x.ev&&l.data&&x.data<l.data)return`O lote ${l.nome} começou em ${D(l.data)}. Use uma data a partir desse dia ou mude a data do lote.`;
   if(x.cab<0)return`Não dá: em ${D(x.data)||'uma das datas'} o lote ${l.nome} tinha ${N(antes,0)} cabeças e sairiam ${N(antes-x.cab,0)}.`;antes=x.cab}return''}
};
// PASTO: a mudança grava o pasto, o lote e um evento 'manejo' com {pasto, pastoDe, desde (quando entrou no pasto antigo)}.
Object.assign(Reb,{
 mudancas(){return DB.lista('livestock_events').filter(e=>e.tipo==='manejo'&&(e.pasto||e.pastoDe)).sort(this.ordem)},
 // quem passou pelo pasto, em ordem: [{lote,de,ate}]; datas vazias = não informadas; sem ate = está lá agora
 ocupacoes(id){const r=[],p=DB.pega('pastures',id);for(const e of this.mudancas()){
   if(e.pastoDe===id){const a=r.findLast(o=>o.lote===e.lote&&!o.ate);a?a.ate=e.data:r.push({lote:e.lote,de:e.desde||'',ate:e.data})}
   if(e.pasto===id)r.push({lote:e.lote,de:e.data,ate:''})}
  if(p?.lote&&!r.some(o=>o.lote===p.lote&&!o.ate))r.push({lote:p.lote,de:p.entradaLote||'',ate:''});return r.filter(o=>o.ate||o.lote===p?.lote)},
 // grava vários registros; se um falhar, volta os que já tinham sido gravados
 async juntos(l){const feitos=[];for(const[c,o]of l){const antes=o.id?DB.pega(c,o.id):null,r=await DB.salva(c,o);
   if(!r){for(const[k,a,id]of feitos.reverse())a?await DB.salva(k,a,{motivo:'Mudança desfeita'}):await DB.apaga(k,id,{motivo:'Mudança desfeita'});return null}feitos.push([c,antes,r.id])}return true},
 async moverPasto(lote,pasto,data=hoje(),obs=''){const l=Cad.lote(lote),de=this.pasto(lote),para=pasto?DB.pega('pastures',pasto):null,erro=t=>(UI.aviso(t,'erro'),null);
  if(!l||(pasto&&!para))return erro('Escolha o lote e o pasto.');if(!de&&!para)return erro('Escolha um pasto.');if(de?.id===para?.id)return erro('O lote já está neste pasto.');
  if(data>hoje())return erro('Use uma data até hoje.');if(l.data&&data<l.data)return erro('O lote começou em '+D(l.data)+'. Use uma data a partir desse dia.');
  if(para?.lote&&Cad.lote(para.lote))return erro('O pasto '+para.nome+' está com o lote '+Cad.lote(para.lote).nome+'. Tire esse lote primeiro.');
  const ult=this.mudancas().filter(e=>e.lote===lote).at(-1)?.data||'',lim=[de?.entradaLote||'',ult].sort().at(-1);if(data<lim)return erro('A última mudança deste lote foi em '+D(lim)+'. Use uma data a partir desse dia.');
  const saiu=para&&this.ocupacoes(para.id).map(o=>o.ate).sort().at(-1);if(saiu&&data<saiu)return erro('O pasto '+para.nome+' só ficou livre em '+D(saiu)+'.');
  const txt=(de&&para?`Mudou de ${de.nome} para ${para.nome}.`:para?`Entrou em ${para.nome}.`:`Saiu de ${de.nome}.`)+(obs?' '+obs:'');
  return this.juntos([...(para?[['pastures',{id:para.id,lote,entradaLote:data}]]:[]),...(de?[['pastures',{id:de.id,lote:'',entradaLote:''}]]:[]),['livestock_lots',{id:lote,pasto:pasto||''}],['livestock_events',{lote,data,tipo:'manejo',pasto:pasto||'',pastoDe:de?.id||'',desde:de?.entradaLote||'',obs:txt}]])},
 // pastos livres para receber lote (o do próprio lote fica de fora)
 livres(){return DB.lista('pastures').filter(p=>!p.lote||!Cad.lote(p.lote)).map(p=>[p.id,p.nome]).sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'pt-BR',{numeric:true}))},
 formMover({lote='',pasto=''}={}){const de=lote&&this.pasto(lote),ops=[...this.livres(),...(!lote||de?[['fora','Fora dos pastos']]:[])];
  if(!this.ativos().length)return UI.aviso('Cadastre um lote primeiro.','erro');
  if(!DB.lista('pastures').length)return UI.dialogo(`<h2>Nenhum pasto cadastrado</h2><p class="mut">Cadastre o pasto para dizer onde o lote está.</p><div class="ac fim"><button data-c>Fechar</button><a class="bt go" href="#pastagens">Ir para Pastagens</a></div>`,d=>$('a',d).onclick=()=>d.close());
  return UI.form({titulo:'Mudar lote de pasto',sub:de?'Hoje em '+esc(de.nome)+'.':'',campos:[
   {id:'lote',rot:'Lote',tipo:'select',ops:this.ativos().map(l=>[l.id,l.nome+(this.pasto(l.id)?' (em '+this.pasto(l.id).nome+')':'')]),val:lote,vazio:lote?undefined:'Escolha o lote',obrig:1},
   {id:'pasto',rot:'Vai para',tipo:'select',ops,val:pasto,vazio:'Escolha o pasto',obrig:1,dica:'Só aparecem os pastos livres.'},
   {id:'data',rot:'Data da mudança',tipo:'data',val:hoje(),obrig:1},{id:'obs',rot:'Observação',tipo:'texto'}],
   salvar:async v=>{if(!await this.moverPasto(v.lote,v.pasto==='fora'?'':v.pasto,v.data,v.obs))return false;UI.aviso('Mudança de pasto salva.')}})}
});

{
const CATS=['Bezerro','Bezerra','Garrote','Novilha','Boi','Vaca','Touro','Misto'],MOV=['compra','venda','nascimento','morte','transferencia','entrada','saida'];
let verEnc=false;
const cab=n=>N(n,0)+(Math.abs(n)===1?' cabeça':' cabeças'),kg=n=>N(n,1)+' kg',nomeLote=id=>Cad.nome('livestock_lots',id)||'Lote removido',lkLote=id=>Cad.lote(id)?`<a href="#pecuaria-${esc(id)}">${esc(nomeLote(id))}</a>`:'Lote removido';
const gmdTxt=g=>g?N(g.kgDia,2)+' kg/dia':'';

/* ---------- lote ---------- */
function formLote(l){const novo=!l,livres=Reb.livres();
 const usado=l&&(Reb.eventos(l.id).length||Reb.pasto(l.id)||Fin.filtra({lote:l.id}).length);
 UI.form({titulo:novo?'Novo lote':'Editar lote',campos:[
  {id:'nome',rot:'Nome do lote',tipo:'texto',val:l?.nome,obrig:1,ph:'Ex.: Novilhas do fundo'},
  {id:'categoria',rot:'Categoria',tipo:'select',ops:[...new Set([...CATS,...(l?.categoria?[l.categoria]:[])])].map(c=>[c,c]),val:l?.categoria,vazio:'Não informada'},
  {id:'cabecas',rot:'Cabeças no começo',tipo:'numero',val:l?.cabecas,dica:'Se o lote vai começar com uma compra, deixe 0 e registre a compra depois.'},
  {id:'data',rot:'Data de começo',tipo:'data',val:l?l.data:hoje(),obrig:1},
  Faz.campo(l?.propriedade,novo),
  {id:'sexo',rot:'Sexo',tipo:'select',ops:['Fêmeas','Machos','Misto'].map(c=>[c,c]),val:l?.sexo,vazio:'Não informado'},
  {id:'origem',rot:'Origem',tipo:'texto',val:l?.origem,ph:'Ex.: cria própria'},
  ...(novo&&livres.length?[{id:'pasto',rot:'Pasto',tipo:'select',ops:livres,vazio:'Não informado',largo:1}]:[]),
  {id:'brincos',rot:'Brincos',tipo:'area',val:l?.brincos,largo:1,dica:'Opcional. Separe por vírgula ou linha.'},{id:'obs',rot:'Observação',tipo:'area',val:l?.obs,largo:1}],
  excluir:novo||usado?undefined:async()=>{if(!await UI.confirma('Excluir o lote '+l.nome+'?','Ele não tem eventos nem dinheiro ligado.','Excluir')||!await DB.apaga('livestock_lots',l.id))return false;App.ir('pecuaria')},
  salvar:async v=>{if(v.cabecas===null||v.cabecas<0||!Number.isInteger(v.cabecas)){UI.aviso('Informe as cabeças em número inteiro. Pode ser 0.','erro');return false}
   if(v.data>hoje()){UI.aviso('Use uma data até hoje.','erro');return false}
   const{pasto,...d}=v,e=l&&Reb.confere(l.id,undefined,{...l,...d});if(e){UI.aviso(e,'erro');return false}
   const r=await DB.salva('livestock_lots',{...(l?{id:l.id}:{situacao:'ativo'}),...d});if(!r)return false;
   if(pasto&&!await Reb.moverPasto(r.id,pasto,v.data))setTimeout(()=>UI.aviso('Lote salvo, mas o pasto não foi marcado. Use Mudar de pasto.','erro'),50);else UI.aviso('Lote salvo.');
   if(novo)App.ir('pecuaria-'+r.id)}})}
async function encerrar(l){const n=Reb.cabecas(l.id);
 if(l.situacao==='encerrado')return await DB.salva('livestock_lots',{id:l.id,situacao:'ativo'})&&UI.aviso('Lote reaberto.');
 if(n)return UI.aviso(`O lote ainda tem ${cab(n)}. Registre a venda, a saída ou a transferência antes de encerrar.`,'erro');
 if(!await UI.confirma('Encerrar o lote '+l.nome+'?','Ele sai da lista de lotes ativos. A história e os custos continuam guardados.','Encerrar',false))return;
 if(Reb.pasto(l.id)&&!await Reb.moverPasto(l.id,''))return;if(await DB.salva('livestock_lots',{id:l.id,situacao:'encerrado'}))UI.aviso('Lote encerrado.')}

/* ---------- movimentação ---------- */
// Lançamentos de compra ou venda de animais que ainda não estão em nenhum evento, para não lançar o mesmo dinheiro duas vezes
const soltos=(tipo,id)=>Fin.todos().filter(t=>Fin.partes(t).some(p=>p.cat===Reb.CAT[tipo])&&!DB.lista('livestock_events').some(e=>e.tx===t.id&&e.id!==id)).sort((a,b)=>b.data.localeCompare(a.data));
const opsDin=tipo=>[['novo','Lançar o valor agora'],...soltos(tipo).map(t=>[t.id,'Já lancei: '+D(t.data)+', '+R(t.valor)+', '+t.desc.slice(0,40)]),['depois','Deixar para depois']];
async function dinheiro(ev,modo){if(!modo||modo==='depois')return;
 const liga=async id=>DB.pega('livestock_events',ev.id)&&id?DB.salva('livestock_events',{id:ev.id,tx:id}):null;
 if(modo==='novo')return Lanc.form({tipo:ev.tipo==='venda'?'receita':'despesa',cat:Reb.CAT[ev.tipo],dep:'pecuaria',lote:ev.lote,data:ev.data,qtd:ev.cabecas,un:'cabeça',desc:`${Reb.TIPOS[ev.tipo]} de ${cab(ev.cabecas)}, lote ${nomeLote(ev.lote)}`},{aoSalvar:tx=>liga(tx?.id||tx)});
 const t=Fin.pega(modo);if(!t||!await liga(t.id))return;
 if(!t.lote&&!t.rateio?.length&&!await Fin.lancar({...t,lote:ev.lote},{motivo:'Ligado ao lote '+nomeLote(ev.lote)}))return;UI.aviso('Valor ligado ao evento.')}
function formValor(ev){UI.form({titulo:'Valor da '+Reb.TIPOS[ev.tipo].toLowerCase(),sub:`${cab(ev.cabecas)} em ${D(ev.data)}, lote ${esc(nomeLote(ev.lote))}.`,rotSalvar:'Continuar',campos:[{id:'din',rot:'Dinheiro',tipo:'select',ops:opsDin(ev.tipo).slice(0,-1),val:'novo',largo:1}],salvar:v=>{setTimeout(()=>dinheiro(ev,v.din))}})}
function formMov({lote='',ev}={}){const at=Reb.ativos();if(!ev&&!at.length)return UI.aviso('Cadastre um lote primeiro.','erro');
 if(ev&&[ev.lote,ev.loteDest].some(i=>i&&Cad.lote(i)?.situacao==='encerrado'))return UI.aviso('O lote está encerrado. Reabra o lote para mudar este evento.','erro');
 const lotes=at.map(l=>[l.id,`${l.nome} (${cab(Reb.cabecas(l.id))})`]),todos=()=>DB.lista('livestock_events').filter(e=>e.id!==ev?.id);
 const barra=(evs,...ids)=>{for(const i of new Set(ids.filter(Boolean))){const e=Reb.confere(i,evs);if(e){UI.aviso(e,'erro');return true}}return false};
 UI.form({titulo:ev?'Editar '+Reb.TIPOS[ev.tipo].toLowerCase():'Movimentar rebanho',campos:[
  {id:'tipo',rot:'O que aconteceu',tipo:'select',ops:(ev?[ev.tipo]:MOV).map(t=>[t,Reb.TIPOS[t]]),val:ev?.tipo||'compra'},
  {id:'lote',rot:'Lote',tipo:'select',ops:ev?[[ev.lote,nomeLote(ev.lote)]]:lotes,val:ev?.lote||lote,vazio:ev||lote?undefined:'Escolha o lote',obrig:1},
  {id:'loteDest',rot:'Lote que recebe',tipo:'select',ops:lotes,val:ev?.loteDest,vazio:'Escolha o lote',largo:1},
  {id:'cabecas',rot:'Cabeças',tipo:'numero',val:ev?.cabecas,obrig:1},{id:'data',rot:'Data',tipo:'data',val:ev?.data||hoje(),obrig:1},
  {id:'pesoMedio',rot:'Peso médio por cabeça (kg)',tipo:'numero',val:ev?.pesoMedio,dica:'Opcional.'},
  {id:'din',rot:'Dinheiro',tipo:'select',ops:opsDin('compra'),val:'novo',dica:'Se já lançou, escolha o lançamento para não contar duas vezes.'},
  {id:'obs',rot:'Observação',tipo:'texto',val:ev?.obs,largo:1}],
  aoAbrir(f){const el=f.elements,troca=()=>{const t=el.tipo.value;el.loteDest.closest('label').hidden=t!=='transferencia';const d=!ev&&Reb.CAT[t];el.din.closest('label').hidden=!d;if(d)el.din.innerHTML=UI.ops(opsDin(t),'novo')};el.tipo.onchange=troca;troca()},
  excluir:ev&&(async()=>{if(barra(todos(),ev.lote,ev.loteDest))return false;
   if(!await UI.confirma('Excluir este evento?','As cabeças do lote serão recalculadas.'+(Fin.pega(ev.tx)?' O lançamento de dinheiro continua no financeiro.':''),'Excluir')||!await DB.apaga('livestock_events',ev.id))return false;UI.aviso('Evento excluído.')}),
  salvar:async({din,...v})=>{const ruim=t=>(UI.aviso(t,'erro'),false);if(!(v.cabecas>0)||!Number.isInteger(v.cabecas))return ruim('Informe as cabeças em número inteiro.');
   if(v.data>hoje())return ruim('Use uma data até hoje.');if(v.pesoMedio!==null&&!(v.pesoMedio>0))return ruim('Confira o peso médio.');
   if(v.tipo!=='transferencia')v.loteDest='';else if(!v.loteDest||v.loteDest===v.lote)return ruim('Escolha outro lote para receber os animais.');
   const n={...ev,...v,criadoEm:ev?.criadoEm||new Date().toISOString()};if(barra([...todos(),n],v.lote,v.loteDest,ev?.loteDest))return false;
   const r=await DB.salva('livestock_events',{...(ev?{id:ev.id}:{}),...v});if(!r)return false;UI.aviso('Movimentação salva.');
   if(!ev&&Reb.CAT[v.tipo])setTimeout(()=>dinheiro(r,din))}})}

/* ---------- eventos na tela ---------- */
function linhaEv(e,id){const t=Fin.pega(e.tx),q=id?Reb.efeito(e,id):0,mov=MOV.includes(e.tipo);
 const oque=e.tipo==='transferencia'?`de ${id===e.lote?'este lote':lkLote(e.lote)} para ${id===e.loteDest?'este lote':lkLote(e.loteDest)}`:id?'':'em '+lkLote(e.lote);
 const det=[e.pesoMedio>0?kg(e.pesoMedio)+' por cabeça':'',e.escore?'escore '+esc(e.escore):'',e.produto?esc(e.produto)+(e.dose?' '+esc(e.dose):''):'',e.proxima?'próxima em '+D(e.proxima):'',esc(e.obs||'')].filter(Boolean).join(', ');
 return`<li><time datetime="${esc(e.data)}">${D(e.data)}</time><div><b>${esc(Reb.TIPOS[e.tipo]||e.tipo)}</b>${e.cabecas?` <span class="${q>0?'pos':''}">${q>0?'+ ':q<0?'− ':''}${cab(e.cabecas)}</span>`:''} ${oque}${det?`<small>${det}</small>`:''}</div>
 <div class="ac">${t?`<a href="#lancamento-${esc(t.id)}">${R(t.valor)}</a>`:Reb.CAT[e.tipo]?`<button class="lk" data-vl="${esc(e.id)}">Informar valor</button>`:''}${mov?`<button class="lk" data-ed="${esc(e.id)}" aria-label="Editar ${esc(Reb.TIPOS[e.tipo])} de ${D(e.data)}">${ico('editar')}</button>`:''}</div></li>`}
const listaEv=(l,id)=>`<ol class="linha">${l.map(e=>linhaEv(e,id)).join('')}</ol>`;
function ligaEv(el){$$('[data-ed]',el).forEach(b=>b.onclick=()=>formMov({ev:DB.pega('livestock_events',b.dataset.ed)}));$$('[data-vl]',el).forEach(b=>b.onclick=()=>formValor(DB.pega('livestock_events',b.dataset.vl)))}

// Gráfico de linha no tempo. pts:[{d,v}] em ordem. degrau: o valor vale até a próxima mudança.
function graf(pts,{fmt,degrau,nome}){const m=new Map(pts.filter(p=>p.d).map(p=>[p.d,p.v])),p=[...m].map(([d,v])=>({d,v}));if(p.length<2)return'';
 const t=diasEntre(p[0].d,p.at(-1).d),vs=p.map(q=>q.v),mx=Math.max(...vs),mn=degrau?0:Math.min(...vs),x=q=>diasEntre(p[0].d,q.d)/t*100,y=q=>mx===mn?50:100-(q.v-mn)/(mx-mn)*100;
 const cam=p.map((q,i)=>i?(degrau?`H${x(q)}V${y(q)}`:`L${x(q)} ${y(q)}`):`M${x(q)} ${y(q)}`).join('');
 return`<figure class="tempo" role="img" aria-label="${esc(nome)}: de ${fmt(p[0].v)} em ${D(p[0].d)} a ${fmt(p.at(-1).v)} em ${D(p.at(-1).d)}"><div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${cam}"/></svg>${p.map((q,i)=>`<i style="left:${x(q)}%;top:${y(q)}%" title="${D(q.d)}: ${fmt(q.v)}"></i>${!i||i===p.length-1?`<b class="${i?'fim':''} ${!degrau&&(i?p[i-1].v:p[1].v)>q.v?'baixo':''}" style="top:${y(q)}%">${fmt(q.v)}</b>`:''}`).join('')}</div><figcaption><span>${D(p[0].d)}</span><span>${D(p.at(-1).d)}</span></figcaption></figure>`}
const porCat=ps=>agrupa(ps,p=>p.cat,p=>p.valor).map(([c,v])=>[Cad.cat(c).nome,v,'categorias-'+c]);

/* ---------- lista ---------- */
function lista(el){const{de,ate,propriedade}=App.f(),f={de,ate,propriedade},r=Fin.resumo({...f,dep:'pecuaria'}),at=Reb.ativos(),enc=DB.lista('livestock_lots').filter(l=>l.situacao==='encerrado'&&Faz.do(l)),ls=verEnc?[...at,...enc]:at,custos=Fin.filtra({...f,dep:'pecuaria',tipo:'despesa',inv:false}),sem=soma(custos.filter(p=>!p.lote),p=>p.valor);
 const evs=DB.lista('livestock_events').filter(e=>Reb.TIPOS[e.tipo]).sort(Reb.ordem).reverse().slice(0,8),per=App.fTexto().split(', safra')[0];
 el.innerHTML=UI.cab('Rebanho e lotes',esc(per)+'. Aqui entra só a pecuária, separada da lavoura.'+(App.f().safra?' A escolha de safra não muda esta página.':''),`${at.length?'<button data-mov>Movimentar rebanho</button>':''}${DB.lista('livestock_lots').length?`<button class="go" data-novo>${ico('add')}Novo lote</button>`:''}`)
 +UI.kpis([{rot:'Cabeças hoje',val:N(Reb.total(),0),sub:at.length+(at.length===1?' lote ativo':' lotes ativos')},{rot:'Receita',val:Rk(r.receitas),tom:'bom'},{rot:'Custo',val:Rk(r.despesas)},{rot:'Resultado da pecuária',val:Rk(r.resultado),tom:r.resultado<0?'ruim':'bom',sub:'Receita menos custo'}])
 +(DB.lista('livestock_lots').length?`<section><div class="cab"><h2>Lotes</h2>${enc.length?`<button class="lk" data-enc>${verEnc?'Esconder':'Mostrar'} encerrados (${enc.length})</button>`:''}</div>${UI.tabela([
   {t:'Lote',p:1,c:l=>`${esc(l.nome)}<small>${esc(l.categoria||'Sem categoria')}${l.situacao==='encerrado'?', encerrado':''}</small>`},{t:'Cabeças',n:1,c:l=>N(Reb.cabecas(l.id),0)},{t:'Pasto',c:l=>esc(Reb.pasto(l.id)?.nome||'')},
   {t:'Último peso',n:1,c:l=>{const p=Reb.pesos(l.id).at(-1);return p?kg(p.pesoMedio)+`<small>${D(p.data)}</small>`:''}},{t:'Ganho diário',n:1,c:l=>gmdTxt(Reb.gmd(l.id))},
   {t:'Custo',n:1,c:l=>R(Fin.total({...f,lote:l.id,tipo:'despesa',inv:false}))},{t:'Receita',n:1,c:l=>R(Fin.total({...f,lote:l.id,tipo:'receita'}))}],ls,{ir:l=>'pecuaria-'+l.id,id:'lotes',vazio:'Nenhum lote ativo.'})}${sem?`<p class="mut">${R(sem)} do custo da pecuária está sem lote informado.</p>`:''}</section>`
  :UI.vazio('Nenhum lote cadastrado. Comece com o nome e quantas cabeças ele tem.','<button class="go" data-novo>Cadastrar lote</button>'))
 +`<div class="duo">${Reb.total()?`<section class="cx"><h2>Cabeças por categoria</h2>${UI.barras(agrupa(at,l=>l.categoria||'Sem categoria',l=>Reb.cabecas(l.id)).filter(x=>x[1]),{fmt:cab})}</section>`:''}${custos.length?`<section class="cx"><h2>Custo por categoria</h2>${UI.barras(porCat(custos))}</section>`:''}</div>`
 +(at.length||evs.length?`<section><h2>Últimos eventos</h2>${evs.length?listaEv(evs):UI.vazio('Nenhum evento ainda. Registre compra, venda, nascimento, morte ou transferência.')}</section>`:'');
 $$('[data-novo]',el).forEach(b=>b.onclick=()=>formLote());for(const[s,fn]of[['mov',()=>formMov()],['enc',()=>{verEnc=!verEnc;App.pinta()}]]){const b=$(`[data-${s}]`,el);if(b)b.onclick=fn}ligaEv(el)}

/* ---------- ficha ---------- */
function ficha(el,id){const l=Cad.lote(id);if(!l){el.innerHTML=UI.cab('Lote')+UI.vazio('Este lote não foi encontrado.','<a class="bt" href="#pecuaria">Ver todos os lotes</a>');return}
 const n=Reb.cabecas(id),enc=l.situacao==='encerrado',evs=Reb.eventos(id),lin=Reb.linha(id),ps=Reb.pesos(id),g=Reb.gmd(id),pasto=Reb.pasto(id),r=Fin.resumo({lote:id}),custos=Fin.filtra({lote:id,tipo:'despesa',inv:false}),esco=evs.filter(e=>e.escore).at(-1);
 const passou=(+l.cabecas||0)+soma(evs,e=>Math.max(0,Reb.efeito(e,id))),br=String(l.brincos||'').split(/[\n,;]+/).map(s=>s.trim()).filter(Boolean),transf=evs.some(e=>e.tipo==='transferencia');
 const gc=graf([...lin.map(x=>({d:x.data,v:x.cab})),...(enc?[]:[{d:hoje(),v:n}])],{fmt:cab,degrau:1,nome:'Cabeças no tempo'}),gp=graf(ps.map(p=>({d:p.data,v:p.pesoMedio})),{fmt:kg,nome:'Peso médio'});
 el.innerHTML=`<a class="lk" href="#pecuaria">${ico('volta')}Todos os lotes</a>`+UI.cab(esc(l.nome),[l.categoria,l.sexo,l.data?'desde '+D(l.data):'',l.origem].filter(Boolean).map(esc).join(', ')+(enc?' '+UI.etq('Encerrado'):''),`${enc?'':`<button class="go" data-mov>Movimentar</button><button data-gasto>Lançar gasto</button>`}<button data-edita>Editar</button><button data-fim>${enc?'Reabrir':'Encerrar'}</button>`)
 +UI.kpis([{rot:'Cabeças hoje',val:N(n,0)},{rot:'Último peso médio',val:ps.length?kg(ps.at(-1).pesoMedio):'Sem pesagem',sub:ps.length?'em '+D(ps.at(-1).data):'Registre em Pesagens',ir:'pesagens'},{rot:'Ganho diário',val:g?gmdTxt(g):'Falta peso',sub:g?`${D(g.de)} a ${D(g.ate)}`:'Precisa de duas pesagens em dias diferentes'},{rot:'Receita',val:Rk(r.receitas),tom:'bom'},{rot:'Custo',val:Rk(r.despesas)},{rot:'Resultado do lote',val:Rk(r.resultado),tom:r.resultado<0?'ruim':'bom',sub:'Receita menos custo'}])
 +`<div class="duo"><section class="cx"><h2>Cabeças no tempo</h2>${gc||'<p class="mut">O gráfico aparece no dia seguinte ao começo do lote.</p>'}</section>
 <section class="cx"><div class="cab"><h2>Pesagens</h2><a href="#pesagens">Registrar pesagem</a></div>${gp}${ps.length?`<div>${ps.slice(-6).reverse().map(p=>`<div class="ln"><span>${D(p.data)}</span><b>${kg(p.pesoMedio)}</b></div>`).join('')}</div>${ps.length>6?'<p class="mut">Mostrando as 6 últimas.</p>':''}`:'<p class="mut">Nenhuma pesagem deste lote.</p>'}${g?`<p class="mut">Ganho diário: último peso menos o primeiro, dividido por ${N(g.dias,0)} dias.</p>`:''}</section>
 <section class="cx"><h2>Custos do lote</h2>${custos.length?UI.barras(porCat(custos))+(passou?`<div class="ln"><span>Custo por cabeça</span><b>${R(r.despesas/passou)}</b></div><p class="mut">Conta: ${R(r.despesas)} dividido por ${cab(passou)} que já passaram pelo lote.${transf?' Na transferência, o custo fica no lote de origem.':''}</p>`:''):'<p class="mut">Nenhum gasto ligado a este lote.</p>'}${r.investimentos?`<p class="mut">Investimentos ligados ao lote, fora do custo: ${R(r.investimentos)}.</p>`:''}</section>
 <section class="cx"><h2>Dados do lote</h2><div class="ln"><span>Pasto</span><span class="ac">${pasto?`<a href="#pastagens-${esc(pasto.id)}">${esc(pasto.nome)}</a>${pasto.entradaLote?` desde ${D(pasto.entradaLote)}`:''}`:'Não informado'}${enc?'':'<button data-pasto>Mudar</button>'}</span></div>${esco?`<div class="ln"><span>Último escore corporal</span><span>${esc(esco.escore)} em ${D(esco.data)}</span></div>`:''}${br.length?`<details><summary>${N(br.length,0)} ${br.length===1?'brinco':'brincos'}</summary><p>${br.map(esc).join(', ')}</p></details>`:'<p class="mut">Nenhum brinco informado.</p>'}${l.obs?`<p>${esc(l.obs)}</p>`:''}</section></div>
 <section><div class="cab"><h2>História do lote</h2><a href="#manejo">Registrar manejo ou vacina</a></div>${evs.length?listaEv([...evs].reverse(),id):UI.vazio('Nenhum evento neste lote ainda.')}</section>
 <section><h2>Dinheiro do lote</h2>${UI.tabTx(Fin.filtra({lote:id}),{id:'txlote'})}</section>`;
 for(const[s,fn]of[['mov',()=>formMov({lote:id})],['gasto',()=>Lanc.form({tipo:'despesa',dep:'pecuaria',lote:id})],['edita',()=>formLote(l)],['fim',()=>encerrar(l)],['pasto',()=>Reb.formMover({lote:id})]]){const b=$(`[data-${s}]`,el);if(b)b.onclick=fn}ligaEv(el)}

// Na ficha o dinheiro é da vida toda do lote, então a barra de período só aparece na lista.
Pag.reg('pecuaria',{titulo:'Pecuária',menu:'pecuaria',get usaFiltro(){return!App.rota[1]},render(el,arg){arg?ficha(el,arg):lista(el)}});
}
