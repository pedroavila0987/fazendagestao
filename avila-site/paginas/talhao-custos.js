{
const titulo=id=>{const f=Cad.talhao(id);return f?Tal.titulo(f):'talhão removido'};
// Partes do lançamento do jeito que são gravadas (sem rateio = uma parte só).
const brutas=t=>t.rateio?.length?t.rateio.map(r=>({...r})):[{valor:t.valor,cat:t.cat||'',dep:t.dep||'',safra:t.safra||'',talhao:t.talhao||'',maquina:t.maquina||'',lote:t.lote||''}];
const foto=t=>JSON.stringify([t.talhao||'',t.rateio||null]);
let desfazer=null; // última ligação feita nesta tela

// Índices das partes que ainda podem ser ligadas: desta safra, sem talhão, fora da pecuária.
const livres=(t,s)=>Fin.partes(t).map((p,i)=>p.safra===s&&!p.talhao&&p.dep!=='pecuaria'?i:-1).filter(i=>i>=0);
const valorLivre=(t,s)=>{const p=Fin.partes(t);return soma(livres(t,s),i=>p[i].valor)};

// Divide "total" pelos pesos; o último fica com os centavos que sobram.
const reparte=(total,pesos)=>{const W=soma(pesos),r=pesos.map(w=>Math.floor(total*w/W));r[r.length-1]=total-soma(r.slice(0,-1));return r};
// Divide uma parte conforme o que ainda falta para cada talhão. No fim, cada total fecha certinho.
function tira(valor,falta){const F=soma(falta),q=falta.map(f=>Math.floor(valor*f/F));let sobra=valor-soma(q);
 const ordem=falta.map((f,i)=>[i,valor*f/F-q[i]]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
 for(const[i]of ordem){if(!sobra)break;if(q[i]<falta[i]){q[i]++;sobra--}}q.forEach((v,i)=>falta[i]-=v);return q}

// Monta o registro novo de cada lançamento, sem gravar. alvos=[ids], totais=[centavos] (null = tudo no primeiro)
function monta(txs,s,alvos,totais){
 const falta=totais&&[...totais];
 return txs.map(t=>{const li=new Set(livres(t,s)),ef=Fin.partes(t);let talhao=t.talhao||'',rateio=t.rateio?.length?brutas(t):undefined;const pedacos=[];
  if(!falta){if(rateio)rateio=rateio.map((r,i)=>li.has(i)?{...r,talhao:alvos[0]}:r);else talhao=alvos[0];li.forEach(i=>pedacos.push([alvos[0],ef[i].valor]))}
  else{const soT=alvos.map(()=>0),novo=brutas(t).flatMap((r,i)=>{if(!li.has(i))return[{...r,talhao:ef[i].talhao}];
     return tira(r.valor,falta).map((v,j)=>{soT[j]+=v;return{...r,valor:v,talhao:alvos[j]}}).filter(p=>p.valor>0)});
   if(novo.length>1){rateio=novo;talhao=''}else{rateio=undefined;talhao=novo[0].talhao}
   soT.forEach((v,j)=>v&&pedacos.push([alvos[j],v]))}
  return{t,novo:{...t,talhao,rateio},pedacos}})}

// Grava nos MESMOS registros. Só muda talhão e divisão: valor, parcelas e pagamentos ficam como estão.
async function grava(plano,motivo){
 const feitos=[];
 for(const{t,novo}of plano){const at=Fin.pega(t.id);if(!at||at.atualizadoEm!==t.atualizadoEm){UI.aviso('"'+t.desc+'" mudou enquanto você escolhia. Abra de novo para conferir.','erro');break}
  if(novo.rateio&&soma(novo.rateio,r=>r.valor)!==at.valor){UI.aviso('A divisão de "'+t.desc+'" não fecha com o valor. Nada foi mudado nele.','erro');break}
  const r=await DB.salva('financial_transactions',{id:t.id,talhao:novo.talhao||undefined,rateio:novo.rateio},{motivo});if(!r)break;
  feitos.push({id:t.id,talhao:at.talhao,rateio:at.rateio,depois:foto(r)})}
 if(feitos.length){desfazer={feitos};App.pinta()}
 return feitos.length}
async function volta(){
 const d=desfazer;if(!d)return;desfazer=null;let n=0,pulou=0;
 for(const x of d.feitos){const at=Fin.pega(x.id);if(!at||foto(at)!==x.depois){pulou++;continue}if(await DB.salva('financial_transactions',{id:x.id,talhao:x.talhao,rateio:x.rateio},{motivo:'Ligação ao talhão desfeita'}))n++;else pulou++}
 App.pinta();UI.aviso(pulou?n+' desfeito(s). '+pulou+' não voltou porque mudou depois ou não salvou.':'Desfeito. Os gastos voltaram como estavam.',pulou?'erro':'')}

/* ---------- ligar gasto já lançado ---------- */
function ligarGasto(id,s){
 const E={sel:new Set,q:'',como:'inteiro',modo:'area',alvos:new Set([id]),val:{}},sn=Cad.safra(s)?.nome||'';
 const cand=()=>Fin.todos().filter(t=>t.tipo==='despesa'&&valorLivre(t,s)>0).sort((a,b)=>(b.data||'').localeCompare(a.data||''));
 if(!cand().length){UI.dialogo(`<h2>Ligar gasto já lançado</h2><p>Não há gasto da safra ${esc(sn)} sem talhão. Use Lançar gasto para anotar um novo.</p><div class="ac fim"><button data-c>Fechar</button></div>`);return}
 const d=UI.dialogo(`<div class="tal-liga"><h2>Ligar gasto já lançado</h2><p class="mut">Gastos da safra ${esc(sn)} sem talhão. O lançamento continua o mesmo, nada é lançado de novo.</p>
  <label>Buscar<input type="search" data-q></label><div data-gastos class="lista"></div><p data-soma aria-live="polite"></p>
  <label>Como ligar<select data-como>${UI.ops([['inteiro','Tudo para '+titulo(id)],['dividir','Dividir entre talhões']],E.como)}</select></label><div data-div></div>
  <p class="erro" role="alert" hidden></p><div class="ac fim"><button data-c>Cancelar</button><button class="go" data-ver>Conferir</button></div></div><div data-previa></div>`);
 const q=n=>$(`[data-${n}]`,d),escolhidos=()=>cand().filter(t=>E.sel.has(t.id)),total=()=>soma(escolhidos(),t=>valorLivre(t,s));
 const erro=m=>{const e=$('.erro',d);e.textContent=m;e.hidden=!m;if(m)e.scrollIntoView({block:'center'})};
 const gastos=()=>{const b=slugId(E.q),l=cand().filter(t=>!b||slugId([t.desc,t.pessoa,D(t.data),R(t.valor),Cad.cat(t.cat).nome].join(' ')).includes(b));
  q('gastos').innerHTML=l.length?l.slice(0,60).map(t=>{const v=valorLivre(t,s);return`<label class="ck"><input type="checkbox" value="${esc(t.id)}" ${E.sel.has(t.id)?'checked':''}><span>${esc(t.desc)}<small>${D(t.data)}, ${esc(Cad.cat(t.cat).nome)}${v!==t.valor?', parte livre de '+R(t.valor):''}</small></span><b>${R(v)}</b></label>`}).join('')+(l.length>60?'<p class="mut">Mostrando 60. Use a busca para achar os outros.</p>':''):'<p class="mut">Nada encontrado.</p>';
  $$('input',q('gastos')).forEach(i=>i.onchange=()=>{i.checked?E.sel.add(i.value):E.sel.delete(i.value);soT()})};
 const soT=()=>{q('soma').innerHTML=E.sel.size?`<b>${E.sel.size} escolhido${E.sel.size>1?'s':''}: ${R(total())}</b>`:'<span class="mut">Marque um ou mais gastos.</span>';confere()};
 // totais por talhão conforme o modo; devolve {erro} ou {alvos,totais}
 const calcula=()=>{const alvos=Tal.ativos().map(f=>f.id).filter(a=>E.alvos.has(a)),T=total();
  if(alvos.length<2)return{erro:'Marque pelo menos dois talhões para dividir.'};
  if(E.modo==='area'){const a=alvos.map(x=>Cad.talhao(x).area),sem=alvos.filter((x,i)=>!(a[i]>0));if(sem.length)return{erro:'Falta a área de: '+sem.map(titulo).join(', ')+'. Divida por valor ou percentual.'};return{alvos,totais:reparte(T,a)}}
  const v=alvos.map(x=>nume(E.val[x]||''));if(v.some(n=>!(n>0)))return{erro:'Preencha um número maior que zero em cada talhão marcado.'};
  if(E.modo==='pct'){if(Math.abs(soma(v)-100)>1e-6)return{erro:'Os percentuais somam '+N(soma(v),4)+'%. Precisa dar 100%.'};return{alvos,totais:reparte(T,v)}}
  const c=v.map(n=>Math.round(n*100));if(soma(c)!==T)return{erro:'Os valores somam '+R(soma(c))+'. Precisa dar '+R(T)+(soma(c)<T?', faltam '+R(T-soma(c)):', passou '+R(soma(c)-T))+'.'};return{alvos,totais:c}};
 const confere=()=>{erro('');const p=$('[data-parcial]',d);if(!p)return;const r=E.sel.size?calcula():{erro:''};
  $$('[data-fica]',d).forEach(e=>{const i=r.alvos?.indexOf(e.dataset.fica)??-1;e.textContent=i<0?'':R(r.totais[i])});p.textContent=r.erro||''};
 const divisao=()=>{const b=q('div');if(E.como!=='dividir'){b.innerHTML='';return}
  b.innerHTML=`<label>Dividir por<select data-modo>${UI.ops([['area','Área de cada talhão'],['valor','Valor em reais'],['pct','Percentual']],E.modo)}</select></label>${Tal.ativos().map(f=>`<div class="alvo"><label class="ck"><input type="checkbox" value="${esc(f.id)}" ${E.alvos.has(f.id)?'checked':''}><span>${esc(Tal.titulo(f))}<small>${f.area>0?N(f.area)+' ha':'sem área'}</small></span></label>${E.modo==='area'?'':`<input inputmode="decimal" aria-label="${esc((E.modo==='pct'?'Percentual de ':'Valor de ')+Tal.titulo(f))}" placeholder="${E.modo==='pct'?'%':'R$'}" data-v="${esc(f.id)}" value="${esc(E.val[f.id]||'')}" ${E.alvos.has(f.id)?'':'disabled'}>`}<b data-fica="${esc(f.id)}"></b></div>`).join('')}${Tal.ativos().length<2?'<p class="mut">Só há um talhão cadastrado.</p>':''}<p class="mut" data-parcial aria-live="polite"></p>`;
  q('modo').onchange=e=>{E.modo=e.target.value;E.val={};divisao()};
  $$('input[type=checkbox]',b).forEach(i=>i.onchange=()=>{i.checked?E.alvos.add(i.value):E.alvos.delete(i.value);const v=$$('[data-v]',b).find(x=>x.dataset.v===i.value);if(v)v.disabled=!i.checked;confere()});
  $$('[data-v]',b).forEach(i=>i.oninput=()=>{E.val[i.dataset.v]=i.value;confere()});confere()};
 q('q').oninput=e=>{E.q=e.target.value;gastos()};q('como').onchange=e=>{E.como=e.target.value;divisao();erro('')};
 q('ver').onclick=()=>{if(!E.sel.size)return erro('Marque pelo menos um gasto.');let alvos=[id],totais=null;
  if(E.como==='dividir'){const r=calcula();if(r.erro)return erro(r.erro);({alvos,totais}=r)}
  const plano=monta(escolhidos(),s,alvos,totais),form=$('.tal-liga',d),pv=q('previa'),por=alvos.map(a=>[a,soma(plano.flatMap(p=>p.pedacos).filter(x=>x[0]===a),x=>x[1])]);
  form.hidden=true;
  pv.innerHTML=`<div class="tal-liga"><h2>Confira antes de gravar</h2>${por.map(([a,v])=>`<div class="ln"><span>${esc(titulo(a))}</span><b>${R(v)}</b></div>`).join('')}<div class="ln"><b>Total</b><b>${R(soma(por,p=>p[1]))}</b></div>
   <h3>Por lançamento</h3>${plano.map(p=>`<div class="ln"><span>${esc(p.t.desc)}<small>${D(p.t.data)}, valor ${R(p.t.valor)}</small></span><span class="dir">${p.pedacos.map(([a,v])=>esc(titulo(a))+': '+R(v)).join('<br>')}</span></div>`).join('')}
   <p class="mut">O valor, as parcelas e os pagamentos não mudam. Nenhum gasto novo é criado.</p><div class="ac fim"><button data-volta>Voltar</button><button class="go" data-ok>Gravar</button></div></div>`;
  d.scrollTop=0;
  q('volta').onclick=()=>{pv.innerHTML='';form.hidden=false};
  q('ok').onclick=async e=>{e.target.disabled=true;const n=await grava(plano,totais?'Gasto dividido entre talhões':'Gasto ligado a '+titulo(id));d.close();
   if(n)UI.aviso(n===plano.length?(n>1?n+' gastos ligados.':'Gasto ligado.'):'Só '+n+' de '+plano.length+' foram gravados. Confira os outros.',n===plano.length?'':'erro',{rot:'Desfazer',fn:volta})}};
 gastos();soT()}

async function desligar(txId,id,s){
 const t=Fin.pega(txId);if(!t)return;const ef=Fin.partes(t),alvo=ef.map((p,i)=>p.talhao===id&&p.safra===s?i:-1).filter(i=>i>=0);if(!alvo.length)return;
 if(!await UI.confirma('Tirar do talhão?','"'+t.desc+'": '+R(soma(alvo,i=>ef[i].valor))+' deixa de contar em '+titulo(id)+'. O lançamento continua no Financeiro e na safra.','Tirar do talhão',false))return;
 const rateio=t.rateio?.length?brutas(t).map((r,i)=>({...r,talhao:alvo.includes(i)?'':ef[i].talhao})):undefined;
 if(await grava([{t,novo:{talhao:'',rateio}}],'Gasto tirado de '+titulo(id)))UI.aviso('Gasto tirado do talhão.','',{rot:'Desfazer',fn:volta})}
Object.assign(Tal,{ligarGasto});

/* ---------- aba ---------- */
const docsDe=t=>DB.lista('documents').filter(q=>q.tx===t.id||t.docs?.includes(q.id));
function itens(l,botao){
 return`<ul class="gastos">${[...l].sort((a,b)=>(b.data||'').localeCompare(a.data||'')).map(p=>{
  if(p.mov){const m=p.mov,i=DB.pega('inventory_items',m.item);return`<li><div><a href="#estoque-${esc(m.item)}">${m.tipo==='devolucao'?'Devolução':'Uso'} de ${esc(i?.nome||'item do estoque')}</a><small>${D(p.data)}, ${esc(Cad.cat(p.cat).nome)}, ${N(m.qtd)} ${esc(i?.un||'')} pelo custo médio</small></div><b>${R(p.valor)}</b></li>`}
  const t=p.tx,dc=docsDe(t);return`<li><div><a href="#lancamento-${esc(t.id)}">${esc(t.desc)}</a><small>${D(p.data)}, ${esc(Cad.cat(p.cat).nome)}${p.valor!==t.valor?', parte de '+R(t.valor):''}</small><small>${dc.length?dc.map(q=>`<a href="#documentos-${esc(q.id)}">${esc(q.nome||'Documento')}</a>`).join(' '):'Sem documento'}</small></div><b>${R(p.valor)}</b>${botao?`<button data-desliga="${esc(t.id)}" data-s="${esc(p.safra)}" aria-label="Tirar do talhão: ${esc(t.desc)}">Tirar</button>`:''}</li>`}).join('')}</ul>`}

Tal.aba({id:'custos',n:'Custos',ordem:50,render(box,c){
 const{f,s,sn,d,x}=c,id=f.id,cs=Fin.custoSafra(s),l=cs.itens.filter(p=>p.talhao===id),consumo=cs.metodo==='consumo';
 const meus=Fin.filtra({talhao:id,tipo:'despesa'}),inv=meus.filter(p=>p.safra===s&&p.dep==='patrimonio'),sem=meus.filter(p=>!p.safra),na=new Set(cs.partes.filter(p=>p.talhao===id).map(p=>p.tx.id)),
  fora=meus.filter(p=>p.safra===s&&p.dep!=='patrimonio'&&!na.has(p.tx.id));
 const cats=agrupa(l,p=>Cad.cat(p.cat).nome,p=>p.valor);
 box.innerHTML=`<div class="ac">${f.arquivado?'':'<button class="go" data-ligar>Ligar gasto já lançado</button><button data-novo>Lançar gasto novo</button>'}${desfazer?'<button data-desf>Desfazer última ligação</button>':''}</div>`
 +UI.kpis([{rot:'Custo na safra '+esc(sn),val:x.c.total?R(x.c.total):'Sem gasto'},...(x.ha!==null?[{rot:'Custo por hectare',val:R(Math.round(x.ha)),sub:'custo dividido por '+N(x.area)+' ha'}]:[])])
 +(x.ha===null&&x.c.total?'<p class="mut">Para ver o custo por hectare, informe a área do talhão em Editar.</p>':'')
 +`<p class="mut">${consumo?'Método do estoque: por consumo. Compra que foi para o estoque só conta quando o produto é usado no talhão, pelo custo médio.':'Método do estoque: por compra. Conta a compra na data em que foi feita. Uso do estoque não soma de novo.'+(x.c.uso?' Do estoque foram usados '+R(x.c.uso)+' neste talhão, só para consulta.':'')} Gasto da safra sem talhão não é dividido sozinho.</p>`
 +`<section><h2>Por categoria</h2>${cats.length?`<div class="cx">${UI.barras(cats)}</div>`:UI.vazio('Nenhum gasto da safra '+esc(sn)+' está ligado a este talhão.')}</section>`
 +(l.length?`<section><h2>Gastos da safra</h2>${itens(l,!f.arquivado)}</section>`:'')
 +(inv.length?`<section><h2>Investimentos</h2><p class="mut">Ficam à parte, não entram no custo: ${R(soma(inv,p=>p.valor))}.</p>${itens(inv,!f.arquivado)}</section>`:'')
 +(fora.length?`<section><h2>Ligados, mas fora do custo</h2><p class="mut">${consumo?'Compras que foram para o estoque (contam quando usadas) ou gastos da pecuária.':'Gastos da pecuária não entram no custo da lavoura.'}</p>${itens(fora,!f.arquivado)}</section>`:'')
 +(sem.length?`<section><h2>Sem safra</h2><p class="mut">Estão ligados ao talhão, mas não entram no custo de nenhuma safra: ${R(soma(sem,p=>p.valor))}. Para incluir, abra o lançamento e escolha a safra.</p>${itens(sem,!f.arquivado)}</section>`:'');
 const on=(q,fn)=>{const b=$(q,box);if(b)b.onclick=fn};
 on('[data-ligar]',()=>ligarGasto(id,s));on('[data-desf]',volta);
 on('[data-novo]',()=>Lanc.form({tipo:'despesa',talhao:id,safra:s,cultura:d.cultura||'',...(f.propriedade?{propriedade:f.propriedade}:{})}));
 $$('[data-desliga]',box).forEach(b=>b.onclick=()=>desligar(b.dataset.desliga,id,b.dataset.s))}});
}
