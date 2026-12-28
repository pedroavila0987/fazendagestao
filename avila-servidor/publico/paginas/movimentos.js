// MOVIMENTAÇÕES: tudo que entrou e saiu do estoque, com filtros, planilha e desfazer.
{
const F={item:'',tipo:'',safra:'',maquina:'',de:'',ate:''};let ult='';
const TP=[['compra','Compras que chegaram'],['entrada','Outras entradas'],['saida','Consumo'],['fornecedor','Devolução ao fornecedor'],['perda','Perdas'],['devolucao','Sobras que voltaram'],['ajuste','Ajustes e inventário']];
const tipo=m=>m.tipo==='entrada'?(m.tx?'compra':'entrada'):m.motivo==='fornecedor'?'fornecedor':m.tipo;
Pag.reg('movimentos',{titulo:'Movimentações do estoque',menu:'estoque',render(el,arg){
 const U=Pag.m.estoque.util,todos=DB.lista('inventory_movements'),nome=m=>DB.pega('inventory_items',m.item)?.nome||'Item removido';
 if(arg!==ult){ult=arg;if(arg)F.item=arg}
 if(!todos.length){el.innerHTML=UI.cab('Movimentações do estoque')+UI.vazio('Nada entrou nem saiu ainda. Abra um item do estoque e use Entrada ou Saída.','<a class="bt go" href="#estoque">Ir para o estoque</a>');return}
 const l=todos.filter(m=>(!F.item||m.item===F.item)&&(!F.tipo||tipo(m)===F.tipo)&&(!F.safra||m.safra===F.safra)&&(!F.maquina||m.maquina===F.maquina)&&(!F.de||m.data>=F.de)&&(!F.ate||m.data<=F.ate)).sort((a,b)=>b.data.localeCompare(a.data)||(b.criadoEm||'').localeCompare(a.criadoEm||''));
 const itens=DB.lista('inventory_items').map(i=>[i.id,i.nome]).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR')),custo=m=>m.custoUn>0?Math.round(m.qtd*m.custoUn):0,filtrou=Object.values(F).some(Boolean);
 el.innerHTML=UI.cab('Movimentações do estoque','O que entrou e saiu do galpão. O custo aqui é só referência: a despesa é contada uma vez, na compra.',`<button id="mv-x" ${l.length?'':'disabled'}>${ico('baixar')}Baixar planilha</button>`)
 +`<div class="filtro"><select data-f="item" aria-label="Item">${UI.ops(itens,F.item,'Todos os itens')}</select><select data-f="tipo" aria-label="Tipo de movimentação">${UI.ops(TP,F.tipo,'Entradas e saídas')}</select><select data-f="safra" aria-label="Safra">${UI.opsSafra(F.safra,'Todas as safras')}</select>${DB.lista('machines').length?`<select data-f="maquina" aria-label="Máquina">${UI.opsDe('machines',F.maquina,'Todas as máquinas')}</select>`:''}<label>De<input type="date" data-f="de" value="${esc(F.de)}"></label><label>Até<input type="date" data-f="ate" value="${esc(F.ate)}"></label>${filtrou?'<button id="mv-l">Limpar filtros</button>':''}</div>
 <p class="mut">${N(l.length)} ${l.length===1?'movimentação':'movimentações'}</p>`
 +UI.tabela([{t:'Data',c:m=>D(m.data)},{t:'Item',p:1,c:m=>`<a href="#estoque-${esc(m.item)}">${esc(nome(m))}</a><small>${[esc(U.rotulo(m)),U.detalhe(m)].filter(Boolean).join('<br>')}</small>`},{t:'Quantidade',n:1,c:m=>U.htmlQtd(m)},{t:'Custo',n:1,c:m=>custo(m)?R(custo(m)):''},{t:'Corrigir',c:m=>`<button class="lk" data-desf="${esc(m.id)}">Desfazer</button>`}],l,{id:'mv',vazio:'Nenhuma movimentação com esse filtro.'});
 U.liga(el);$$('[data-f]',el).forEach(e=>e.onchange=()=>{F[e.dataset.f]=e.value;App.pinta()});const li=$('#mv-l',el);if(li)li.onclick=()=>{for(const k in F)F[k]='';App.pinta()};
 $('#mv-x',el).onclick=()=>UI.csv('estoque-movimentacoes-'+hoje()+'.csv',[['Data','Item','Tipo','Quantidade','Unidade','Custo por unidade (R$)','Custo (R$)','Safra','Talhão','Máquina','Lote','Compra','Observação'],
  ...l.map(m=>[D(m.data),nome(m),U.rotulo(m),U.arr(U.comSinal(m)),DB.pega('inventory_items',m.item)?.un||'',m.custoUn>0?U.arr(m.custoUn/100):'',custo(m)?custo(m)/100:'',m.safra?Cad.safra(m.safra)?.nome||m.safra:'',Cad.nome('fields',m.talhao),Cad.nome('machines',m.maquina),Cad.nome('livestock_lots',m.lote),m.tx?Fin.pega(m.tx)?.desc||'':'',m.obs||''])]);
}});
}
