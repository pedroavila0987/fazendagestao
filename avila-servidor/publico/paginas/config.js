// CONFIGURAÇÕES: #config (índice) e #config-<assunto>.
{
const volta=`<a class="bt" href="#config">${ico('volta')}Configurações</a>`;
const ln=(rot,val,sub='')=>`<div class="ln"><span>${rot}${sub?`<small>${sub}</small>`:''}</span><b>${val}</b></div>`;
const nada='<span class="mut">Não informado</span>';
const plural=(n,a,b)=>N(n,0)+' '+(n===1?a:b);
const erro=t=>{UI.aviso(t,'erro');return false};

/* ---------- índice ---------- */
function indice(el){const c=DB.conf(),card=(h,ic,n,s)=>`<a class="card" href="#${h}">${ico(ic)}<b>${n}</b><small>${s}</small></a>`;
 el.innerHTML=UI.cab('Configurações','Escolha um assunto.')
 +`<div class="cards">${card('config-preferencias','config','Preferências','Nome da fazenda, safra ativa e safra automática')}${card('config-estoque','estoque','Custo do estoque',c.metodoEstoque==='consumo'?'Hoje: conta quando usa':'Hoje: conta quando compra')}${card('config-ia','ia','Uso da IA','O que a IA pode ler')}${card('config-propriedades','mapa','Propriedades',plural(DB.lista('properties').length,'cadastrada','cadastradas'))}${card('config-culturas','lavoura','Culturas',esc(['Soja',...DB.lista('crops').map(x=>x.nome).filter(n=>low(n)!=='soja')].join(', ')))}${card('config-categorias','relatorios','Categorias','Nomes, grupos e palavras-chave')}${card('config-unidades','doc','Unidades de medida','As que você usa')}</div>
 <section><h2>Cadastros que ficam em outras páginas</h2><div class="cards">${card('lavouras','lavoura','Safras',plural(DB.lista('harvests').length,'cadastrada','cadastradas'))}${card('talhoes','mapa','Talhões',plural(DB.lista('fields').length,'cadastrado','cadastrados'))}${card('maquinas','maquinas','Máquinas',plural(DB.lista('machines').length,'cadastrada','cadastradas'))}${card('bancos','financeiro','Contas e caixa',plural(DB.lista('accounts').length,'cadastrada','cadastradas'))}</div></section>
 <section><h2>Dados e segurança</h2><div class="cards">${card('regras','ia','Regras da IA','Ensine a categoria de cada expressão')}${card('backup','baixar','Backup e dados',c.ultimoBackup?'Último em '+D(c.ultimoBackup):'Nenhum backup feito ainda')}${card('auditoria','agenda','Histórico de alterações','Veja o que mudou e recupere o que apagou')}${card('ajuda','doc','Ajuda','Como usar o aplicativo')}</div></section>`}

/* ---------- preferências ---------- */
const DEPSAFRA=['lavoura','maquinas','pecuaria','administrativo'];
function preferencias(el){const c=DB.conf(),au=c.autoSafra||{},ativa=Cad.safraAtiva();
 el.innerHTML=UI.cab('Preferências','',volta+`<button class="go" data-ed>${ico('editar')}Alterar</button>`)
 +`<div class="cx">${ln('Nome do dono',c.proprietario?esc(c.proprietario):nada)}${ln('Nome da fazenda',c.fazenda?esc(c.fazenda):nada)}${ln('Safra ativa',esc(ativa?.nome||'')+(Cad.safra(c.safraAtiva)?'':' (automática)'),'Usada como sugestão nos lançamentos')}${ln('Sugerir a safra ativa sozinho em',esc(DEPSAFRA.filter(d=>au[d]).map(d=>DEPS[d].n).join(', ')||'Nenhum departamento'),'Na prévia você confere e pode trocar')}</div>`;
 $('[data-ed]',el).onclick=()=>UI.form({titulo:'Preferências',campos:[{id:'proprietario',rot:'Nome do dono',val:c.proprietario},{id:'fazenda',rot:'Nome da fazenda',val:c.fazenda},{id:'safraAtiva',rot:'Safra ativa',tipo:'safra',vazio:'Automática (a que estiver em andamento)',val:Cad.safra(c.safraAtiva)?c.safraAtiva:'',largo:1},{id:'t',html:'<p class="w mut">Quando a frase não diz a safra, sugerir a safra ativa nos gastos de:</p>'},...DEPSAFRA.map(d=>({id:'as-'+d,rot:DEPS[d].n,tipo:'check',val:au[d]}))],
  async salvar(v){if(!await DB.salvaConf({proprietario:v.proprietario,fazenda:v.fazenda,safraAtiva:v.safraAtiva,autoSafra:{...au,...Object.fromEntries(DEPSAFRA.map(d=>[d,v['as-'+d]]))}}))return false;UI.aviso('Preferências salvas.')}})}

/* ---------- método de custo do estoque ---------- */
// Custo da safra pelos dois métodos com a MESMA conta do Fin: troca a preferência só durante o cálculo, sem gravar.
const custoPor=(met,s)=>{const o=DB.conf;DB.conf=()=>({...o.call(DB),metodoEstoque:met});try{return Fin.custoSafra(s).total}finally{DB.conf=o}};
function estoque(el){const met=DB.conf().metodoEstoque==='consumo'?'consumo':'compra',s=Cad.safraAtiva(),M={compra:['Conta quando compra','O adubo comprado para a safra entra no custo dela no dia da compra, mesmo que ainda esteja no galpão. É o mais simples: não precisa anotar cada uso.'],consumo:['Conta quando usa','A compra de item do estoque só entra no custo quando você registra a saída para a safra, pelo custo médio. É mais exato, mas o que não for anotado como usado fica fora do custo.']};
 el.innerHTML=UI.cab('Custo do estoque','Escolha quando um produto guardado entra no custo da safra. O dinheiro que saiu do banco é o mesmo nos dois jeitos.',volta)
 +`<div class="duo">${Object.entries(M).map(([k,[n,t]])=>`<section class="cx"><h2>${n}</h2>${k===met?UI.etq('Em uso','bom'):''}<p>${t}</p>${s?`<p>Safra ${esc(s.nome)} por este jeito: <b>${R(custoPor(k,s.id))}</b></p>`:''}${k===met?'':`<button data-m="${k}">Usar este</button>`}</section>`).join('')}</div><p class="mut">Trocar não altera nenhum lançamento. Só muda a conta do custo das safras, inclusive das antigas, e dá para voltar quando quiser.</p>`;
 const b=$('[data-m]',el);b.onclick=async()=>{const k=b.dataset.m,ef=s?' O custo da safra '+s.nome+' passa de '+R(custoPor(met,s.id))+' para '+R(custoPor(k,s.id))+'.':'';
  if(await UI.confirma('Trocar para "'+M[k][0]+'"?','O custo de todas as safras será recalculado.'+ef+' Os lançamentos não mudam.','Trocar',false)&&await DB.salvaConf({metodoEstoque:k}))UI.aviso('Método trocado.')}}

/* ---------- IA ---------- */
const IAS={iaDocs:['Ler documentos e fotos','Lê nota, boleto ou comprovante e preenche os campos para você conferir.','O arquivo que você escolher será enviado para a IA do Claude quando você pedir a leitura.'],iaConversa:['Conversar com o assistente','Responde perguntas mais livres sobre a fazenda.','A sua pergunta e os dados da fazenda usados na resposta serão enviados para a IA do Claude.']};
function ia(el){const c=DB.conf();el.innerHTML=UI.cab('Uso da IA','Você decide o que pode ser enviado para a IA. Dá para desligar quando quiser.',volta)
 +`<div class="cx">${Object.entries(IAS).map(([k,[n,t]])=>`<div class="ln"><span><b>${n}</b><small>${t}</small>${UI.etq(c[k]?'Permitido':'Desligado',c[k]?'bom':'')}</span><button data-k="${k}">${c[k]?'Desligar':'Permitir'}</button></div>`).join('')}</div>
 <section class="cx"><h2>O que funciona sem IA</h2><p>Entender frases de lançamento e ler extratos usa só palavras-chave e as suas regras. Nada é enviado.</p><p>A IA nunca paga, transfere nem apaga nada. Tudo passa pela sua conferência.</p><div class="ac"><a class="bt" href="#regras">Regras</a><a class="bt" href="#config-categorias">Palavras-chave</a></div></section>`;
 $$('[data-k]',el).forEach(b=>b.onclick=async()=>{const k=b.dataset.k,on=!c[k];if(on&&!await UI.confirma('Permitir: '+IAS[k][0].toLowerCase()+'?',IAS[k][2],'Permitir',false))return;if(await DB.salvaConf({[k]:on}))UI.aviso(on?'Permitido.':'Desligado.')})}

/* ---------- propriedades ---------- */
function propriedades(el){el.innerHTML=UI.cab('Fazendas','O cadastro das fazendas tem uma área própria.',volta+'<a class="bt go" href="#fazenda">Abrir Fazendas</a>')}

/* ---------- culturas ---------- */
const SUGERE=['Trigo','Aveia','Feijão','Cevada','Canola','Girassol'];
function culturas(el){const l=DB.lista('crops').filter(c=>low(c.nome)!=='soja').sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR')),sg=SUGERE.filter(n=>!l.some(c=>low(c.nome)===low(n)));
 el.innerHTML=UI.cab('Culturas','A soja é a cultura principal. Acrescente outras só se você planta.',volta+`<button class="go" data-n>${ico('add')}Outra cultura</button>`)
 +`<div class="cx">${ln('Soja',UI.etq('Principal','bom'))}${l.map(c=>`<div class="ln"><span>${esc(c.nome)}</span><button class="perigo" data-x="${esc(c.id)}">Tirar</button></div>`).join('')}</div>${sg.length?`<section><h2>Acrescentar com um toque</h2><div class="ac">${sg.map(n=>`<button data-s="${n}">${n}</button>`).join('')}</div></section>`:''}`;
 const add=async n=>{if([{nome:'Soja'},...DB.lista('crops')].some(c=>low(c.nome)===low(n)))return erro('Esta cultura já está na lista.');if(!await DB.salva('crops',{nome:n}))return false;UI.aviso(n+' acrescentada.')};
 $('[data-n]',el).onclick=()=>UI.form({titulo:'Outra cultura',campos:[{id:'nome',rot:'Nome da cultura',obrig:1,largo:1}],salvar:v=>add(v.nome)});
 $$('[data-s]',el).forEach(b=>b.onclick=()=>add(b.dataset.s));
 $$('[data-x]',el).forEach(b=>b.onclick=async()=>{const c=DB.pega('crops',b.dataset.x),e=x=>low(x||'')===low(c.nome),n=DB.lista('harvests').filter(h=>e(h.cultura)).length+DB.lista('financial_transactions').filter(t=>e(t.cultura)).length+DB.lista('fields').filter(f=>Object.values(f.safras||{}).some(s=>e(s?.cultura))).length;
  if(n)return erro('Não dá para tirar: '+c.nome+' é usada em '+plural(n,'registro','registros')+'.');if(await UI.confirma('Tirar '+c.nome+' da lista?','Você pode acrescentar de novo quando quiser.','Tirar')&&await DB.apaga('crops',c.id))UI.aviso('Cultura tirada da lista.')})}

/* ---------- categorias ---------- */
const PADRAO=new Map(CATALOGO.map(([id,nome,dep,grupo,tipo,p])=>[id,{nome,dep,grupo,tipo,pal:p.split(',')}]));
const MUDA=['nome','grupo','pal','oculta'],igualJ=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let qCat='';
const lePal=s=>[...new Set(s.split(/[,;\n]/).map(x=>low(x).replace(/\s+/g,' ').trim()).filter(Boolean))];
const usoCat=id=>({mov:DB.lista('financial_transactions').filter(t=>t.cat===id||t.rateio?.some(r=>r.cat===id)).length,itens:DB.lista('inventory_items').filter(i=>i.cat===id).length,regras:DB.lista('classification_rules').filter(r=>r.cat===id).length});
const grupos=(dep,tipo='despesa')=>[...new Set(Cad.cats().filter(c=>c.dep===dep&&c.tipo===tipo).map(c=>c.grupo))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
const nomeIgual=(id,nome,tipo,dep)=>Cad.cats().find(c=>c.id!==id&&c.tipo===tipo&&c.dep===dep&&low(c.nome)===low(nome));
const trocaGrupo=f=>{const s=f.elements.grupo,n=f.elements.novoGrupo;if(!s)return;const v=()=>n.closest('label').hidden=s.value!=='+';s.addEventListener('change',v);v()};
const campoGrupo=(dep,v)=>[{id:'grupo',rot:'Grupo',tipo:'select',ops:[...grupos(dep).map(g=>[g,g]),['+','Criar outro grupo']],val:v},{id:'novoGrupo',rot:'Nome do grupo novo'}];
const DICAPAL='Separe por vírgula. Quando uma delas aparecer na frase, o aplicativo sugere esta categoria.';

function editaCat(id){const c=Cad.cat(id),pad=PADRAO.get(id),u=usoCat(id),desp=c.tipo==='despesa';
 UI.form({titulo:'Editar categoria',sub:esc((DEPS[c.dep]?.n||'')+', '+c.grupo+'. '+plural(u.mov,'lançamento','lançamentos')+'.'),
 campos:[{id:'nome',rot:'Nome',obrig:1,val:c.nome,largo:!desp},...(desp?campoGrupo(c.dep,c.grupo):[]),{id:'pal',rot:'Palavras-chave',tipo:'area',val:(c.pal||[]).join(', '),largo:1,dica:DICAPAL},{id:'oculta',rot:'Esconder das listas de escolha',tipo:'check',val:c.oculta,largo:1,dica:'Os lançamentos antigos continuam nela e nas somas.'}],
 aoAbrir:trocaGrupo,rotExcluir:pad?'Voltar ao padrão':'Apagar',
 excluir:pad?(DB.pega('categories',id)?async()=>{if(!await UI.confirma('Voltar ao padrão?','O nome, o grupo e as palavras-chave de "'+c.nome+'" voltam a ser como vieram no aplicativo ("'+pad.nome+'", em '+pad.grupo+').','Voltar ao padrão')||!await DB.apaga('categories',id,{motivo:'Voltou ao padrão'}))return false;UI.aviso('Categoria no padrão.')}:null)
 :async()=>{if(u.mov||u.itens||u.regras)return erro('Não dá para apagar: ela é usada em '+[[u.mov,'lançamento','lançamentos'],[u.itens,'item de estoque','itens de estoque'],[u.regras,'regra','regras']].filter(x=>x[0]).map(x=>plural(...x)).join(', ')+'. Você pode esconder.');
  if(!await UI.confirma('Apagar a categoria?',c.nome+' não tem nenhum lançamento e sai da lista.','Apagar')||!await DB.apaga('categories',id))return false;UI.aviso('Categoria apagada.')},
 async salvar(v){const grupo=desp?(v.grupo==='+'?v.novoGrupo:v.grupo):c.grupo;if(!grupo)return erro('Escreva o nome do grupo novo.');if(nomeIgual(id,v.nome,c.tipo,c.dep))return erro('Já existe uma categoria com este nome.');
  const n={nome:v.nome,grupo,pal:lePal(v.pal),oculta:v.oculta};let ok;
  // Categoria do catálogo: guarda só o que ficou diferente do padrão (undefined tira o campo do registro).
  if(pad){const o={id};let dif=0;for(const k of MUDA){const p=k==='oculta'?false:pad[k];o[k]=igualJ(n[k],p)?undefined:(dif++,n[k])}const tem=DB.pega('categories',id);ok=dif?await DB.salva('categories',o):!tem||await DB.apaga('categories',id,{motivo:'Voltou ao padrão'})}
  else ok=await DB.salva('categories',{id,...n});
  if(!ok)return false;UI.aviso('Categoria salva.')}})}

function novaCat(dep){UI.form({titulo:'Nova categoria em '+DEPS[dep].n,campos:[{id:'nome',rot:'Nome',obrig:1},{id:'tipo',rot:'É gasto ou venda?',tipo:'select',ops:[['despesa','Gasto'],['receita','Venda ou outra receita']],val:'despesa'},...campoGrupo(dep,grupos(dep)[0]),{id:'pal',rot:'Palavras-chave',tipo:'area',largo:1,dica:DICAPAL}],
 aoAbrir(f){trocaGrupo(f);const t=f.elements.tipo,g=f.elements.grupo;t.addEventListener('change',()=>{const r=t.value==='receita';g.closest('label').hidden=r;f.elements.novoGrupo.closest('label').hidden=r||g.value!=='+'})},
 async salvar(v){const grupo=v.tipo==='receita'?'Receitas':v.grupo==='+'?v.novoGrupo:v.grupo;if(!grupo)return erro('Escreva o nome do grupo novo.');if(nomeIgual('',v.nome,v.tipo,dep))return erro('Já existe uma categoria com este nome.');
  if(!await DB.salva('categories',{id:'minha-'+slug(v.nome).slice(0,40)+'-'+novoId().slice(-4),nome:v.nome,dep,grupo,tipo:v.tipo,pal:lePal(v.pal),propria:true}))return false;UI.aviso('Categoria criada.')}})}

function categorias(el,dep){if(!DEPS[dep])dep='lavoura';const alt=DB.lista('categories').filter(c=>PADRAO.has(c.id));
 el.innerHTML=UI.cab('Categorias','Mude nomes, grupos e palavras-chave do seu jeito. Os lançamentos acompanham.',volta+`<button class="go" data-n>${ico('add')}Nova categoria</button>`)
 +`<nav class="abas" aria-label="Departamento">${Object.entries(DEPS).map(([k,d])=>`<a class="bt" href="#config-categorias-${k}" ${k===dep&&!qCat?'aria-current="page"':''}>${esc(d.n)}</a>`).join('')}</nav><input type="search" id="cf-q" value="${esc(qCat)}" placeholder="Buscar em todas, por nome ou palavra-chave" aria-label="Buscar categoria"><div data-l></div>${alt.length?`<section><p class="mut">${plural(alt.length,'categoria foi mudada','categorias foram mudadas')} por você.</p><button data-r>Voltar todas ao padrão</button></section>`:''}`;
 const mov=new Map(agrupa(Fin.filtra(),p=>p.cat));
 const enche=()=>{const q=low(qCat.trim()),l=Cad.cats().filter(c=>q?low([c.nome,c.grupo,...(c.pal||[])].join(' ')).includes(q):c.dep===dep),g=new Map;for(const c of l){const k=(q?(DEPS[c.dep]?.n||'')+': ':'')+c.grupo;g.set(k,[...(g.get(k)||[]),c])}
  $('[data-l]',el).innerHTML=g.size?[...g].map(([n,cs])=>`<section class="cx grupo"><h2>${esc(n)}</h2><div>${cs.map(c=>`<div class="ln"><span><a href="#categorias-${esc(c.id)}">${esc(c.nome)}</a> ${PADRAO.has(c.id)?DB.pega('categories',c.id)?UI.etq('Mudada','ouro'):'':UI.etq('Sua','bom')} ${c.oculta?UI.etq('Escondida','ruim'):''}<small>${mov.get(c.id)?plural(mov.get(c.id),'movimento','movimentos')+'. ':''}${esc((c.pal||[]).slice(0,6).join(', '))}${(c.pal||[]).length>6?'…':''}</small></span><button data-ed="${esc(c.id)}" aria-label="Editar ${esc(c.nome)}">Editar</button></div>`).join('')}</div></section>`).join(''):UI.vazio('Nenhuma categoria com esta busca.');
  $$('[data-ed]',el).forEach(b=>b.onclick=()=>editaCat(b.dataset.ed))};
 enche();$('#cf-q',el).oninput=e=>{qCat=e.target.value;enche()};$$('.abas a',el).forEach(a=>a.addEventListener('click',()=>{qCat='';if(a.getAttribute('href')===location.hash)App.pinta()}));$('[data-n]',el).onclick=()=>novaCat(dep);
 const r=$('[data-r]',el);if(r)r.onclick=async()=>{if(!await UI.confirma('Voltar todas ao padrão?','Nomes, grupos, palavras-chave e categorias escondidas voltam a ser como vieram. As categorias criadas por você continuam. Nenhum lançamento é apagado.','Voltar ao padrão'))return;r.disabled=true;for(const c of alt){if(!await DB.apaga('categories',c.id,{motivo:'Voltou ao padrão'})){r.disabled=false;return}await new Promise(k=>setTimeout(k,60))}UI.aviso('Categorias no padrão.')}}

/* ---------- unidades ---------- */
function unidades(el){const m=new Map,poe=(u,k)=>{u=String(u||'').trim();if(!u)return;const x=m.get(u)||{u,est:0,lan:0,op:0};x[k]++;m.set(u,x)};
 DB.lista('inventory_items').forEach(i=>poe(i.un,'est'));DB.lista('financial_transactions').forEach(t=>poe(t.un,'lan'));DB.lista('field_operations').forEach(o=>(o.produtos||[]).forEach(p=>poe(p.un,'op')));
 const l=[...m.values()].sort((a,b)=>b.est+b.lan+b.op-a.est-a.lan-a.op),z=n=>n?N(n,0):'';
 el.innerHTML=UI.cab('Unidades de medida','Você escolhe a unidade no próprio item do estoque ou lançamento. Aqui aparece onde cada uma é usada.',volta)
 +UI.tabela([{t:'Unidade',p:1,c:x=>esc(x.u)},{t:'Itens do estoque',c:x=>z(x.est)},{t:'Lançamentos',c:x=>z(x.lan)},{t:'Operações',c:x=>z(x.op)}],l,{id:'un',vazio:'Nenhuma unidade usada ainda. Ela aparece aqui quando você cadastrar um item no estoque.'})
 +`<section class="cx"><h2>Unidades que o aplicativo entende na frase</h2><p>${esc([...new Set(Object.values(UNS))].join(', '))}</p><p class="mut">Exemplo: "comprei 20 sacos de semente por 8 mil".</p></section>`}

const SUB={preferencias,estoque,ia,propriedades,culturas,categorias,unidades};
Pag.reg('config',{titulo:'Configurações',menu:'config',render(el,arg){const[s,...r]=arg.split('-');if(!arg)return indice(el);SUB[s]?SUB[s](el,r.join('-')):el.innerHTML=UI.vazio('Não encontrei este assunto.',volta)}});
}
