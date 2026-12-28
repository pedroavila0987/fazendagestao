// OPERAÇÕES: caderno de campo. #operacoes lista, #operacoes-<id> ficha, #operacoes-aplicacoes histórico por talhão.
// Pag.m.operacoes também serve as abas do talhão (form, concluir, baixa, csvAplic e os textos).
{
const TIPOS={analise:'Análise de solo',preparo:'Preparo do solo',calcario:'Calcário e corretivos',tratamento:'Tratamento de sementes',inoculante:'Inoculante',adubacao:'Adubação',dessecacao:'Dessecação',plantio:'Plantio',pulverizacao:'Pulverização',manejo:'Manejo',colheita:'Colheita',frete:'Frete e armazenagem',outra:'Outra operação'};
const SEM_PRODUTO=['analise','colheita','frete'],APLICA=['calcario','tratamento','inoculante','adubacao','dessecacao','pulverizacao','manejo'];
const CAT={analise:'lavoura-analise-de-solo',calcario:'lavoura-calcario',tratamento:'lavoura-tratamento-de-sementes',inoculante:'lavoura-inoculante',dessecacao:'lavoura-pulverizacao-aviao-e-drone',plantio:'lavoura-plantio-terceirizado',pulverizacao:'lavoura-pulverizacao-aviao-e-drone',colheita:'lavoura-colheita-terceirizada',frete:'lavoura-frete-da-safra'};
const UNID=['L','ml','kg','g','t','saca','un'],FATOR={g:['peso',.001],kg:['peso',1],t:['peso',1000],ml:['volume',.001],L:['volume',1]};
const PULV=['pulverizacao','dessecacao'],METODOS=['a lanço','no sulco','foliar','outro'];
const F={safra:null,tipo:'',talhao:'',sit:''},A={safra:null,talhao:''};

/* contas e buscas */
const r4=n=>Math.round(n*1e4)/1e4;
const num=s=>/^\s*0\.\d+\s*$/.test(s)?+s:nume(s); // "0.500" é meio, não quinhentos
const unid=u=>{const s=slugId(u);return{ml:'ml',g:'g'}[s]||UNS[s]||u||''};
const converte=(q,de,para)=>{de=unid(de);para=unid(para);if(de===para)return q;const a=FATOR[de],b=FATOR[para];return a&&b&&a[0]===b[0]?r4(q*a[1]/b[1]):null};
const pega=id=>DB.pega('field_operations',id),nomeTipo=o=>(o.tipo==='outra'&&o.descricao)||TIPOS[o.tipo]||'Operação';
const docsDe=o=>(o.docs||[]).map(id=>DB.pega('documents',id)).filter(Boolean);
const talhaoDe=o=>o.talhao?Cad.nome('fields',o.talhao)||'removido':'';
const movs=op=>DB.lista('inventory_movements').filter(m=>m.op===op);
const nomeProd=p=>Cad.nome('inventory_items',p.item)||p.nome||'Produto';
const atrasada=o=>o.situacao==='planejada'&&o.data<hoje();
const sitEtq=o=>atrasada(o)?UI.etq('Atrasada','ruim'):o.situacao==='feita'?UI.etq('Feita','bom'):UI.etq('Planejada','ouro');
const doseTxt=p=>p.dose?N(p.dose,4)+' '+(p.un||'')+' por ha':'';
const daSafra=(l,s)=>l.filter(o=>!s||(s==='-'?!o.safra:o.safra===s));
// Produtos da operação ligados ao estoque, somados por item. qtd null = unidade diferente, a pessoa informa.
function doEstoque(op){const m=new Map;for(const p of op.produtos||[]){const it=p.item&&DB.pega('inventory_items',p.item);if(!it)continue;const q=p.qtd>0?converte(p.qtd,p.un,it.un):null,a=m.get(it.id);m.set(it.id,{it,qtd:a?(a.qtd===null||q===null?null:r4(a.qtd+q)):q,orig:[...(a?.orig||[]),p.qtd?N(p.qtd,4)+' '+(p.un||''):'']})}return[...m.values()]}
const faltaBaixar=op=>{const f=new Set(movs(op.id).map(m=>m.item));return doEstoque(op).filter(x=>!f.has(x.it.id))};

/* formulário */
const linhaProd=(p={})=>{const un=unid(p.un||'L');return`<div class="prod"><label class="w">Produto do estoque<select data-k="item">${UI.opsDe('inventory_items',p.item,'Fora do estoque')}</select></label><label class="w">Nome do produto<input data-k="nome" autocomplete="off" value="${esc(p.nome||'')}"></label><label class="w" data-ing>Ingrediente ativo<input data-k="ingrediente" autocomplete="off" value="${esc(p.ingrediente||'')}"></label><label>Dose por ha<input data-k="dose" inputmode="decimal" autocomplete="off" value="${p.dose?esc(String(p.dose).replace('.',',')):''}"></label><label>Unidade<select data-k="un">${UI.ops([...new Set([...UNID,un])].map(u=>[u,u]),un)}</select></label><label>Total usado<input data-k="qtd" inputmode="decimal" autocomplete="off" value="${p.qtd?esc(String(p.qtd).replace('.',',')):''}"></label><button type="button" class="perigo" data-tira aria-label="Tirar produto">${ico('lixo')}</button><small class="w" data-conta></small></div>`};
function form(o={},{rot,fixo}={}){const antes=o.id?pega(o.id):null,tipo0=o.tipo||'pulverizacao',b={situacao:'feita',data:hoje(),safra:Cad.safraAtiva()?.id||'',...o,tipo:tipo0},jaBaixou=antes&&movs(antes.id).length,auto=!o.id&&!b.area&&tipo0!=='colheita';
 if(auto&&b.talhao)b.area=Cad.talhao(b.talhao)?.area;
 const campos=[{id:'tipo',rot:'Operação',tipo:'select',ops:Object.entries(TIPOS),val:b.tipo},{id:'situacao',rot:'Situação',tipo:'select',ops:[['feita','Já foi feita'],['planejada','Planejada']],val:b.situacao},
  {id:'data',rot:'Data',tipo:'data',val:b.data,obrig:1},{id:'safra',rot:'Safra',tipo:'safra',val:b.safra},{id:'talhao',rot:'Talhão (opcional)',tipo:'talhao',val:b.talhao},{id:'area',rot:'Área trabalhada (ha)',tipo:'numero',val:b.area},
  {id:'descricao',rot:'Descrição',val:b.descricao,largo:1},
  {id:'variedade',rot:'Variedade',val:b.variedade,largo:1,dica:'Com talhão e safra escolhidos, variedade, população e espaçamento vão também para a ficha do talhão.'},{id:'populacao',rot:'População (plantas por ha)',tipo:'numero',val:b.populacao},{id:'espacamento',rot:'Espaçamento (cm)',tipo:'numero',val:b.espacamento},
  {id:'peso',rot:'Peso líquido (kg)',tipo:'numero',val:b.peso,dica:'Informe o peso ou as sacas.'},{id:'sacas',rot:'Sacas',tipo:'numero',val:b.sacas?r4(b.sacas*60/(b.pesoSaca||60)):b.sacas},{id:'pesoSaca',rot:'Peso da saca (kg)',tipo:'numero',val:b.pesoSaca||60,dica:'Os totais e a produtividade usam sacas de 60 kg (kg ÷ 60).'},{id:'desconto',rot:'Descontos (kg)',tipo:'numero',val:b.desconto,dica:'Só anotação. O peso líquido já é sem os descontos.'},{id:'perdas',rot:'Perdas (kg)',tipo:'numero',val:b.perdas},{id:'fim',rot:'Fim (se levou mais de um dia)',tipo:'data',val:b.fim},{id:'umidade',rot:'Umidade (%)',tipo:'numero',val:b.umidade},{id:'impureza',rot:'Impureza (%)',tipo:'numero',val:b.impureza},{id:'destino',rot:'Destino',val:b.destino,ph:'Armazém, cooperativa, silo',largo:1},
  {id:'objetivo',rot:'Objetivo da aplicação',val:b.objetivo,largo:1,ph:'O que se quer controlar ou corrigir'},
  {html:`<div class="w pag-operacoes prods"><h3>Produtos usados</h3><div data-lista>${(b.produtos||[]).map(linhaProd).join('')}</div><button type="button" data-mais-prod>${ico('add')}Adicionar produto</button></div>`},
  {id:'volumeCalda',rot:'Volume de calda (L por ha)',tipo:'numero',val:b.volumeCalda},
  {id:'formulacao',rot:'Formulação',val:b.formulacao,ph:'Como está na embalagem ou na nota'},{id:'metodo',rot:'Método',tipo:'select',ops:METODOS.map(m=>[m,m[0].toUpperCase()+m.slice(1)]),vazio:'Não informado',val:b.metodo},{id:'etapa',rot:'Etapa da cultura',val:b.etapa,largo:1},
  {id:'maquina',rot:'Máquina (opcional)',tipo:'maquina',val:b.maquina},{id:'horimetro',rot:'Horímetro da máquina',tipo:'numero',val:b.horimetro},{id:'responsavel',rot:'Operador (quem fez)',val:b.responsavel},{id:'clima',rot:'Clima',val:b.clima,ph:'Sol, vento fraco, 26 graus',largo:1},
  {html:`<div class="w anexos"><label><span data-rot-doc>Documento</span><select data-doc></select></label><div data-docs></div><button type="button" class="lk" data-ir-docs>Guardar um arquivo novo em Documentos</button></div>`},
  {id:'obs',rot:'Observação',tipo:'area',val:b.obs,largo:1,dica:'Anote aqui o número do receituário e a carência, se houver.'}];
 const mostra={variedade:['plantio'],populacao:['plantio'],espacamento:['plantio'],peso:['colheita'],objetivo:['pulverizacao','dessecacao','manejo','tratamento','inoculante','calcario'],volumeCalda:['pulverizacao','dessecacao','manejo'],formulacao:['adubacao'],metodo:['adubacao'],etapa:['adubacao'],sacas:['colheita'],pesoSaca:['colheita'],desconto:['colheita'],perdas:['colheita'],fim:['colheita'],umidade:['colheita'],impureza:['colheita'],destino:['colheita','frete']};
 UI.form({titulo:o.id?(rot||'Editar operação'):fixo==='colheita'?'Registrar carga':'Registrar operação',campos,rotSalvar:rot||'Salvar',
  aoAbrir(f){const e=f.elements,lista=$('[data-lista]',f);let areaAuto=auto||!b.area;
   // o resto fica recolhido em "Mais detalhes"; abre sozinho se já houver algo anotado lá
   const lab=k=>e[k].closest('label'),mais=document.createElement('details');mais.className='w pag-operacoes mais';mais.innerHTML='<summary>Mais detalhes</summary><div class="f"></div>';
   const dentro=mais.lastElementChild,prods=$('.prods',f),resto=['maquina','horimetro','responsavel','clima','desconto','perdas','fim'].filter(k=>e[k]);lab('obs').parentNode.append(mais);
   dentro.append(...resto.map(lab),$('.anexos',f),lab('obs'));
   mais.open=!!(b.docs?.length||[...resto,'obs'].some(k=>b[k]));
   lab('area').insertAdjacentHTML('beforeend','<small data-aviso-area></small>');
   const confereArea=()=>{const t=Cad.talhao(e.talhao.value),a=num(e.area.value),s=$('[data-aviso-area]',f),passa=t?.area>0&&a>t.area;s.className=passa?'ruim':'';s.textContent=!t?.area||!a?'':passa?`Passa da área do talhão (${N(t.area)} ha). Confira.`:a<t.area?`Parte do talhão: ${N(a)} de ${N(t.area)} ha.`:''};
   let docs=docsDe(b).map(d=>d.id);
   const pintaDocs=()=>{$('[data-doc]',f).innerHTML=UI.ops(DB.lista('documents').filter(d=>!docs.includes(d.id)).sort((a,c)=>(c.data||'').localeCompare(a.data||'')).map(d=>[d.id,d.nome+(d.data?', '+D(d.data):'')]),'','Ligar um já guardado');
    $('[data-docs]',f).innerHTML=docs.map(id=>`<div class="ln"><span>${esc(Cad.nome('documents',id))}</span><button type="button" data-solta="${esc(id)}">Tirar</button></div>`).join('');f.dataset.docs=JSON.stringify(docs);
    $$('[data-solta]',f).forEach(x=>x.onclick=()=>{docs=docs.filter(i=>i!==x.dataset.solta);pintaDocs()})};
   $('[data-doc]',f).onchange=ev=>{if(ev.target.value){docs.push(ev.target.value);pintaDocs()}};pintaDocs();
   $('[data-ir-docs]',f).onclick=async()=>{if(await UI.confirma('Sair sem salvar?','O que você preencheu aqui não será salvo. Se quiser, salve primeiro e ligue o documento depois.','Ir para Documentos',false)){f.closest('dialog').close();App.ir('documentos')}};
   const rot=(k,t)=>{lab(k).firstChild.nodeValue=t};
   const conta=(l,recalcula)=>{const k=n=>$(`[data-k=${n}]`,l),d=num(k('dose').value),a=num(e.area.value),t=r4(d*a);if(recalcula&&!l.dataset.mao&&t)k('qtd').value=String(t).replace('.',',');
    $('[data-ing]',l).hidden=!PULV.includes(e.tipo.value)&&!k('ingrediente').value;
    $('[data-conta]',l).textContent=d&&a?`${N(d,4)} x ${N(a)} ha = ${N(t,4)} ${k('un').value}${l.dataset.mao&&num(k('qtd').value)!==t?'. O total foi digitado à mão.':''}`:d?'Informe a área para calcular o total, ou digite o total usado.':'';k('nome').closest('label').hidden=!!k('item').value};
   const contaTodas=()=>$$('.prod',lista).forEach(l=>conta(l,true));
   const liga=(l,p)=>{if(p?.qtd&&p.qtd!==r4((p.dose||0)*(b.area||0)))l.dataset.mao=1;$('[data-tira]',l).onclick=()=>l.remove();
    l.oninput=ev=>{const k=ev.target.dataset.k;if(k==='qtd'){if(ev.target.value.trim())l.dataset.mao=1;else delete l.dataset.mao}
     if(k==='item'){const it=DB.pega('inventory_items',ev.target.value);if(it){const s=$('[data-k=un]',l),u=unid(it.un)==='t'?'kg':unid(it.un);if(u&&![...s.options].some(x=>x.value===u))s.add(new Option(u,u));if(u)s.value=u}}
     conta(l,k==='dose')};conta(l)};
   $$('.prod',lista).forEach((l,i)=>liga(l,b.produtos[i]));
   $('[data-mais-prod]',f).onclick=()=>{lista.insertAdjacentHTML('beforeend',linhaProd());liga(lista.lastElementChild);$('select',lista.lastElementChild).focus()};
   const tipo=()=>{const t=e.tipo.value,p=PULV.includes(t);for(const[k,v]of Object.entries(mostra))lab(k).hidden=!v.includes(t);prods.hidden=SEM_PRODUTO.includes(t);
    if(t==='outra'){rot('descricao','Nome da atividade');lab('tipo').after(lab('descricao'))}else{rot('descricao','Descrição');dentro.prepend(lab('descricao'))}
    if(p){prods.before(lab('objetivo'));prods.after(lab('volumeCalda'))}else dentro.prepend(lab('objetivo'),lab('volumeCalda'));
    rot('area',p||t==='adubacao'?'Área aplicada (ha)':'Área trabalhada (ha)');rot('maquina',p?'Pulverizador (opcional)':'Máquina (opcional)');rot('clima',p?'Condições registradas':'Clima');e.clima.placeholder=p?'Vento, temperatura, umidade do ar':'Sol, vento fraco, 26 graus';
    $('[data-rot-doc]',f).textContent=p?'Receita ou recomendação':'Documento';if(b.descricao&&t!=='outra')mais.open=true;contaTodas()};
   if(fixo)e.tipo.closest('label').hidden=true;
   e.tipo.onchange=tipo;tipo();confereArea();e.area.oninput=()=>{areaAuto=!e.area.value.trim();contaTodas();confereArea()};
   e.talhao.onchange=()=>{const t=Cad.talhao(e.talhao.value);if(areaAuto&&e.tipo.value!=='colheita'){e.area.value=t?.area?String(t.area).replace('.',','):'';contaTodas()}confereArea()};
   const doPeso=()=>{const p=nume(e.peso.value),s=nume(e.pesoSaca.value)||60;e.sacas.value=p>0?String(Math.round(p/s*100)/100).replace('.',','):''};e.peso.oninput=doPeso;e.pesoSaca.oninput=()=>{if(e.peso.value.trim())doPeso()};e.sacas.oninput=()=>{e.peso.value=''}},
  async salvar(v,f){const erro=t=>{UI.aviso(t,'erro');return false};for(const[k,t]of Object.entries(mostra))if(!t.includes(v.tipo))v[k]=undefined;
   const prods=SEM_PRODUTO.includes(v.tipo)?[]:$$('.prod',f).map(l=>{const k=n=>$(`[data-k=${n}]`,l).value.trim(),item=k('item');return{item,nome:item?Cad.nome('inventory_items',item):k('nome'),ingrediente:k('ingrediente')||undefined,dose:num(k('dose')),un:k('un'),qtd:num(k('qtd'))}}).filter(p=>p.item||p.nome||p.dose||p.qtd);
   if(prods.some(p=>!p.nome))return erro('Diga o nome do produto.');
   if([v.horimetro,v.volumeCalda,v.area,v.sacas,v.peso,v.umidade,v.impureza,v.populacao,v.espacamento,...prods.flatMap(p=>[p.dose,p.qtd])].some(n=>n<0))return erro('Use só números maiores que zero.');
   if(v.umidade>100||v.impureza>100)return erro('Umidade e impureza vão de 0 a 100%.');
   if(v.situacao==='feita'&&v.data>hoje())return erro('A data ainda não chegou. Deixe a situação como planejada.');
   if(v.tipo==='colheita'){if(v.pesoSaca===null)v.pesoSaca=60;if(!(v.pesoSaca>0))return erro('O peso da saca precisa ser maior que zero.');if([v.desconto,v.perdas].some(n=>n<0))return erro('Use só números maiores que zero.');if(v.fim&&v.fim<v.data)return erro('O fim não pode ser antes do começo.');
    const kg=v.peso>0?v.peso:v.sacas>0?r4(v.sacas*v.pesoSaca):null;v.peso=kg;v.sacas=kg?r4(kg/60):null}
   if(v.tipo==='colheita'&&v.situacao==='feita'&&!(v.sacas>0))return erro('Informe as sacas ou o peso da carga.');
   if(jaBaixou&&v.situacao!=='feita')return erro('Esta operação já deu baixa no estoque. Desfaça a baixa antes de voltar para planejada.');
   v.docs=JSON.parse(f.dataset.docs||'[]');if(!v.docs.length&&!antes?.docs)v.docs=undefined;
   const op={...o,...v,produtos:prods};
   // Plantio feito grava variedade, população e espaçamento na ficha do talhão. Só quando algo mudou aqui, para não desfazer correção feita lá.
   const t=v.tipo==='plantio'&&v.situacao==='feita'&&v.safra&&Cad.talhao(v.talhao);
   if(t&&(antes?.situacao!=='feita'||['tipo','talhao','safra','data','variedade','populacao','espacamento'].some(k=>(antes[k]??'')!==(v[k]??'')))){const s={...t.safras?.[v.safra]};s.cultura||=Cad.safra(v.safra)?.cultura||'Soja';s.plantio=v.data;for(const k of['variedade','populacao','espacamento'])if(v[k])s[k]=v[k];
    if(!await DB.salva('fields',{id:t.id,safras:{...t.safras,[v.safra]:s}},{motivo:'Plantio registrado'}))return false}
   const salvo=await DB.salva('field_operations',op);if(!salvo)return false;
   let ok=true;if(antes&&['data','safra','talhao','maquina'].some(k=>(antes[k]||'')!==(salvo[k]||'')))for(const m of movs(salvo.id))ok=!!await DB.salva('inventory_movements',{id:m.id,data:salvo.data,safra:salvo.safra||'',talhao:salvo.talhao||'',maquina:salvo.maquina||''},{motivo:'Operação alterada'})&&ok;
   if(ok)UI.aviso(salvo.tipo==='colheita'&&salvo.situacao==='feita'?'Carga salva.':'Operação salva.');
   if(salvo.situacao==='feita'&&antes?.situacao!=='feita')setTimeout(()=>depois(salvo),60)}})}

/* depois de feita: estoque e custo */
function depois(op){const custo=()=>{if(op.tipo!=='colheita'&&!Fin.pega(pega(op.id)?.tx))perguntaCusto(op.id)};
 if(!faltaBaixar(op).length)return custo();const d=baixa(op.id);const fim=()=>{if(d.open)return;d.removeEventListener('close',fim);custo()};d.addEventListener('close',fim)}
function baixa(id){const op=pega(id),l=faltaBaixar(op).map(x=>({...x,saldo:Est.posicao(x.it.id).saldo}));
 const conv=x=>x.qtd!==null&&(op.produtos||[]).some(p=>p.item===x.it.id&&p.qtd>0&&unid(p.un)!==unid(x.it.un))?` Na operação está ${esc(x.orig.filter(Boolean).join(' + '))}, que dá ${N(x.qtd,4)} ${esc(x.it.un)}.`:'';
 const nota=(x,q)=>`Saldo no estoque: ${N(x.saldo,4)} ${esc(x.it.un||'')}.`+conv(x)+(q>x.saldo?` <b class="ruim">Faltam ${N(q-x.saldo,4)} ${esc(x.it.un||'')}. O saldo vai ficar negativo.</b>`:'')+(x.qtd===null&&x.orig.some(Boolean)?` Na operação está ${esc(x.orig.filter(Boolean).join(' + '))}. Informe quanto dá em ${esc(x.it.un||'unidade do estoque')}.`:'');
 return UI.form({titulo:'Dar baixa no estoque?',sub:'Confira quanto saiu de cada produto. Deixe em branco o que não quer baixar.',rotSalvar:'Dar baixa',campos:l.map((x,i)=>({id:'q'+i,tipo:'numero',rot:esc(x.it.nome)+(x.it.un?` (${esc(x.it.un)})`:''),val:x.qtd??'',dica:nota(x,x.qtd||0),largo:1})),
  aoAbrir(f){l.forEach((x,i)=>{const e=f.elements['q'+i];e.oninput=()=>{$('small',e.closest('label')).innerHTML=nota(x,num(e.value))}})},
  async salvar(v,f){const qs=l.map((x,i)=>num(f.elements['q'+i].value));if(!qs.some(q=>q>0)||qs.some(q=>q<0)){UI.aviso('Informe a quantidade que saiu, ou toque em Cancelar.','erro');return false}
   const at=pega(id);if(!at)return true;for(const[i,x]of l.entries()){if(!(qs[i]>0)||movs(id).some(m=>m.item===x.it.id))continue; // código fixo por operação e item: a mesma baixa nunca entra duas vezes
    if(!await Est.mover({id:'op-'+id+'-'+x.it.id,item:x.it.id,tipo:'saida',qtd:qs[i],data:at.data,op:id,safra:at.safra||'',talhao:at.talhao||'',maquina:at.maquina||'',obs:nomeTipo(at)}))return false}
   UI.aviso('Baixa feita no estoque.')}})}
async function devolve(id){for(const m of movs(id))if(!await DB.apaga('inventory_movements',m.id,{motivo:'Baixa da operação desfeita'}))return false;return true}
function perguntaCusto(id){UI.dialogo(`<h2>Teve gasto com o serviço?</h2><p class="mut">Por exemplo, aplicação contratada, diária ou frete. Os produtos do estoque já entraram como gasto na compra, não lance de novo.</p><div class="ac fim"><button data-c>Agora não</button><button class="go" data-l>Lançar custo</button></div>`,d=>{$('[data-l]',d).onclick=()=>{d.close();lancaCusto(id)}})}
function lancaCusto(id){const o=pega(id);if(!o)return;Lanc.form({tipo:'despesa',desc:nomeTipo(o)+(o.talhao?', talhão '+talhaoDe(o):''),cat:CAT[o.tipo]||'lavoura-outros',dep:'lavoura',cultura:Cad.safra(o.safra)?.cultura||'',data:o.data,safra:o.safra||'',talhao:o.talhao||'',maquina:o.maquina||''},
 {aoSalvar:async tx=>{if(tx?.id&&pega(id)&&await DB.salva('field_operations',{id,tx:tx.id},{motivo:'Custo ligado'}))UI.aviso('Custo lançado e ligado à operação.')}})}
async function apaga(o){const n=movs(o.id).length,tx=Fin.pega(o.tx);
 if(!await UI.confirma('Apagar esta operação?',[nomeTipo(o)+' de '+D(o.data)+'.',n?'O que saiu do estoque por ela volta para o saldo.':'',tx?'O custo de '+R(tx.valor)+' continua no financeiro. Se quiser, apague o lançamento por lá.':'',o.tipo==='plantio'&&o.talhao?'A variedade anotada na ficha do talhão continua lá.':''].filter(Boolean).join(' '),'Apagar'))return;
 if(!await devolve(o.id)||!await DB.apaga('field_operations',o.id))return;UI.aviso('Operação apagada.');App.ir(o.tipo==='colheita'?'colheita':'operacoes')}

/* telas */
const opsSafra=v=>`<option value="">Todas as safras</option>${UI.ops([...Cad.safras().map(s=>[s.id,'Safra '+s.nome]),['-','Sem safra']],v)}`;
function lista(el){const S=F.safra??Cad.safraAtiva()?.id??'',todas=DB.lista('field_operations');
 const l=daSafra(todas,S).filter(o=>(!F.tipo||o.tipo===F.tipo)&&(!F.talhao||(F.talhao==='-'?!o.talhao:o.talhao===F.talhao))&&(!F.sit||(F.sit==='atrasada'?atrasada(o):o.situacao===F.sit))).sort((a,b)=>b.data.localeCompare(a.data)||(b.criadoEm||'').localeCompare(a.criadoEm||'')),at=l.filter(atrasada).reverse(),resto=l.filter(o=>!atrasada(o)),sem=S&&S!=='-'?todas.filter(o=>!o.safra).length:0;
 el.innerHTML=UI.cab('Operações','Caderno de campo: o que foi feito e o que está planejado.',`<a class="bt" href="#operacoes-aplicacoes">Aplicações por talhão</a><button class="go" data-novo>${ico('add')}Registrar operação</button>`)
 +`<div class="filtro"><select data-f="safra" aria-label="Safra">${opsSafra(S)}</select><select data-f="tipo" aria-label="Tipo de operação">${UI.ops(Object.entries(TIPOS),F.tipo,'Todos os tipos')}</select><select data-f="talhao" aria-label="Talhão">${UI.opsDe('fields',F.talhao,'Todos os talhões')}<option value="-" ${F.talhao==='-'?'selected':''}>Sem talhão</option></select><select data-f="sit" aria-label="Situação">${UI.ops([['planejada','Planejadas'],['atrasada','Atrasadas'],['feita','Feitas']],F.sit,'Todas as situações')}</select></div>`
 +(at.length?`<section class="cx atraso"><h2>${at.length===1?'1 operação atrasada':at.length+' operações atrasadas'}</h2><div>${at.map(o=>{const n=diasEntre(o.data,hoje());return`<div class="ln"><a href="#operacoes-${esc(o.id)}">${esc(nomeTipo(o))}<small>${[talhaoDe(o)&&'Talhão '+esc(talhaoDe(o)),`era para ${D(o.data)}, há ${n} ${n===1?'dia':'dias'}`].filter(Boolean).join(', ')}</small></a><button data-feita="${esc(o.id)}">Marcar como feita</button></div>`}).join('')}</div></section>`:'')
 +(resto.length||!at.length?UI.tabela([{t:'Operação',p:1,c:o=>`${esc(nomeTipo(o))}<small>${esc((o.produtos||[]).map(nomeProd).join(', ')||(o.tipo==='colheita'&&o.sacas?N(o.sacas)+' sacas':o.variedade||''))}</small>`},{t:'Data',c:o=>D(o.data)},{t:'Talhão',c:o=>esc(talhaoDe(o))},{t:'Área',n:1,c:o=>o.area?N(o.area)+' ha':''},{t:'Situação',c:sitEtq}],resto,{id:'ops',ir:o=>'operacoes-'+o.id,vazio:todas.length?'Nenhuma operação com esses filtros.':'Nenhuma operação anotada ainda. Registre a primeira: plantio, adubação, pulverização ou o que está planejado.'}):'')
 +(sem?`<p class="mut">${sem===1?'Há 1 operação':'Há '+sem+' operações'} sem safra. <button class="lk" data-sem>Ver</button></p>`:'');
 $$('[data-f]',el).forEach(e=>e.onchange=()=>{F[e.dataset.f]=e.value;App.pinta()});$('[data-novo]',el).onclick=()=>form({safra:S==='-'?'':S||Cad.safraAtiva()?.id||'',talhao:F.talhao==='-'?'':F.talhao});
 $$('[data-feita]',el).forEach(b=>b.onclick=()=>concluir(b.dataset.feita));if(sem)$('[data-sem]',el).onclick=()=>{Object.assign(F,{safra:'-',tipo:'',talhao:'',sit:''});App.pinta()}}
const concluir=id=>{const o=pega(id);if(o)form({...o,situacao:'feita',data:o.data>hoje()||atrasada(o)?hoje():o.data},{rot:'Marcar como feita'})};
function ficha(el,id){const o=pega(id);if(!o){el.innerHTML=UI.cab('Operação')+UI.vazio('Não encontrei esta operação. Ela pode ter sido apagada.','<a class="bt" href="#operacoes">Ver operações</a>');return}
 const ms=movs(id),falta=o.situacao==='feita'?faltaBaixar(o):[],tx=Fin.pega(o.tx),dif=doEstoque(o).filter(x=>x.qtd!==null&&ms.some(m=>m.item===x.it.id)&&Math.abs(soma(ms.filter(m=>m.item===x.it.id),m=>m.qtd)-x.qtd)>.001);
 const lk=(h,n)=>n?`<a href="#${esc(h)}">${esc(n)}</a>`:'',un=(v,u)=>v||v===0?N(v,4)+u:'';
 const dados=[['Data',D(o.data)],['Safra',o.safra?lk('lavouras-'+o.safra,Cad.safra(o.safra)?.nome||o.safra):''],['Talhão',o.talhao?lk('talhoes-'+o.talhao,talhaoDe(o)):''],['Descrição',o.tipo!=='outra'?esc(o.descricao||''):''],['Área',o.area?N(o.area)+' ha':''],['Objetivo',esc(o.objetivo||'')],['Volume de calda',un(o.volumeCalda,' L por ha')],['Formulação',esc(o.formulacao||'')],['Método',esc(o.metodo||'')],['Etapa da cultura',esc(o.etapa||'')],['Máquina',o.maquina?lk('maquinas-'+o.maquina,Cad.nome('machines',o.maquina)||'Máquina removida'):''],['Horímetro',un(o.horimetro,'')],['Variedade',esc(o.variedade||'')],['População',o.populacao?N(o.populacao)+' plantas por ha':''],['Espaçamento',o.espacamento?N(o.espacamento)+' cm':''],['Sacas',o.sacas?N(o.sacas)+(o.peso?` (${N(o.peso)} kg dividido por 60)`:''):''],['Umidade',un(o.umidade,'%')],['Impureza',un(o.impureza,'%')],['Destino',esc(o.destino||'')],['Peso líquido',o.tipo==='colheita'&&o.peso?N(o.peso,0)+' kg':''],['Peso da saca',o.tipo==='colheita'&&o.pesoSaca?N(o.pesoSaca)+' kg':''],['Descontos',o.desconto?N(o.desconto,0)+' kg':''],['Perdas',o.perdas?N(o.perdas,0)+' kg':''],['Fim',D(o.fim)],['Operador',esc(o.responsavel||'')],[PULV.includes(o.tipo)?'Condições registradas':'Clima',esc(o.clima||'')],['Observação',esc(o.obs||'').replace(/\n/g,'<br>')]].filter(x=>x[1]);
 el.innerHTML=UI.cab(esc(nomeTipo(o)),sitEtq(o),`${o.situacao==='planejada'?`<button class="go" data-feita>${ico('ok')}Marcar como feita</button>`:''}<button data-ed>${ico('editar')}Editar</button><button class="perigo" data-ap>${ico('lixo')}Apagar</button>`)
 +`<dl class="cx dados">${dados.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`
 +(o.produtos?.length?`<section><h2>Produtos usados</h2>${UI.tabela([{t:'Produto',p:1,c:p=>(p.item&&DB.pega('inventory_items',p.item)?lk('estoque-'+p.item,nomeProd(p)):esc(nomeProd(p))+'<small>Fora do estoque</small>')+(p.ingrediente?`<small>Ingrediente ativo: ${esc(p.ingrediente)}</small>`:'')},{t:'Dose',c:p=>esc(doseTxt(p))},{t:'Total',n:1,c:p=>p.qtd?esc(N(p.qtd,4)+' '+(p.un||'')):''}],o.produtos,{id:'prods'})}</section>`:'')
 +(ms.length||falta.length?`<section><h2>Baixa no estoque</h2>${ms.length?UI.tabela([{t:'Item',p:1,c:m=>lk('estoque-'+m.item,Cad.nome('inventory_items',m.item)||'Item removido')},{t:'Data',c:m=>D(m.data)},{t:'Saiu',n:1,c:m=>esc(N(m.qtd,4)+' '+(DB.pega('inventory_items',m.item)?.un||''))},{t:'Valor',n:1,c:m=>m.custoUn?R(m.qtd*m.custoUn):'Sem preço de compra'}],ms,{id:'movs'})+'<p class="mut">Valor pelo custo médio de compra, só para consulta. O gasto já foi contado na compra.</p>':''}${dif.map(x=>`<p class="ruim">${esc(x.it.nome)}: a operação diz ${N(x.qtd,4)} ${esc(x.it.un||'')}, mas a baixa foi outra. Se estiver errado, desfaça a baixa e faça de novo.</p>`).join('')}${falta.length?`<p>Ainda sem baixa: ${esc(falta.map(x=>x.it.nome).join(', '))}.</p>`:''}<div class="ac">${falta.length?'<button class="go" data-bx>Dar baixa</button>':''}${ms.length?'<button data-desf>Desfazer baixa</button>':''}</div></section>`:'')
 +(docsDe(o).length||PULV.includes(o.tipo)?`<section><h2>${PULV.includes(o.tipo)?'Receita e documentos':'Documentos'}</h2>${docsDe(o).map(d=>`<div class="ln"><a href="#documentos-${esc(d.id)}">${esc(d.nome)}</a></div>`).join('')||'<p class="mut">Nenhum documento ligado. Toque em Editar para ligar um já guardado.</p>'}<p><a href="#documentos">Guardar arquivo em Documentos</a></p></section>`:'')
 +`<section><h2>Custo do serviço</h2>${tx?UI.tabTx([tx],{id:'custo'}):`<p class="mut">Nenhum custo ligado. Lance aqui só o serviço, como aplicação contratada ou frete.</p><button data-custo>Lançar custo</button>`}</section><p><a href="#${o.tipo==='colheita'?'colheita">Voltar para a colheita':'operacoes">Voltar para as operações'}</a></p>`;
 const on=(s,f)=>{const b=$(s,el);if(b)b.onclick=f};on('[data-feita]',()=>concluir(id));on('[data-ed]',()=>form(o));on('[data-ap]',()=>apaga(o));on('[data-bx]',()=>baixa(id));on('[data-custo]',()=>lancaCusto(id));
 on('[data-desf]',async()=>{if(await UI.confirma('Desfazer a baixa?','O que saiu volta para o saldo do estoque.','Desfazer')&&await devolve(id))UI.aviso('Baixa desfeita. O saldo voltou.')})}
function csvAplic(nome,ops){return UI.csv(nome,[['Talhão','Safra','Data','Operação','Objetivo','Produto','Ingrediente ativo','Formulação','Dose por ha','Unidade','Total','Volume de calda (L/ha)','Área (ha)','Máquina','Operador','Condições registradas','Método','Etapa','Receita e documentos','Receituário, carência e observação'],
 ...ops.flatMap(o=>(o.produtos?.length?o.produtos:[{}]).map(p=>[talhaoDe(o)||'Sem talhão',Cad.safra(o.safra)?.nome||'',D(o.data),nomeTipo(o),o.objetivo||'',p.nome||p.item?nomeProd(p):'',p.ingrediente||'',o.formulacao||'',p.dose||'',p.un||'',p.qtd||'',o.volumeCalda||'',o.area||'',Cad.nome('machines',o.maquina),o.responsavel||'',o.clima||'',o.metodo||'',o.etapa||'',docsDe(o).map(d=>d.nome).join(', '),o.obs||'']))])}
function aplicacoes(el){const S=A.safra??Cad.safraAtiva()?.id??'',tn=o=>talhaoDe(o)||'Sem talhão';
 const l=daSafra(DB.lista('field_operations'),S).filter(o=>o.situacao==='feita'&&(APLICA.includes(o.tipo)||(o.tipo==='plantio'&&o.produtos?.length))&&(!A.talhao||o.talhao===A.talhao)).sort((a,b)=>tn(a).localeCompare(tn(b),'pt-BR',{numeric:true})||a.data.localeCompare(b.data)).flatMap(o=>(o.produtos?.length?o.produtos:[{}]).map(p=>({o,p})));
 el.innerHTML=UI.cab('Aplicações por talhão','Tudo o que já foi aplicado, com dose e total.',`<a class="bt" href="#operacoes">Operações</a>${l.length?`<button class="go" data-csv>${ico('baixar')}Baixar planilha</button>`:''}`)+`<div class="filtro"><select data-a="safra" aria-label="Safra">${opsSafra(S)}</select><select data-a="talhao" aria-label="Talhão">${UI.opsDe('fields',A.talhao,'Todos os talhões')}</select></div>`
 +UI.tabela([{t:'Produto',p:1,c:x=>`${x.p.nome||x.p.item?esc(nomeProd(x.p)):'Produto não informado'}<small>${esc(nomeTipo(x.o))}</small>`},{t:'Talhão',c:x=>esc(tn(x.o))},{t:'Data',c:x=>D(x.o.data)},{t:'Dose',c:x=>esc(doseTxt(x.p))},{t:'Área',n:1,c:x=>x.o.area?N(x.o.area)+' ha':''},{t:'Total',n:1,c:x=>x.p.qtd?esc(N(x.p.qtd,4)+' '+(x.p.un||'')):''}],l,{id:'aplic',ir:x=>'operacoes-'+x.o.id,vazio:'Nenhuma aplicação feita com esses filtros. Registre adubação, dessecação ou pulverização em Operações.'});
 $$('[data-a]',el).forEach(e=>e.onchange=()=>{A[e.dataset.a]=e.value;App.pinta()});
 if(l.length)$('[data-csv]',el).onclick=()=>csvAplic('aplicacoes'+(A.talhao?'-talhao-'+slugId(Cad.nome('fields',A.talhao)):'')+'.csv',[...new Set(l.map(x=>x.o))])}
Pag.reg('operacoes',{titulo:'Operações',menu:'lavouras',form,concluir,baixa,csvAplic,faltaBaixar,movs,docsDe,TIPOS,nomeTipo,nomeProd,atrasada,sitEtq,doseTxt,render(el,arg){arg==='aplicacoes'?aplicacoes(el):arg?ficha(el,arg):lista(el)}});
}
