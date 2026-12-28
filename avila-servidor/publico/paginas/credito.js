// Crédito rural e financiamentos.
// Um contrato = lançamento da dívida (saída, principal em parcelas, com contrato:{...}), mais juros (despesa a prazo) e entrada do dinheiro, ligados por credito:<id>.
{
const DIVIDA='banco-pagamento-de-financiamento',ENTRADA='banco-emprestimo-recebido',JUROS='administrativo-juros';
const FINS=[['custeio','Custeio da safra'],['investimento','Investimento'],['maquina','Compra de máquina'],['terra','Compra de terra'],['outro','Outro']];
const PASSOS=[['1','Todo mês'],['3','A cada 3 meses'],['6','A cada 6 meses'],['12','Uma vez por ano']];
const fim=k=>FINS.find(f=>f[0]===k)?.[1]||'Contrato';
const pct=t=>N(t)+'% ao ano';

const monta=d=>{const l=Fin.todos().filter(t=>t.credito===d.credito&&t.id!==d.id),juros=l.find(t=>t.tipo==='despesa'&&t.cat===JUROS)||null,entradas=l.filter(t=>t.tipo==='entrada');
 const avulsos=Fin.todos().filter(t=>t.cat===JUROS&&t.id!==juros?.id&&t.ligado&&(t.ligado===d.id||t.ligado===juros?.id)); // juros de atraso anotados junto com um pagamento
 const obr=Fin.obrigacoes().filter(o=>o.tx.id===d.id||o.tx.id===juros?.id),ab=obr.filter(o=>o.aberto).sort((a,b)=>a.venc.localeCompare(b.venc));
 const linhas=[...new Set(obr.map(o=>o.p.n))].sort((a,b)=>a-b).map(n=>{const p=obr.find(o=>o.tx.id===d.id&&o.p.n===n),j=obr.find(o=>o.tx.id===juros?.id&&o.p.n===n);return{n,p,j,venc:(p||j).venc}});
 const devedor=Fin.aberto(d),jurosAberto=juros?Fin.aberto(juros):0;
 return{id:d.credito,d,k:d.contrato||{},juros,entradas,avulsos,linhas,ab,prox:ab[0]||null,vencidas:ab.filter(o=>o.status==='vencido'),devedor,jurosAberto,jurosPagos:(juros?Fin.pago(juros):0)+soma(avulsos,t=>Fin.pago(t)),pago:Fin.pago(d),quitado:!devedor&&!jurosAberto}};
const contratos=()=>Fin.todos().filter(t=>t.tipo==='saida'&&t.credito&&t.contrato).map(monta);
const soltos=()=>Fin.todos().filter(t=>!t.credito&&((t.tipo==='saida'&&t.cat===DIVIDA)||(t.tipo==='entrada'&&t.cat===ENTRADA)));
const venceEm=(c,data)=>soma(c.ab.filter(o=>o.venc===data),o=>o.aberto);

// Parcelas de juros. Com taxa: juros sobre o que ainda se deve entre um vencimento e outro. Com total: dividido igual.
function parcelasJuros(ps,data,taxa,total){const l=[...ps].sort((a,b)=>a.venc.localeCompare(b.venc));let deve=soma(l,p=>p.valor),de=data;
 if(total>0)return Fin.parcelar(total,l.length,l[0].venc).map((j,i)=>({...j,n:l[i].n,venc:l[i].venc})).filter(j=>j.valor>0);
 if(!(taxa>0))return[];
 return l.map((p,i)=>{const v=Math.round(deve*(Math.pow(1+taxa/100,Math.max(0,diasEntre(de,p.venc))/365)-1));deve-=p.valor;de=p.venc;return{id:novoId()+i,n:p.n,venc:p.venc,valor:v,pags:[]}}).filter(j=>j.valor>0)}
const METODO='Juros estimados pela taxa ao ano sobre o que falta pagar, contando os dias entre os vencimentos. Vale o boleto do banco.';

const txJuros=(id,cid,nome,safra,data,parcelas,modo)=>({id,tipo:'despesa',cat:JUROS,dep:'administrativo',valor:soma(parcelas,p=>p.valor),data,desc:'Juros de '+nome,safra,credito:cid,jurosModo:modo,parcelas});

const camposGerais=(k={},safra='')=>[
 {id:'nome',rot:'Nome do contrato',val:k.nome,obrig:1,largo:1,ph:'Ex.: Custeio soja 2026/2027'},
 {id:'banco',rot:'Banco ou cooperativa',val:k.banco},{id:'finalidade',rot:'Para que foi',tipo:'select',ops:FINS,val:k.finalidade||'custeio'},
 {id:'safra',rot:'Safra dos juros (opcional)',tipo:'safra',val:safra,dica:'Com safra, os juros entram no custo dela.'}];
const opsEntrada=()=>Fin.todos().filter(t=>t.tipo==='entrada'&&t.cat===ENTRADA&&!t.credito).sort((a,b)=>b.data.localeCompare(a.data)).map(t=>[t.id,'Já lançada: '+R(t.valor)+' em '+D(t.data)]);

function novo(){const cid=novoId(),pares=opsEntrada(); // o mesmo cid em nova tentativa regrava, sem repetir
 const campos=[...camposGerais({},Cad.safraAtiva()?.id),
  {id:'taxa',rot:'Juros ao ano, em %',tipo:'numero',dica:'Se não souber, deixe em branco.'},
  {id:'valor',rot:'Valor liberado',tipo:'dinheiro',obrig:1,dica:'Contrato em andamento: informe só o que ainda deve, sem os juros.'},
  {id:'data',rot:'Data da liberação',tipo:'data',val:hoje(),obrig:1},
  {id:'n',rot:'Número de parcelas',tipo:'numero',val:1,obrig:1},{id:'venc',rot:'Primeiro vencimento',tipo:'data',val:maisMeses(hoje(),12),obrig:1},
  {id:'passo',rot:'Intervalo das parcelas',tipo:'select',ops:PASSOS,val:'12'},
  {id:'total',rot:'Total de juros, se o banco informou',tipo:'dinheiro',dica:'Se preencher, vale este valor e não a taxa.'},
  {id:'entrada',rot:'Entrada do dinheiro',tipo:'select',largo:1,val:pares.length?'':'nova',vazio:pares.length?'Escolha':undefined,ops:[['nova','Registrar a entrada agora'],...pares,['nao','Não registrar: já está no saldo ou é contrato antigo']]},
  {id:'conta',rot:'Conta onde entrou',tipo:'conta',largo:1},
  {id:'obs',rot:'Observação',tipo:'area',largo:1}];
 const plano=v=>{const n=Math.round(v.n||0);if(!(v.valor>0)||n<1||n>420||!v.venc||!v.data||v.venc<v.data)return null;const ps=Fin.parcelar(v.valor,n,v.venc,+v.passo||12);return{ps,js:parcelasJuros(ps,v.data,v.taxa,v.total)}};
 UI.form({titulo:'Novo contrato',sub:'O dinheiro emprestado não é receita, e devolver o principal não é despesa. Só os juros contam como custo.',campos,extra:'<p class="mut" id="c-prev" aria-live="polite"></p>',
  aoAbrir(f,d){const pinta=()=>{const v=UI.le(f,campos),p=plano(v),j=p?soma(p.js,x=>x.valor):0;$('#c-prev',d).textContent=p?`${p.ps.length} ${p.ps.length>1?'parcelas':'parcela'}. Primeira: ${R(p.ps[0].valor+(p.js.find(x=>x.n===1)?.valor||0))} com juros. Principal ${R(v.valor)}, juros ${j?R(j):'não informados'}.${j&&!v.total?' '+METODO:''}`:'';f.elements.conta.closest('label').hidden=v.entrada!=='nova'};f.addEventListener('input',pinta);pinta()},
  async salvar(v){const erro=t=>{UI.aviso(t,'erro');return false};
   if(v.venc<v.data)return erro('O primeiro vencimento precisa ser depois da liberação.');if(!Number.isInteger(v.n)||v.n<1||v.n>420)return erro('Informe um número de parcelas de 1 a 420.');if(!v.entrada)return erro('Diga como fica a entrada do dinheiro.');if(v.taxa<0||v.total<0||v.valor<0)return erro('Os valores não podem ser negativos.');
   if(v.entrada==='nova'&&v.data>hoje())return erro('A liberação ainda não aconteceu. Escolha não registrar a entrada agora, ou corrija a data.');
   if(v.entrada==='nova'){const ig=Fin.parecidos({valor:v.valor,data:v.data,tipo:'entrada',id:cid+'-l'}).find(x=>x.tx.tipo==='entrada');if(ig&&!await UI.confirma('Esta entrada já existe?',ig.motivo+' Se for o mesmo dinheiro, cancele e escolha a entrada já lançada.','É outra, registrar',false))return false}
   const {ps,js}=plano(v),contrato={nome:v.nome,banco:v.banco,finalidade:v.finalidade,taxa:v.taxa,passo:+v.passo,obs:v.obs};
   const d=await Fin.lancar({id:cid+'-d',tipo:'saida',cat:DIVIDA,valor:v.valor,data:v.data,desc:v.nome,pessoa:v.banco,credito:cid,contrato,parcelas:ps});if(!d)return false;
   if(js.length&&!await Fin.lancar(txJuros(cid+'-j',cid,v.nome,v.safra,v.data,js,v.total>0?'total':'taxa')))return false;
   if(v.entrada==='nova'){if(!await Fin.lancar({id:cid+'-l',tipo:'entrada',cat:ENTRADA,valor:v.valor,data:v.data,desc:'Liberação de '+v.nome,pessoa:v.banco,credito:cid,conta:v.conta,pago:true}))return false}
   else if(v.entrada!=='nao'&&!await DB.salva('financial_transactions',{id:v.entrada,credito:cid},{motivo:'Ligado ao contrato '+v.nome}))return false;
   UI.aviso('Contrato salvo.');App.ir('credito-'+cid)}})}

// Dívida lançada antes, sem contrato: só completa os dados, sem criar outra dívida.
function completa(d){const cid=novoId(),pares=opsEntrada();UI.form({titulo:'Completar contrato',sub:esc(d.desc)+', '+R(d.valor)+'. As parcelas já lançadas continuam as mesmas.',campos:[...camposGerais({nome:d.desc,banco:d.pessoa}).filter(c=>c.id!=='safra'),{id:'taxa',rot:'Juros ao ano, em %',tipo:'numero'},...(pares.length?[{id:'entrada',rot:'Entrada do dinheiro',tipo:'select',largo:1,ops:pares,vazio:'Não ligar agora'}]:[]),{id:'obs',rot:'Observação',tipo:'area',largo:1}],
 async salvar({entrada,...k}){if(!await DB.salva('financial_transactions',{id:d.id,credito:cid,contrato:k},{motivo:'Dados do contrato'}))return false;
  if(entrada&&!await DB.salva('financial_transactions',{id:entrada,credito:cid},{motivo:'Ligado ao contrato '+k.nome}))UI.aviso('O contrato foi salvo, mas a entrada do dinheiro não foi ligada.','erro');App.ir('credito-'+cid)}})}

function edita(c){UI.form({titulo:'Editar contrato',sub:'Para mudar vencimento, principal ou juros, use Acertar na parcela.',campos:[...camposGerais({nome:c.d.desc,...c.k},c.juros?.safra).filter(x=>x.id!=='safra'||c.juros),{id:'taxa',rot:'Juros ao ano, em %',tipo:'numero',val:c.k.taxa??'',dica:'Mudar aqui não refaz os juros das parcelas.'},{id:'obs',rot:'Observação',tipo:'area',val:c.k.obs,largo:1}],
 excluir:()=>apaga(c),rotExcluir:'Apagar contrato',
 async salvar({safra,...k}){if(!await DB.salva('financial_transactions',{id:c.d.id,desc:k.nome,descNorm:slugId(k.nome).replace(/-/g,' '),pessoa:k.banco,contrato:{...c.k,...k}}))return false;
  if(c.juros&&(safra!==(c.juros.safra||'')||k.nome!==c.k.nome)){const desc='Juros de '+k.nome;if(!await DB.salva('financial_transactions',{id:c.juros.id,safra,desc,descNorm:slugId(desc).replace(/-/g,' ')}))return false}
  UI.aviso('Contrato atualizado.')}})}

async function apaga(c){
 if(c.pago||c.jurosPagos){UI.aviso('Este contrato tem pagamento registrado. Desfaça os pagamentos no lançamento antes de apagar.','erro');return false}
 const minhas=c.entradas.filter(t=>t.id===c.id+'-l'),outras=c.entradas.filter(t=>t.id!==c.id+'-l');
 if(!await UI.confirma('Apagar '+(c.k.nome||c.d.desc)+'?','Saem a dívida'+(c.juros?', os juros':'')+(minhas.length?' e a entrada do dinheiro de '+R(soma(minhas,t=>t.valor))+', o que muda o saldo da conta':'')+'.'+(outras.length?' A entrada que já existia continua no livro.':''),'Apagar'))return false;
 for(const t of outras)if(!await DB.salva('financial_transactions',{id:t.id,credito:''}))return false;
 for(const t of[c.juros,...minhas,c.d].filter(Boolean))if(!await Fin.excluir(t.id,'Contrato apagado'))return false;
 UI.aviso('Contrato apagado.');App.ir('credito')}

function poeJuros(c){const ps=c.d.parcelas.filter(p=>Fin.pagoP(p)<p.valor).map(p=>({...p,venc:p.venc||c.d.data,valor:p.valor-Fin.pagoP(p)}));
 UI.form({titulo:'Juros do contrato',sub:'Vale para as '+ps.length+' parcelas em aberto. '+METODO,campos:[{id:'taxa',rot:'Juros ao ano, em %',tipo:'numero',val:c.k.taxa??''},{id:'total',rot:'Ou o total de juros',tipo:'dinheiro',dica:'Se preencher, vale este valor.'},{id:'desde',rot:'Contar juros desde',tipo:'data',val:c.d.data,obrig:1},{id:'safra',rot:'Safra dos juros (opcional)',tipo:'safra'}],
 async salvar(v){const js=parcelasJuros(ps,v.desde,v.taxa,v.total);if(!js.length){UI.aviso('Informe a taxa ou o total de juros.','erro');return false}
  if(!await Fin.lancar(txJuros(c.id+'-j',c.id,c.k.nome||c.d.desc,v.safra,c.d.data,js,v.total>0?'total':'taxa')))return false;
  if(v.taxa!=null&&v.taxa!==c.k.taxa&&!await DB.salva('financial_transactions',{id:c.d.id,contrato:{...c.k,taxa:v.taxa}}))return false;UI.aviso('Juros lançados.')}})}

// Acerta uma parcela com o boleto do banco. O que mudar no principal vai para a última outra parcela em aberto, para a dívida não mudar de tamanho.
function acerta(c,l){const pg=l.p?Fin.pagoP(l.p.p):0,jg=l.j?Fin.pagoP(l.j.p):0;
 UI.form({titulo:'Acertar parcela '+l.n,sub:'Use os valores do boleto. O que mudar no principal passa para a última parcela em aberto.',campos:[{id:'venc',rot:'Vencimento',tipo:'data',val:l.venc,obrig:1,largo:1},...(l.p?[{id:'prin',rot:'Principal',tipo:'dinheiro',val:l.p.valor}]:[]),{id:'jur',rot:'Juros',tipo:'dinheiro',val:l.j?.valor||0}],
 async salvar(v){const erro=t=>{UI.aviso(t,'erro');return false};const d=Fin.pega(c.d.id),jt=c.juros&&Fin.pega(c.juros.id);
  if(v.jur<jg)return erro('Os juros não podem ficar menores que o já pago, '+R(jg)+'.');
  if(l.p){let ps=d.parcelas.map(p=>({...p}));const p=ps.find(x=>x.id===l.p.p.id);if(!(v.prin>0)||v.prin<pg)return erro('O principal precisa ser maior que zero e não menor que o já pago, '+R(pg)+'.');
   const dif=p.valor-v.prin;p.valor=v.prin;p.venc=v.venc;
   if(dif){const u=ps.filter(x=>x.id!==p.id&&Fin.pagoP(x)<x.valor).at(-1);if(!u)return erro('Não há outra parcela em aberto para receber a diferença de '+R(Math.abs(dif))+'.');if(u.valor+dif<Fin.pagoP(u))return erro('A diferença é maior que a última parcela em aberto.');u.valor+=dif;ps=ps.filter(x=>x.valor>0)}
   if(!await Fin.lancar({...d,parcelas:ps}))return false}
  let js=(jt?.parcelas||[]).map(p=>({...p}));const j=l.j&&js.find(x=>x.id===l.j.p.id);
  if(j){j.valor=v.jur;j.venc=v.venc}else if(v.jur>0)js.push({id:novoId(),n:l.n,venc:v.venc,valor:v.jur,pags:[]});js=js.filter(x=>x.valor>0).sort((a,b)=>a.n-b.n);
  if(js.length){if(!await Fin.lancar(jt?{...jt,valor:soma(js,x=>x.valor),parcelas:js}:txJuros(c.id+'-j',c.id,c.k.nome||c.d.desc,'',c.d.data,js,'total')))return false}
  else if(jt&&!await Fin.excluir(jt.id,'Juros zerados'))return false;
  UI.aviso('Parcela acertada.')}})}

function lancaBem(c){const maq=c.k.finalidade==='maquina';Lanc.form({tipo:'despesa',cat:maq?'patrimonio-compra-de-maquinas':c.k.finalidade==='terra'?'patrimonio-compra-de-terra':'',dep:maq||c.k.finalidade==='terra'?'patrimonio':'',valor:c.d.valor,data:c.d.data,pessoa:'',conta:c.entradas[0]?.parcelas?.[0]?.pags?.[0]?.conta||'',pago:true,desc:maq?'Compra de máquina financiada':'Compra financiada'},{async aoSalvar(tx){if(!tx?.id)return;await DB.salva('financial_transactions',{id:c.d.id,contrato:{...Fin.pega(c.d.id).contrato,bem:tx.id}});
  // Sem a entrada do banco, a compra paga tiraria do saldo um dinheiro que não saiu da conta.
  const g=tx.parcelas?.[0]?.pags?.[0],v=Math.min(c.d.valor,Fin.pago(tx));if(c.entradas.length||!g)return;
  if(await UI.confirma('O banco pagou essa compra?','Se pagou, registre também a entrada de '+R(v)+' do banco na mesma conta e data, para o saldo não cair. Se o dinheiro saiu do que você já tinha, toque em Cancelar.','Registrar a entrada',false))await Fin.lancar({id:c.id+'-l',tipo:'entrada',cat:ENTRADA,valor:v,data:g.data,desc:'Liberação de '+(c.k.nome||c.d.desc),pessoa:c.k.banco||'',credito:c.id,conta:g.conta,pago:true})}})}

function lista(el){const cs=contratos().sort((a,b)=>(a.prox?.venc||'9').localeCompare(b.prox?.venc||'9')),at=cs.filter(c=>!c.quitado),qt=cs.filter(c=>c.quitado),so=soltos(),lim=maisMeses(hoje(),12);
 const card=c=>`<a class="card" href="#credito-${esc(c.id)}"><span class="mut">${esc(fim(c.k.finalidade))}${c.k.banco?', '+esc(c.k.banco):''}</span><span>${esc(c.k.nome||c.d.desc)}</span><b>${c.quitado?'Quitado':R(c.devedor)}</b><small>${c.quitado?'Valor do contrato: '+R(c.d.valor):c.prox?`${c.vencidas.length?'<span class="ruim">Venceu</span>':'Próximo vencimento'} em ${D(c.prox.venc)}: ${R(venceEm(c,c.prox.venc))}`:''}</small>${UI.barras([['Principal pago',c.pago]],{max:c.d.valor,fmt:v=>N(v/c.d.valor*100,0)+'%'})}</a>`;
 const venc=at.flatMap(c=>c.vencidas);
 el.innerHTML=UI.cab('Crédito rural e financiamentos','Quanto você deve, para quem e quando vence.','<button class="go" id="c-novo">Novo contrato</button>')
 +(cs.length?UI.kpis([{rot:'Saldo devedor',val:Rk(soma(at,c=>c.devedor)),sub:'principal, sem juros'},{rot:'Vence em 12 meses',val:Rk(soma(at.flatMap(c=>c.ab).filter(o=>o.venc<=lim),o=>o.aberto)),sub:'principal e juros'},{rot:'Juros já pagos',val:Rk(soma(cs,c=>c.jurosPagos))},{rot:'Vencido',val:Rk(soma(venc,o=>o.aberto)),tom:venc.length?'ruim':''}])
  +(at.length?`<div class="cards">${at.map(card).join('')}</div>`:'')+(qt.length?`<section><h2>Quitados</h2><div class="cards">${qt.map(card).join('')}</div></section>`:'')
  :UI.vazio('Nenhum contrato cadastrado. Cadastre o custeio ou o financiamento para acompanhar parcelas, juros e saldo devedor.'))
 +(so.length?`<section><h2>Lançamentos sem contrato</h2><p class="mut">Empréstimos e pagamentos de financiamento que já estão no livro. Eles não abatem nenhum contrato acima. Entrada de dinheiro pode ser ligada ao cadastrar o contrato.</p>${UI.tabela([{t:'Descrição',p:1,c:t=>`${esc(t.desc)}<small>${esc(Cad.cat(t.cat).nome)}</small>`},{t:'Data',c:t=>D(t.data)},{t:'Situação',c:t=>UI.status(Fin.status(t))},{t:'Valor',n:1,c:t=>R(t.valor)},{t:'Contrato',c:t=>t.tipo==='saida'&&Fin.aberto(t)?`<button data-comp="${esc(t.id)}">Completar</button>`:''}],[...so].sort((a,b)=>b.data.localeCompare(a.data)),{id:'soltos',ir:t=>'lancamento-'+t.id})}</section>`:'');
 $('#c-novo',el).onclick=novo;$$('[data-comp]',el).forEach(b=>b.onclick=()=>completa(Fin.pega(b.dataset.comp)))}

function ficha(el,id){const c=contratos().find(x=>x.id===id);
 if(!c){el.innerHTML=UI.cab('Contrato')+UI.vazio('Não encontrei este contrato.','<a class="bt" href="#credito">Ver contratos</a>');return}
 const bem=c.k.bem&&Fin.pega(c.k.bem),nome=c.k.nome||c.d.desc,compra=c.k.finalidade!=='custeio';
 const valorDe=o=>o?`${R(o.valor)}${o.pago&&o.aberto?`<small>falta ${R(o.aberto)}</small>`:''}`:'';
 const sit=l=>{const os=[l.p,l.j].filter(Boolean);return UI.status(os.every(o=>o.status==='pago')?'pago':os.some(o=>o.status==='vencido')?'vencido':os.some(o=>o.pago)?'parcial':'aberto')};
 const botao=(o,rot)=>o?.aberto?`<button data-pg="${esc(o.tx.id)}" data-pc="${esc(o.p.id)}">${rot}</button>`:'';
 el.innerHTML=UI.cab(esc(nome),[fim(c.k.finalidade),c.k.banco&&esc(c.k.banco),c.k.taxa>0&&pct(c.k.taxa),'desde '+D(c.d.data)].filter(Boolean).join(', '),'<a class="bt" href="#credito">Voltar</a><button id="c-edita">Editar</button>')
 +UI.kpis([{rot:'Saldo devedor',val:R(c.devedor),sub:c.quitado?'contrato quitado':'principal, sem juros',tom:c.quitado?'bom':''},{rot:'Próximo vencimento',val:c.prox?D(c.prox.venc):'Nenhum',sub:c.prox?R(venceEm(c,c.prox.venc)):'',tom:c.vencidas.length?'ruim':''},{rot:'Juros já pagos',val:R(c.jurosPagos),sub:c.avulsos.length?'com juros de atraso':''},{rot:'Juros a pagar',val:c.juros?R(c.jurosAberto):'Não informado',sub:c.juros?.jurosModo==='taxa'?'estimado':''}])
 +`<section class="cx">${UI.barras([['Principal pago de '+R(c.d.valor),c.pago]],{max:c.d.valor,fmt:v=>R(v)+' ('+N(v/c.d.valor*100,0)+'%)'})}${c.juros?.jurosModo==='taxa'?`<p class="mut">${METODO} Se vier diferente, toque em Acertar na parcela.</p>`:''}${!c.juros&&c.devedor?'<div class="ac"><button id="c-juros">Informar juros</button></div>':''}${c.k.obs?`<p>${esc(c.k.obs)}</p>`:''}</section>`
 +`<section><h2>Parcelas</h2>${UI.tabela([{t:'Parcela',p:1,c:l=>l.n+' de '+Math.max(...c.linhas.map(x=>x.n))},{t:'Vencimento',c:l=>D(l.venc)},{t:'Principal',n:1,c:l=>valorDe(l.p)},{t:'Juros',n:1,c:l=>valorDe(l.j)},{t:'Situação',c:sit},{t:'Registrar pagamento',c:l=>l.p?.aberto||l.j?.aberto?`<div class="ac">${botao(l.p,'Principal')}${botao(l.j,'Juros')}<button class="lk" data-ac="${l.n}">Acertar</button></div>`:''}],c.linhas,{id:'parc'})}<p class="mut">Principal e juros são registrados em separado porque só os juros são custo. Nada é pago por aqui, só anotado.</p></section>`
 +`<section><h2>Lançamentos deste contrato</h2>${UI.tabTx([c.d,c.juros,...c.entradas,...c.avulsos].filter(Boolean),{id:'ctx'})}</section>`
 +(compra?`<section class="cx"><h2>O que foi comprado</h2>${bem?`<p>Compra lançada: <a href="#lancamento-${esc(bem.id)}">${esc(bem.desc)}, ${R(bem.valor)}</a>.</p>`:`<p>O contrato mostra só a dívida. A máquina, a terra ou a obra é outro lançamento, em Patrimônio, com o valor da compra.</p><p class="mut">Se o banco pagou direto ao vendedor, use a mesma conta e a mesma data na entrada do dinheiro e na compra: uma anula a outra e o saldo fica certo. Não lance as parcelas como compra de novo.</p><div class="ac"><button id="c-bem">Lançar a compra</button></div>`}</section>`:'');
 $('#c-edita',el).onclick=()=>edita(c);const j=$('#c-juros',el),b=$('#c-bem',el);if(j)j.onclick=()=>poeJuros(c);if(b)b.onclick=()=>lancaBem(c);
 $$('[data-pg]',el).forEach(x=>x.onclick=()=>Lanc.pagar(x.dataset.pg,x.dataset.pc));$$('[data-ac]',el).forEach(x=>x.onclick=()=>acerta(c,c.linhas.find(l=>l.n===+x.dataset.ac)))}

Pag.reg('credito',{titulo:'Crédito rural',menu:'financeiro',render(el,arg){arg?ficha(el,arg):lista(el)}});
}
