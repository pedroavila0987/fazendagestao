// REGRAS DE CLASSIFICAÇÃO: "sempre que aparecer esta expressão, use esta categoria". #regras (lista e teste) e #regras-<id> (ficha com histórico).
{
let teste='';
const usos=n=>!n?'Ainda não usada':n===1?'1 vez':N(n,0)+' vezes';
const catHtml=id=>{const c=Cad.cat(id);return c.tipo?`${esc(c.nome)}<small>${esc(c.tipo==='neutro'?'Banco (não é gasto)':(DEPS[c.dep]?.n||'')+', '+c.grupo)}</small>`:'<span class="ruim">Categoria não existe mais</span>'};
function editar(g){UI.form({titulo:g?'Editar regra':'Nova regra',sub:'Quando a expressão aparecer na frase ou no extrato, o aplicativo sugere a categoria. Você sempre confere antes de salvar.',
 campos:[{id:'pal',rot:'Expressão',obrig:1,largo:1,val:g?.pal,ph:'Ex.: posto da vila',dica:'Pode ser uma palavra ou o nome que aparece no extrato. Não faz diferença usar acento ou maiúscula.'},{id:'cat',rot:'Categoria',tipo:'cat',obrig:1,largo:1,val:g?.cat},{id:'ativa',rot:'Regra ligada',tipo:'check',val:g?g.ativa!==false:true,largo:1}],
 excluir:g&&(()=>apagar(g)),
 async salvar(v){const f=frase(v.pal);if(!f){UI.aviso('Use uma expressão com pelo menos uma palavra de verdade.','erro');return false}
  const igual=DB.lista('classification_rules').find(x=>x.id!==g?.id&&frase(x.pal)===f);if(igual){UI.aviso('Já existe uma regra para "'+igual.pal+'". Edite aquela.','erro');return false}
  if(!await DB.salva('classification_rules',g?{id:g.id,...v}:{...v,usos:0,origem:'manual'}))return false;UI.aviso('Regra salva.')}})}
async function apagar(g){if(!await UI.confirma('Apagar esta regra?','A expressão "'+g.pal+'" deixa de sugerir a categoria. Os lançamentos já salvos não mudam.','Apagar regra'))return false;
 if(!await DB.apaga('classification_rules',g.id))return false;UI.aviso('Regra apagada.');if(App.rota[1])App.ir('regras')}
async function liga(id){const g=DB.pega('classification_rules',id),on=g.ativa===false;if(await DB.salva('classification_rules',{id,ativa:on}))UI.aviso(on?'Regra ligada.':'Regra desligada.')}

// O que o aplicativo entende de uma frase
function entende(txt){if(!txt.trim())return'<p class="mut">Escreva uma frase para ver o que o aplicativo entende. Nada é salvo aqui.</p>';
 return leTudo(txt).map(r=>{const c=Cad.cat(r.cat),f=' '+frase(r.texto)+' ',g=r.como==='regra'&&DB.lista('classification_rules').filter(x=>x.ativa!==false&&x.pal&&x.cat===r.cat&&f.includes(' '+frase(x.pal)+' ')).sort((a,b)=>b.pal.length-a.pal.length)[0];
  const l=[['Valor',r.valor?R(r.valor):'<span class="ruim">não encontrei</span>'],['Tipo',esc({despesa:'Despesa',receita:'Receita',entrada:'Entrada no banco',saida:'Saída do banco',transferencia:'Transferência'}[r.tipo])],
  ['Categoria',r.cat?esc(c.nome)+`<small>${g?'Pela regra "'+esc(g.pal)+'"':r.como==='regra'?'Por uma regra sua':r.como==='palavra'?'Pelas palavras-chave da categoria':'Pela máquina citada'}</small>`:'<span class="ruim">não encontrei</span>'],
  r.outras.length&&['Também pode ser',esc(r.outras.map(x=>Cad.cat(x).nome).join(', '))],r.dep&&['Departamento',esc(DEPS[r.dep]?.n)],['Data',D(r.data)+(r.dataDita?'':'<small>Hoje, porque a frase não diz</small>')],
  (r.safra||r.safraDita)&&['Safra',esc(Cad.safra(r.safra)?.nome||r.safraDita)+(r.safraSugerida?'<small>Sugerida pelas suas preferências</small>':!r.safra?'<small>Ainda não cadastrada</small>':'')],
  (r.maquina||r.maqTxt)&&['Máquina',r.maquina?esc(Cad.nome('machines',r.maquina)):esc(r.maqTxt)+'<small>Não está no cadastro</small>'],(r.talhao||r.talhaoTxt)&&['Talhão',r.talhao?esc(Cad.nome('fields',r.talhao)):esc(r.talhaoTxt)+'<small>Não está no cadastro</small>'],
  r.lote&&['Lote',esc(Cad.nome('livestock_lots',r.lote))],r.qtd&&['Quantidade',N(r.qtd)+' '+esc(r.un)],['Pagamento',r.nParcelas>1?r.nParcelas+' parcelas em aberto':r.pago?'Já pago':'Em aberto'+(r.vencimento?', vence '+D(r.vencimento):'')]].filter(Boolean);
  return`<dl class="leu">${l.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`}).join('')}

function lista(el){const l=[...DB.lista('classification_rules')].sort((a,b)=>String(a.pal).localeCompare(String(b.pal),'pt-BR')),bt=`<button class="go" data-novo>${ico('add')}Nova regra</button>`;
 el.innerHTML=UI.cab('Regras da IA','Ensine o aplicativo: quando aparecer uma expressão, ele sugere a categoria certa.',l.length?bt:'')
 +`<section class="cx"><h2>Testar uma frase</h2><label class="mut" for="rg-t">Escreva como você escreveria no lançamento</label><input id="rg-t" value="${esc(teste)}" autocomplete="off" placeholder="Ex.: paguei 450 no posto da vila"><div data-r aria-live="polite">${entende(teste)}</div></section>`
 +`<section><h2>Suas regras</h2>${l.length?UI.tabela([{t:'Expressão',p:1,c:g=>esc(g.pal)},{t:'Categoria',c:g=>catHtml(g.cat)},{t:'Usos',c:g=>usos(g.usos)},{t:'Situação',c:g=>`<button data-liga="${esc(g.id)}" aria-pressed="${g.ativa!==false}">${g.ativa!==false?'Ligada':'Desligada'}</button>`},{t:'',c:g=>`<button data-ed="${esc(g.id)}">Editar</button>`}],l,{ir:g=>'regras-'+g.id,id:'regras'}):UI.vazio('Nenhuma regra criada. Sem regra, o aplicativo usa as palavras-chave de cada categoria. Uma regra sua vale mais que elas.',bt+'<a class="bt" href="#config-categorias">Ver palavras-chave</a>')}</section>`;
 $('#rg-t',el).oninput=e=>{teste=e.target.value;$('[data-r]',el).innerHTML=entende(teste)};
 $$('[data-novo]',el).forEach(b=>b.onclick=()=>editar());$$('[data-ed]',el).forEach(b=>b.onclick=()=>editar(DB.pega('classification_rules',b.dataset.ed)));$$('[data-liga]',el).forEach(b=>b.onclick=()=>liga(b.dataset.liga))}

function ficha(el,id){const g=DB.pega('classification_rules',id),H=Pag.m.auditoria.humano;
 el.innerHTML=(g?UI.cab(esc(g.pal),g.ativa!==false?'Regra ligada':'Regra desligada',`<a class="bt" href="#regras">${ico('volta')}Regras</a><button data-liga>${g.ativa!==false?'Desligar':'Ligar'}</button><button class="go" data-ed>Editar</button>`)
 +`<div class="cx"><div class="ln"><span>Categoria</span><b>${catHtml(g.cat)}</b></div><div class="ln"><span>Usos</span><b>${usos(g.usos)}</b></div><div class="ln"><span>De onde veio</span><b>${esc({manual:'Criada por você',correcao:'De uma correção sua'}[g.origem]||(g.origem?H.valor('origem',g.origem):'Não informado'))}</b></div><div class="ln"><span>Criada em</span><b>${g.criadoEm?H.quando(g.criadoEm):'Não informado'}</b></div></div>`
 :UI.cab('Regra não encontrada','Ela pode ter sido apagada. O histórico continua abaixo.','<a class="bt" href="#regras">Ver as regras</a>'))+'<section><h2>Histórico desta regra</h2><div data-h><p class="mut">Lendo o histórico…</p></div></section>';
 if(g){$('[data-ed]',el).onclick=()=>editar(g);$('[data-liga]',el).onclick=()=>liga(id)}
 Pag.m.auditoria.busca().then(l=>{const d=$('[data-h]',el);if(d.isConnected)d.innerHTML=UI.tabela([{t:'Quando',c:e=>H.quando(e.em)},{t:'O que mudou',p:1,c:e=>e.acao==='alterou'?H.mudancas(e).map(k=>esc(`${k==='pal'?'Expressão':H.campo(k)}: de ${H.guardado(k,e.dif[k][0])} para ${H.guardado(k,e.dif[k][1])}`)).join('<br>'):e.acao==='apagou'?'Regra apagada':'Regra criada'}],l.filter(e=>e.col==='classification_rules'&&e.reg===id),{ir:e=>'auditoria-'+e.id,id:'rh',vazio:'Nenhuma alteração guardada para esta regra.'})})}

Pag.reg('regras',{titulo:'Regras da IA',menu:'config',render(el,arg){arg?ficha(el,arg):lista(el)}});
}
