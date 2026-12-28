// COLHEITA: cargas são operações do tipo colheita já feitas. O formulário e a ficha são os de Operações.
{
let S=null;
const cargas=()=>DB.lista('field_operations').filter(o=>o.tipo==='colheita'&&o.situacao==='feita');
// Colunas por dia ou mês com número que não é dinheiro. dados: [[rótulo, valor]]
function grafico(dados,titulo,un){const m=Math.max(1,...dados.map(d=>d[1]));return`<div class="scroll"><div class="cols" role="group" aria-label="${esc(titulo)}">${dados.map(([r,v])=>`<div title="${esc(r)}: ${N(v,1)} ${esc(un)}"><b>${v?N(v,v<100?1:0):'0'}</b><i style="height:${v/m*150}px"></i><span>${esc(r)}</span></div>`).join('')}</div></div>`}
const media=(l,k)=>{const x=l.filter(o=>o[k]||o[k]===0),q=soma(x,o=>o.sacas);return q?N(soma(x,o=>o[k]*o.sacas)/q,1)+'%':''};
const nomeT=id=>id?Cad.nome('fields',id)||'Talhão removido':'Sem talhão';
const colunas=[{t:'Carga',p:1,c:o=>`${N(o.sacas)} sacas<small>${[o.pesoSaca&&o.pesoSaca!==60?`saca de ${N(o.pesoSaca)} kg, ${N(o.peso,0)} kg`:'',esc(o.destino||'')].filter(Boolean).join(', ')}</small>`},{t:'Data',c:o=>D(o.data)},{t:'Talhão',c:o=>o.talhao?esc(nomeT(o.talhao)):''},{t:'Umidade',n:1,c:o=>o.umidade||o.umidade===0?N(o.umidade,1)+'%':''},{t:'Impureza',n:1,c:o=>o.impureza||o.impureza===0?N(o.impureza,1)+'%':''}];
const ordem=l=>[...l].sort((a,b)=>b.data.localeCompare(a.data)||(b.criadoEm||'').localeCompare(a.criadoEm||'')),ir=o=>'operacoes-'+o.id;
// Peso: `sacas` é sempre guardado em sacas de 60 kg; `pesoSaca` é o peso usado na hora de informar e `peso` os kg.
const kg=o=>o.peso>0?o.peso:(o.sacas||0)*60,ps=o=>o.pesoSaca>0?o.pesoSaca:60;
const peso=o=>`${N(kg(o),0)} kg`+(ps(o)===60?'':`, informada como ${N(kg(o)/ps(o),2)} sacas de ${N(ps(o))} kg`);
const aviso=l=>{const p=[...new Set(l.map(ps))].sort((a,b)=>a-b);return p.length>1||(p.length&&p[0]!==60)?`<p class="cx" role="note">Há cargas informadas com saca de ${p.map(n=>N(n)).join(' e ')} kg. Para somar, tudo foi convertido pelo peso em kg para sacas de 60 kg (kg ÷ 60).</p>`:''};
Pag.reg('colheita',{titulo:'Colheita',menu:'lavouras',grafico,kg,peso,aviso,render(el){
 const s=Cad.safra(S)||Cad.safraAtiva(),k=Pag.m.comercial.conta(s.id),l=cargas().filter(o=>o.safra===s.id),sem=cargas().filter(o=>!o.safra),somaC=soma(l,o=>o.sacas),total=k.colhidas,area=s.areaPlantada||s.areaTotal,areaNome=s.areaPlantada?'plantados':'de área total',fim=s.situacao==='concluída'||s.situacao==='arquivada',saldo=k.saldo,sc=n=>N(n,1)+' sc',lav='lavouras-'+s.id;
 const pt=agrupa(l,o=>o.talhao||'',o=>o.sacas).map(([id,q])=>({id,q,n:Cad.talhao(id)&&Tal.nums(Cad.talhao(id),s.id),l:l.filter(o=>(o.talhao||'')===id)})),dias=agrupa(l,o=>o.data,o=>o.sacas).sort((a,b)=>a[0].localeCompare(b[0])).map(([d,q])=>[D(d).slice(0,5),q]);
 const um=media(l,'umidade'),im=media(l,'impureza');
 el.innerHTML=UI.cab('Colheita','Cargas, sacas por hectare e saldo para vender.',`<select data-s aria-label="Safra">${UI.ops(Cad.safras().map(x=>[x.id,'Safra '+x.nome]),s.id)}</select><button class="go" data-novo>${ico('add')}Registrar carga</button>`)
 +(total||k.contratadas||k.aVista?UI.kpis([
   {rot:'Colhidas',val:total?sc(total):'Sem colheita',sub:s.producaoSacas?'Total informado na safra'+(l.length?`. As cargas somam ${N(somaC,1)}`:''):l.length===1?'1 carga':l.length+' cargas'},
   !total?{rot:'Sacas por hectare',val:'Sem colheita',sub:'Registre as cargas'}:area?{rot:'Sacas por hectare',val:N(total/area,1),sub:`${N(total,1)} sacas em ${N(area)} ha ${areaNome}${fim?'':', parcial até terminar'}`,tom:'bom'}:{rot:'Sacas por hectare',val:'Falta a área',sub:'Informe a área plantada',ir:lav},
   {rot:'Em contratos',val:sc(k.contratadas),sub:sc(k.entregues)+' entregues',ir:'comercial-'+s.id},
   {rot:'Vendidas à vista',val:sc(k.aVista),sub:k.semQtd?`${k.semQtd} sem a quantidade`:'',ir:'comercial-'+s.id},
   ...(total?[{rot:saldo<0?'Falta colher':'Saldo para vender',val:sc(Math.abs(saldo)),sub:saldo<0?'para cobrir o que foi vendido':'colhidas menos vendidas',tom:saldo<0?'ruim':'ouro'}]:[])])+'<p class="mut">Saldo: colhidas menos o que está em contrato (entregue ou não) e as vendas à vista. Venda sem a quantidade de sacas não entra.</p>':'')
 +aviso(l)+(l.length?`<section class="cx"><h2>Sacas por dia</h2>${grafico(dias,'Sacas colhidas por dia','sacas')}</section><section><h2>Por talhão</h2>${UI.tabela([{t:'Talhão',p:1,c:x=>x.id?`<a href="#talhoes-${esc(x.id)}">${esc(nomeT(x.id))}</a>`:'Sem talhão'},{t:'Cargas',n:1,c:x=>x.l.length},{t:'Sacas',n:1,c:x=>N(x.q)},{t:'Sacas por ha',n:1,c:x=>!x.n?'':x.n.prod?`${N(x.n.prod,1)}<small>em ${N(x.n.areaColhida)} ha</small>`:'Falta a área do talhão'},{t:'Umidade média',n:1,c:x=>media(x.l,'umidade')}],pt,{id:'colt'})}<p class="mut">Sacas por hectare: sacas de 60 kg do talhão divididas pela área colhida informada na ficha dele ou, sem ela, pela área do talhão. Só fica certo quando o talhão termina.</p></section>
 <section><h2>Cargas</h2>${um||im?`<p class="mut">${[um&&'Umidade média '+um,im&&'Impureza média '+im].filter(Boolean).join('. ')}. Média conforme as sacas de cada carga.</p>`:''}${UI.tabela(colunas,ordem(l),{id:'cargas',ir})}</section>`:UI.vazio('Nenhuma carga anotada na safra '+esc(s.nome)+'. Registre cada carga com as sacas ou com o peso em kg.'))
 +(sem.length?`<section><h2>Cargas sem safra</h2><p class="mut">Não entram na conta de nenhuma safra. Abra a carga e escolha a safra.</p>${UI.tabela(colunas,ordem(sem),{id:'semsafra',ir})}</section>`:'');
 $('[data-s]',el).onchange=e=>{S=e.target.value;App.pinta()};$('[data-novo]',el).onclick=()=>Pag.m.operacoes.form({tipo:'colheita',safra:s.id},{fixo:'colheita'})}});
}
