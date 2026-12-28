// AGENDA: tarefas da fazenda (coleção tasks) numa só linha do tempo com os vencimentos dos outros módulos, que aqui são só leitura.
{
const E={vista:'semana',mes:'',dia:'',tipo:'',rapido:''},gravando=new Set;
const TIPOS={tarefa:'Tarefas',pagar:'Contas a pagar',receber:'Contas a receber',documento:'Documentos',manutencao:'Manutenções',sanidade:'Reforços do gado',operacao:'Operações na lavoura',entrega:'Entregas de soja'};
const ETQ={pagar:'A pagar',receber:'A receber',documento:'Documento',manutencao:'Manutenção',sanidade:'Reforço',operacao:'Operação',entrega:'Entrega'};
const OPER={analise:'Análise de solo',preparo:'Preparo do solo',calcario:'Calcário',tratamento:'Tratamento de semente',inoculante:'Inoculante',adubacao:'Adubação',dessecacao:'Dessecação',plantio:'Plantio',pulverizacao:'Pulverização',manejo:'Manejo',colheita:'Colheita',frete:'Frete',outra:'Operação'};
const EVEN={vacina:'Vacina',medicamento:'Medicamento',vermifugo:'Vermífugo',suplementacao:'Suplementação',manejo:'Manejo'};
const REPETE={semanal:'Toda semana',mensal:'Todo mês',anual:'Todo ano'};
const SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'],MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const data=s=>new Date(s+'T12:00'),semana=s=>SEM[data(s).getDay()],cap=s=>s.charAt(0).toUpperCase()+s.slice(1),plural=(n,um,varios)=>n+' '+(n===1?um:varios);
const diaTxt=s=>{const n=diasEntre(hoje(),s);return(n===0?'Hoje, ':n===1?'Amanhã, ':'')+semana(s)+' '+D(s).slice(0,s.slice(0,4)===hoje().slice(0,4)?5:10)};
const vinc=t=>Cad.vinculos({safra:t.safra,talhao:t.talhao,maquina:t.maquina,lote:t.lote}).join(', ');

/* ---------- linha do tempo ---------- */
const deTarefa=t=>({k:'tarefa',data:t.data||'',hora:t.hora||'',titulo:t.titulo,sub:[REPETE[t.repete],vinc(t)].filter(Boolean).join(', '),ir:'agenda-'+t.id,t});
// Um reforço ou manutenção deixa de aparecer quando já existe registro mais novo do mesmo serviço.
const comuns=new Set(['troca','revisao','manutencao','trocar','geral','servico','de','do','da','com','e']);
const mesmoServico=(a,b)=>{const x=toks(a.descricao).filter(w=>!comuns.has(w)),y=toks(b.descricao).filter(w=>!comuns.has(w));return x.length&&y.length?x.some(w=>y.includes(w)):low(a.descricao||'').trim()===low(b.descricao||'').trim()};
function eventos(){
 const l=DB.lista('tasks').filter(t=>!t.feita).map(deTarefa);
 for(const o of Fin.obrigacoes())if(o.aberto>0)l.push({k:o.tipo,data:o.venc,titulo:o.tx.desc+(o.tx.parcelas.length>1?' ('+o.p.n+' de '+o.tx.parcelas.length+')':''),sub:o.tx.pessoa||'',valor:o.aberto,ir:'lancamento-'+o.tx.id});
 // Nota, boleto e comprovante ligados a um lançamento já aparecem como conta: não repetir.
 for(const d of DB.lista('documents'))if(d.venc&&!(d.tx&&Fin.pega(d.tx)&&['nota','boleto','comprovante'].includes(d.tipo)))l.push({k:'documento',data:d.venc,titulo:d.nome,sub:'Vencimento do documento',ir:'documentos-'+d.id});
 const ms=DB.lista('maintenance_records');
 for(const m of ms){const ag=m.situacao==='agendada',quando=m.proximaData||(ag?m.data:'');if(!quando||m.tipo==='abastecimento')continue;
  if(!ag&&ms.some(o=>o.id!==m.id&&o.maquina===m.maquina&&o.tipo!=='abastecimento'&&o.situacao!=='agendada'&&(o.data||'')>(m.data||'')&&mesmoServico(m,o)))continue;
  l.push({k:'manutencao',data:quando,titulo:m.descricao||'Manutenção',sub:Cad.nome('machines',m.maquina),ir:m.maquina?'maquinas-'+m.maquina:'manutencoes'})}
 const ev=DB.lista('livestock_events');
 for(const e of ev){if(!e.proxima||Cad.lote(e.lote)?.situacao==='encerrado')continue;
  if(ev.some(o=>o.id!==e.id&&o.lote===e.lote&&o.tipo===e.tipo&&o.data>e.data&&low(o.produto||'')===low(e.produto||'')))continue;
  l.push({k:'sanidade',data:e.proxima,titulo:'Reforço: '+(e.produto||EVEN[e.tipo]||'manejo'),sub:e.lote?'Lote '+Cad.nome('livestock_lots',e.lote):'',ir:e.lote?'pecuaria-'+e.lote:'manejo'})}
 for(const o of DB.lista('field_operations'))if(o.situacao==='planejada'&&o.data)l.push({k:'operacao',data:o.data,titulo:OPER[o.tipo]||'Operação',sub:vinc(o),ir:'operacoes-'+o.id});
 for(const c of DB.lista('sale_contracts')){const falta=(c.sacas||0)-soma(c.entregas||[],x=>x.sacas);if(c.situacao==='aberto'&&c.entrega&&(falta>0||!c.sacas))l.push({k:'entrega',data:c.entrega,titulo:'Entregar soja'+(c.comprador?' para '+c.comprador:''),sub:falta>0?'Faltam '+N(falta)+' sacas':'',ir:'comercial'})}
 return l.sort(ordem)}
const peso=e=>({alta:0,baixa:2}[e.t?.prioridade]??1);
const ordem=(a,b)=>(a.data||'9').localeCompare(b.data||'9')||(a.hora||'99').localeCompare(b.hora||'99')||peso(a)-peso(b)||a.titulo.localeCompare(b.titulo,'pt-BR');

/* ---------- repetição, concluir e desfazer ---------- */
function proxima(t){ // próxima data depois de hoje, sem perder o dia original (31 de janeiro, 28 de fevereiro, 31 de março)
 if(!REPETE[t.repete]||!t.data)return'';const dia=+(t.dia||t.data.slice(8,10));let d=t.data,k=0;
 do{k++;if(t.repete==='semanal')d=maisDias(t.data,7*k);else{const m=maisMeses(t.data.slice(0,8)+'01',t.repete==='mensal'?k:12*k),[a,b]=m.split('-').map(Number);d=m.slice(0,8)+String(Math.min(dia,new Date(a,b,0).getDate())).padStart(2,'0')}}while(d<=hoje());
 return d}
async function concluir(id){
 const t=DB.pega('tasks',id);if(!t||t.feita||gravando.has(id))return;gravando.add(id);
 try{const data2=proxima(t),nid=data2?novoId():'';if(!await DB.salva('tasks',{id,feita:true,feitaEm:hoje(),proxima:nid},{motivo:'Tarefa concluída'}))return;
  let criou=null;if(nid){const{criadoEm,atualizadoEm,proxima:_,...c}=t;criou=await DB.salva('tasks',{...c,id:nid,data:data2,dia:t.dia||+t.data.slice(8,10),feita:false,feitaEm:''})}
  if(!nid||criou)UI.aviso(criou?'Tarefa concluída. A próxima ficou para '+D(data2)+'.':'Tarefa concluída.','',{rot:'Desfazer',fn:()=>reabrir(id)});
  else UI.aviso('A tarefa foi concluída, mas não consegui criar a próxima.','erro',{rot:'Desfazer',fn:()=>reabrir(id)});
 }finally{gravando.delete(id)}}
async function reabrir(id){
 const t=DB.pega('tasks',id);if(!t||!t.feita||gravando.has(id))return;gravando.add(id);
 try{const p=t.proxima&&DB.pega('tasks',t.proxima);if(!await DB.salva('tasks',{id,feita:false,feitaEm:'',proxima:''},{motivo:'Tarefa reaberta'}))return;
  // A repetição criada ao concluir só sai se ninguém mexeu nela.
  if(p&&!p.feita&&p.criadoEm===p.atualizadoEm){if(!await DB.apaga('tasks',p.id,{motivo:'Conclusão desfeita'}))return}
  UI.aviso('A tarefa voltou para a lista.')}finally{gravando.delete(id)}}

/* ---------- frase rápida: "trocar óleo do trator dia 10" ---------- */
const NUM={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,quinze:15,vinte:20,trinta:30};
function leTarefa(txt){
 const orig=String(txt).normalize('NFC').replace(/\s+/g,' ').trim();let l=low(orig),o=orig;if(l.length!==o.length)o=l;
 const r={titulo:'',data:'',hora:'',repete:'',prioridade:'normal',maquina:'',talhao:'',lote:'',safra:''},h=hoje(),[ha,hm,hd]=h.split('-').map(Number);
 // tira do texto o trecho reconhecido; fn devolve false para deixar como está
 const tira=(re,fn)=>{const m=l.match(re);if(!m||fn(m)===false)return false;const i=m.index,f=i+m[0].length;l=l.slice(0,i)+' '+l.slice(f);o=o.slice(0,i)+' '+o.slice(f);return true};
 const noDia=(d,n=0)=>{if(d<1||d>31)return'';for(let k=n;k<n+13;k++){const x=new Date(ha,hm-1+k,d);if(x.getDate()===d&&isoD(x)>=h)return isoD(x)}return''};
 const noMes=(d,m,a)=>{const x=dataOk(a?(a<100?2000+a:a):ha,m,d);if(!x)return'';const s=isoD(x);if(a||s>=h)return s;const y=dataOk(ha+1,m,d);return y?isoD(y):''};
 const naSem=n=>maisDias(h,((n-data(h).getDay()+7)%7)||7);
 const DS='(domingo|segunda|terca|quarta|quinta|sexta|sabado)',iS=w=>SEM.findIndex(s=>low(s)===w),MM='('+MES.map(low).join('|')+')',PRE='(?:\\b(?:ate|para|pra|em|no|na|n?este|n?esta)\\s+(?:[oa]\\s+)?)?';
 // hora
 tira(/\bas\s+(\d{1,2})(?:[:h]([0-5]\d))?(\s*(?:h|horas?)\b)?(?![\d\/h:])/,m=>{if(+m[1]>23||!(m[2]||m[3]||o[m.index]==='à'||o[m.index]==='À'))return false; // "as 2 vacas" não é hora
  r.hora=m[1].padStart(2,'0')+':'+(m[2]||'00')})||
 tira(/(?<![\d,.])(\d{1,2})(?::([0-5]\d)|h([0-5]\d)?)\b(?!\s*\/)/,m=>{if(+m[1]>23)return false;r.hora=m[1].padStart(2,'0')+':'+(m[2]||m[3]||'00')});
 // repetição
 tira(new RegExp('\\btod[ao]s?\\s+(?:as?\\s+|os?\\s+)?'+DS+'s?(?:[ -]feiras?)?\\b'),m=>{r.repete='semanal';r.data=naSem(iS(m[1]))})||
 tira(/\btodo\s+dia\s+(\d{1,2})\b(?:\s+d[eo]\s+mes\b)?/,m=>{const d=noDia(+m[1]);if(!d)return false;r.repete='mensal';r.data=d})||
 tira(/\b(?:toda\s+semana|semanalmente)\b/,()=>{r.repete='semanal'})||tira(/\b(?:todo\s+mes|mensalmente)\b/,()=>{r.repete='mensal'})||tira(/\b(?:todo\s+ano|anualmente)\b/,()=>{r.repete='anual'});
 // data
 const acha=(re,fn)=>!r.data&&tira(re,m=>{const d=fn(m);if(!d)return false;r.data=d});
 acha(new RegExp(PRE+'\\bdepois de amanha\\b'),()=>maisDias(h,2));acha(new RegExp(PRE+'\\bamanha\\b'),()=>maisDias(h,1));acha(new RegExp(PRE+'\\bhoje\\b'),()=>h);
 acha(new RegExp(PRE+'(?:\\bdia\\s+)?(?<![\\d.,/])(\\d{1,2})[/](\\d{1,2})(?:[/](\\d{4}|\\d{2}))?(?![\\d/])(?!\\s*(?:dose|litro|kg|saca|l\\b))'),m=>noMes(+m[1],+m[2],+m[3]||0));
 acha(new RegExp(PRE+'(?:\\bdia\\s+)?(?<![\\d.,/])(\\d{1,2})\\s+de\\s+'+MM+'(?:\\s+de\\s+(\\d{4}))?\\b'),m=>noMes(+m[1],MES.findIndex(x=>low(x)===m[2])+1,+m[3]||0));
 acha(new RegExp(PRE+'\\bdia\\s+(\\d{1,2})\\s+do\\s+mes\\s+que\\s+vem\\b'),m=>noDia(+m[1],1));
 acha(new RegExp(PRE+'\\bdia\\s+(\\d{1,2})\\b(?!\\s*(?:mil\\b|[.,]\\d))'),m=>noDia(+m[1]));
 acha(/\b(?:daqui\s+a?|em|dentro de)\s+(\d{1,3}|[a-z]+)\s+(dias?|semanas?|mes|meses)\b/,m=>{const n=+m[1]||NUM[m[1]];return n?m[2][0]==='d'?maisDias(h,n):m[2][0]==='s'?maisDias(h,7*n):maisMeses(h,n):''});
 acha(new RegExp(PRE+'\\b(?:(?:proxima\\s+semana)|semana\\s+que\\s+vem)\\b'),()=>maisDias(h,7));acha(new RegExp(PRE+'\\b(?:proximo\\s+mes|mes\\s+que\\s+vem)\\b'),()=>maisMeses(h,1));
 acha(/\b(?:ate\s+o\s+|no\s+)?(?:fim|final)\s+do\s+mes\b/,()=>isoD(new Date(ha,hm,0)));
 // "segunda" sozinha pode ser segunda dose: só vale como dia com "na", "próxima", "-feira" ou no fim da frase
 acha(new RegExp('\\b(?:(?:na|no|nesta|neste|esta|ate|para|pra)\\s+(?:[oa]\\s+)?(?:proxim[ao]\\s+)?|proxim[ao]\\s+)'+DS+'(?:[ -]feira)?(?:\\s+que\\s+vem)?\\b(?!\\s+(?:dose|parcela|aplicacao|vez|etapa))'),m=>naSem(iS(m[1])));
 acha(new RegExp('\\b'+DS+'(?:[ -]feira(?:\\s+que\\s+vem)?|\\s+que\\s+vem|(?=[\\s.!]*$))'),m=>naSem(iS(m[1])));
 tira(/\b(?:urgente|urgencia)\b/,()=>{r.prioridade='alta'});
 if(r.repete&&!r.data)r.data=h;if(r.hora&&!r.data)r.data=h;
 // vínculo só com nome cadastrado que aparece inteiro na frase
 const f=' '+frase(orig)+' ',um=(col,nomes)=>{const a=DB.lista(col).filter(x=>x.situacao!=='encerrado'&&nomes(x).some(n=>{const q=frz(n||'');return q.length>2&&f.includes(' '+q+' ')}));return a.length===1?a[0].id:''};
 r.maquina=um('machines',m=>[m.nome,m.marca&&m.modelo?m.marca+' '+m.modelo:'']);r.lote=um('livestock_lots',x=>[x.nome,'lote '+x.nome]);r.talhao=um('fields',x=>{const n=low(x.nome).replace(/^talhao\s+/,'');return['talhao '+n,n.length>3&&!/^\d/.test(n)?n:'']});
 let t=o.replace(/\s+/g,' ').trim();for(let a='';a!==t;){a=t;t=t.replace(/^[\s,;.\-]+|[\s,;\-]+$/g,'').replace(/\s+(?:dia|no|na|em|para|pra|até|ate|às|as)$/i,'')}
 r.titulo=cap(t.replace(/\s+([,.])/g,'$1'));return r}

/* ---------- formulário ---------- */
function formulario(t={},aoSalvar){
 const novo=!t.id,campos=[{id:'titulo',rot:'O que precisa ser feito',val:t.titulo,obrig:1,largo:1},{id:'data',rot:'Data',tipo:'data',val:t.data},
  {id:'hora',html:`<label>Hora<input type="time" id="f-hora" name="hora" value="${esc(t.hora||'')}"></label>`},
  {id:'prioridade',rot:'Prioridade',tipo:'select',ops:[['alta','Alta'],['normal','Normal'],['baixa','Baixa']],val:t.prioridade||'normal'},
  {id:'repete',rot:'Repetir',tipo:'select',ops:[['','Não repete'],...Object.entries(REPETE)],val:t.repete||'',dica:'Ao concluir, a próxima é criada sozinha.'},
  {id:'maquina',rot:'Máquina',tipo:'maquina',val:t.maquina},{id:'talhao',rot:'Talhão',tipo:'talhao',val:t.talhao},{id:'lote',rot:'Lote de gado',tipo:'lote',val:t.lote},{id:'safra',rot:'Safra',tipo:'safra',val:t.safra},
  {id:'obs',rot:'Observação',tipo:'area',val:t.obs,largo:1}];
 UI.form({titulo:novo?'Nova tarefa':'Editar tarefa',sub:'Só o primeiro campo é obrigatório.',campos,excluir:novo?null:()=>excluir(t.id),
  salvar:async(v,f)=>{v.hora=f.elements.hora.value;if((v.repete||v.hora)&&!v.data){UI.aviso(v.repete?'Para repetir, informe a data.':'Informe também a data.','erro');f.elements.data.focus();return false}
   v.dia=v.data?(t.data===v.data&&t.dia)||+v.data.slice(8,10):0;const s=await DB.salva('tasks',{...(novo?{feita:false}:{id:t.id}),...v});if(!s)return false;UI.aviso('Tarefa salva.');aoSalvar?.(s)}})}
async function excluir(id){const t=DB.pega('tasks',id);if(!t||!await UI.confirma('Apagar tarefa?','“'+t.titulo+'” sai da agenda.','Apagar'))return false;if(!await DB.apaga('tasks',id))return false;UI.aviso('Tarefa apagada.');if(App.rota[1]===id)App.ir('agenda')}

/* ---------- peças ---------- */
const atrasada=e=>!!e.data&&e.data<hoje()&&!e.t?.feita;
const atraso=e=>{const n=diasEntre(e.data,hoje());return n===1?'desde ontem':'há '+n+' dias'};
function item(e,comData){const t=e.t,at=atrasada(e),det=[comData&&e.data?D(e.data)+(at?', '+atraso(e):''):'',e.hora,e.sub].filter(Boolean).map(esc).join(', ');
 return`<li class="it ${at?'at':''} ${t?.feita?'ft':''}">${t?`<button class="mk" data-ok="${esc(t.id)}" role="checkbox" aria-checked="${!!t.feita}" aria-label="${t.feita?'Reabrir':'Concluir'}: ${esc(e.titulo)}"><span>${ico('ok')}</span></button>`:`<span class="mk mod" aria-hidden="true">${ico({pagar:'financeiro',receber:'financeiro',documento:'doc',manutencao:'maquinas',sanidade:'pecuaria',operacao:'lavoura',entrega:'lavoura'}[e.k])}</span>`}<a href="#${esc(e.ir)}"><span class="tt">${esc(e.titulo)}</span>${det?`<small>${det}</small>`:''}</a><span class="fim2">${e.valor?`<b>${R(e.valor)}</b>`:''}${t?(t.prioridade==='alta'&&!t.feita?UI.etq('Prioridade','ouro'):''):UI.etq(ETQ[e.k])}</span></li>`}
function grupo(tit,l,{comData,ruim,id,lim=8}={}){if(!l.length)return'';const q=UI._lim?.[id]||lim;return`<section class="gp ${ruim?'ruimg':''}"><h2>${tit}</h2><ul class="its">${l.slice(0,q).map(e=>item(e,comData)).join('')}</ul>${l.length>q?`<button class="mais" data-mais="${id}" data-q="${q+20}">Mostrar mais ${Math.min(20,l.length-q)} de ${l.length}</button>`:''}</section>`}

/* ---------- visões ---------- */
const listaAtrasadas=(l,lim)=>grupo('Atrasadas ('+l.length+')',l,{comData:1,ruim:1,id:'ag-at',lim});
function semanaV(ev){const h=hoje(),fim=maisDias(h,7),at=ev.filter(atrasada),hj=ev.filter(e=>e.data===h),dias=[...new Set(ev.filter(e=>e.data>h&&e.data<=fim).map(e=>e.data))],sd=ev.filter(e=>!e.data),depois=ev.filter(e=>e.data>fim).length;
 return listaAtrasadas(at,6)+(hj.length?grupo(cap(diaTxt(h)),hj,{id:'ag-hj',lim:20}):`<section class="gp"><h2>${cap(diaTxt(h))}</h2><p class="mut">Nada marcado para hoje.</p></section>`)+dias.map(d=>grupo(cap(diaTxt(d)),ev.filter(e=>e.data===d),{id:'ag-'+d,lim:12})).join('')+(dias.length?'':'<p class="mut">Nada marcado para os próximos 7 dias.</p>')+grupo('Sem data',sd,{id:'ag-sd'})+(depois?`<button class="lk" data-lista>Ver mais ${plural(depois,'compromisso','compromissos')} depois desta semana</button>`:'')}
function mesV(ev){const h=hoje();E.mes||=h.slice(0,7);if(!E.dia||E.dia.slice(0,7)!==E.mes)E.dia=E.mes===h.slice(0,7)?h:E.mes+'-01';
 const p=E.mes+'-01',ini=maisDias(p,-data(p).getDay()),todos=[...ev,...DB.lista('tasks').filter(t=>t.feita&&t.data).map(deTarefa)],m=new Map;for(const e of todos)m.set(e.data,[...(m.get(e.data)||[]),e]);
 const ult=maisDias(maisMeses(p,1),-1),n=Math.ceil((diasEntre(ini,ult)+1)/7)*7,cels=Array.from({length:n},(_,i)=>maisDias(ini,i));
 const cel=d=>{if(d.slice(0,7)!==E.mes)return'<span class="cel fora" aria-hidden="true"></span>';const l=m.get(d)||[],ab=l.filter(e=>!e.t?.feita),at=ab.some(atrasada);
  return`<button class="cel ${d===h?'hj':''} ${at?'at':''}" data-dia="${d}" aria-pressed="${d===E.dia}" aria-label="${+d.slice(8)} de ${MES[+d.slice(5,7)-1]}, ${l.length?plural(l.length,'compromisso','compromissos')+(at?', com atraso':''):'livre'}"><b>${+d.slice(8)}</b>${l.length?`<span class="pts">${l.slice(0,3).map(e=>`<i class="${e.t?.feita?'ft':e.t?'':'mod'}"></i>`).join('')}</span><span class="txs">${l.slice(0,2).map(e=>`<em class="${e.t?.feita?'ft':''}">${esc(e.titulo)}</em>`).join('')}${l.length>2?`<em>mais ${l.length-2}</em>`:''}</span>`:''}</button>`};
 const doDia=m.get(E.dia)||[];
 return`<section><div class="nav"><button data-mes="-1" aria-label="Mês anterior">${ico('volta')}</button><h2 aria-live="polite">${cap(MES[+E.mes.slice(5)-1])} de ${E.mes.slice(0,4)}</h2><button data-mes="1" aria-label="Próximo mês">${ico('seta')}</button>${E.mes!==h.slice(0,7)?'<button data-mes="0">Hoje</button>':''}</div><div class="cal">${SEM.map(s=>`<span class="ds" title="${s}">${cap(s.slice(0,3))}</span>`).join('')}${cels.map(cel).join('')}</div><p class="mut leg"><span><i class="pt"></i>Tarefa</span><span><i class="pt mod"></i>Vencimento de outra área</span></p></section>
 <section class="gp" id="ag-dia"><h2>${cap(diaTxt(E.dia))}</h2>${doDia.length?`<ul class="its">${doDia.map(e=>item(e)).join('')}</ul>`:'<p class="mut">Nada marcado neste dia.</p>'}<button data-nodia>${ico('add')}Tarefa neste dia</button></section>`}
function listaV(ev){const sel=`<div class="fl"><label>Mostrar<select id="ag-tipo">${UI.ops([['','Tudo que está em aberto'],...Object.entries(TIPOS),['feitas','Tarefas concluídas']],E.tipo)}</select></label></div>`;
 if(E.tipo==='feitas'){const l=DB.lista('tasks').filter(t=>t.feita).sort((a,b)=>(b.feitaEm||'').localeCompare(a.feitaEm||'')).map(t=>({...deTarefa(t),data:t.feitaEm||'',sub:'Concluída'+(vinc(t)?', '+vinc(t):'')}));return sel+(l.length?grupo('Concluídas',l,{comData:1,id:'ag-ft',lim:30}):UI.vazio('Nenhuma tarefa concluída ainda.'))}
 const l=ev.filter(e=>!E.tipo||e.k===E.tipo),fut=l.filter(e=>e.data>=hoje());if(!l.length)return sel+UI.vazio(E.tipo?'Nada em aberto aqui: '+esc(TIPOS[E.tipo].toLowerCase())+'.':'Nada em aberto.');
 return sel+listaAtrasadas(l.filter(atrasada),20)+[...new Set(fut.map(e=>e.data.slice(0,7)))].map(m=>grupo(cap(MES[+m.slice(5)-1])+' de '+m.slice(0,4),fut.filter(e=>e.data.startsWith(m)),{comData:1,id:'ag-'+m,lim:20})).join('')+grupo('Sem data',l.filter(e=>!e.data),{id:'ag-sd',lim:20})}

/* ---------- ficha de uma tarefa ---------- */
function ficha(el,id){const t=DB.pega('tasks',id);if(!t){el.innerHTML=UI.cab('Tarefa')+UI.vazio('Não encontrei esta tarefa. Ela pode ter sido apagada.','<a class="bt" href="#agenda">Voltar para a agenda</a>');return}
 const e=deTarefa(t),lig=[['Máquina','maquinas-',t.maquina,Cad.nome('machines',t.maquina)],['Talhão','talhoes-',t.talhao,Cad.nome('fields',t.talhao)],['Lote de gado','pecuaria-',t.lote,Cad.nome('livestock_lots',t.lote)],['Safra','lavouras-',t.safra,Cad.safra(t.safra)?.nome]].filter(x=>x[2]&&x[3]);
 const ln=(a,b)=>`<div class="ln"><span class="mut">${a}</span><span>${b}</span></div>`;
 el.innerHTML=UI.cab(esc(t.titulo),t.feita?'Concluída em '+D(t.feitaEm):t.data?esc(cap(diaTxt(t.data)))+(t.hora?', às '+esc(t.hora):''):'Sem data',`<button class="go" data-f>${t.feita?'Reabrir':ico('ok')+'Concluir'}</button><button data-e>Editar</button><button class="perigo" data-x>Apagar</button>`)
  +`<div class="cx">${ln('Situação',t.feita?UI.etq('Concluída','bom'):atrasada(e)?UI.etq('Atrasada '+atraso(e),'ruim'):UI.etq('Em aberto'))}${ln('Prioridade',{alta:'Alta',baixa:'Baixa'}[t.prioridade]||'Normal')}${ln('Repetição',REPETE[t.repete]||'Não repete')}${lig.map(x=>ln(x[0],`<a href="#${esc(x[1]+x[2])}">${esc(x[3])}</a>`)).join('')}${t.obs?`<p class="obs">${esc(t.obs)}</p>`:''}</div><p><a href="#agenda">Voltar para a agenda</a></p>`;
 $('[data-f]',el).onclick=()=>t.feita?reabrir(id):concluir(id);$('[data-e]',el).onclick=()=>formulario(t);$('[data-x]',el).onclick=()=>excluir(id)}

/* ---------- página ---------- */
const previa=()=>{if(!E.rapido.trim())return'Escreva a tarefa com a data. Exemplo: trocar óleo do trator dia 10';const r=leTarefa(E.rapido);return r.titulo?[r.titulo,r.data?cap(diaTxt(r.data))+(r.hora?' às '+r.hora:''):'sem data',REPETE[r.repete],r.prioridade==='alta'?'prioridade alta':'',vinc(r)].filter(Boolean).join(' | '):'Falta dizer o que precisa ser feito.'};
Pag.reg('agenda',{titulo:'Tarefas e agenda',menu:'agenda',render(el,arg){
 if(arg)return ficha(el,arg);
 const ev=eventos(),h=hoje(),nA=ev.filter(atrasada).length,nH=ev.filter(e=>e.data===h).length;
 el.innerHTML=UI.cab('Tarefas e agenda',(nH?plural(nH,'compromisso','compromissos')+' hoje':'Nada para hoje')+(nA?` e <span class="ruim">${plural(nA,'atrasado','atrasados')}</span>`:''),`<button data-novo>${ico('add')}Nova tarefa</button>`)
  +`<form class="rap"><label for="ag-r">Adicionar rápido</label><div><input id="ag-r" autocomplete="off" enterkeyhint="done" maxlength="300" value="${esc(E.rapido)}" aria-describedby="ag-p"><button class="go">Adicionar</button></div><p class="mut" id="ag-p">${esc(previa())}</p></form>
  <div class="abas" role="group" aria-label="Como ver a agenda">${[['semana','Hoje e semana'],['mes','Mês'],['lista','Lista']].map(([k,n])=>`<button data-v="${k}" aria-pressed="${E.vista===k}">${n}</button>`).join('')}</div>`
  +(E.vista==='mes'?mesV(ev):E.vista==='lista'?listaV(ev):ev.length?semanaV(ev):UI.vazio('A agenda está vazia. Escreva a primeira tarefa no campo acima. Contas em aberto, vencimento de documentos, manutenções e reforços do gado aparecem aqui sozinhos.'));
 const muda=o=>{Object.assign(E,o);App.pinta()},foca=s=>$(s,$('#view'))?.focus({preventScroll:true});
 $$('[data-v]',el).forEach(b=>b.onclick=()=>{muda({vista:b.dataset.v});foca(`[data-v="${b.dataset.v}"]`)});
 $('[data-novo]',el).onclick=()=>formulario({});
 const inp=$('#ag-r',el),f=$('.rap',el);inp.oninput=()=>{E.rapido=inp.value;$('#ag-p',el).textContent=previa()};
 f.onsubmit=async e=>{e.preventDefault();const b=$('.go',f),r=leTarefa(inp.value);if(b.disabled)return;if(!r.titulo){$('#ag-p',el).textContent='Falta dizer o que precisa ser feito.';inp.focus();return}
  b.disabled=true;const s=await DB.salva('tasks',{...r,dia:r.data?+r.data.slice(8,10):0,feita:false,obs:''});b.disabled=false;if(!s)return;
  E.rapido='';UI.aviso('Tarefa adicionada'+(s.data?' para '+D(s.data):' sem data')+'.','',{rot:'Editar',fn:()=>formulario(DB.pega('tasks',s.id)||{})});if(App.rota[0]==='agenda'&&!App.rota[1]){App.pinta();if(matchMedia('(min-width:700px)').matches)foca('#ag-r')}};
 $$('[data-ok]',el).forEach(b=>b.onclick=()=>b.getAttribute('aria-checked')==='true'?reabrir(b.dataset.ok):concluir(b.dataset.ok));
 $$('[data-dia]',el).forEach(b=>b.onclick=()=>{muda({dia:b.dataset.dia});foca(`[data-dia="${b.dataset.dia}"]`);const a=$('#ag-dia');if(a&&a.getBoundingClientRect().top>innerHeight-160)a.scrollIntoView({block:'center'})});
 $$('[data-mes]',el).forEach(b=>b.onclick=()=>{const k=+b.dataset.mes;muda({mes:k?maisMeses(E.mes+'-01',k).slice(0,7):hoje().slice(0,7),dia:''});foca(`[data-mes="${k||1}"]`)});
 const nd=$('[data-nodia]',el);if(nd)nd.onclick=()=>formulario({data:E.dia});
 const tp=$('#ag-tipo',el);if(tp)tp.onchange=()=>{muda({tipo:tp.value});foca('#ag-tipo')};
 const vl=$('[data-lista]',el);if(vl)vl.onclick=()=>muda({vista:'lista',tipo:''});
}});
}
