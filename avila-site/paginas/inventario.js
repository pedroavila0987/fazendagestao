// INVENTÁRIO: contagem física. Cada contagem fica guardada em settings/contagem-<id> {tipo:'contagem',data,obs,linhas:[{item,nome,un,sistema,contado,motivo}]}
// e cada diferença vira um movimento 'ajuste' com contagem:<id>.
{
let cont={},busca='',fTipo='',gravando=false; // cont: {<item>:{v:'texto digitado',mot}}
const MOT=['Uso que não foi anotado','Entrada que não foi anotada','Perda, vencido ou estragado','Erro de anotação','Não sei'];
const lido=id=>{const v=cont[id]?.v?.trim();return v&&/\d/.test(v)?nume(v):null};
const contagens=()=>DB.lista('settings').filter(s=>s.tipo==='contagem').sort((a,b)=>b.criadoEm.localeCompare(a.criadoEm));
const difs=c=>c.linhas.filter(l=>Math.abs(l.contado-l.sistema)>1e-4).length;

function ficha(el,arg){const U=Pag.m.estoque.util,c=DB.pega('settings',arg);if(c?.tipo!=='contagem'){el.innerHTML=UI.cab('Contagem não encontrada')+UI.vazio('Esta contagem não existe mais.','<a class="bt" href="#inventario">Voltar para o inventário</a>');return}
 el.innerHTML='<a href="#inventario">Voltar para o inventário</a>'+UI.cab('Contagem de '+D(c.data),`${N(c.linhas.length)} itens contados, ${N(difs(c))} com diferença.${c.obs?' '+esc(c.obs):''}`)+UI.tabela([{t:'Item',p:1,c:l=>`<a href="#estoque-${esc(l.item)}">${esc(l.nome)}</a>`},{t:'No sistema',n:1,c:l=>esc(U.qt(l.sistema,l.un))},{t:'Contado',n:1,c:l=>esc(U.qt(l.contado,l.un))},{t:'Diferença',n:1,c:l=>difHtml(l.contado-l.sistema,l.un)},{t:'Motivo',c:l=>esc(l.motivo)}],c.linhas,{id:'iv-c'})}
const difHtml=(d,un)=>{const U=Pag.m.estoque.util;d=U.arr(d);return d?`<b class="${d<0?'neg':'pos'}">${d>0?'+ ':'- '}${esc(U.qt(Math.abs(d),un))}</b>`:'<span class="mut">Bateu</span>'};

function lista(el){const U=Pag.m.estoque.util,itens=DB.lista('inventory_items').filter(i=>!i.arquivado).map(i=>({i,saldo:Est.posicao(i.id).saldo})).sort((a,b)=>a.i.nome.localeCompare(b.i.nome,'pt-BR')),hs=contagens();
 const cab=UI.cab('Inventário','Conte o que tem no galpão e anote aqui. Item em branco não muda. Os ajustes corrigem só a quantidade, sem mexer no financeiro.');
 const hist=`<section><h2>Contagens feitas</h2>${UI.tabela([{t:'Data',p:1,c:c=>`<a href="#inventario-${esc(c.id)}">${D(c.data)}</a>`},{t:'Itens contados',n:1,c:c=>N(c.linhas.length)},{t:'Com diferença',n:1,c:c=>N(difs(c))},{t:'Observação',c:c=>esc(c.obs)}],hs,{ir:c=>'inventario-'+c.id,id:'iv-h',lim:20,vazio:'Nenhuma contagem feita ainda.'})}</section>`;
 if(!itens.length){el.innerHTML=cab+UI.vazio('Não há itens no estoque para contar.','<a class="bt go" href="#estoque">Cadastrar itens</a>')+(hs.length?hist:'');return}
 el.innerHTML=cab+`<div class="filtro"><input type="search" id="iv-b" placeholder="Buscar item" aria-label="Buscar item" value="${esc(busca)}"><select id="iv-t" aria-label="Tipo">${UI.ops(Object.entries(U.TIPOS),fTipo,'Todos os tipos')}</select></div><div id="iv-l"></div><div class="barra"><span id="iv-r" aria-live="polite"></span><button id="iv-z">Limpar</button><button class="go" id="iv-g">Conferir e ajustar</button></div>`+hist;
 const resumo=()=>{const ls=itens.filter(x=>lido(x.i.id)!==null),d=ls.filter(x=>U.arr(lido(x.i.id)-x.saldo)).length;$('#iv-r',el).textContent=gravando?'Salvando a contagem…':ls.length?`${N(ls.length)} de ${N(itens.length)} contados, ${N(d)} com diferença`:'Nenhum item contado ainda';$('#iv-g',el).disabled=gravando||!ls.length;$('#iv-z',el).hidden=gravando||!ls.length};
 const linha=(tr,x)=>{const v=lido(x.i.id),d=v===null?0:U.arr(v-x.saldo);$('[data-d]',tr).innerHTML=v===null?'':difHtml(d,x.i.un);$('[data-m]',tr).hidden=!d};
 const pinta=()=>{const b=slugId(busca),v=itens.filter(x=>(!b||slugId(x.i.nome+' '+(x.i.local||'')).includes(b))&&(!fTipo||U.tipoDe(x.i.cat)===fTipo)),al=$('#iv-l',el);
  al.innerHTML=UI.tabela([{t:'Item',p:1,c:x=>`${esc(x.i.nome)}${x.i.local?`<small>${esc(x.i.local)}</small>`:''}`},{t:'No sistema',n:1,c:x=>esc(U.qt(x.saldo,x.i.un))},{t:'Contado',c:x=>`<span class="ct"><input inputmode="decimal" autocomplete="off" data-i="${esc(x.i.id)}" aria-label="Quantidade contada de ${esc(x.i.nome)}" value="${esc(cont[x.i.id]?.v)}"> ${esc(x.i.un)}</span>`},{t:'Diferença',n:1,c:()=>'<span data-d></span>'},{t:'Motivo',c:x=>`<select data-m="${esc(x.i.id)}" aria-label="Motivo da diferença de ${esc(x.i.nome)}">${UI.ops(MOT.map(m=>[m,m]),cont[x.i.id]?.mot,'Motivo (opcional)')}</select>`}],v,{id:'iv',lim:9999,vazio:'Nenhum item com esse filtro.'});
  $$('[data-i]',al).forEach(e=>{const x=v.find(x=>x.i.id===e.dataset.i),tr=e.closest('tr');linha(tr,x);e.oninput=()=>{(cont[x.i.id]??={}).v=e.value;linha(tr,x);resumo()}});$$('[data-m]',al).forEach(e=>e.onchange=()=>{(cont[e.dataset.m]??={}).mot=e.value})};
 pinta();resumo();$('#iv-b',el).oninput=e=>{busca=e.target.value;pinta()};$('#iv-t',el).onchange=e=>{fTipo=e.target.value;pinta()};$('#iv-z',el).onclick=async()=>{if(await UI.confirma('Limpar a contagem?','O que você digitou e ainda não salvou será perdido.','Limpar')){cont={};App.pinta()}};$('#iv-g',el).onclick=confere}

function confere(){const U=Pag.m.estoque.util,calc=()=>DB.lista('inventory_items').filter(i=>!i.arquivado&&lido(i.id)!==null).map(i=>({item:i.id,nome:i.nome,un:i.un||'',sistema:Est.posicao(i.id).saldo,contado:lido(i.id),motivo:cont[i.id].mot||''}));
 const ls=calc(),dif=ls.filter(l=>U.arr(l.contado-l.sistema));if(ls.some(l=>l.contado<0))return UI.aviso('A quantidade contada não pode ser negativa.','erro');
 UI.form({titulo:'Conferir a contagem',sub:`${N(ls.length)} ${ls.length===1?'item contado':'itens contados'}. ${dif.length?`${N(dif.length)} com diferença: o saldo passa a ser o contado.`:'Tudo bateu com o sistema.'}`,rotSalvar:dif.length?'Gerar ajustes':'Guardar contagem',
  campos:[{id:'data',rot:'Data da contagem',tipo:'data',val:hoje(),obrig:1},{id:'obs',rot:'Observação',ph:'Ex.: contagem antes do plantio'}],
  extra:dif.map(l=>`<div class="ln"><span>${esc(l.nome)}<br><small>De ${esc(U.qt(l.sistema,l.un))} para ${esc(U.qt(l.contado,l.un))}${l.motivo?', '+esc(l.motivo.toLowerCase()):''}</small></span>${difHtml(l.contado-l.sistema,l.un)}</div>`).join(''),
  async salvar(v){if(v.data>hoje()){UI.aviso('A data da contagem não pode ser no futuro.','erro');return false}
   const id='contagem-'+novoId(),ok=[],linhas=calc();let falhou=0;gravando=true;
   try{for(const l of linhas){const d=U.arr(l.contado-l.sistema);if(!d||await Est.mover({item:l.item,tipo:'ajuste',qtd:d,data:v.data,contagem:id,obs:l.motivo})){ok.push(l);delete cont[l.item]}else{falhou++;break}}
    const h=ok.length?await DB.salva('settings',{id,tipo:'contagem',nome:'Contagem de '+D(v.data),data:v.data,obs:v.obs,linhas:ok}):null;
    const resta=linhas.length-ok.length;
    if(!ok.length)return false;
    if(resta)UI.aviso(`${N(ok.length)} itens salvos e ${N(resta)} não. Os que faltam continuam na tela para você tentar de novo.`,'erro');else if(!h)UI.aviso('Os saldos foram ajustados, mas a contagem não ficou no histórico.','erro');else UI.aviso('Contagem guardada. Saldos ajustados.')
   }finally{gravando=false;App.pinta()}}})}

Pag.reg('inventario',{titulo:'Inventário',menu:'estoque',render(el,arg){arg?ficha(el,arg):lista(el)}});
}
