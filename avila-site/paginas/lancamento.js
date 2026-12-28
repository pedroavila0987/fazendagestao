{
const TIPO={despesa:'Gasto',receita:'Receita',entrada:'Dinheiro que entrou (não é venda)',saida:'Dinheiro que saiu (não é gasto)',transferencia:'Transferência entre contas'};
const ORIGEM={manual:'Preenchido à mão',ia:'Escrito em uma frase',importacao:'Importado do extrato'};
const lk=(h,t)=>`<a href="#${esc(h)}">${esc(t)}</a>`;
const catLk=c=>c?lk('categorias-'+c,Cad.cat(c).nome):'A classificar';
let hist={id:'',ver:'',l:null}; // histórico aberto nesta tela

const ligados=t=>{const ps=(t.parcelas||[]).flatMap(p=>p.pags||[]).map(g=>g.doc);return DB.lista('documents').filter(d=>d.tx===t.id||(t.docs||[]).includes(d.id)||ps.includes(d.id))};

// Lugares em que o lançamento é consultado. O valor vem das partes, então a divisão nunca soma duas vezes.
const onde=t=>{const l=[['Financeiro','Livro de lançamentos','financeiro',t.valor]],ps=Fin.partes(t),conta=t.tipo==='despesa'||t.tipo==='receita';
 const por=(rot,k,nome,hash,obs)=>{for(const[id,v]of agrupa(ps.filter(p=>p[k]),p=>p[k],p=>p.valor))l.push([rot,nome(id)||'Cadastro removido',hash+id,v,obs])};
 if(t.tipo!=='transferencia')por('Categoria','cat',c=>Cad.cat(c).nome,'categorias-');
 if(conta){por('Departamento','dep',d=>DEPS[d]?.n,'categorias-d-');por('Safra','safra',s=>Cad.safra(s)?.nome,'lavouras-',t.tipo==='despesa'&&t.item&&DB.conf().metodoEstoque==='consumo'?'no custo da safra entra conforme o consumo do estoque':'')}
 por('Talhão','talhao',i=>Cad.talhao(i)?.nome,'talhoes-');por('Máquina','maquina',i=>Cad.maquina(i)?.nome,'maquinas-');por('Lote','lote',i=>Cad.lote(i)?.nome,'pecuaria-');
 for(const[c,v]of agrupa(Fin.caixa().filter(m=>m.tx.id===t.id&&m.conta),m=>m.conta,m=>m.valor))l.push(['Conta',Cad.conta(c)?.nome||'Conta removida','bancos-'+c,Math.abs(v)]);
 if(t.tipo!=='transferencia'&&Fin.aberto(t))l.push(['Contas',Fin.sinal(t)>0?'A receber':'A pagar','contas',Fin.aberto(t)]);
 for(const o of DB.lista('field_operations').filter(o=>o.tx===t.id))l.push(['Operação',D(o.data)||'Ver operação','operacoes-'+o.id]);
 for(const o of DB.lista('maintenance_records').filter(o=>o.tx===t.id))l.push([o.tipo==='abastecimento'?'Abastecimento':'Manutenção',o.descricao||D(o.data),'maquinas-'+o.maquina]);
 for(const o of DB.lista('livestock_events').filter(o=>o.tx===t.id))l.push(['Manejo do gado',D(o.data),'pecuaria-'+o.lote]);
 for(const o of DB.lista('sale_contracts').filter(o=>(o.tx||[]).includes(t.id)))l.push(['Venda da soja',o.comprador||'Contrato','comercial']);
 for(const o of DB.lista('assets_farm').filter(o=>(o.tx||[]).includes(t.id)))l.push(['Patrimônio',o.nome,'patrimonio']);return l};

const parcelas=t=>{const rc=Fin.sinal(t)>0,tr=t.tipo==='transferencia',l=t.parcelas||[];return l.map((p,i)=>{const g=Fin.pagoP(p),ab=Math.max(0,p.valor-g),st=!ab?'pago':(p.venc||t.data)<hoje()?'vencido':g?'parcial':'aberto';
 return`<div class="parc"><div class="ln"><div><b>${l.length>1?'Parcela '+(i+1)+' de '+l.length+': ':''}${R(p.valor)}</b><small>${tr?'':'Vencimento '+(D(p.venc)||'não informado')}${ab&&g?'. Falta '+R(ab):''}</small></div><div class="ac">${UI.status(st)}${ab&&!tr?`<button data-pagar="${esc(p.id)}">Registrar ${rc?'recebimento':'pagamento'}</button>`:''}</div></div>
 ${(p.pags||[]).map(x=>{const d=x.doc&&DB.pega('documents',x.doc);return`<div class="ln pg"><span>${rc?'Recebido':tr?'Transferido':'Pago'} ${R(x.valor)} em ${D(x.data)}<small>${[x.conta&&lk('bancos-'+x.conta,Cad.conta(x.conta)?.nome||'Conta removida'),esc(x.forma||''),(x.conciliado||x.fit)&&'Conferido com o extrato',d&&lk('documentos-'+d.id,d.nome)].filter(Boolean).join(', ')||'Conta não informada'}</small></span>${tr?'':`<button class="lk" data-est="${esc(x.id)}">Desfazer</button>`}</div>`}).join('')}</div>`}).join('')};

const NOMES={tipo:'Tipo',valor:'Valor',data:'Data',desc:'Descrição',cat:'Categoria',dep:'Departamento',cultura:'Cultura',safra:'Safra',talhao:'Talhão',maquina:'Máquina',lote:'Lote',propriedade:'Propriedade',pessoa:'Pessoa',qtd:'Quantidade',un:'Unidade',forma:'Forma',obs:'Observação',docs:'Documentos',contaDest:'Conta de destino',rateio:'Divisão',parcelas:'Parcelas e pagamentos',item:'Item do estoque'};
const mostraVal=(k,j)=>{let v;try{v=JSON.parse(j)}catch{return j?'…':'vazio'}if(v===''||v==null)return'vazio';const f={valor:R,data:D,tipo:x=>TIPO[x],cat:x=>Cad.cat(x).nome,dep:x=>DEPS[x]?.n,safra:x=>Cad.safra(x)?.nome,talhao:x=>Cad.nome('fields',x),maquina:x=>Cad.nome('machines',x),lote:x=>Cad.nome('livestock_lots',x),propriedade:x=>Cad.nome('properties',x),contaDest:x=>Cad.nome('accounts',x),item:x=>Cad.nome('inventory_items',x)}[k];return String((f?f(v):v)||'cadastro removido')};
const linhaHist=e=>{const m=Object.entries(e.dif||{}).filter(([k])=>NOMES[k]).map(([k,[a,b]])=>['rateio','parcelas','docs'].includes(k)?NOMES[k]+': alterado':NOMES[k]+': '+mostraVal(k,a)+' para '+mostraVal(k,b));
 return`<li><b>${{criou:'Criado',alterou:'Alterado',apagou:'Apagado'}[e.acao]||esc(e.acao)}</b> em ${esc(new Date(e.em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}))}${e.motivo?'. '+esc(e.motivo):''}${m.length?`<small>${m.map(esc).join('<br>')}</small>`:''}</li>`};
const abreHist=async(t,el)=>{const c=$('[data-hist]',el),pinta=()=>{c.innerHTML=hist.l.length?`<ul class="hist">${hist.l.map(linhaHist).join('')}</ul>`:'<p class="mut">Nenhuma alteração guardada para este lançamento.</p>'};
 if(hist.id===t.id&&hist.ver===t.atualizadoEm&&hist.l)return pinta();c.innerHTML='<p class="mut">Buscando…</p>';const l=(await DB.auditoria()).filter(e=>e.col==='financial_transactions'&&e.reg===t.id);hist={id:t.id,ver:t.atualizadoEm,l};if(c.isConnected)pinta()};

const apaga=async t=>{const movs=DB.lista('inventory_movements').filter(m=>m.tx===t.id),pg=Fin.pago(t);
 if(!await UI.confirma('Apagar este lançamento?',`${t.desc}, ${R(t.valor)}.${pg&&t.tipo!=='transferencia'?' Os pagamentos ou recebimentos registrados nele ('+R(pg)+') saem junto.':''}${movs.length?' A movimentação de estoque ligada a ele também sai.':''}`,'Apagar'))return;
 const volta=async()=>{let ok=!!(Fin.pega(t.id)||await DB.salva('financial_transactions',t,{motivo:'Apagado e recuperado'}));for(const m of movs)if(!DB.pega('inventory_movements',m.id))ok=!!await DB.salva('inventory_movements',m,{motivo:'Apagado e recuperado'})&&ok;return ok};
 if(!await Fin.excluir(t.id,'Apagado na ficha')){await volta();return}
 App.ir('financeiro');UI.aviso('Lançamento apagado.','',{rot:'Desfazer',fn:async()=>{if(await volta()){UI.aviso('Lançamento recuperado.');App.ir('lancamento-'+t.id)}}})};

const ligaDoc=t=>{const ja=new Set(ligados(t).map(d=>d.id)),l=DB.lista('documents').filter(d=>!ja.has(d.id)&&!d.arquivado).sort((a,b)=>!!a.tx-!!b.tx||(b.data||'').localeCompare(a.data||''));
 if(!l.length)return UI.dialogo('<h2>Ligar documento</h2><p class="mut">Não há outro documento guardado para ligar. Guarde a nota ou o comprovante em Documentos e volte aqui.</p><div class="ac fim"><button data-c>Fechar</button><a class="bt go" href="#documentos">Ir para Documentos</a></div>',d=>$('a',d).onclick=()=>d.close());
 UI.form({titulo:'Ligar documento',campos:[{id:'doc',rot:'Documento guardado',tipo:'select',ops:l.map(d=>[d.id,d.nome+(d.data?' ('+D(d.data)+')':'')+(d.tx?', já ligado a outro':'')]),vazio:'Escolha',obrig:1,largo:1}],rotSalvar:'Ligar',salvar:async v=>{const a=Fin.pega(t.id),d=DB.pega('documents',v.doc);if(!a||!d||!await DB.salva('financial_transactions',{...a,docs:[...new Set([...(a.docs||[]),d.id])]},{motivo:'Documento ligado'}))return false;if(!d.tx&&!await DB.salva('documents',{...d,tx:t.id}))return false;UI.aviso('Documento ligado.')}})};
const desligaDoc=async(t,id)=>{const a=Fin.pega(t.id),d=DB.pega('documents',id);if(!a||!await UI.confirma('Desligar documento?','O documento continua guardado em Documentos.','Desligar',false))return;
 const novo={...a,docs:(a.docs||[]).filter(x=>x!==id),parcelas:a.parcelas.map(p=>({...p,pags:(p.pags||[]).map(g=>g.doc===id?{...g,doc:''}:g)}))};if(!await DB.salva('financial_transactions',novo,{motivo:'Documento desligado'}))return;if(d?.tx===t.id&&!await DB.salva('documents',{...d,tx:''}))return;UI.aviso('Documento desligado.')};

Pag.reg('lancamento',{titulo:'Lançamento',menu:'financeiro',render(el,arg){
 const t=arg&&Fin.pega(arg);if(!t){el.innerHTML=UI.cab('Lançamento')+UI.vazio(arg?'Este lançamento não existe mais. Ele pode ter sido apagado.':'Escolha um lançamento no livro para ver a ficha.','<a class="bt" href="#financeiro">Ver lançamentos</a>');return}
 const rc=Fin.sinal(t)>0,tr=t.tipo==='transferencia',ab=Fin.aberto(t),pg=Fin.pago(t),movs=DB.lista('inventory_movements').filter(m=>m.tx===t.id),docs=ligados(t),lig=Fin.todos().filter(x=>x.ligado===t.id),pai=t.ligado&&Fin.pega(t.ligado),org=(t.parcelas||[])[0]?.pags?.[0]?.conta;
 const v=(col,h,id)=>id&&lk(h+id,Cad.nome(col,id)||'Cadastro removido');
 const dados=[['Categoria',tr?'':catLk(t.cat)],['Departamento',t.dep&&!tr?lk('categorias-d-'+t.dep,DEPS[t.dep]?.n||t.dep):''],[rc?'De quem veio':'Para quem foi',esc(t.pessoa||'')],['Saiu da conta',tr&&org?v('accounts','bancos-',org):''],['Entrou na conta',tr?v('accounts','bancos-',t.contaDest):''],
  ['Safra',t.safra&&lk('lavouras-'+t.safra,Cad.safra(t.safra)?.nome||'Safra removida')],['Cultura',esc(t.cultura||'')],['Talhão',v('fields','talhoes-',t.talhao)],['Máquina',v('machines','maquinas-',t.maquina)],['Lote',v('livestock_lots','pecuaria-',t.lote)],['Propriedade',esc(t.propriedade?Cad.nome('properties',t.propriedade):'')],
  ['Quantidade',t.qtd>0?N(t.qtd,3)+' '+esc(t.un||'')+(t.valor?`<small>${R(t.valor/t.qtd)} por ${esc(t.un||'unidade')}</small>`:''):''],['Observação',esc(t.obs||'')],['Ligado a',pai?lk('lancamento-'+pai.id,pai.desc):''],['Frase original',t.textoOriginal?`“${esc(t.textoOriginal)}”`:''],['Origem',(ORIGEM[t.origem]||'Não informada')+(t.criadoEm?`<small>Registrado em ${D(isoD(new Date(t.criadoEm)))}</small>`:'')]].filter(x=>x[1]);
 el.innerHTML=UI.cab(esc(t.desc||'Lançamento'),`${TIPO[t.tipo]||''}, ${D(t.data)}`,'<button class="go" data-a="ed">'+ico('editar')+'Editar</button><button data-a="dup">Duplicar</button><button class="perigo" data-a="ap">'+ico('lixo')+'Apagar</button>')+
 `<section class="topo"><b class="grande ${rc&&!tr?'pos':''}">${rc&&!tr?'+ ':''}${R(t.valor)}</b>${tr?'':UI.status(Fin.status(t))}${!tr&&ab?`<p class="mut">${pg?(rc?'Já recebido ':'Já pago ')+R(pg)+'. ':''}Falta ${rc?'receber':'pagar'} ${R(ab)}.</p>`:''}</section>
 <div class="duo"><section><h2>Dados</h2><dl class="cx">${dados.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
 <section><h2>Onde este valor aparece</h2><div class="cx"><p class="mut">É um registro só, contado uma vez em cada total.${tr?' Transferência não conta como gasto nem receita.':['entrada','saida'].includes(t.tipo)?' Não conta como gasto nem receita.':''}</p>${onde(t).map(([r,n,h,x,o])=>`<a class="ln" href="#${esc(h)}"><span><small>${r}</small>${esc(n)}${o?`<small>${o}</small>`:''}</span>${x!==undefined?`<b>${R(x)}</b>`:''}</a>`).join('')}</div></section></div>
 ${t.rateio?.length?`<section><h2>Divisão</h2>${UI.tabela([{t:'Categoria',p:1,c:p=>catLk(p.cat)},{t:'Vínculos',c:p=>esc(Cad.vinculos(p).join(', '))},{t:'Parte',n:1,c:p=>N(p.valor/t.valor*100,1)+'%'},{t:'Valor',n:1,c:p=>R(p.valor)}],Fin.partes(t),{id:'div'})}</section>`:''}
 <section><h2>${tr?'Movimento':rc?'Parcelas e recebimentos':'Parcelas e pagamentos'}</h2><div class="cx">${parcelas(t)||'<p class="mut">Sem parcelas. Edite o lançamento para informar.</p>'}</div>${lig.length?`<p>Juros e outros ligados: ${lig.map(x=>lk('lancamento-'+x.id,x.desc+' ('+R(x.valor)+')')).join(', ')}</p>`:''}</section>
 ${movs.length?`<section><h2>Estoque</h2>${UI.tabela([{t:'Item',p:1,c:m=>lk('estoque-'+m.item,Cad.nome('inventory_items',m.item)||'Item removido')},{t:'Movimento',c:m=>({entrada:'Entrada',saida:'Saída',ajuste:'Ajuste',perda:'Perda',devolucao:'Devolução'})[m.tipo]},{t:'Data',c:m=>D(m.data)},{t:'Quantidade',n:1,c:m=>N(m.qtd,3)+' '+esc(DB.pega('inventory_items',m.item)?.un||'')},{t:'Custo por unidade',n:1,c:m=>m.custoUn?R(m.custoUn):''}],movs,{id:'mov'})}</section>`:''}
 <section><h2>Documentos</h2>${docs.length?`<div class="cx">${docs.map(d=>`<div class="ln"><span>${lk('documentos-'+d.id,d.nome||'Documento')}<small>${D(d.data)}</small></span><button class="lk" data-des="${esc(d.id)}">Desligar</button></div>`).join('')}</div>`:'<p class="mut">Nenhum documento ligado.</p>'}<button data-a="doc">${ico('doc')}Ligar documento</button></section>
 <section><h2>Histórico de alterações</h2><div data-hist><button data-a="hist">Ver histórico</button></div></section>`;
 const A={ed:()=>Lanc.editar(t.id),dup:()=>Lanc.duplicar(t.id),ap:()=>apaga(t),doc:()=>ligaDoc(t),hist:()=>abreHist(t,el)};$$('[data-a]',el).forEach(b=>b.onclick=A[b.dataset.a]);
 $$('[data-pagar]',el).forEach(b=>b.onclick=()=>Lanc.pagar(t.id,b.dataset.pagar));$$('[data-des]',el).forEach(b=>b.onclick=()=>desligaDoc(t,b.dataset.des));
 $$('[data-est]',el).forEach(b=>b.onclick=async()=>{const g=t.parcelas.flatMap(p=>p.pags||[]).find(x=>x.id===b.dataset.est),n=rc?'recebimento':'pagamento';if(!g||!await UI.confirma('Desfazer este '+n+'?',`${R(g.valor)} em ${D(g.data)}. O lançamento continua e esse valor volta a ficar em aberto.${g.fit?' Este '+n+' veio do extrato do banco.':''}`,'Desfazer'))return;if(await Fin.estornarPag(t.id,g.id))UI.aviso((rc?'Recebimento':'Pagamento')+' desfeito.')});
 if(hist.id===t.id&&hist.l)abreHist(t,el)}});
}
