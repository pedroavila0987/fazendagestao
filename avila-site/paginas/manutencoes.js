// Manutenções: agenda e histórico. O custo é sempre um lançamento do Financeiro; aqui fica só a ligação (tx).
{
const TIPO={preventiva:'Preventiva',corretiva:'Corretiva'};
let aba='agenda',maq='',tipo='';

// Gastos que podem ser ligados: despesas ainda não ligadas a outro registro de máquina.
const livres=menos=>{const us=new Set(DB.lista('maintenance_records').filter(r=>r.id!==menos).map(r=>r.tx).filter(Boolean));return Fin.todos().filter(t=>t.tipo==='despesa'&&!us.has(t.id)&&Fin.partes(t).some(p=>p.dep==='maquinas'))};
Frota.livres=livres;

const resumoItens=r=>(r.itens||[]).map(i=>{const it=DB.pega('inventory_items',i.item);return(it?.nome||i.nome||'Item removido')+(i.qtd?' ('+N(i.qtd)+(it?.un?' '+it.un:'')+')':'')}).join(', ');

Frota.tabManut=(l,semMaq)=>UI.tabela([{t:'Manutenção',p:1,c:r=>`${esc(r.descricao||'Manutenção')}<small>${esc([semMaq?'':Frota.nome(r.maquina),resumoItens(r)].filter(Boolean).join('. '))}</small>`},{t:'Data',c:r=>D(r.data)},{t:'Tipo',c:r=>esc(TIPO[r.tipo]||r.tipo)},{t:'Leitura',c:r=>r.horimetro?N(r.horimetro,1)+' '+Frota.un(Cad.maquina(r.maquina)):''},{t:'Situação',c:r=>r.situacao==='agendada'?UI.etq('Agendada','ouro'):UI.etq('Feita','bom')},{t:'Gasto',n:1,c:r=>{const t=r.tx&&Fin.pega(r.tx);return t?`<b>${R(Frota.valorTx(t,r.maquina))}</b>`:'<span class="mut">Sem gasto ligado</span>'}}],
 [...l].sort((a,b)=>(b.data||'9999').localeCompare(a.data||'9999')),{ir:r=>'manutencoes-'+r.id,id:'manut',vazio:'Nenhuma manutenção registrada ainda.'});

Frota.ligaGasto=async(r,t)=>{if(!t)return false;if(!t.maquina&&r.maquina&&!t.rateio?.length&&!await Frota.vincula(t,r.maquina))return false;const ok=await DB.salva('maintenance_records',{id:r.id,tx:t.id});if(ok)UI.aviso('Gasto ligado. Nenhum gasto novo foi criado.');return!!ok};
Frota.escolheGasto=r=>Frota.escolheTx({titulo:'Ligar a um gasto já lançado',sub:'O gasto não é lançado de novo. Se ele estiver sem máquina, passa a contar para '+esc(Frota.nome(r.maquina))+'.',linhas:livres(r.id),vazio:'Nenhum gasto de Máquinas disponível para ligar.',fn:t=>Frota.ligaGasto(r,t)});
Frota.lancaCusto=r=>Lanc.form({tipo:'despesa',desc:(r.descricao||'Manutenção')+', '+Frota.nome(r.maquina),dep:'maquinas',cat:r.tipo==='corretiva'?'maquinas-mecanico-e-oficina':'maquinas-revisao',maquina:r.maquina,safra:Frota.safra(),data:r.data||hoje()},{aoSalvar:t=>DB.salva('maintenance_records',{id:r.id,tx:t?.id||t})});

// Acerta as baixas de estoque com os itens da manutenção. Pode rodar de novo sem duplicar.
async function baixas(r,itens){const velhos=Frota.movDe(r.id),quer=r.situacao==='feita'?itens.filter(i=>i.item&&i.qtd>0):[],fica=new Set;
 for(let n=0;n<quer.length;n++){const i=quer[n],id=r.id+'-i'+n,v=velhos.find(m=>m.id===id);fica.add(id);if(!await Est.mover({id,item:i.item,tipo:'saida',qtd:i.qtd,data:r.data,maquina:r.maquina,safra:v?.safra??Frota.safra(),op:r.id,obs:'Manutenção: '+r.descricao,custoUn:v?.item===i.item?v.custoUn:undefined}))return false}
 for(const m of velhos)if(!fica.has(m.id)&&!await DB.apaga('inventory_movements',m.id,{motivo:'Item tirado da manutenção'}))return false;return true}

// r: registro existente ou campos iniciais. op.feita: concluir uma agendada. op.resolve: revisão prevista que esta manutenção cumpre.
Frota.formManut=(r={},op={})=>{
 if(!DB.lista('machines').length)return UI.dialogo('<h2>Cadastre a máquina primeiro</h2><p>A manutenção precisa de uma máquina. Basta o nome e o tipo.</p><div class="ac fim"><button data-c>Fechar</button><button class="go" data-n>Cadastrar máquina</button></div>',d=>$('[data-n]',d).onclick=()=>Frota.formMaquina());
 const antes=r.id?DB.pega('maintenance_records',r.id):null,idNovo=novoId(),sit=op.feita?'feita':r.situacao||'feita',ligado=r.tx&&Fin.pega(r.tx);let itens=(r.itens||[]).map(i=>({...i}));
 const est=DB.lista('inventory_items').filter(i=>!i.arquivado||itens.some(x=>x.item===i.id)).sort((a,b)=>a.nome.localeCompare(b.nome));
 UI.form({titulo:op.feita?'Concluir manutenção':antes?'Editar manutenção':'Registrar manutenção',campos:[
  {id:'maquina',rot:'Máquina',tipo:'maquina',val:r.maquina,vazio:'Escolha',obrig:1},{id:'situacao',rot:'Situação',tipo:'select',ops:[['feita','Já foi feita'],['agendada','Agendar para depois']],val:sit},
  {id:'descricao',rot:'O que foi feito ou será feito',val:r.descricao,obrig:1,largo:1,ph:'Exemplo: troca de óleo e filtros'},{id:'tipo',rot:'Tipo',tipo:'select',ops:[['preventiva','Preventiva (revisão)'],['corretiva','Corretiva (conserto)']],val:r.tipo||'preventiva'},
  {id:'data',rot:'Data',tipo:'data',val:op.feita?hoje():r.data??hoje()},{id:'horimetro',rot:'Horímetro ou km no dia',tipo:'numero',val:r.horimetro,dica:'Opcional'},
  {id:'resolve',rot:'Esta manutenção cumpre alguma revisão prevista?',tipo:'select',ops:[],largo:1},
  {id:'proximaData',rot:'Próxima: data',tipo:'data',val:op.feita||r.situacao==='agendada'?'':r.proximaData},{id:'proximoHorimetro',rot:'Próxima: horímetro ou km',tipo:'numero',val:op.feita?null:r.proximoHorimetro},
  {html:'<div class="w" data-itens></div>'},
  ...(ligado?[]:[{id:'custo',rot:'Gasto',tipo:'select',largo:1,ops:[['depois','Sem gasto ligado por enquanto'],['novo','Lançar o gasto em seguida'],['existente','Ligar a um gasto que já lancei']],val:'depois',dica:'Se o gasto já está no Financeiro, ligue a ele para não contar duas vezes.'}]),
  {id:'obs',rot:'Observações',tipo:'area',val:r.obs,largo:1}],
  extra:ligado?`<p class="mut">Gasto ligado: ${esc(ligado.desc)}, ${R(ligado.valor)}.</p>`:'',
  aoAbrir:f=>{const e=f.elements,lab=k=>e[k]?.closest('label'),cx=$('[data-itens]',f);
   const previstas=()=>{const l=antes?[]:Frota.previstas(e.maquina.value||' ');e.resolve.innerHTML=UI.ops(l.map(p=>[p.r.id,(p.r.descricao||'Manutenção')+': '+p.txt]),op.resolve,'Não');return l.length};
   const troca=()=>{const ag=e.situacao.value==='agendada',n=previstas();for(const k of['horimetro','proximaData','custo'])if(lab(k))lab(k).hidden=ag;lab('resolve').hidden=ag||!n;lab('data').firstChild.nodeValue=ag?'Data prevista':'Data';lab('proximoHorimetro').firstChild.nodeValue=ag?'Ou quando chegar em (horas ou km)':'Próxima: horímetro ou km'};
   const pinta=()=>{cx.innerHTML=`<b>Filtros, óleos e peças usados</b> <small>Opcional. Item do estoque recebe baixa quando a manutenção é feita.</small>${itens.map((i,n)=>`<div class="frota-it"><select data-i="${n}" aria-label="Item">${UI.ops(est.map(x=>[x.id,`${x.nome} (saldo ${N(Est.posicao(x.id).saldo)} ${x.un||''})`]),i.item,'Fora do estoque')}</select>${i.item?'':`<input data-nm="${n}" value="${esc(i.nome)}" placeholder="Nome do item" aria-label="Nome do item">`}<input data-q="${n}" inputmode="decimal" value="${i.qtd?esc(String(i.qtd).replace('.',',')):''}" placeholder="Qtd" aria-label="Quantidade"><button type="button" data-t="${n}">Tirar</button></div>`).join('')}<p><button type="button" data-mais-it>Adicionar item</button></p>`;
    $('[data-mais-it]',cx).onclick=()=>{itens.push({item:'',nome:'',qtd:0});pinta()};
    $$('[data-i]',cx).forEach(s=>s.onchange=()=>{const i=itens[+s.dataset.i];i.item=s.value;i.nome=DB.pega('inventory_items',s.value)?.nome||'';pinta()});
    $$('[data-nm]',cx).forEach(s=>s.oninput=()=>itens[+s.dataset.nm].nome=s.value.trim());$$('[data-q]',cx).forEach(s=>s.oninput=()=>itens[+s.dataset.q].qtd=nume(s.value)||0);
    $$('[data-t]',cx).forEach(b=>b.onclick=()=>{itens.splice(+b.dataset.t,1);pinta()})};
   e.situacao.onchange=troca;e.maquina.onchange=troca;troca();pinta()},
  salvar:async(v,f)=>{const ag=v.situacao==='agendada',its=itens.filter(i=>i.item||i.nome);
   if(ag&&!v.data&&!v.proximoHorimetro)return Frota.erro(f,'Informe a data prevista ou a leitura prevista.');
   if(!ag&&!v.data)return Frota.erro(f,'Informe a data em que foi feita.');if(!ag&&v.data>hoje())return Frota.erro(f,'A data ainda não chegou. Escolha "Agendar para depois".');
   if(its.some(i=>i.item&&!(i.qtd>0)))return Frota.erro(f,'Informe a quantidade dos itens do estoque.');
   if(!ag&&!await Frota.confereH(v.maquina,v.horimetro,v.data,antes?.id))return false;
   const {resolve,custo,...c}=v,prev=!ag&&resolve?DB.pega('maintenance_records',resolve):null,id=antes?.id||(prev?.situacao==='agendada'?prev.id:idNovo);
   if(!ag)for(const it of new Set(its.map(i=>i.item).filter(Boolean))){const q=soma(its.filter(i=>i.item===it),i=>i.qtd),s=Est.posicao(it).saldo+soma(Frota.movDe(id).filter(m=>m.item===it),m=>m.qtd),x=DB.pega('inventory_items',it);if(q>s&&!await UI.confirma('Estoque menor que o usado',`${x.nome}: há ${N(s)} ${x.un||''} no sistema e você informou ${N(q)}. O saldo vai ficar negativo até acertar o estoque.`,'Salvar mesmo assim',false))return false}
   if(ag){c.proximaData=c.data;c.horimetro=null}
   const reg=await DB.salva('maintenance_records',{...c,id,itens:its});if(!reg)return false;
   if(!await baixas(reg,its))return Frota.erro(f,'A manutenção foi salva, mas a baixa do estoque não. Toque em Salvar de novo para completar.');
   // a revisão prevista foi cumprida: deixa de aparecer na agenda
   if(prev&&prev.id!==id&&!await DB.salva('maintenance_records',{id:prev.id,proximaAntes:{data:prev.proximaData||'',h:prev.proximoHorimetro||null},proximaData:'',proximoHorimetro:null,proximaFeita:id}))return Frota.erro(f,'A manutenção foi salva, mas a revisão prevista continua na agenda. Toque em Salvar de novo.');
   UI.aviso(ag?'Manutenção agendada.':'Manutenção registrada.');
   if(!ag&&custo==='novo'){Frota.lancaCusto(reg);return false}if(!ag&&custo==='existente'){Frota.escolheGasto(reg);return false}}})};

Frota.concluir=p=>p.r.situacao==='agendada'?Frota.formManut(p.r,{feita:true}):Frota.formManut({maquina:p.r.maquina,tipo:p.r.tipo,descricao:p.r.descricao},{resolve:p.r.id});

function ficha(el,id){const r=DB.pega('maintenance_records',id);if(!r||r.tipo==='abastecimento'){el.innerHTML=UI.vazio('Esta manutenção não foi encontrada.','<a class="bt" href="#manutencoes">Ver manutenções</a>');return}
 const t=r.tx&&Fin.pega(r.tx),m=Cad.maquina(r.maquina),p=Frota.previstas(r.maquina).find(x=>x.r.id===id),ag=r.situacao==='agendada',u=Frota.un(m);
 el.innerHTML=Frota.volta('manutencoes','Manutenções')+UI.cab(esc(r.descricao||'Manutenção'),`${ag?UI.etq('Agendada','ouro'):UI.etq('Feita','bom')} ${m?`<a href="#maquinas-${esc(m.id)}">${esc(m.nome)}</a>`:esc(Frota.nome(r.maquina))}, ${esc((TIPO[r.tipo]||'').toLowerCase())}`,`${p?`<button class="go" data-feita>${ag?'Marcar como feita':'Registrar a próxima'}</button>`:''}<button data-ed>Editar</button><button class="perigo" data-x>Apagar</button>`)
 +`<div class="duo"><section><h2>Dados</h2>${[[ag?'Data prevista':'Data',D(r.data)],[Frota.rotH(m),r.horimetro?N(r.horimetro,1)+' '+u:''],[ag?'Previsão':'Próxima',p?p.txt:''],['Observações',r.obs]].filter(x=>x[1]).map(([a,b])=>`<div class="ln"><span class="mut">${a}</span><span>${esc(b)}</span></div>`).join('')}</section>
 <section><h2>Gasto</h2>${t?`<div class="ln"><span><a href="#lancamento-${esc(t.id)}">${esc(t.desc)}</a><br><small>${D(t.data)}, ${esc(Cad.cat(t.cat).nome)}</small></span><b>${R(Frota.valorTx(t,r.maquina))}</b></div><p class="ac">${UI.status(Fin.status(t))}<button class="lk" data-solta>Desligar este gasto</button></p>`:ag?UI.vazio('O gasto entra quando a manutenção for feita.'):UI.vazio('Sem gasto ligado. Se já lançou, ligue ao lançamento para não contar duas vezes.','<button data-novo>Lançar gasto</button><button data-liga>Ligar a um já lançado</button>')}</section></div>`
 +`<section><h2>Filtros, óleos e peças</h2>${UI.tabela([{t:'Item',p:1,c:i=>{const it=DB.pega('inventory_items',i.item);return it?`<a href="#estoque-${esc(it.id)}">${esc(it.nome)}</a>`:esc(i.nome||'Item removido')}},{t:'Quantidade',c:i=>i.qtd?N(i.qtd)+' '+esc(DB.pega('inventory_items',i.item)?.un||''):''},{t:'Estoque',c:i=>!i.item?'Fora do estoque':ag?'Baixa quando for feita':'Baixa dada'}],r.itens||[],{id:'its',vazio:'Nenhum item informado.'})}</section>`;
 const on=(s,fn)=>{const b=$(s,el);if(b)b.onclick=fn};
 on('[data-feita]',()=>Frota.concluir(p));on('[data-ed]',()=>Frota.formManut(r));on('[data-x]',()=>Frota.apagaReg(r,()=>App.ir('manutencoes')));on('[data-novo]',()=>Frota.lancaCusto(r));on('[data-liga]',()=>Frota.escolheGasto(r));on('[data-solta]',()=>DB.salva('maintenance_records',{id,tx:''}))}

function lista(el){
 const todos=DB.lista('maintenance_records').filter(r=>r.tipo!=='abastecimento'),prev=Frota.previstas(),ok=r=>(!maq||r.maquina===maq)&&(!tipo||r.tipo===tipo),n=e=>prev.filter(p=>p.estado===e).length,ano=maisDias(maisMeses(hoje(),-12),1);
 const gasto=soma(Fin.filtra({tipo:'despesa',dep:'maquinas',de:ano,ate:hoje()}).filter(p=>!['Combustível','Outros gastos'].includes(Frota.grupoCusto(p.cat))),p=>p.valor),pv=prev.filter(p=>ok(p.r)),hist=todos.filter(r=>r.situacao!=='agendada'&&ok(r));
 const agenda=UI.tabela([{t:'Manutenção',p:1,c:p=>`${esc(p.r.descricao||'Manutenção')}<small>${esc(Frota.nome(p.r.maquina))}, ${esc((TIPO[p.r.tipo]||'').toLowerCase())}</small>`},{t:'Quando',c:p=>esc(p.txt)},{t:'Prazo',c:Frota.etqPrev},{t:'Ação',c:p=>`<button data-ok="${esc(p.r.id)}">Já foi feita</button>`}],pv,{ir:p=>'manutencoes-'+p.r.id,id:'agenda',vazio:maq||tipo?'Nada previsto com este filtro.':'Nenhuma manutenção prevista. Agende uma ou informe a próxima ao registrar uma feita.'});
 el.innerHTML=UI.cab('Manutenções','Revisões previstas e o que já foi feito em cada máquina.','<button class="go" data-n>Registrar manutenção</button><button data-ag>Agendar</button>')
 +UI.kpis([{rot:'Vencidas',val:n('vencida'),tom:n('vencida')?'ruim':''},{rot:'Próximas',val:n('proxima'),tom:n('proxima')?'ouro':'',sub:`Até ${Frota.AVISO.dias} dias, ${Frota.AVISO.h} h ou ${N(Frota.AVISO.km)} km`},{rot:'Feitas em 12 meses',val:todos.filter(r=>r.situacao!=='agendada'&&r.data>=ano).length},{rot:'Gasto em 12 meses',val:Rk(gasto),sub:'Oficina, peças, filtros, óleos e pneus'}])
 +Frota.abas([['agenda','Agenda'],['hist','Histórico']],aba)
 +`<div class="ac filtro"><select data-fm aria-label="Máquina">${UI.opsDe('machines',maq,'Todas as máquinas')}</select><select data-ft aria-label="Tipo">${UI.ops(Object.entries(TIPO),tipo,'Preventivas e corretivas')}</select></div>`
 +`<section>${aba==='agenda'?agenda:Frota.tabManut(hist)}</section>`;
 $$('[data-aba]',el).forEach(b=>b.onclick=()=>{aba=b.dataset.aba;App.pinta()});$('[data-fm]',el).onchange=e=>{maq=e.target.value;App.pinta()};$('[data-ft]',el).onchange=e=>{tipo=e.target.value;App.pinta()};
 $('[data-n]',el).onclick=()=>Frota.formManut({maquina:maq});$('[data-ag]',el).onclick=()=>Frota.formManut({maquina:maq,situacao:'agendada',data:''});
 $$('[data-ok]',el).forEach(b=>b.onclick=()=>Frota.concluir(prev.find(p=>p.r.id===b.dataset.ok)))}

Pag.reg('manutencoes',{titulo:'Manutenções',menu:'maquinas',render(el,arg){arg?ficha(el,arg):lista(el)}});
}
