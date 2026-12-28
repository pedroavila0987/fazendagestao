// Bancos e caixa: contas, extrato com saldo corrido, conferência com o banco e transferências.
{
const TIPOS=[['banco','Conta no banco'],['caixa','Dinheiro em caixa'],['cartao','Cartão']];
const MOTIVO_ID='sem-conta';
const est={per:'90',de:'',ate:'',so:'',contaLote:'',sel:new Set(),ocupado:false};
const tipoNome=c=>TIPOS.find(t=>t[0]===c.tipo)?.[1]||'Conta';
const eDestino=m=>m.tx.tipo==='transferencia'&&m.valor>0;
const chave=m=>m.tx.id+'|'+m.pag.id+'|'+(eDestino(m)?'d':'o');
// A transferência é um lançamento só com dois lados: cada lado tem a sua marca de conferido.
const conferido=m=>!!(eDestino(m)?m.pag.conciliadoDest:m.pag.conciliado);
const temMovimento=id=>Fin.caixa().some(m=>m.conta===id)||Fin.todos().some(t=>t.contaDest===id)||DB.lista('import_batches').some(b=>b.conta===id);
const semConta=()=>Fin.caixa().filter(m=>!Cad.conta(m.conta)).reverse();
// Movimentos da conta com saldo corrido. Os anteriores ao saldo inicial aparecem, mas não contam (mesma regra do Fin.saldo).
const extrato=c=>{let s=c.saldoInicial||0;return Fin.caixa().filter(m=>m.conta===c.id).map(m=>{const fora=!!c.saldoData&&m.data<c.saldoData;if(!fora)s+=m.valor;return{...m,fora,saldo:s,ok:conferido(m)}})};
const dinheiro=v=>`<b class="${v>0?'pos':v<0?'neg':''}">${v>0?'+ ':''}${R(v)}</b>`;
const descricao=m=>`${esc(m.tx.desc)}<small>${m.tx.tipo==='transferencia'?(eDestino(m)?'Entrada de transferência, veio de '+esc(Cad.nome('accounts',m.pag.conta)||'conta não informada'):'Saída de transferência, foi para '+esc(Cad.nome('accounts',m.tx.contaDest)||'conta não informada')):esc(Cad.cat(m.tx.cat).nome)+(m.tx.pessoa?', '+esc(m.tx.pessoa):'')}${m.tx.parcelas.length>1?', parcela '+m.p.n+' de '+m.tx.parcelas.length:''}</small>`;

// Regrava cada lançamento uma vez, mudando só os pagamentos escolhidos. muda(tx,pag,m) altera cópias.
async function altera(movs,muda,motivo){
 if(est.ocupado)return null;est.ocupado=true;let ok=0,pulou=0;
 try{for(const id of new Set(movs.map(m=>m.tx.id))){const atual=Fin.pega(id);if(!atual)continue;const t=JSON.parse(JSON.stringify(atual)),dele=movs.filter(m=>m.tx.id===id);
   for(const m of dele)for(const p of t.parcelas)for(const g of p.pags||[])if(g.id===m.pag.id)muda(t,g,m);
   if(t.tipo==='transferencia'&&t.contaDest&&t.parcelas.some(p=>(p.pags||[]).some(g=>g.conta===t.contaDest))){pulou+=dele.length;continue}
   if(!await DB.salva('financial_transactions',t,{motivo}))return{ok,pulou,falhou:true};ok+=dele.length}
 }finally{est.ocupado=false}
 return{ok,pulou,falhou:false}}

const avisoSeguro='Não digite senha, agência nem número da conta. Só um nome para você reconhecer.';
function formConta(c={}){const nova=!c.id;
 UI.form({titulo:nova?'Nova conta ou caixa':'Editar conta',sub:avisoSeguro,campos:[
  {id:'nome',rot:'Nome',val:c.nome,obrig:1,largo:1,ph:'Ex.: Banco da cooperativa'},
  {id:'tipo',rot:'Tipo',tipo:'select',ops:TIPOS,val:c.tipo||'banco'},
  {id:'saldoData',rot:'Data do saldo inicial',tipo:'data',val:nova?hoje():c.saldoData,dica:'O que foi pago ou recebido antes desta data não muda o saldo.'},
  {id:'saldoInicial',rot:'Saldo inicial',tipo:'dinheiro',val:Math.abs(c.saldoInicial||0),dica:'Quanto havia no começo desse dia.'},
  {id:'neg',rot:'Estava no negativo',tipo:'check',val:c.saldoInicial<0,dica:'Conta no vermelho ou fatura de cartão a pagar.'},
  {id:'obs',rot:'Observação',tipo:'area',val:c.obs,largo:1}],
 excluir:nova?null:()=>apagaConta(c),
 async salvar({neg,...v}){
  if(/\d{5,}|\d{4,}-[\dxX]\b|\bsenha\b/i.test(v.nome+' '+v.obs)){UI.aviso('Isso parece número de conta ou senha. Tire do nome e da observação para salvar.','erro');return false}
  v.saldoInicial=Math.abs(v.saldoInicial||0)*(neg?-1:1);
  const r=await DB.salva('accounts',{...(nova?{}:{id:c.id}),...v});if(!r)return false;UI.aviso('Conta salva.');if(nova)App.ir('bancos-'+r.id)}})}

async function apagaConta(c){
 if(temMovimento(c.id)){if(c.arquivado){UI.aviso('Esta conta tem movimento e já está arquivada. O histórico precisa dela.');return false}
  UI.aviso('Esta conta tem movimento e não pode ser apagada. Você pode arquivar.');return arquiva(c)}
 if(!await UI.confirma('Apagar '+c.nome+'?','A conta sai do cadastro. Ela não tem nenhum movimento.','Apagar'))return false;
 if(!await DB.apaga('accounts',c.id))return false;UI.aviso('Conta apagada.');App.ir('bancos')}
async function arquiva(c){const s=Fin.saldo(c.id);
 if(!await UI.confirma('Arquivar '+c.nome+'?','Ela some das listas de escolha, mas o histórico continua guardado.'+(s?' O saldo de '+R(s)+' deixa de entrar no total das contas.':''),'Arquivar',false))return false;
 if(!await DB.salva('accounts',{id:c.id,arquivado:true}))return false;UI.aviso('Conta arquivada.')}
async function reativa(c){if(await DB.salva('accounts',{id:c.id,arquivado:false}))UI.aviso('Conta ativa de novo.')}

function transfere(de=''){const l=DB.lista('accounts').filter(c=>!c.arquivado);
 if(l.length<2){UI.aviso('Para transferir, cadastre pelo menos duas contas.');return}
 UI.form({titulo:'Transferência entre contas',sub:'Anota o dinheiro que mudou de lugar. Não é gasto nem receita, e nada é movimentado no banco. Pagamento da fatura do cartão também entra aqui.',rotSalvar:'Registrar transferência',campos:[
  {id:'conta',rot:'Saiu de',tipo:'conta',val:de,obrig:1,vazio:'Escolha a conta'},{id:'contaDest',rot:'Foi para',tipo:'conta',obrig:1,vazio:'Escolha a conta'},
  {id:'valor',rot:'Valor',tipo:'dinheiro',obrig:1},{id:'data',rot:'Data',tipo:'data',val:hoje(),obrig:1},{id:'desc',rot:'Descrição (opcional)',largo:1}],
 async salvar(v){if(v.data>hoje()){UI.aviso('A data não pode ser no futuro. Registre a transferência depois que ela acontecer.','erro');return false}
  if(v.conta===v.contaDest){UI.aviso('Escolha duas contas diferentes.','erro');return false}
  const r=await Fin.lancar({...v,tipo:'transferencia',cat:'banco-transferencia-entre-contas',desc:v.desc||'De '+Cad.nome('accounts',v.conta)+' para '+Cad.nome('accounts',v.contaDest),pago:true});
  if(!r)return false;UI.aviso('Transferência de '+R(r.valor)+' registrada.')}})}

function lista(el){
 const cs=[...DB.lista('accounts')].sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR')),at=cs.filter(c=>!c.arquivado),arq=cs.filter(c=>c.arquivado),sem=semConta();
 const cartoes=at.filter(c=>c.tipo==='cartao'),dinh=at.filter(c=>c.tipo!=='cartao');
 const cartao=c=>{const s=Fin.saldo(c.id),pend=extrato(c).filter(m=>!m.ok&&!m.fora).length;return`<a class="card" href="#bancos-${esc(c.id)}"><span class="mut">${tipoNome(c)}</span><span>${esc(c.nome)}</span><b class="${s<0?'neg':''}">${R(s)}</b><small>${pend?pend+(pend>1?' movimentos':' movimento')+' por conferir':'Tudo conferido'}</small></a>`};
 el.innerHTML=UI.cab('Bancos e caixa','O saldo é o saldo inicial mais tudo o que foi recebido e pago em cada conta.',`${at.length>1?'<button id="b-transf">Transferir</button>':''}<button class="go" id="b-nova">Nova conta</button>`)
 +(at.length?UI.kpis([{rot:'Em contas e caixa',val:Rk(soma(dinh,c=>Fin.saldo(c.id))),sub:dinh.length+(dinh.length===1?' conta':' contas')},...(cartoes.length?[{rot:'Cartões',val:Rk(soma(cartoes,c=>Fin.saldo(c.id))),sub:'negativo é fatura a pagar'}]:[]),{rot:'Sem conta informada',val:sem.length,sub:sem.length?'toque para resolver':'tudo certo',tom:sem.length?'ouro':'',ir:sem.length?'bancos-'+MOTIVO_ID:''}]):'')
 +(at.length?`<div class="cards">${at.map(cartao).join('')}</div>`:UI.vazio('Nenhuma conta '+(arq.length?'ativa':'cadastrada')+'. Cadastre o banco ou o dinheiro em caixa com o saldo que tem hoje. '+avisoSeguro))
 +(sem.length&&!at.length?`<p class="mut">Há ${sem.length} pagamentos e recebimentos sem conta. Depois de cadastrar, você escolhe a conta deles de uma vez.</p>`:'')
 +(arq.length?`<section><h2>Arquivadas</h2><div class="cards">${arq.map(cartao).join('')}</div></section>`:'');
 $('#b-nova',el).onclick=()=>formConta();const t=$('#b-transf',el);if(t)t.onclick=()=>transfere()}

function paginaSemConta(el){
 const l=semConta(),ks=new Set(l.map(chave));for(const k of est.sel)if(!ks.has(k))est.sel.delete(k);
 const volta='<a class="bt" href="#bancos">Voltar</a>';
 if(!l.length){el.innerHTML=UI.cab('Movimentos sem conta')+UI.vazio('Todo pagamento e recebimento já tem conta.',volta);return}
 const tem=DB.lista('accounts').some(c=>!c.arquivado);
 el.innerHTML=UI.cab('Movimentos sem conta','Marque os que passaram pela mesma conta e grave todos de uma vez.',volta)
 +(tem?`<div class="cx lote"><label class="todos"><input type="checkbox" id="b-todos"><span>Marcar todos (${l.length})</span></label><select id="b-conta" aria-label="Conta">${UI.opsDe('accounts',est.contaLote,'Escolha a conta')}</select><button class="go" id="b-grava"></button></div>`:UI.vazio('Cadastre uma conta primeiro.','<a class="bt" href="#bancos">Cadastrar conta</a>'))
 +UI.tabela([...(tem?[{t:'Marcar',c:m=>`<label class="marca"><input type="checkbox" data-k="${esc(chave(m))}" aria-label="Marcar ${esc(m.tx.desc)}" ${est.sel.has(chave(m))?'checked':''}></label>`}]:[]),{t:'Descrição',p:1,c:descricao},{t:'Data',c:m=>D(m.data)},{t:'Forma',c:m=>esc(m.pag.forma||'')},{t:'Valor',n:1,c:m=>dinheiro(m.valor)}],l,{id:'semconta',ir:m=>'lancamento-'+m.tx.id});
 if(!tem)return;
 const b=$('#b-grava',el),todos=$('#b-todos',el),pinta=()=>{const n=est.sel.size;b.textContent=n?'Gravar em '+n:'Gravar';b.disabled=!n||est.ocupado;todos.checked=n===l.length;todos.indeterminate=n>0&&n<l.length};pinta();
 $$('[data-k]',el).forEach(c=>c.onchange=()=>{est.sel[c.checked?'add':'delete'](c.dataset.k);pinta()});
 todos.onchange=()=>{est.sel=new Set(todos.checked?ks:[]);$$('[data-k]',el).forEach(c=>c.checked=todos.checked);pinta()};
 $('#b-conta',el).onchange=e=>est.contaLote=e.target.value;
 b.onclick=async()=>{const id=est.contaLote,c=Cad.conta(id);if(!c){UI.aviso('Escolha a conta.','erro');return}
  b.disabled=true;const marcados=l.filter(m=>est.sel.has(chave(m))),antes=c.saldoData?marcados.filter(m=>m.data<c.saldoData).length:0;
  const r=await altera(marcados,(t,g,m)=>{if(eDestino(m))t.contaDest=id;else g.conta=id},'Conta informada: '+c.nome);if(!r)return;
  if(!r.falhou){est.sel.clear();UI.aviso((r.ok?r.ok+(r.ok===1?' movimento gravado':' movimentos gravados')+' em '+c.nome+'.':'Nada foi gravado.')+(antes?' '+antes+' de antes do saldo inicial não mudam o saldo.':'')+(r.pulou?' '+r.pulou+' de fora: os dois lados de uma transferência não podem ser a mesma conta.':''))}
  App.pinta()}}

const periodo=()=>{const h=hoje(),m=h.slice(0,7)+'-01';return est.per==='tudo'?['','']:est.per==='mes'?[m,maisDias(maisMeses(m,1),-1)]:est.per==='passado'?[maisMeses(m,-1),maisDias(m,-1)]:est.per==='livre'?[est.de,est.ate]:[maisDias(h,-90),'']};

function ficha(el,id){const c=Cad.conta(id);
 if(!c){el.innerHTML=UI.cab('Conta')+UI.vazio('Não encontrei esta conta.','<a class="bt" href="#bancos">Ver contas</a>');return}
 const todos=extrato(c),[de,ate]=periodo(),per=todos.filter(m=>(!de||m.data>=de)&&(!ate||m.data<=ate)),conta=per.filter(m=>!m.fora),vis=per.filter(m=>!est.so||!m.ok).reverse(),pend=per.filter(m=>!m.ok&&!m.fora);
 const anterior=de?Fin.saldo(id,maisDias(de,-1)):c.saldoInicial||0,nFora=per.filter(m=>m.fora).length;
 el.innerHTML=UI.cab(esc(c.nome),tipoNome(c)+(c.arquivado?', arquivada':'')+'. Saldo inicial de '+R(c.saldoInicial||0)+(c.saldoData?' em '+D(c.saldoData):'')+'.',`<a class="bt" href="#bancos">Voltar</a><button id="b-edita">Editar</button>${c.arquivado?'<button id="b-ativa">Usar de novo</button>':'<button id="b-arq">Arquivar</button><button class="go" id="b-transf">Transferir</button>'}`)
 +UI.kpis([{rot:'Saldo',val:R(Fin.saldo(id)),tom:Fin.saldo(id)<0?'ruim':''},{rot:'Entrou no período',val:Rk(soma(conta,m=>Math.max(0,m.valor))),tom:'bom'},{rot:'Saiu no período',val:Rk(-soma(conta,m=>Math.min(0,m.valor)))},{rot:'Saldo antes do período',val:R(anterior)}])
 +conferencia(c,todos)
 +`<section><h2>Extrato</h2><div class="ac filtro"><select id="b-per" aria-label="Período">${UI.ops([['90','Últimos 90 dias'],['mes','Este mês'],['passado','Mês passado'],['tudo','Tudo'],['livre','Escolher datas']],est.per)}</select>${est.per==='livre'?`<input type="date" id="b-de" aria-label="De" value="${esc(est.de)}"><input type="date" id="b-ate" aria-label="Até" value="${esc(est.ate)}">`:''}<select id="b-so" aria-label="Mostrar">${UI.ops([['','Todos os movimentos'],['n','Só os não conferidos']],est.so)}</select>${pend.length?`<button id="b-conf">Conferir os ${pend.length} do período</button>`:''}</div>
 ${nFora?`<p class="mut">${nFora} de antes do saldo inicial ${nFora>1?'aparecem':'aparece'} na lista, mas não ${nFora>1?'entram':'entra'} no saldo.</p>`:''}
 ${UI.tabela([{t:'Conferido',c:m=>`<label class="marca"><input type="checkbox" data-k="${esc(chave(m))}" aria-label="Conferido: ${esc(m.tx.desc)}" ${m.ok?'checked':''}></label>`},{t:'Descrição',p:1,c:descricao},{t:'Data',c:m=>D(m.data)},{t:'Valor',n:1,c:m=>dinheiro(m.valor)},{t:'Saldo',n:1,c:m=>m.fora?'<span class="mut">não conta</span>':R(m.saldo)}],vis,{id:'extrato',ir:m=>'lancamento-'+m.tx.id,vazio:todos.length?'Nenhum movimento neste filtro.':'Nenhum movimento nesta conta ainda. Ao registrar um pagamento, escolha esta conta.'})}</section>`;
 $('#b-edita',el).onclick=()=>formConta(c);
 for(const[s,f]of[['#b-arq',()=>arquiva(c)],['#b-ativa',()=>reativa(c)],['#b-transf',()=>transfere(id)]]){const b=$(s,el);if(b)b.onclick=f}
 $('#b-banco',el).onclick=()=>saldoBanco(c);
 for(const[s,k]of[['#b-per','per'],['#b-de','de'],['#b-ate','ate'],['#b-so','so']]){const e=$(s,el);if(e)e.onchange=()=>{est[k]=e.value;App.pinta()}}
 const marca=async(ms,v)=>{const r=await altera(ms,(t,g,m)=>{g[eDestino(m)?'conciliadoDest':'conciliado']=v},v?'Conferido com o banco':'Conferência desfeita');App.pinta();return r};
 $$('[data-k]',el).forEach(x=>x.onchange=()=>marca(todos.filter(m=>chave(m)===x.dataset.k),x.checked));
 const cf=$('#b-conf',el);if(cf)cf.onclick=async()=>{if(!await UI.confirma('Conferir '+pend.length+' movimentos?','Marque só se todos eles aparecem no extrato do banco com o mesmo valor.','Conferir todos',false))return;cf.disabled=true;const r=await marca(pend,true);if(r&&!r.falhou)UI.aviso(r.ok+' movimentos conferidos.')}}

// Compara o saldo dos movimentos conferidos com o saldo que a pessoa leu no banco, na mesma data.
function conferencia(c,todos){const b=c.conferencia,ate=b?.data,vale=todos.filter(m=>!m.fora&&(!ate||m.data<=ate)),conf=(c.saldoInicial||0)+soma(vale.filter(m=>m.ok),m=>m.valor),falta=vale.filter(m=>!m.ok),pend=soma(falta,m=>m.valor),dif=b?b.valor-conf:0;
 return`<section class="cx conf"><div class="cab"><h2>Conferência com o banco</h2><button id="b-banco">${b?'Atualizar saldo do banco':'Digitar saldo do banco'}</button></div>
 <div class="ln"><span>Saldo conferido${ate?' até '+D(ate):''}<small>saldo inicial mais os movimentos marcados</small></span><b>${R(conf)}</b></div>
 ${b?`<div class="ln"><span>Saldo no banco em ${D(ate)}</span><b>${R(b.valor)}</b></div><div class="ln"><span>Diferença</span><b class="${dif?'ruim':'pos'}">${dif?R(dif):'Nenhuma, está certo'}</b></div>`:''}
 <p class="mut">${b?(dif?(falta.length?(pend===dif?`Os ${falta.length} movimentos por conferir somam essa diferença. Confira se eles estão no extrato do banco e marque.`:`Há ${falta.length} por conferir, que somam ${R(pend)}. Mesmo marcando todos, sobra ${R(dif-pend)}: procure lançamento faltando, repetido ou com valor errado.`):'Tudo está marcado, mas não bate: procure lançamento faltando, repetido ou com valor errado.'):'O saldo do banco e o saldo conferido são iguais.'+(falta.length?' Ainda há '+falta.length+' por conferir.':'')):'Marque no extrato abaixo o que aparece no banco. Depois digite o saldo que o banco mostra para ver se bate.'}</p></section>`}
function saldoBanco(c){const b=c.conferencia||{};UI.form({titulo:'Saldo que o banco mostra',sub:'Copie do extrato do banco. Serve só para comparar, não muda o saldo daqui.',rotSalvar:'Comparar',campos:[
 {id:'valor',rot:'Saldo no banco',tipo:'dinheiro',ph:'0,00'},{id:'data',rot:'Data desse saldo',tipo:'data',val:hoje(),obrig:1},{id:'neg',rot:'Está negativo',tipo:'check',val:b.valor<0,largo:1}],
 async salvar(v,f){if(!f.elements.valor.value.trim()){UI.aviso('Digite o saldo. Se for zero, digite 0.','erro');return false}
  return!!await DB.salva('accounts',{id:c.id,conferencia:{valor:Math.abs(v.valor)*(v.neg?-1:1),data:v.data}})}})}

Pag.reg('bancos',{titulo:'Bancos e caixa',menu:'financeiro',render(el,arg){arg===MOTIVO_ID?paginaSemConta(el):arg?ficha(el,arg):lista(el)}});
}
