{
const OPN={analise:'Análise de solo',preparo:'Preparo do solo',calcario:'Calcário e corretivos',tratamento:'Tratamento de sementes',inoculante:'Inoculante',adubacao:'Adubação',dessecacao:'Dessecação',plantio:'Plantio',pulverizacao:'Pulverização',manejo:'Manejo',colheita:'Colheita',frete:'Frete',outra:'Outra operação'};
const TIPOS={operacao:'Operações',aplicacao:'Aplicações',observacao:'Observações',colheita:'Colheitas',gasto:'Gastos',receita:'Receitas',estoque:'Usos do estoque',documento:'Documentos',tarefa:'Tarefas',chuva:'Chuvas',cadastro:'Alterações do cadastro'};
const UM={operacao:'Operação',aplicacao:'Aplicação',observacao:'Observação',colheita:'Colheita',gasto:'Gasto',receita:'Receita',estoque:'Uso do estoque',documento:'Documento',tarefa:'Tarefa',chuva:'Chuva',cadastro:'Cadastro'};
const junta=a=>a.filter(Boolean).join(', ');
const prod=p=>junta([p.nome||Cad.nome('inventory_items',p.item)||'Produto',p.dose?(typeof p.dose==='number'?N(p.dose)+(p.un?' '+p.un+'/ha':''):p.dose):'',p.qtd?'total '+N(p.qtd)+(p.un?' '+p.un:''):'']);

// Tudo o que há do talhão, em todas as safras. Textos crus (sem esc). o={chuva:true}
function eventos(f,o={}){
 const id=f.id,l=[],add=(data,tipo,safra,titulo,det,href,x={})=>l.push({data:data||'',tipo,safra:safra||'',titulo,det:det||'',href,valor:null,...x});
 const ops=Tal.ops(id);
 for(const q of ops){const pl=q.situacao==='planejada',t=q.tipo==='colheita'?'colheita':['pulverizacao','dessecacao'].includes(q.tipo)?'aplicacao':'operacao';
  add(q.data,t,q.safra,(OPN[q.tipo]||q.tipo||'Operação')+(pl?' (planejada)':''),junta([q.descricao,...(q.produtos||[]).map(prod),q.sacas?N(q.sacas)+' sacas':'',q.area?N(q.area)+' ha':'',Cad.nome('machines',q.maquina),q.responsavel,q.clima,q.obs]),'operacoes-'+q.id,{planejada:pl})}
 for(const n of DB.lista('field_notes').filter(n=>n.talhao===id))add(n.data,'observacao',n.safra,n.fase||'Observação de campo',junta([n.condicao,n.problemas,n.providencias,n.comentario,n.obs,n.fotos?.length?n.fotos.length+(n.fotos.length>1?' fotos':' foto'):'']),'talhoes-'+id+'-desenvolvimento');
 const partes=Fin.filtra({talhao:id}).filter(p=>p.tipo==='despesa'||p.tipo==='receita');
 for(const p of partes)add(p.data,p.tipo==='receita'?'receita':'gasto',p.safra,p.tx.desc,junta([Cad.cat(p.cat).nome,p.tx.pessoa,p.valor!==p.tx.valor?'parte de '+R(p.tx.valor):'']),'lancamento-'+p.tx.id,{valor:p.valor});
 for(const m of DB.lista('inventory_movements').filter(m=>m.talhao===id&&m.tipo!=='entrada')){const i=DB.pega('inventory_items',m.item);
  add(m.data,'estoque',m.safra,({saida:'Uso de ',devolucao:'Devolução de ',perda:'Perda de ',ajuste:'Ajuste de '}[m.tipo]||'')+(i?.nome||'item do estoque'),junta([N(m.qtd)+' '+(i?.un||''),m.obs]),'estoque-'+m.item)}
 const txs=new Set([...partes.map(p=>p.tx.id),...ops.map(q=>q.tx).filter(Boolean)]),dl=new Set([...[...txs].flatMap(t=>Fin.pega(t)?.docs||[]),...ops.flatMap(q=>q.docs||[])]);
 for(const d of DB.lista('documents').filter(d=>d.talhao===id||(d.tx&&txs.has(d.tx))||dl.has(d.id))){
  const s=ops.find(q=>q.docs?.includes(d.id))?.safra||partes.find(p=>p.tx.id===d.tx||p.tx.docs?.includes(d.id))?.safra;
  add(d.data||(d.criadoEm||'').slice(0,10),'documento',s,d.nome||'Documento',d.obs,'documentos-'+d.id)}
 for(const t of DB.lista('tasks').filter(t=>t.talhao===id))add(t.data,'tarefa',t.safra,t.titulo||'Tarefa',junta([t.feita?'feita':'em aberto',t.obs]),'agenda',{planejada:!t.feita});
 if(o.chuva){const c=Tal.chuvas(f);for(const r of c.l)add(r.data,'chuva','',N(r.mm,1)+' mm de chuva',junta(['medida '+c.onde,r.obs]),'chuvas')}
 return l.sort((a,b)=>b.data.localeCompare(a.data))}
Object.assign(Tal,{eventos,OPN,TIPOEV:UM});

const CAMPOS={nome:'Nome',area:'Área',propriedade:'Propriedade',solo:'Solo',obs:'Observações',safras:'Dados da safra',desenho:'Desenho no mapa',arquivado:'Arquivado',analise:'Análise de solo'};
const SUB={cultura:'cultura',variedade:'variedade',plantio:'plantio',emergencia:'emergência',populacao:'população',espacamento:'espaçamento',meta:'meta',situacao:'situação',areaColhida:'área colhida',obs:'observações'};
const le=v=>{try{return JSON.parse(v)}catch{return undefined}};
function mudanca([k,[a,b]]){
 const n=CAMPOS[k]||k;
 if(k==='safras'){const x=le(a)||{},y=le(b);if(!y)return n;const m=[];for(const s of Object.keys({...x,...y}))for(const c of Object.keys({...x[s],...y[s]}))if(JSON.stringify(x[s]?.[c]??'')!==JSON.stringify(y[s]?.[c]??''))m.push((SUB[c]||c)+' ('+(Cad.safra(s)?.nome||s)+')');return m.length?n+': '+m.join(', '):n}
 if(k==='desenho')return n+' alterado';
 const v=j=>{const x=le(j);return x===undefined||x===null||x===''?'vazio':k==='propriedade'?Cad.nome('properties',x)||'removida':k==='arquivado'?(x?'sim':'não'):typeof x==='number'?N(x):String(x)};
 return n+': de '+v(a)+' para '+v(b)}

const F={id:'',tipo:'',ano:'',safra:'*',q:'',chuva:false,lim:60,aud:null};
async function carregaAud(id){
 const ver=DB.ver,l=(await DB.auditoria()).filter(e=>e.col==='fields'&&e.reg===id);
 if(F.id!==id)return;F.aud={ver,l};App.pinta()}

Tal.aba({id:'historico',n:'Histórico',ordem:90,render(box,c){
 const f=c.f,id=f.id;if(F.id!==id)Object.assign(F,{id,tipo:'',ano:'',safra:'*',q:'',lim:60,aud:null});
 const todos=eventos(f,{chuva:F.chuva});
 if(F.aud){for(const e of F.aud.l)todos.push({data:isoD(new Date(e.em)),tipo:'cadastro',safra:'',titulo:e.acao==='criou'?'Talhão cadastrado':'Cadastro alterado',det:[Object.entries(e.dif||{}).map(mudanca).join('; '),e.motivo].filter(Boolean).join('. '),href:'',valor:null});
  todos.sort((a,b)=>b.data.localeCompare(a.data));if(F.aud.ver!==DB.ver){F.aud.ver=DB.ver;carregaAud(id)}}
 const anos=[...new Set(todos.map(e=>e.data.slice(0,4)).filter(Boolean))],safras=Cad.safras().map(s=>[s.id,s.nome]),sn=s=>s?Cad.safra(s)?.nome||'Safra removida':'';
 if(F.ano&&!anos.includes(F.ano))F.ano='';if(F.tipo&&!todos.some(e=>e.tipo===F.tipo))F.tipo='';
 const tipos=Object.entries(TIPOS).filter(([k])=>todos.some(e=>e.tipo===k));
 box.innerHTML=`<div class="filtros"><label class="w">Buscar<input type="search" data-q value="${esc(F.q)}" placeholder="Produto, operação, fornecedor"></label><label>Tipo<select data-f="tipo">${UI.ops(tipos,F.tipo,'Todos')}</select></label><label>Safra<select data-f="safra">${UI.ops([['*','Todas'],...safras,['','Sem safra']],F.safra)}</select></label><label>Ano<select data-f="ano">${UI.ops(anos.map(a=>[a,a]),F.ano,'Todos')}</select></label></div>
 <label class="ck"><input type="checkbox" data-chuva ${F.chuva?'checked':''}><span>Mostrar chuvas</span></label>
 <div class="ac"><button data-csv>${ico('baixar')}Exportar CSV</button>${F.aud?'':'<button data-aud>Ver alterações do cadastro</button>'}</div><div data-lista></div>`;
 let vistos=[];
 const lista=()=>{const q=slugId(F.q);vistos=todos.filter(e=>(!F.tipo||e.tipo===F.tipo)&&(F.safra==='*'||e.safra===F.safra)&&(!F.ano||e.data.startsWith(F.ano))&&(!q||slugId([e.titulo,e.det,UM[e.tipo],D(e.data),sn(e.safra),e.valor!==null?R(e.valor):''].join(' ')).includes(q)));
  const alvo=$('[data-lista]',box);
  alvo.innerHTML=!todos.length?UI.vazio('Nada registrado neste talhão ainda. Use Registrar atividade ou Lançar gasto, no alto da ficha.'):!vistos.length?UI.vazio('Nada encontrado com esses filtros.'):
   `<p class="mut">${vistos.length} ${vistos.length>1?'itens':'item'}</p><ol class="linha">${vistos.slice(0,F.lim).map(e=>`<li><time>${D(e.data)||'Sem data'}</time><div><small>${esc([UM[e.tipo],sn(e.safra)].filter(Boolean).join(', '))}</small>${e.href?`<a href="#${esc(e.href)}">${esc(e.titulo)}</a>`:`<b>${esc(e.titulo)}</b>`}${e.det?`<p>${esc(e.det)}</p>`:''}</div>${e.valor!==null?`<b class="v">${R(e.valor)}</b>`:''}</li>`).join('')}</ol>${vistos.length>F.lim?'<button data-mais-h>Mostrar mais</button>':''}`;
  const m=$('[data-mais-h]',alvo);if(m)m.onclick=()=>{F.lim+=60;lista()}};
 lista();
 $('[data-q]',box).oninput=e=>{F.q=e.target.value;F.lim=60;lista()};
 $$('[data-f]',box).forEach(s=>s.onchange=()=>{F[s.dataset.f]=s.value;F.lim=60;lista()});
 $('[data-chuva]',box).onchange=e=>{F.chuva=e.target.checked;App.pinta()};
 const a=$('[data-aud]',box);if(a)a.onclick=()=>{a.disabled=true;a.textContent='Carregando…';carregaAud(id)};
 $('[data-csv]',box).onclick=()=>{if(!vistos.length){UI.aviso('Não há nada para exportar com esses filtros.');return}
  UI.csv('historico-'+(slugId(Tal.titulo(f))||'talhao')+'.csv',[['Data','Tipo','Safra','Descrição','Detalhes','Valor (R$)'],...vistos.map(e=>[D(e.data),UM[e.tipo],sn(e.safra),e.titulo,e.det,e.valor===null?'':e.valor/100])])}}});
}
