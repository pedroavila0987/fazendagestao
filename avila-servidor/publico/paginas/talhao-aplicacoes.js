// Aba Aplicações do talhão: ficha completa de cada aplicação feita. Só registra e consulta.
{
const TIPOS=['pulverizacao','dessecacao','tratamento','inoculante','calcario','manejo'];
Tal.aba({id:'aplicacoes',n:'Aplicações',ordem:30,render(box,{f,s,sn}){
 const P=Pag.m.operacoes,todas=Tal.ops(f.id,s).filter(o=>TIPOS.includes(o.tipo)&&(o.tipo!=='manejo'||o.produtos?.length||o.objetivo)),l=todas.filter(o=>o.situacao!=='planejada').sort((a,b)=>b.data.localeCompare(a.data)),plan=todas.length-l.length;
 const ficha=o=>{const docs=P.docsDe(o),dados=[['Objetivo',esc(o.objetivo||'')],['Volume de calda',o.volumeCalda?N(o.volumeCalda)+' L por ha':''],['Área aplicada',o.area?N(o.area)+' ha':''],['Máquina ou pulverizador',esc(Cad.nome('machines',o.maquina))],['Condições registradas',esc(o.clima||'')],['Operador',esc(o.responsavel||'')],['Receita ou recomendação',docs.map(d=>`<a href="#documentos-${esc(d.id)}">${esc(d.nome)}</a>`).join('<br>')],['Observações',esc(o.obs||'')]].filter(x=>x[1]);
  return`<article class="cx"><h2><a href="#operacoes-${esc(o.id)}">${esc(P.nomeTipo(o))}</a><small>${D(o.data)}</small></h2>`
  +(o.produtos?.length?o.produtos.map(p=>`<p class="produto"><b>${esc(P.nomeProd(p))}</b><span>${[p.ingrediente?'Ingrediente ativo: '+esc(p.ingrediente):'',p.dose?'Dose: '+esc(P.doseTxt(p)):'',p.qtd?'Total: '+esc(N(p.qtd,4)+' '+(p.un||'')):''].filter(Boolean).join('. ')}</span></p>`).join(''):'<p class="mut">Produto não informado.</p>')
  +(dados.length?`<dl>${dados.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`:'')+'</article>'};
 box.innerHTML=`<p class="mut">Aqui fica só o que você ou o responsável técnico informou. O sistema não recomenda produto, dose nem mistura.</p>`
 +`<div class="ac">${f.arquivado?'':`<button class="go" data-novo="pulverizacao">${ico('add')}Registrar pulverização</button><button data-novo="dessecacao">Registrar dessecação</button>`}${l.length?`<button data-csv>${ico('baixar')}Baixar planilha</button>`:''}</div>`
 +(l.length?l.map(ficha).join(''):UI.vazio('Nenhuma aplicação feita neste talhão na safra '+esc(sn)+'.'))
 +(plan?`<p class="mut">${plan===1?'Há 1 aplicação planejada':'Há '+plan+' aplicações planejadas'}. <a href="#talhoes-${esc(f.id)}-operacoes">Ver em Operações</a></p>`:'');
 $$('[data-novo]',box).forEach(b=>b.onclick=()=>P.form({tipo:b.dataset.novo,talhao:f.id,safra:s}));
 const c=$('[data-csv]',box);if(c)c.onclick=()=>P.csvAplic('aplicacoes-talhao-'+slugId(f.nome)+'.csv',[...l].reverse())}});
}
