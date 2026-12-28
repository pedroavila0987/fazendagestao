// TALHÃO, aba Colheita e produtividade. As contas são as de Tal.nums; as cargas são operações de colheita.
{
const sc=n=>N(n,1)+' sc';
function formArea(ctx){const{f,s,d}=ctx;UI.form({titulo:'Área colhida',sub:'Deixe vazio para usar a área do talhão'+(f.area>0?` (${N(f.area)} ha).`:', que ainda não foi informada.'),campos:[{id:'areaColhida',rot:'Área colhida (hectares)',tipo:'numero',val:d.areaColhida}],
 async salvar(v){if(v.areaColhida!==null&&!(v.areaColhida>0)){UI.aviso('A área precisa ser maior que zero. Se não souber, deixe em branco.','erro');return false}
  if(f.area>0&&v.areaColhida>f.area&&!await UI.confirma('Maior que o talhão',`O talhão tem ${N(f.area)} ha. Usar ${N(v.areaColhida)} ha de área colhida?`,'Usar assim',false))return false;
  if(!await Tal.salvaDados(f.id,s,{areaColhida:v.areaColhida},'Área colhida'))return false;UI.aviso('Área colhida salva.')}})}
Tal.aba({id:'colheita',n:'Colheita',ordem:70,render(box,ctx){
 const{f,s,d,x}=ctx,l=Tal.cargas(f.id,s),datas=l.map(o=>o.data).sort(),fim=l.map(o=>o.fim||o.data).sort().pop(),meta=d.meta||Cad.safra(s)?.metaSacasHa,metaDe=d.meta?'do talhão':'da safra',
  areaDe=d.areaColhida>0?'área colhida informada':'área do talhão',kg=soma(l,o=>Pag.m.colheita.kg(o)),media=k=>{const c=l.filter(o=>o[k]||o[k]===0),q=soma(c,o=>o.sacas);return q?N(soma(c,o=>o[k]*o.sacas)/q,1)+'%':''},
  perdas=soma(l,o=>o.perdas),desc=soma(l,o=>o.desconto),falta=[!x.sc&&'registrar a carga com as sacas ou o peso',!x.areaColhida&&'informar a área'].filter(Boolean).join(' e '),
  outras=Cad.safras().filter(z=>z.id!==s).map(z=>({z,n:Tal.nums(f,z.id)})).filter(o=>o.n.sc),semSafra=DB.lista('field_operations').filter(o=>o.talhao===f.id&&o.tipo==='colheita'&&o.situacao!=='planejada'&&!o.safra).length;
 const lin=(r,v)=>v?`<div class="ln"><span class="mut">${r}</span><span>${v}</span></div>`:'';
 box.innerHTML=`<div class="ac"><button class="go" data-carga>${ico('add')}Registrar carga</button><button data-area>Área colhida</button></div>`
 +UI.kpis([{rot:'Colhido',val:x.sc?sc(x.sc):'Sem colheita',sub:x.sc?`${N(kg,0)} kg, ${l.length===1?'1 carga':l.length+' cargas'}`:'Nenhuma carga nesta safra'},
  {rot:'Produtividade',val:x.prod?N(x.prod,1)+' sc/ha':'Sem conta',sub:x.prod?'em '+N(x.areaColhida)+' ha':!x.sc?'Falta a colheita':'Falta a área',tom:x.prod?'bom':''},
  ...(meta?[{rot:'Meta '+metaDe,val:N(meta,1)+' sc/ha',sub:x.prod?(x.prod>=meta?N(x.prod-meta,1)+' acima':N(meta-x.prod,1)+' abaixo'):'aguardando a colheita',tom:x.prod?(x.prod>=meta?'bom':'ruim'):''}]:[])])
 +`<p class="mut">${x.prod?`Conta: ${N(x.sc,2)} sacas de 60 kg ÷ ${N(x.areaColhida)} ha (${areaDe}) = ${N(x.prod,1)} sacas por hectare. Se a colheita não terminou, o número é parcial.`:'Para calcular a produtividade falta '+falta+'.'}${meta?'':' Sem meta informada para comparar.'}</p>`
 +Pag.m.colheita.aviso(l)
 +(l.length?`<section class="cx"><h2>Nesta safra</h2><div>${lin('Início',D(datas[0]))}${lin('Fim (última carga)',D(fim))}${lin('Área colhida',d.areaColhida>0?N(d.areaColhida)+' ha':'Não informada')}${lin('Umidade média',media('umidade'))}${lin('Impureza média',media('impureza'))}${lin('Descontos anotados',desc?N(desc,0)+' kg':'')}${lin('Perdas anotadas',perdas?N(perdas,0)+' kg':'')}</div></section>
 <section><h2>Cargas</h2>${UI.tabela([{t:'Quantidade',p:1,c:o=>`${N(o.sacas,2)} sacas<small>${Pag.m.colheita.peso(o)}</small>`},{t:'Data',c:o=>D(o.data)+(o.fim&&o.fim!==o.data?' a '+D(o.fim):'')},{t:'Umidade',n:1,c:o=>o.umidade||o.umidade===0?N(o.umidade,1)+'%':''},{t:'Destino',c:o=>esc(o.destino||'')},{t:'Observação',c:o=>esc(o.obs||'')}],l,{id:'talcol',ir:o=>'operacoes-'+o.id})}</section>`:UI.vazio('Nenhuma carga anotada neste talhão na safra '+esc(ctx.sn)+'.'))
 +(outras.length?`<section><h2>Outras safras deste talhão</h2>${UI.tabela([{t:'Safra',p:1,c:o=>esc(o.z.nome)},{t:'Sacas',n:1,c:o=>N(o.n.sc,1)},{t:'Área usada',n:1,c:o=>o.n.areaColhida?N(o.n.areaColhida)+' ha':''},{t:'Sacas por ha',n:1,c:o=>o.n.prod?N(o.n.prod,1):'Falta a área'},{t:'Meta',n:1,c:o=>{const m=o.n.d.meta||o.z.metaSacasHa;return m?N(m,1):''}}],outras,{id:'talcolsf'})}${x.prod&&outras[0].n.prod?'<p class="mut">Comparação em sacas de 60 kg por hectare.</p>':''}</section>`:'')
 +(semSafra?`<p class="mut">Há ${semSafra===1?'1 carga':semSafra+' cargas'} deste talhão sem safra, fora das contas. <a href="#colheita">Ver na Colheita</a>.</p>`:'');
 $('[data-carga]',box).onclick=()=>Pag.m.operacoes.form({tipo:'colheita',talhao:f.id,safra:s},{fixo:'colheita'});$('[data-area]',box).onclick=()=>formArea(ctx)}});
}
