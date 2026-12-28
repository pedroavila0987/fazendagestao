// HISTÓRICO DE ALTERAÇÕES (#auditoria) e ficha de cada alteração (#auditoria-<evento>).
// `humano` traduz registros para gente ler. Regras e Backup usam por Pag.m.auditoria.humano.
{
const TIPO={financial_transactions:['Lançamento','Lançamentos'],categories:['Categoria','Categorias'],harvests:['Safra','Safras'],crops:['Cultura','Culturas'],properties:['Fazenda','Fazendas'],studio_charts:['Gráfico','Gráficos'],studio_tables:['Tabela','Tabelas'],team_members:['Pessoa da equipe','Equipe'],terms_acceptances:['Aceite dos termos','Aceites dos termos'],fields:['Talhão','Talhões'],machines:['Máquina','Máquinas'],livestock_lots:['Lote de gado','Lotes de gado'],inventory_items:['Item de estoque','Itens de estoque'],inventory_movements:['Movimento de estoque','Movimentos de estoque'],documents:['Documento','Documentos'],accounts:['Conta','Contas'],maintenance_records:['Manutenção ou abastecimento','Manutenções e abastecimentos'],field_operations:['Operação da lavoura','Operações da lavoura'],field_notes:['Observação de campo','Observações de campo'],livestock_events:['Manejo do gado','Manejos do gado'],pastures:['Pasto','Pastos'],classification_rules:['Regra','Regras'],import_batches:['Extrato importado','Extratos importados'],tasks:['Tarefa','Tarefas'],rain_records:['Chuva','Chuvas'],budgets:['Orçamento','Orçamentos'],sale_contracts:['Contrato de venda','Contratos de venda'],assets_farm:['Bem do patrimônio','Bens do patrimônio'],settings:['Preferências','Preferências']};
const CAMPO={fase:'Fase da lavoura',condicao:'Condição visual',problemas:'Problemas observados',providencias:'Providências',comentario:'Comentário',fotos:'Fotos',tarefa:'Tarefa criada',pesoSaca:'Peso da saca (kg)',perdas:'Perdas (kg)',desconto:'Descontos (kg)',areaColhida:'Área colhida (ha)',emergencia:'Emergência',meta:'Meta (sacas por ha)',id:'Código',nome:'Nome',desc:'Descrição',descNorm:'Descrição simplificada',titulo:'Título',tipo:'Tipo',valor:'Valor',data:'Data',cat:'Categoria',dep:'Departamento',cultura:'Cultura',safra:'Safra',talhao:'Talhão',maquina:'Máquina',lote:'Lote',loteDest:'Lote de destino',propriedade:'Propriedade',pessoa:'Pessoa ou empresa',qtd:'Quantidade',un:'Unidade',forma:'Forma de pagamento',obs:'Observação',docs:'Documentos',origem:'Origem',textoOriginal:'Frase original',contaDest:'Conta de destino',conta:'Conta',item:'Item do estoque',rateio:'Divisão',parcelas:'Parcelas e pagamentos',ligado:'Ligado ao lançamento',criadoEm:'Criado em',atualizadoEm:'Alterado em',situacao:'Situação',area:'Área (ha)',areaTotal:'Área total (ha)',areaPlantada:'Área plantada (ha)',inicio:'Início',fim:'Fim',metaSacasHa:'Meta (sacas por ha)',producaoSacas:'Produção (sacas)',municipio:'Município',solo:'Solo',safras:'Dados por safra',desenho:'Desenho no mapa',variedade:'Variedade',plantio:'Plantio',populacao:'População',espacamento:'Espaçamento',produtos:'Produtos',dose:'Dose',clima:'Clima',responsavel:'Responsável',tx:'Lançamento ligado',sacas:'Sacas',umidade:'Umidade (%)',impureza:'Impureza (%)',destino:'Destino',comprador:'Comprador',entrega:'Entrega',precoSaca:'Preço da saca',entregas:'Entregas',ticket:'Ticket',mm:'Chuva (mm)',local:'Local',categoria:'Categoria do gado',sexo:'Sexo',cabecas:'Cabeças',pasto:'Pasto',brincos:'Brincos',pesoMedio:'Peso médio (kg)',produto:'Produto',proxima:'Próxima dose',carencia:'Carência (dias)',escore:'Escore',capim:'Capim',entradaLote:'Entrada do lote',marca:'Marca',modelo:'Modelo',ano:'Ano',serie:'Série',horimetro:'Horímetro',descricao:'Descrição',litros:'Litros',itens:'Peças e itens',proximaData:'Próxima data',proximoHorimetro:'Próximo horímetro',saldoInicial:'Saldo inicial',saldoData:'Data do saldo',venc:'Vencimento',arquivo:'Arquivo',mime:'Formato',tamanho:'Tamanho',extraido:'Dados lidos',pal:'Palavras-chave',ativa:'Ligada',usos:'Vezes usada',em:'Data e hora',formato:'Formato',linhas:'Linhas',hora:'Hora',feita:'Feita',feitaEm:'Feita em',prioridade:'Prioridade',repete:'Repete',valorCompra:'Valor de compra',valorAtual:'Valor atual',min:'Estoque mínimo',custoUn:'Custo por unidade',op:'Operação ligada',grupo:'Grupo',oculta:'Escondida',propria:'Criada por você',arquivado:'Arquivado',safraAtiva:'Safra ativa',proprietario:'Nome do dono',fazenda:'Nome da fazenda',autoSafra:'Safra automática',metodoEstoque:'Custo do estoque',iaDocs:'IA lê documentos',iaConversa:'IA na conversa',ultimoBackup:'Último backup',cenarios:'Cenários de venda',pags:'Pagamentos',n:'Número',fit:'Código do banco',conciliado:'Conferido com o banco',doc:'Comprovante',acao:'O que foi feito',entra:'Entrada de dinheiro'};
const DINHEIRO=new Set(['valor','precoSaca','saldoInicial','valorCompra','valorAtual','custoUn']);
const LIGA={talhao:['fields'],maquina:['machines'],lote:['livestock_lots'],loteDest:['livestock_lots'],propriedade:['properties'],conta:['accounts'],contaDest:['accounts'],item:['inventory_items'],docs:['documents'],doc:['documents'],tx:['financial_transactions'],ligado:['financial_transactions'],pasto:['pastures'],local:['properties','fields'],op:['field_operations','maintenance_records','livestock_events']};
const PAL={saida:'Saída',transferencia:'Transferência',devolucao:'Devolução',manual:'Digitado',ia:'Assistente',importacao:'Extrato importado',compra:'Na compra',consumo:'No uso',adubacao:'Adubação',analise:'Análise',calcario:'Calcário',dessecacao:'Dessecação',pulverizacao:'Pulverização',vermifugo:'Vermífugo',suplementacao:'Suplementação',ocorrencia:'Ocorrência',cartao:'Cartão',maquina:'Máquina',veiculo:'Veículo',construcao:'Construção',benfeitoria:'Benfeitoria',licenca:'Licença',car:'CAR',neutro:'Banco (não é gasto)','correção':'De uma correção sua'};
const PAG={financial_transactions:'lancamento-',harvests:'lavouras-',fields:'talhoes-',livestock_lots:'pecuaria-',machines:'maquinas-',inventory_items:'estoque-',documents:'documentos-',accounts:'bancos-',field_operations:'operacoes-',field_notes:'talhoes',classification_rules:'regras-',categories:'categorias-',livestock_events:'manejo',pastures:'pastagens',maintenance_records:'manutencoes',inventory_movements:'movimentos',tasks:'agenda',rain_records:'chuvas',budgets:'orcamento',sale_contracts:'comercial',assets_farm:'patrimonio',import_batches:'importar',crops:'config-culturas',properties:'config-propriedades',settings:'config-preferencias'};
const maiusc=s=>s.charAt(0).toUpperCase()+s.slice(1);
const quando=s=>{const d=new Date(s);return isNaN(d)?'':D(isoD(d))+' às '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const humano={
 TIPO,DINHEIRO,quando,
 tipo:c=>TIPO[c]?.[0]||'Registro',tipos:c=>TIPO[c]?.[1]||'Outros',
 campo:k=>CAMPO[k]||(DEPS[k]?.n)||k,
 nome:o=>String(o?.desc||o?.nome||o?.titulo||o?.descricao||o?.pal||o?.comprador||(o?.item&&Cad.nome('inventory_items',o.item))||(o?.data&&D(o.data))||'sem nome'),
 ir:(c,id)=>c==='settings'&&String(id).startsWith('contagem-')?'inventario':PAG[c]?(PAG[c].endsWith('-')?PAG[c]+id:PAG[c]):'',
 // valor de um campo em texto simples (sem HTML: quem mostra usa esc)
 valor(k,v){
  if(v===undefined||v===null||v===''||(typeof v==='object'&&!Object.keys(v).length))return'vazio';
  if(typeof v==='boolean')return v?'Sim':'Não';
  if(DINHEIRO.has(k)&&typeof v==='number')return R(v);
  if(k==='parcelas'&&Array.isArray(v))return v.map(p=>{const g=Fin.pagoP(p);return(p.n||1)+'ª de '+R(p.valor)+(p.venc?', vence '+D(p.venc):'')+(g>=p.valor?', quitada':g?', pago '+R(g):', em aberto')}).join('; ');
  if(k==='desenho')return'desenho com '+v.length+' pontos';
  if(Array.isArray(v))return v.map(x=>typeof x==='object'?this.valor('',x):this.valor(k,x)).join('; ');
  if(typeof v==='object')return Object.entries(v).filter(([c,x])=>c!=='id'&&x!==''&&x!==null&&x!==undefined).map(([c,x])=>(Cad.safra(c)?.nome||this.campo(c))+': '+this.valor(c,x)).join(', ');
  if(typeof v==='number')return N(v,4);
  if(k==='cat')return Cad.cat(v).nome;if(k==='dep')return DEPS[v]?.n||v;if(k==='safra'||k==='safraAtiva')return Cad.safra(v)?.nome||(/^\d{4}$/.test(v)?v:'safra apagada');
  if(LIGA[k]){for(const c of LIGA[k]){const o=DB.pega(c,v);if(o)return this.nome(o)}return k==='local'||k==='pasto'?v:'registro apagado'}
  if(/^\d{4}-\d\d-\d\dT/.test(v))return quando(v);if(/^\d{4}-\d\d-\d\d$/.test(v))return D(v);
  return['tipo','origem','metodoEstoque','situacao','repete','prioridade'].includes(k)?PAL[v]||maiusc(v):v},
 // valor guardado na auditoria: texto JSON que pode estar cortado em 300 letras
 guardado(k,s){if(s===''||s===undefined)return'vazio';try{return this.valor(k,JSON.parse(s))}catch{return s[0]==='"'?s.slice(1)+'…':'lista longa, guardada só em parte'}},
 mudancas:e=>Object.keys(e.dif||{}).filter(k=>k!=='descNorm')
};
// Busca no banco só quando algo mudou desde a última leitura.
let guarda={ch:'',p:null};
const busca=()=>{const ch=DB.ver+'/'+soma(Object.values(DB.S.audit_log||{}),d=>Object.keys(d).length);if(guarda.ch!==ch)guarda={ch,p:DB.auditoria().then(l=>l.map(e=>({...e,nome:rotulo(e)})))};return guarda.p};
// Nome para gente ler: quando o registro não tem nome, o histórico guardou só o código dele.
function rotulo(e){if(e.col==='settings'){if(String(e.reg).startsWith('contagem-'))return'Contagem de estoque';return e.acao==='restaurou'?'Arquivo '+e.nome:e.nome===e.reg?'Preferências gerais':e.nome}
 if(e.nome!==e.reg)return e.nome;if(e.col==='categories')return Cad.cat(e.reg).nome;const o=DB.pega(e.col,e.reg)||copiaDe(e);const n=o?humano.nome(o):'sem nome';return n==='sem nome'?humano.tipo(e.col):n}

const ACAO={criou:['Criou','bom'],alterou:['Alterou','ouro'],apagou:['Apagou','ruim'],restaurou:['Restaurou backup',''],limpou:['Apagou tudo','ruim']};
const etqAcao=a=>UI.etq(ACAO[a]?.[0]||a,ACAO[a]?.[1]||'');
const F={de:'',ate:'',acao:'',col:'',q:''};
const passa=e=>(!F.de||e.dia>=F.de)&&(!F.ate||e.dia<=F.ate)&&(!F.acao||e.acao===F.acao)&&(!F.col||e.col===F.col)&&(!F.q||low([e.nome,e.motivo,humano.tipo(e.col),e.valor?R(e.valor):''].join(' ')).includes(low(F.q)));
const resumo=e=>e.motivo||(e.acao==='alterou'?humano.mudancas(e).map(humano.campo).join(', '):'');
const COLS=[{t:'Quando',c:e=>quando(e.em)},{t:'Registro',p:1,c:e=>`${esc(e.nome)}<small>${esc(humano.tipo(e.col))}</small>`},{t:'O que foi feito',c:e=>etqAcao(e.acao)},{t:'Detalhe',c:e=>esc(resumo(e))},{t:'Valor',n:1,c:e=>typeof e.valor==='number'?R(e.valor):''}];

function lista(el){
 el.innerHTML=UI.cab('Histórico de alterações','Tudo o que foi criado, alterado ou apagado. Toque em uma linha para ver o antes e o depois ou recuperar o que foi apagado.')
 +`<div class="filtro"><label>De<input type="date" data-f="de" value="${esc(F.de)}"></label><label>Até<input type="date" data-f="ate" value="${esc(F.ate)}"></label><label>O que foi feito<select data-f="acao">${UI.ops(Object.entries(ACAO).map(([k,a])=>[k,a[0]]),F.acao,'Tudo')}</select></label><label>Tipo<select data-f="col">${UI.ops(DB.COLS.map(c=>[c,humano.tipos(c)]).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR')),F.col,'Todos')}</select></label><label class="larga">Buscar<input type="search" data-f="q" value="${esc(F.q)}" placeholder="Nome, motivo ou valor"></label></div><div data-l><p class="mut">Lendo o histórico…</p></div>`;
 const enche=async()=>{const l=await busca(),v=l.filter(passa),d=$('[data-l]',el);if(!el.isConnected)return;
  d.innerHTML=l.length?`<p class="mut">${v.length} ${v.length===1?'alteração':'alterações'}</p>`+UI.tabela(COLS,v,{ir:e=>'auditoria-'+e.id,id:'aud',lim:40,vazio:'Nada encontrado com estes filtros.'}):UI.vazio('Nenhuma alteração guardada ainda. Tudo o que você salvar ou apagar aparece aqui.')};
 $$('[data-f]',el).forEach(i=>i[i.type==='search'?'oninput':'onchange']=()=>{F[i.dataset.f]=i.value;enche()});enche()}

// Cópia de um registro apagado. null quando foi cortada ou não confere.
const copiaDe=e=>{try{const o=JSON.parse(e.copia);return o&&typeof o==='object'&&!Array.isArray(o)&&o.id===e.reg&&DB.COLS.includes(e.col)?o:null}catch{return null}};
function recupera(e,todos){
 const volta=`<a class="bt" href="#backup-restaurar">Restaurar de um backup</a>`;
 if(DB.pega(e.col,e.reg)){const h=humano.ir(e.col,e.reg);return{html:`<p>Este registro já está de volta no aplicativo.${h?` <a href="#${esc(h)}">Abrir</a>`:''}</p>`}}
 const nova=todos.find(x=>x.acao==='apagou'&&x.col===e.col&&x.reg===e.reg);
 if(nova&&nova.id!==e.id)return{html:`<p>Este registro foi apagado de novo depois. <a href="#auditoria-${esc(nova.id)}">Ver a cópia mais nova</a></p>`};
 const o=copiaDe(e);if(!o)return{html:`<p>A cópia guardada aqui ficou incompleta porque o registro era grande. Para recuperar, use um arquivo de backup.</p><div class="ac">${volta}</div>`};
 // entradas de estoque que saíram junto com o lançamento
 const vistos=new Set,junto=e.col!=='financial_transactions'?[]:todos.filter(x=>x.acao==='apagou'&&x.col==='inventory_movements'&&x.motivo==='Lançamento apagado'&&!vistos.has(x.reg)&&vistos.add(x.reg)).map(copiaDe).filter(m=>m&&m.tx===e.reg&&!DB.pega('inventory_movements',m.id));
 return{o,junto,html:`${junto.length?`<p>${junto.length===1?'Volta junto a entrada':'Voltam juntas '+junto.length+' entradas'} de estoque desta compra.</p>`:''}<div class="ac"><button class="go" data-rec>Recuperar este registro</button></div>`}}

async function ficha(el,id){
 el.innerHTML='<p class="mut">Lendo o histórico…</p>';const todos=await busca(),e=todos.find(x=>x.id===id);if(!el.isConnected)return;
 if(!e){el.innerHTML=UI.vazio('Não encontrei esta alteração.','<a class="bt" href="#auditoria">Voltar ao histórico</a>');return}
 const ap=e.acao==='apagou',rec=ap?recupera(e,todos):null,h=!ap&&DB.pega(e.col,e.reg)&&humano.ir(e.col,e.reg),mud=humano.mudancas(e),o=ap&&copiaDe(e);
 el.innerHTML=UI.cab(esc(e.nome),`${esc(humano.tipo(e.col))}, ${quando(e.em)}`,`<a class="bt" href="#auditoria">${ico('volta')}Histórico</a>${h?`<a class="bt" href="#${esc(h)}">Abrir registro</a>`:''}`)
 +`<p>${etqAcao(e.acao)} ${esc(e.motivo||'')}${e.por?' Por '+esc(e.por)+'.':''}</p>`
 +(mud.length?`<section><h2>O que mudou</h2>${UI.tabela([{t:'Campo',p:1,c:k=>esc(humano.campo(k))},{t:'Antes',c:k=>`<span class="antes">${esc(humano.guardado(k,e.dif[k][0]))}</span>`},{t:'Depois',c:k=>esc(humano.guardado(k,e.dif[k][1]))}],mud,{id:'dif'})}</section>`:'')
 +(ap?`<section class="cx"><h2>Recuperar</h2>${rec.html}</section>`:'')
 +(o?`<section><h2>Como estava</h2>${UI.tabela([{t:'Campo',p:1,c:k=>esc(humano.campo(k))},{t:'Valor',c:k=>esc(humano.valor(k,o[k]))}],Object.keys(o).filter(k=>!['id','descNorm'].includes(k)&&humano.valor(k,o[k])!=='vazio'),{id:'copia'})}</section>`:'');
 const b=$('[data-rec]',el);if(b)b.onclick=async()=>{b.disabled=true;const op={motivo:'Recuperado do histórico'};
  if(!await DB.salva(e.col,rec.o,op)){b.disabled=false;return}
  let falta=0;for(const m of rec.junto)if(!await DB.salva('inventory_movements',m,op))falta++;
  falta?UI.aviso('O lançamento voltou, mas '+falta+' entrada de estoque não. Recupere pela lista do histórico.','erro'):UI.aviso('Registro recuperado.')}}

Pag.reg('auditoria',{titulo:'Histórico de alterações',menu:'config',humano,busca,render(el,arg){arg?ficha(el,arg):lista(el)}});
}
