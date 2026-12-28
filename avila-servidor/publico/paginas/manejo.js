// MANEJO E SANIDADE: vacina, vermífugo, medicamento, suplementação, manejo, mortes e ocorrências. '#manejo', '#manejo-<registro>' ou '#manejo-<lote>' (histórico do lote).
// Campos extras em livestock_events: un, qtd (total usado), dias, responsavel, tarefa (id em tasks), reforcoOk (id do reforço feito ou 'dispensado'). A baixa de estoque tem id 'mv-'+id do evento e op = id do evento.
{
const TIPOS={vacina:'Vacina',vermifugo:'Vermífugo',medicamento:'Medicamento',suplementacao:'Suplementação',manejo:'Manejo',ocorrencia:'Ocorrência',morte:'Morte'},COM_PROD=['vacina','vermifugo','medicamento','suplementacao'];
const CATS={vacina:'pecuaria-vacinas',vermifugo:'pecuaria-vermifugos-e-carrapaticidas',medicamento:'pecuaria-medicamentos',suplementacao:'pecuaria-proteinado-e-suplementos',manejo:'pecuaria-mao-de-obra-do-gado'};
const evs=()=>DB.lista('livestock_events').filter(e=>TIPOS[e.tipo]&&e.data),pegaEv=id=>DB.pega('livestock_events',id),movDe=id=>DB.lista('inventory_movements').find(m=>m.op===id);
const nomeL=id=>Cad.lote(id)?.nome||'Lote removido',ativo=id=>{const l=Cad.lote(id);return l&&l.situacao!=='encerrado'};
const SINAL={entrada:1,compra:1,nascimento:1,saida:-1,venda:-1,morte:-1};
const mexe=(id,so)=>soma(DB.lista('livestock_events'),e=>{const s=e.tipo==='transferencia'?(e.loteDest===id?1:e.lote===id?-1:0):e.lote===id?SINAL[e.tipo]||0:0;return so&&s<0?0:s*(e.cabecas||0)});
const cabecas=id=>typeof Reb!=='undefined'&&Reb.cabecas?Reb.cabecas(id)||0:(Cad.lote(id)?.cabecas||0)+mexe(id);
const passou=id=>(Cad.lote(id)?.cabecas||0)+mexe(id,true); // cabeças do cadastro + todas as entradas
const oque=e=>e.produto||TIPOS[e.tipo],pl=(n,a,b)=>N(n)+' '+(n===1?a:b);
// Converte só o que é certo (mL e L, g, kg e t). Fora disso a pessoa informa a baixa.
const MED={ml:['v',1],l:['v',1000],litro:['v',1000],litros:['v',1000],g:['p',1],kg:['p',1000],t:['p',1e6]};
const conv=(q,de,para)=>{const a=String(de||'').toLowerCase(),b=String(para||'').toLowerCase();if(!a||!b)return null;if(a===b)return q;return MED[a]&&MED[b]&&MED[a][0]===MED[b][0]?q*MED[a][1]/MED[b][1]:null};
const r4=v=>Math.round(v*1e4)/1e4;
// Reforço está resolvido se foi marcado, ou se há registro posterior do mesmo tipo e produto no lote a partir de 7 dias antes da data prevista.
const resolvido=e=>!!e.reforcoOk||evs().some(x=>x.id!==e.id&&x.lote===e.lote&&x.tipo===e.tipo&&slugId(x.produto)===slugId(e.produto)&&x.data>e.data&&x.data>=maisDias(e.proxima,-7));
const pendentes=()=>evs().filter(e=>e.proxima&&ativo(e.lote)&&!resolvido(e)).sort((a,b)=>a.proxima.localeCompare(b.proxima));
// Carência acompanha o gado transferido para outro lote.
const carencias=()=>{const m=new Map,poe=(lote,ate,e,veio,desde)=>{if(ate<=hoje())return;const k=lote+'|'+e.id;if(m.has(k))return;m.set(k,{lote,ate,e,veio});for(const t of DB.lista('livestock_events'))if(t.tipo==='transferencia'&&t.lote===lote&&t.loteDest&&t.data>=desde&&t.data<ate)poe(t.loteDest,ate,e,lote,t.data)};
  for(const e of evs())if(e.carencia>0)poe(e.lote,maisDias(e.data,e.carencia),e,'',e.data);return[...m.values()].filter(c=>ativo(c.lote)).sort((a,b)=>a.ate.localeCompare(b.ate))};
const quando=d=>{const n=diasEntre(hoje(),d);return n<0?`vencido há ${pl(-n,'dia','dias')}`:n===0?'é hoje':`em ${pl(n,'dia','dias')}`};
const erroEm=f=>t=>{const p=$('.erro',f);p.textContent=t;p.hidden=false;p.scrollIntoView({block:'nearest'});return false};

/* tarefa na agenda */
const nomeTarefa=(e,lotes)=>'Reforço de '+oque(e)+': '+lotes.map(nomeL).join(', ');
const criaTarefa=async(es)=>{const lotes=es.map(e=>e.lote),t=await DB.salva('tasks',{titulo:nomeTarefa(es[0],lotes),data:es[0].proxima,feita:false,...(lotes.length===1?{lote:lotes[0]}:{})});if(!t)return null;for(const e of es)if(!await DB.salva('livestock_events',{id:e.id,tarefa:t.id},{quieto:true}))return null;return t};
const irmaos=(tarefa,menos)=>DB.lista('livestock_events').filter(x=>x.tarefa===tarefa&&x.id!==menos);
const fechaTarefa=async e=>{const t=e.tarefa&&DB.pega('tasks',e.tarefa);if(t&&!t.feita&&irmaos(t.id,e.id).every(x=>!x.proxima||resolvido(x)))await DB.salva('tasks',{id:t.id,feita:true,feitaEm:hoje()})};

/* custo: o valor fica só no lançamento financeiro */
const custo=(ids,valor)=>{const es=ids.map(pegaEv).filter(Boolean);if(!es.length)return;if(!Lanc.form)return UI.aviso('O formulário de lançamento não abriu. O manejo está salvo, sem custo.','erro');
  const e=es[0],cat=CATS[e.tipo]||'pecuaria-outros',p={tipo:'despesa',cat,dep:'pecuaria',data:e.data,desc:TIPOS[e.tipo]+(e.produto?': '+e.produto:'')};if(valor)p.valor=valor;
  if(es.length===1)p.lote=e.lote;else{const cb=es.every(x=>x.cabecas>0)?es.map(x=>x.cabecas):es.map(()=>1),tot=soma(cb);let resta=valor;p.rateio=es.map((x,i)=>{const v=i===es.length-1?resta:Math.floor(valor*cb[i]/tot);resta-=v;return{valor:v,cat,dep:'pecuaria',lote:x.lote}})}
  Lanc.form(p,{async aoSalvar(tx){const id=tx?.id||tx;if(id)for(const x of es)await DB.salva('livestock_events',{id:x.id,tx:id})}})};
const custoLote=e=>{const t=e.tx&&Fin.pega(e.tx);if(!t)return null;const p=Fin.partes(t).filter(x=>x.lote===e.lote);return soma(p.length?p:Fin.partes(t),x=>x.valor)};

const apaga=async e=>{if(!await UI.confirma('Excluir este registro?',`${TIPOS[e.tipo]} de ${D(e.data)}, lote ${nomeL(e.lote)}.${movDe(e.id)?' A baixa no estoque será desfeita.':''}${e.tx&&Fin.pega(e.tx)?' O lançamento do custo continua no Financeiro.':''}${e.tipo==='morte'?' As cabeças voltam para o lote.':''}`,'Excluir'))return false;
  const mov=movDe(e.id);if(!await DB.apaga('livestock_events',e.id))return false;
  if(mov&&!await DB.apaga('inventory_movements',mov.id))UI.aviso('O registro saiu, mas a baixa no estoque não foi desfeita. Confira em Estoque.','erro');
  const t=e.tarefa&&DB.pega('tasks',e.tarefa);if(t&&!t.feita&&!irmaos(t.id,e.id).length)await DB.apaga('tasks',t.id);
  for(const x of evs().filter(x=>x.reforcoOk===e.id))await DB.salva('livestock_events',{id:x.id,reforcoOk:''},{quieto:true});return true};

/* formulário de manejo. e = registro (alterar) ou valores iniciais; de = registro cujo reforço está sendo feito */
const abre=(e={},de)=>{const novo=!e.id,mov=novo?null:movDe(e.id),lotes=DB.lista('livestock_lots').filter(l=>l.situacao!=='encerrado'||l.id===e.lote).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR',{numeric:true})),ids={},feitos=new Set,itens=DB.lista('inventory_items').filter(i=>!i.arquivado||i.id===e.item);
  const tarefa=e.tarefa&&DB.pega('tasks',e.tarefa),un1=l=>novo?(l.id===e.lote&&e.cabecas)||cabecas(l.id):l.id===e.lote?e.cabecas:cabecas(l.id);
  const campos=[{id:'tipo',rot:'O que foi feito',tipo:'select',ops:[...COM_PROD,'manejo'].map(t=>[t,TIPOS[t]]),val:e.tipo||'vacina'},{id:'data',rot:'Data',tipo:'data',val:e.data||hoje(),obrig:1},
   {html:`<fieldset class="w lotes"><legend>${novo?'Lotes e cabeças':'Lote e cabeças'}</legend>${lotes.map(l=>`<div class="ln"><label class="ck"><input type="${novo?'checkbox':'radio'}" name="lt" value="${esc(l.id)}" ${l.id===e.lote||lotes.length===1?'checked':''}><span>${esc(l.nome)}</span></label><input inputmode="numeric" data-cab="${esc(l.id)}" aria-label="Cabeças de ${esc(l.nome)}" placeholder="Cabeças" value="${esc(un1(l)||'')}"></div>`).join('')}</fieldset>`},
   {id:'itemEst',rot:'Item do estoque (opcional)',tipo:'select',ops:itens.map(i=>[i.id,i.nome+' ('+N(Est.posicao(i.id).saldo)+' '+(i.un||'')+')']),vazio:'Não usar o estoque',val:e.item},{id:'produto',rot:'Produto',val:e.produto,ph:'Nome no rótulo'},
   {id:'dose',rot:'Dose por cabeça',tipo:'numero',val:e.dose,dica:'A que o veterinário ou a bula definiu'},{id:'un',rot:'Medida da dose',tipo:'select',ops:[...new Set(['mL','L','g','kg','dose','comprimido','un',...(e.un?[e.un]:[])])].map(u=>[u,u]),val:e.un||'mL'},
   {id:'dias',rot:'Por quantos dias',tipo:'numero',val:e.dias,dica:'Se a dose é por dia'},{id:'baixa',rot:'Quantidade que sai do estoque',tipo:'numero',val:mov?.qtd},{html:'<p class="w dose-conta mut" role="status"></p>'},
   {id:'proxima',rot:'Data do reforço (opcional)',tipo:'data',val:e.proxima},{id:'carencia',rot:'Carência, em dias (opcional)',tipo:'numero',val:e.carencia,dica:'Dias sem vender para abate, conforme a bula'},
   {id:'agenda',rot:'Pôr o reforço na agenda',tipo:'check',val:novo||!!tarefa,largo:1},{id:'responsavel',rot:'Quem fez ou receitou (opcional)',val:e.responsavel},
   ...(novo?[{id:'custo',rot:'Custo (opcional)',tipo:'dinheiro',dica:'Abre o lançamento para conferir'}]:[]),{id:'obs',rot:'Observação',tipo:'area',val:e.obs,largo:1}];
  const le=f=>{const v=UI.le(f,campos.filter(c=>!c.html));v.item=v.itemEst;v.sel=$$('[name=lt]:checked',f).map(x=>{const c=$$('[data-cab]',f).find(i=>i.dataset.cab===x.value).value.trim();return{lote:x.value,cab:c===''?null:nume(c)}});const dias=v.tipo==='suplementacao'&&v.dias>0?v.dias:1,cs=soma(v.sel,x=>x.cab);v.cs=cs;v.total=COM_PROD.includes(v.tipo)&&v.dose>0&&cs>0?r4(v.dose*cs*dias):0;v.d=dias;return v};
  UI.form({titulo:novo?(de?'Registrar reforço':'Registrar manejo'):'Alterar registro',sub:de?`Preenchido com o que foi usado em ${D(de.data)}. Confira antes de salvar.`:'',campos,
   excluir:novo?null:async()=>{if(!await apaga(e))return false;App.ir('manejo')},
   async salvar(v0,f){const v=le(f),er=erroEm(f),prod=COM_PROD.includes(v.tipo),it=v.item&&DB.pega('inventory_items',v.item);
     if(!v.sel.length)return er('Marque pelo menos um lote.');if(v.sel.some(x=>x.cab!=null&&!(x.cab>0&&Number.isInteger(x.cab))))return er('As cabeças precisam ser um número inteiro.');
     if(v.data>hoje())return er('Esta data ainda não chegou. Para lembrar de algo futuro, use a data do reforço ou a agenda.');if(v.proxima&&v.proxima<=v.data)return er('O reforço precisa ser depois da data do manejo.');
     if(!v.produto&&!it)return er(prod?'Escreva o produto ou escolha um item do estoque.':'Escreva o que foi feito.');if(v.dose!=null&&!(v.dose>0))return er('Confira a dose.');if(prod&&v.dose>0&&v.sel.some(x=>!x.cab))return er('Informe as cabeças de cada lote marcado.');
     if(v.dias!=null&&!(v.dias>0))return er('Confira os dias.');if(v.carencia!=null&&!(v.carencia>=0&&Number.isInteger(v.carencia)))return er('A carência é um número inteiro de dias.');
     if(it){if(!(v.baixa>0))return er('Informe quanto saiu do estoque'+(it.un?', em '+it.un:'')+'.');const tem=r4(Est.posicao(it.id).saldo+(mov?.item===it.id?mov.qtd:0)+soma([...feitos],i=>{const m=movDe(i);return m?.item===it.id?m.qtd:0}));if(v.baixa>tem&&!await UI.confirma('Estoque insuficiente',`${it.nome} tem ${N(tem)} ${it.un||''} e a baixa é de ${N(v.baixa,4)}. O saldo vai ficar negativo.`,'Salvar assim mesmo',false))return false}
     // Ids fixos por lote: se faltar internet no meio, salvar de novo completa sem repetir.
     for(const id of[...feitos])if(novo&&!v.sel.some(x=>ids[x.lote]===id)){const m=movDe(id);if(m&&!await DB.apaga('inventory_movements',m.id)||!await DB.apaga('livestock_events',id))return false;feitos.delete(id)}
     const pesoCab=v.sel.every(x=>x.cab>0),div=pesoCab?v.cs:v.sel.length,salvos=[];let resta=v.baixa||0;
     for(const[i,x]of v.sel.entries()){const id=novo?ids[x.lote]??=novoId():e.id,qb=i===v.sel.length-1?r4(resta):r4(v.baixa*(pesoCab?x.cab:1)/div);resta-=qb;
       const s=await DB.salva('livestock_events',{id,tipo:v.tipo,lote:x.lote,data:v.data,cabecas:x.cab??undefined,produto:v.produto||it?.nome||'',item:v.item||undefined,dose:prod&&v.dose||undefined,un:prod&&v.dose?v.un:undefined,dias:v.tipo==='suplementacao'&&v.dias||undefined,qtd:prod&&v.dose&&x.cab?r4(v.dose*x.cab*v.d):undefined,proxima:v.proxima||undefined,carencia:v.carencia||undefined,responsavel:v.responsavel||undefined,obs:v.obs||undefined,...(novo||v.proxima!==(e.proxima||'')?{reforcoOk:undefined}:{})});
       if(!s)return er(salvos.length?'Parte dos lotes foi salva. Toque em Salvar para completar; nada será repetido.':'Não foi salvo. Tente de novo.');feitos.add(id);salvos.push(s);
       const m=movDe(id);if(it){const mv={id:m?.id||'mv-'+id,item:it.id,tipo:'saida',qtd:qb,data:v.data,lote:x.lote,op:id,obs:TIPOS[v.tipo]+' do lote '+nomeL(x.lote)};if(m&&m.item===it.id)mv.custoUn=m.custoUn;if(!await Est.mover(mv))return er('O manejo foi salvo, mas a baixa no estoque não. Toque em Salvar para completar.')}
       else if(m&&!await DB.apaga('inventory_movements',m.id))return er('A baixa antiga no estoque não foi desfeita. Toque em Salvar para tentar de novo.')}
     let aviso='Manejo salvo.',ruim='';
     if(v.proxima&&v.agenda){if(tarefa&&!novo){if((tarefa.data!==v.proxima||tarefa.feita)&&v.proxima!==e.proxima){const s=pegaEv(e.id),outros=irmaos(tarefa.id,e.id);if(!(outros.length?await criaTarefa([s]):await DB.salva('tasks',{id:tarefa.id,data:v.proxima,titulo:nomeTarefa(s,[s.lote]),feita:false})))ruim=1}}
       else if(await criaTarefa(salvos))aviso='Manejo salvo e reforço na agenda para '+D(v.proxima)+'.';else ruim=1}
     else if(tarefa&&!novo){if(!irmaos(tarefa.id,e.id).length&&!tarefa.feita)await DB.apaga('tasks',tarefa.id);await DB.salva('livestock_events',{id:e.id,tarefa:undefined},{quieto:true})}
     if(ruim)UI.aviso('O manejo foi salvo, mas o reforço não entrou na agenda.','erro');else UI.aviso(aviso);
     if(de){const s=salvos.find(x=>x.lote===de.lote);if(s&&await DB.salva('livestock_events',{id:de.id,reforcoOk:s.id}))await fechaTarefa(de)}
     if(novo&&v.custo>0)setTimeout(()=>custo(salvos.map(x=>x.id),v.custo),60)},
   aoAbrir(f){const rot=n=>f.elements[n]?.closest('label'),bx=f.elements.baixa;let mao=!!mov;const ve=ev=>{if(ev?.target===bx)mao=bx.value.trim()!=='';if(ev?.target===f.elements.itemEst)mao=false;const v=le(f),prod=COM_PROD.includes(v.tipo),it=v.item&&DB.pega('inventory_items',v.item);
      for(const n of['dose','un'])rot(n).hidden=!prod;rot('dias').hidden=v.tipo!=='suplementacao';rot('baixa').hidden=!it;rot('agenda').hidden=!v.proxima;rot('produto').firstChild.data=prod?'Produto':'Descreva o manejo';f.elements.produto.placeholder=it?it.nome:prod?'Nome no rótulo':'Ex.: apartação, brincagem';
      const auto=it&&v.total?conv(v.total,v.un,it.un):null;if(it&&!mao)bx.value=auto!=null?String(r4(auto)).replace('.',','):'';if(it)rot('baixa').firstChild.data='Quantidade que sai do estoque'+(it.un?' ('+it.un+')':'');
      const l=[];if(v.total)l.push(`${N(v.dose,4)} ${v.un} × ${pl(v.cs,'cabeça','cabeças')}${v.d>1?' × '+N(v.d)+' dias':''} = ${N(v.total,4)} ${v.un}.`);if(it&&v.total&&auto==null&&!mao)l.push(`Não dá para passar de ${v.un} para ${it.un||'a medida do item'}: informe a quantidade que saiu.`);if(it&&v.sel.length>1)l.push('A baixa é dividida entre os lotes pelas cabeças.');if(it&&v.custo>0)l.push('Se a compra deste item já foi lançada, não lance o custo de novo.');
      const mais=v.sel.filter(x=>x.cab>cabecas(x.lote)&&cabecas(x.lote)>0);if(mais.length)l.push('Atenção: mais cabeças do que o lote tem hoje ('+mais.map(x=>nomeL(x.lote)).join(', ')+').');if(v.carencia>0&&v.data)l.push('Não vender antes de '+D(maisDias(v.data,Math.round(v.carencia)))+'.');
      $('.dose-conta',f).textContent=l.join(' ')};f.addEventListener('input',ve);f.addEventListener('change',ve);ve()}})};

/* mortes e ocorrências */
const abreMorte=(e={})=>{const lotes=DB.lista('livestock_lots').filter(l=>l.situacao!=='encerrado'||l.id===e.lote).map(l=>[l.id,l.nome]);
  UI.form({titulo:e.id?'Alterar registro':'Morte ou ocorrência',campos:[{id:'tipo',rot:'O que houve',tipo:'select',ops:[['ocorrencia','Ocorrência (doença, acidente, fuga)'],['morte','Morte']],val:e.tipo||'ocorrencia',largo:1},{id:'lote',rot:'Lote',tipo:'select',ops:lotes,vazio:lotes.length>1?'Escolha o lote':undefined,val:e.lote,obrig:1},{id:'data',rot:'Data',tipo:'data',val:e.data||hoje(),obrig:1},{id:'cabecas',rot:'Cabeças',tipo:'numero',val:e.cabecas,dica:'Na morte, saem do lote'},{id:'obs',rot:'O que aconteceu',tipo:'area',val:e.obs,largo:1}],
   excluir:e.id?async()=>{if(!await apaga(e))return false;App.ir('manejo')}:null,
   async salvar(v,f){const er=erroEm(f),m=v.tipo==='morte';if(v.data>hoje())return er('Esta data ainda não chegou.');if(m&&!v.cabecas)return er('Informe quantas cabeças morreram.');if(v.cabecas!=null&&!(v.cabecas>0&&Number.isInteger(v.cabecas)))return er('As cabeças precisam ser um número inteiro.');if(!m&&!v.obs)return er('Escreva o que aconteceu.');
     if(m){const tem=cabecas(v.lote)+(e.tipo==='morte'&&e.lote===v.lote?e.cabecas||0:0);if(v.cabecas>tem)return er(`O lote tem ${pl(tem,'cabeça','cabeças')}. Confira a quantidade no cadastro do lote.`);
       const hist=typeof Reb!=='undefined'&&Reb.confere?Reb.confere(v.lote,[...DB.lista('livestock_events').filter(x=>x.id!==e.id),{...e,...v}]):'';if(hist)return er(hist)}
     if(!await DB.salva('livestock_events',{...(e.id?{id:e.id}:{}),...v,cabecas:v.cabecas??undefined}))return false;UI.aviso(m?'Morte registrada. O lote ficou com '+pl(cabecas(v.lote),'cabeça','cabeças')+'.':'Ocorrência registrada.')}})};
const altera=e=>COM_PROD.includes(e.tipo)||e.tipo==='manejo'?abre(e):abreMorte(e);
const reforca=e=>abre({tipo:e.tipo,lote:e.lote,produto:e.produto,item:e.item,dose:e.dose,un:e.un,dias:e.dias,carencia:e.carencia},e);
const dispensa=async e=>{if(!await UI.confirma('Tirar este reforço da lista?',oque(e)+', lote '+nomeL(e.lote)+', previsto para '+D(e.proxima)+'. O registro original continua no histórico.','Tirar da lista',false))return;if(await DB.salva('livestock_events',{id:e.id,reforcoOk:'dispensado'})){await fechaTarefa(e);UI.aviso('Reforço tirado da lista.')}};
const poeAgenda=async e=>{if(await criaTarefa([e]))UI.aviso('Reforço na agenda para '+D(e.proxima)+'.')};

/* telas */
const F={lote:'',tipo:'',de:'',ate:'',q:''};
const filtrados=()=>evs().filter(e=>(!F.lote||e.lote===F.lote)&&(!F.tipo||e.tipo===F.tipo)&&(!F.de||e.data>=F.de)&&(!F.ate||e.data<=F.ate)&&(!F.q||slugId([TIPOS[e.tipo],e.produto,e.obs,e.responsavel,nomeL(e.lote)].join(' ')).includes(slugId(F.q)))).sort((a,b)=>b.data.localeCompare(a.data)||(b.criadoEm||'').localeCompare(a.criadoEm||''));
const doseTxt=e=>e.dose?`${N(e.dose,4)} ${esc(e.un||'')} por cabeça${e.dias?' por '+pl(e.dias,'dia','dias'):''}${e.qtd?`<small>Total ${N(e.qtd,4)} ${esc(e.un||'')}</small>`:''}`:'';
const historico=box=>{const l=filtrados();box.innerHTML=UI.tabela([{t:'Data',c:e=>D(e.data)},{t:'Registro',p:1,c:e=>esc(oque(e))+`<small>${esc([e.produto?TIPOS[e.tipo]:'',e.obs].filter(Boolean).join('. ').slice(0,140))}</small>`},{t:'Lote',c:e=>esc(nomeL(e.lote))},{t:'Cabeças',n:1,c:e=>e.cabecas?N(e.cabecas):''},{t:'Dose',c:doseTxt},{t:'Reforço',c:e=>e.proxima?D(e.proxima):''}],l,{ir:e=>'manejo-'+e.id,id:'man-hist',lim:30,vazio:evs().length?'Nada com esses filtros.':'Nenhum manejo registrado ainda.'})};
const baixa=()=>UI.csv('manejo.csv',[['Data','Tipo','Lote','Cabeças','Produto ou manejo','Dose por cabeça','Medida','Dias','Total usado','Reforço','Carência (dias)','Não vender antes de','Quem fez ou receitou','Custo (R$)','Observação'],...filtrados().map(e=>{const c=custoLote(e);return[D(e.data),TIPOS[e.tipo],nomeL(e.lote),e.cabecas??'',e.produto||'',e.dose??'',e.un||'',e.dias??'',e.qtd??'',D(e.proxima),e.carencia??'',e.carencia?D(maisDias(e.data,e.carencia)):'',e.responsavel||'',c==null?'':c/100,e.obs||'']})]);
const linhaP=e=>`<div class="pend"><div><b><a href="#manejo-${esc(e.id)}">${esc(oque(e))}</a></b><small>${esc(nomeL(e.lote))}${e.produto?', '+TIPOS[e.tipo].toLowerCase():''}. Feito em ${D(e.data)}.</small><span class="${e.proxima<hoje()?'ruim':''}">${D(e.proxima)}, ${quando(e.proxima)}</span></div><div class="ac"><button class="go" data-ref="${esc(e.id)}">Registrar reforço</button>${e.tarefa&&DB.pega('tasks',e.tarefa)?'<a class="bt" href="#agenda">Ver na agenda</a>':`<button data-ag="${esc(e.id)}">Pôr na agenda</button>`}<button class="lk" data-disp="${esc(e.id)}">Tirar da lista</button></div></div>`;

const lista=el=>{const tem=DB.lista('livestock_lots').some(l=>l.situacao!=='encerrado');
  if(!tem&&!evs().length){el.innerHTML=UI.cab('Manejo e sanidade')+UI.vazio('Para registrar vacina e manejo, primeiro cadastre um lote de gado.','<a class="bt go" href="#pecuaria">Cadastrar lote</a>');return}
  const h=hoje(),p=pendentes(),venc=p.filter(e=>e.proxima<h),prox=p.filter(e=>e.proxima>=h&&e.proxima<=maisDias(h,30)),dep=p.filter(e=>e.proxima>maisDias(h,30)),car=carencias(),porLote=new Map;for(const c of car)if(!porLote.has(c.lote)||porLote.get(c.lote).ate<c.ate)porLote.set(c.lote,c);
  const ano=maisMeses(h,-12),mortes=evs().filter(e=>e.tipo==='morte'),m12=soma(mortes.filter(e=>e.data>=ano),e=>e.cabecas),mLote=agrupa(mortes,e=>e.lote,e=>e.cabecas);
  el.innerHTML=UI.cab('Manejo e sanidade','Anote o que você e o veterinário definiram. O sistema não indica remédio nem dose.',tem?`<button data-morte>Morte ou ocorrência</button><button class="go" data-novo>${ico('add')}Registrar manejo</button>`:'')+
   (evs().length?UI.kpis([{rot:'Reforços vencidos',val:N(venc.length),tom:venc.length?'ruim':''},{rot:'Reforços em 30 dias',val:N(prox.length),tom:prox.length?'ouro':''},{rot:'Lotes em carência',val:N(porLote.size),tom:porLote.size?'ouro':''},{rot:'Mortes em 12 meses',val:N(m12),sub:m12===1?'cabeça':'cabeças'}]):'')+
   (porLote.size?`<section><h2>Carência: não vender ainda</h2><div class="cx">${[...porLote.values()].map(c=>`<div class="ln"><div><b>${esc(nomeL(c.lote))}</b><small>${esc(oque(c.e))}, aplicado em ${D(c.e.data)}, ${pl(c.e.carencia,'dia','dias')} de carência${c.veio?'. Veio do lote '+esc(nomeL(c.veio)):''}</small></div><b class="ruim">Não vender antes de ${D(c.ate)}</b></div>`).join('')}</div></section>`:'')+
   (p.length?`<section><h2>Calendário de reforços</h2>${[['Vencidos',venc],['Próximos 30 dias',prox],['Mais para frente',dep]].filter(x=>x[1].length).map(([t,l])=>`<div class="cx"><h3>${t}</h3>${l.map(linhaP).join('')}</div>`).join('')}<p class="mut">Sai da lista quando o reforço é registrado com o mesmo produto, a partir de 7 dias antes da data.</p></section>`:evs().length?'<p class="mut">Nenhum reforço pendente.</p>':'')+
   (mLote.length?`<section><h2>Mortes por lote</h2><div class="cx">${mLote.map(([id,n])=>{const t=passou(id);return`<div class="ln"><span>${esc(nomeL(id))}</span><b>${N(n)}${t>=n&&t>0?` de ${N(t)} (${N(n/t*100,1)}%)`:''}</b></div>`}).join('')}<p class="mut">Todo o período. Mortes ÷ cabeças do cadastro mais as que entraram depois.</p></div></section>`:'')+
   `<section><div class="cab"><h2>Histórico</h2>${evs().length?`<button data-csv>${ico('baixar')}Baixar planilha</button>`:''}</div>${evs().length?`<div class="filtro"><label>Lote<select data-f="lote">${UI.opsDe('livestock_lots',F.lote,'Todos os lotes')}</select></label><label>Tipo<select data-f="tipo">${UI.ops(Object.entries(TIPOS),F.tipo,'Todos os tipos')}</select></label><label>De<input type="date" data-f="de" value="${esc(F.de)}"></label><label>Até<input type="date" data-f="ate" value="${esc(F.ate)}"></label><label class="q">Procurar<input type="search" data-f="q" placeholder="Produto, observação…" value="${esc(F.q)}"></label></div>`:''}<div data-hist></div></section>`;
  const box=$('[data-hist]',el),liga=(s,fn)=>$$(s,el).forEach(b=>b.onclick=()=>fn(b));historico(box);
  $$('[data-f]',el).forEach(i=>i.oninput=()=>{F[i.dataset.f]=i.value;historico(box)});
  liga('[data-novo]',()=>abre({lote:F.lote}));liga('[data-morte]',()=>abreMorte({lote:F.lote}));liga('[data-csv]',baixa);liga('[data-ref]',b=>reforca(pegaEv(b.dataset.ref)));liga('[data-ag]',b=>poeAgenda(pegaEv(b.dataset.ag)));liga('[data-disp]',b=>dispensa(pegaEv(b.dataset.disp)))};

const ficha=(el,e)=>{const mov=movDe(e.id),it=e.item&&DB.pega('inventory_items',e.item),c=custoLote(e),ate=e.carencia?maisDias(e.data,e.carencia):'',pend=e.proxima&&!resolvido(e);
  const l=[['Lote',`<a href="#pecuaria-${esc(e.lote)}">${esc(nomeL(e.lote))}</a>`],['Data',D(e.data)],['Cabeças',e.cabecas?N(e.cabecas):''],['Dose',doseTxt(e)],['Estoque',mov?`Saída de ${N(mov.qtd,4)} ${esc(it?.un||'')} de <a href="#estoque-${esc(mov.item)}">${esc(it?.nome||'item removido')}</a>`:''],
   ['Reforço',e.proxima?`${D(e.proxima)}, ${pend?quando(e.proxima):e.reforcoOk==='dispensado'?'tirado da lista':'já registrado'}`:''],['Carência',ate?`${pl(e.carencia,'dia','dias')}. ${ate>hoje()?`<b class="ruim">Não vender antes de ${D(ate)}</b>`:'Terminou em '+D(ate)}`:''],['Quem fez ou receitou',esc(e.responsavel||'')],['Custo do lote',c==null?'':`<a href="#lancamento-${esc(e.tx)}">${R(c)}</a>`],['Observação',esc(e.obs||'')]].filter(x=>x[1]);
  el.innerHTML=UI.cab(esc(oque(e)),`${TIPOS[e.tipo]}. <a href="#manejo">Voltar para o manejo</a>`,`<button data-ed>${ico('editar')}Alterar</button>${c==null?'<button data-custo>Lançar custo</button>':''}${pend?'<button class="go" data-ref>Registrar reforço</button>':''}`)+`<section class="cx"><dl>${l.map(([a,b])=>`<div class="ln"><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>${mov&&c==null?'<p class="mut">Este item saiu do estoque. Se a compra já está no Financeiro, não lance o custo de novo.</p>':''}<p><button class="perigo" data-x>${ico('lixo')}Excluir</button></p>`;
  $('[data-ed]',el).onclick=()=>altera(e);$('[data-x]',el).onclick=async()=>{if(await apaga(e))App.ir('manejo')};const b=$('[data-custo]',el),r=$('[data-ref]',el);if(b)b.onclick=()=>custo([e.id]);if(r)r.onclick=()=>reforca(e)};

let loteArg='';
Pag.reg('manejo',{usaFazenda:true,titulo:'Manejo e sanidade',menu:'pecuaria',render(el,arg){const e=arg&&evs().find(x=>x.id===arg);if(e)return ficha(el,e);if(arg&&Cad.lote(arg)){if(loteArg!==arg)F.lote=loteArg=arg;return lista(el)}loteArg='';if(!arg)return lista(el);
  el.innerHTML=UI.cab('Manejo e sanidade')+UI.vazio('Não encontrei este registro. Ele pode ter sido excluído.','<a class="bt" href="#manejo">Ver todo o manejo</a>')}});
}
