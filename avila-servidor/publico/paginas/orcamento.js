// Orçamento da safra: previsto por grupo de categorias comparado ao que já foi lançado.
{
const rasc={}; // valores digitados e ainda não salvos: {<safra>:{<grupoId>:centavos}}
const orc=s=>DB.lista('budgets').find(b=>b.safra===s)||null;
const grupos=()=>{const m=new Map;for(const c of Cad.cats())if(c.tipo==='despesa'&&DEPS[c.dep]){const id=Cad.grupoId(c.dep,c.grupo),g=m.get(id)||{id,nome:c.grupo,dep:c.dep,oculta:true};if(!c.oculta)g.oculta=false;m.set(id,g)}return[...m.values()]};
const real=(safra,g)=>Fin.total({tipo:'despesa',safra,grupo:g.id,inv:g.dep==='patrimonio'});
const anterior=s=>{const l=Cad.safras();return l.filter(x=>x.id!==s.id&&x.nome.localeCompare(s.nome)<0)[0]||null};
const difere=(p,r)=>p?(r>p?`<b class="neg">Passou ${R(r-p)}</b>`:`Restam ${R(p-r)}`):r?'<span class="mut">Sem previsão</span>':'';
const uso=(p,r)=>p?`<span class="${r>p?'neg':''}">${N(r/p*100,0)}%</span>`:'';
const txt=c=>c?(c/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):'';

function render(el,arg){
 const s=arg?Cad.safra(arg):Cad.safraAtiva();
 if(!s){el.innerHTML=UI.cab('Orçamento')+UI.vazio('Não encontrei esta safra.','<a class="bt" href="#orcamento">Voltar ao orçamento</a>');return}
 const salvo=orc(s.id)?.linhas||{},r=rasc[s.id]||{},mudou=Object.keys(r).length,val=id=>r[id]??salvo[id]??0;
 const gs=grupos().map(g=>({...g,prev:val(g.id),real:real(s.id,g)})).filter(g=>!g.oculta||g.prev||g.real);
 const op=gs.filter(g=>g.dep!=='patrimonio'),totP=soma(op,g=>g.prev),totR=Fin.total({tipo:'despesa',safra:s.id,inv:false}),solto=totR-soma(op,g=>g.real);
 const area=s.areaPlantada||s.areaTotal||0,ant=anterior(s),passou=gs.filter(g=>g.prev&&g.real>g.prev),perto=gs.filter(g=>g.prev&&g.real<=g.prev&&g.real>=g.prev*.9);
 const falta=totP-totR;
 // Por hectare é custo de lavoura: gado fica de fora, como na ficha da safra.
 const haP=soma(op.filter(g=>g.dep!=='pecuaria'),g=>g.prev),haR=totR-Fin.total({tipo:'despesa',safra:s.id,dep:'pecuaria'});
 el.innerHTML=UI.cab('Orçamento da safra','Quanto você planeja gastar em cada grupo e quanto já foi lançado.',`<select id="o-safra" aria-label="Safra">${UI.ops(Cad.safras().map(x=>[x.id,'Safra '+x.nome]),s.id)}</select>${ant?`<button id="o-copia">Copiar gasto da ${esc(ant.nome)}</button>`:''}`)
 +UI.kpis([{rot:'Previsto',val:totP?Rk(totP):'Não definido',sub:mudou?'com o que falta salvar':'sem investimentos'},{rot:'Realizado',val:Rk(totR),sub:totP?N(totR/totP*100,0)+'% do previsto':'lançado nesta safra',ir:'lavouras-'+s.id},
  ...(totP?[{rot:falta<0?'Passou do previsto':'Ainda resta',val:Rk(Math.abs(falta)),tom:falta<0?'ruim':'bom'}]:[]),
  ...(area&&totP?[{rot:'Previsto por hectare',val:R(haP/area),sub:'realizado '+R(haR/area)}]:[])])
 +(area?`<p class="mut">Por hectare: total sem a pecuária, dividido por ${N(area)} ha de área ${s.areaPlantada?'plantada':'total'}. O realizado conta as compras lançadas nesta safra, pagas ou não.</p>`:`<p class="mut">Para ver o custo por hectare, <a href="#lavouras-${esc(s.id)}">informe a área da safra</a>. O realizado conta as compras lançadas nesta safra, pagas ou não.</p>`)
 +(passou.length||perto.length?`<section class="cx"><h2>Precisa de atenção</h2>${[...passou,...perto].map(g=>`<div class="ln"><a href="#categorias-${esc(g.id)}">${esc(g.nome)}</a><span>${g.real>g.prev?difere(g.prev,g.real):`<span class="ouro">Já usou ${N(g.real/g.prev*100,0)}%</span>`}</span></div>`).join('')}</section>`:'')
 +`<form id="o-form" novalidate>${Object.keys(DEPS).map(d=>{const l=gs.filter(g=>g.dep===d);return l.length?`<section><h2>${DEPS[d].n}</h2>${d==='patrimonio'?'<p class="mut">Investimentos ficam fora do total da safra.</p>':''}${UI.tabela([
   {t:'Grupo',p:1,c:g=>`<a href="#categorias-${esc(g.id)}">${esc(g.nome)}</a>`},
   {t:'Previsto',n:1,c:g=>`<input data-g="${esc(g.id)}" inputmode="decimal" autocomplete="off" placeholder="0,00" aria-label="Previsto para ${esc(g.nome)}" value="${txt(g.prev)}">`},
   {t:'Realizado',n:1,c:g=>R(g.real)},{t:'Diferença',n:1,c:g=>`<span data-d="${esc(g.id)}">${difere(g.prev,g.real)}</span>`},{t:'Usado',n:1,c:g=>`<span data-u="${esc(g.id)}">${uso(g.prev,g.real)}</span>`}],l,{id:'orc-'+d})}</section>`:''}).join('')}
 ${solto?`<p class="mut">${R(solto)} desta safra estão sem grupo e entram só no total. <a href="#financeiro">Classificar no livro</a></p>`:''}
 <div class="salvar"><span id="o-n"></span><button type="button" id="o-desc">Descartar</button><button class="go" id="o-salva">Salvar orçamento</button></div></form>`;
 const barra=()=>{const n=Object.keys(rasc[s.id]||{}).length;$('#o-n',el).textContent=n?n+(n>1?' valores por salvar':' valor por salvar'):'Tudo salvo';$('#o-salva',el).disabled=!n;$('#o-desc',el).hidden=!n};barra();
 const poe=(id,v)=>{const m=rasc[s.id]??={};if(v===(salvo[id]||0))delete m[id];else m[id]=v;if(!Object.keys(m).length)delete rasc[s.id]};
 $$('[data-g]',el).forEach(i=>i.oninput=()=>{const g=gs.find(x=>x.id===i.dataset.g),v=Math.max(0,Math.round(nume(i.value)*100)||0);poe(g.id,v);$(`[data-d="${g.id}"]`,el).innerHTML=difere(v,g.real);$(`[data-u="${g.id}"]`,el).innerHTML=uso(v,g.real);barra()});
 $('#o-safra',el).onchange=e=>App.ir('orcamento-'+e.target.value);
 $('#o-desc',el).onclick=async()=>{if(await UI.confirma('Descartar o que você digitou?','Os valores voltam para o último orçamento salvo.','Descartar')){delete rasc[s.id];App.pinta()}};
 const cp=$('#o-copia',el);if(cp)cp.onclick=async()=>{const vs=gs.map(g=>[g.id,real(ant.id,g)]).filter(x=>x[1]);
  if(!vs.length){UI.aviso('A safra '+ant.nome+' não tem gastos lançados para copiar.');return}
  if(gs.some(g=>g.prev)&&!await UI.confirma('Trocar o previsto?','Os grupos que tiveram gasto na safra '+ant.nome+' passam a ter aquele valor. Os outros ficam como estão. Só vale depois de salvar.','Trocar',false))return;
  for(const[id,v]of vs)poe(id,v);App.pinta();UI.aviso('Valores copiados. Ajuste o que precisar e toque em Salvar orçamento.')};
 $('#o-form',el).onsubmit=async e=>{e.preventDefault();const b=$('#o-salva',el);if(b.disabled)return;b.disabled=true;
  const linhas={...(orc(s.id)?.linhas||{}),...rasc[s.id]};for(const k in linhas)if(!linhas[k])delete linhas[k];
  const ok=await DB.salva('budgets',{id:orc(s.id)?.id||s.id,safra:s.id,nome:'Orçamento '+s.nome,linhas});
  if(!ok){b.disabled=false;return}delete rasc[s.id];document.activeElement?.blur?.();UI.aviso('Orçamento salvo.');App.pinta()}}
Pag.reg('orcamento',{titulo:'Orçamento',menu:'financeiro',render});
}
