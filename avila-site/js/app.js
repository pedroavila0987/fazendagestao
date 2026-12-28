// APP: rotas (#pagina ou #pagina-argumento), menu, filtros globais e atualização da tela.
const Pag={m:{},
 // Pag.reg('maquinas',{titulo:'Máquinas',menu:'maquinas',render(el,arg){...}})  menu = item do menu lateral que fica aceso
 reg(id,o){this.m[id]=o}};
// Menu: [id, nome, ícone, [[hash,nome],...]]
const MENU=[
 ['painel','Painel geral','painel',[]],
 ['fazenda','Fazendas','mapa',[]],
 ['safra','Safra','agenda',[]],
 ['lavouras','Lavouras','lavoura',[['lavouras','Safras'],['operacoes','Operações'],['talhoes','Talhões'],['colheita','Colheita'],['comercial','Venda da soja'],['chuvas','Chuvas']]],
 ['pecuaria','Pecuária','pecuaria',[['gado','Central da pecuária'],['pecuaria','Rebanho e lotes'],['pesagens','Pesagens'],['manejo','Manejo e sanidade'],['pastagens','Pastagens']]],
 ['financeiro','Financeiro','financeiro',[['financas','Central financeira'],['financeiro','Livro de lançamentos'],['categorias','Categorias'],['contas','A pagar e receber'],['fluxo','Fluxo de caixa'],['bancos','Bancos e caixa'],['credito','Crédito rural'],['orcamento','Orçamento'],['mapa','Mapa do dinheiro'],['importar','Importar extrato'],['documentos','Documentos']]],
 ['maquinas','Máquinas e frota','maquinas',[['maquinas','Máquinas'],['manutencoes','Manutenções'],['abastecimentos','Abastecimentos'],['patrimonio','Patrimônio']]],
 ['estoque','Estoque','estoque',[['estoque','Itens e saldo'],['movimentos','Movimentações'],['inventario','Inventário']]],
 ['estudio','Gráficos e tabelas','relatorios',[['estudio','Meus painéis'],['estudio-grafico','Criar gráfico'],['estudio-tabelas','Tabelas'],['estudio-estatistica','Estatísticas']]],
 ['relatorios','Relatórios','doc',[]],
 ['ia','Assistente','ia',[]],
 ['agenda','Tarefas e agenda','agenda',[]],
 ['config','Configurações','config',[['config','Preferências'],['regras','Regras da IA'],['backup','Backup e dados'],['auditoria','Histórico de alterações'],['equipe','Diretores e equipe'],['termos','Termos de uso'],['privacidade','Privacidade'],['ajuda','Ajuda']]]
];
const App={
 filtro:{safra:'',per:'tudo',de:'',ate:'',propriedade:''},rota:['painel',''],
 CENTRAL:{pecuaria:'gado',financeiro:'financas'}, // item do menu -> página central dele
 // Período escolhido no topo -> {de,ate}. Use App.f() para passar direto ao Fin.filtra/resumo.
 f(){const h=hoje(),a=h.slice(0,4),m=h.slice(0,7),F=this.filtro;let de='',ate='';if(F.per==='mes'){de=m+'-01';ate=maisDias(maisMeses(de,1),-1)}else if(F.per==='ano'){de=a+'-01-01';ate=a+'-12-31'}else if(F.per==='12m'){de=maisDias(maisMeses(h,-12),1);ate=h}else if(F.per==='livre'){de=F.de;ate=F.ate}return{de,ate,safra:F.safra,propriedade:F.propriedade}},
 fTexto(){const x=this.f(),p={tudo:'Todo o período',mes:'Este mês',ano:'Este ano','12m':'Últimos 12 meses',livre:(D(x.de)||'início')+' a '+(D(x.ate)||'hoje')}[this.filtro.per];return p+(x.safra?', safra '+(Cad.safra(x.safra)?.nome||''):'')+(x.propriedade?', '+Cad.nome('properties',x.propriedade):'')},
 guardaFiltro(){try{sessionStorage.setItem('avila-f',JSON.stringify(this.filtro));localStorage.setItem('avila-fazenda',this.filtro.propriedade||'')}catch{}},
 // Texto do erro para a pessoa copiar e mandar a quem cuida do site
 detalhe(e){return`<details class="det"><summary>Detalhes para quem cuida do site</summary><pre>${esc([location.hash,DB.modo,DB.erro||'',e?.stack||e?.message||e,navigator.userAgent].join('\n').slice(0,1500))}</pre><button data-cp>Copiar</button></details>`},
 ligaDetalhe(el){const b=$('[data-cp]',el);if(b)b.onclick=()=>navigator.clipboard.writeText($('pre',el).textContent).then(()=>UI.aviso('Copiado.'),()=>UI.aviso('Selecione o texto e copie.','erro'))},
 ir(h){if(location.hash==='#'+h)this.pinta();else location.hash=h},
 le(){const h=decodeURIComponent(location.hash.slice(1))||(this.entrou()?'painel':'capa'),i=h.indexOf('-');this.rota=i<0?[h,'']:[h.slice(0,i),h.slice(i+1)];if(!Pag.m[this.rota[0]])this.rota=['painel',''];if(window.AVILA&&!AVILA.eu&&!Pag.m[this.rota[0]].livre)this.rota=['capa','entrar']},
 pinta(){this.velho=false;this.le();const[id,arg]=this.rota,p=Pag.m[id],v=$('#view');if(!p){v.innerHTML=UI.vazio('Esta página ainda não existe.');return}
  const mn=p.menu||id;$$('#lado [data-m]').forEach(a=>{const on=a.dataset.m===mn;a.parentElement.classList.toggle('on',on)});const exato=!!arg&&$$('#lado .sub a').some(a=>a.getAttribute('href')==='#'+id+'-'+arg);$$('#lado a[href],#pe a[href]').forEach(a=>{const h=a.getAttribute('href').slice(1);(h===id&&!exato)||(exato&&h===id+'-'+arg)||(a.dataset.m===mn&&!MENU.find(m=>m[0]===mn)?.[3].length)||(a.closest('#pe')&&(h===mn||h===this.CENTRAL[mn]))?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  UI._g=[];const y=scrollY,mesma=this._u===id+'-'+arg,el=document.createElement('div');el.className='pag pag-'+id;v.replaceChildren(el);this.filtros(p);document.body.classList.toggle('so-capa',!!p.solta);
  if(DB.modo==='espera'&&!p.livre){el.innerHTML='<p class="mut esp">Abrindo o banco de dados…</p>';return}
  try{p.render(el,arg)}catch(e){console.error(e);el.innerHTML=UI.cab(esc(p.titulo||''))+UI.vazio('Esta página encontrou um erro. Os seus dados não foram alterados.','<button data-re>Tentar de novo</button><a class="bt" href="#painel">Ir para o painel</a>')+this.detalhe(e);$('[data-re]',el).onclick=()=>this.pinta();this.ligaDetalhe(el)}
  UI._desenha();document.title=(typeof p.titulo==='string'?p.titulo+' | ':'')+'Grupo Avila Rural';if(!mesma){UI._lim={};scrollTo(0,0)}else scrollTo(0,y);this._u=id+'-'+arg},
 // Atualiza quando o banco muda, sem atrapalhar quem está digitando.
 atualiza(){clearTimeout(this._a);this._a=setTimeout(()=>{const a=document.activeElement;if(a&&a.closest?.('#view')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.type!=='checkbox'){this.velho=true;return}this.pinta()},60)},
 // Páginas com usaFiltro:true mostram a barra de período e safra
 filtros(p){const b=$('#filtros');b.hidden=!p.usaFiltro&&!p.usaFazenda;if(b.hidden)return;if(!p.usaFiltro){b.innerHTML=Faz.seletor();return Faz.liga(b)}const F=this.filtro;b.innerHTML=`<select id="fx-per" aria-label="Período">${UI.ops([['tudo','Todo o período'],['mes','Este mês'],['ano','Este ano'],['12m','Últimos 12 meses'],['livre','Escolher datas']],F.per)}</select>${F.per==='livre'?`<input type="date" id="fx-de" aria-label="De" value="${F.de}"><input type="date" id="fx-ate" aria-label="Até" value="${F.ate}">`:''}<select id="fx-safra" aria-label="Safra">${UI.opsSafra(F.safra,'Todas as safras')}</select>${Faz.seletor()}`;Faz.liga(b);
  $$('[id^=fx-]',b).forEach(e=>e.onchange=()=>{F[e.id.slice(3)]=e.value;try{App.guardaFiltro()}catch{}this.pinta()})},
 estado(){$('#sync').textContent=DB.txt||'Conectando…';const fx=$('#faixa');fx.hidden=!(DB.modo==='memoria'||DB.modo==='erro');if(!fx.hidden){fx.innerHTML=`<p>${DB.modo==='erro'?'Perdi a conexão com o banco de dados. O que já estava salvo continua guardado. Confira a internet.':'O banco de dados não respondeu. Nada do que você digitar agora será salvo.'}</p><button>Tentar de novo</button>`;const b=$('button',fx);if(b)b.onclick=()=>DB.religa?DB.religa():location.reload()}else if(window.AVILA_LOCAL&&DB.modo==='nuvem'){let v;try{v=localStorage.getItem('avila-local-visto')}catch{}if(!v){fx.className='info';fx.hidden=false;fx.innerHTML='<p><b>Modo neste aparelho.</b> Tudo fica salvo só neste navegador e não aparece em outro. Baixe um backup toda semana.</p><span class="ac"><a class="bt" href="#backup">Fazer backup</a><button>Entendi</button></span>';$('button',fx).onclick=()=>{try{localStorage.setItem('avila-local-visto','1')}catch{}fx.hidden=true}}}if(DB.modo!=='espera')this.pinta()},
 menu(){$('#lado nav').innerHTML=MENU.map(([id,n,ic,sub])=>`<div class="gr"><a href="#${this.CENTRAL[id]||id}" data-m="${id}">${ico(ic)}<span>${n}</span></a>${sub.length?`<div class="sub">${sub.map(([h,x])=>`<a href="#${h}">${x}</a>`).join('')}</div>`:''}</div>`).join('');
  $('#pe').innerHTML=`<a href="#painel">${ico('painel')}Painel</a><a href="#gado">${ico('pecuaria')}Pecuária</a><button id="pe-novo" aria-label="Novo lançamento">${ico('add')}</button><a href="#financas">${ico('financeiro')}Financeiro</a><button id="pe-mais">${ico('mais')}Mais</button>`;
  $('#pe-mais').onclick=()=>UI.dialogo(`<div class="cab"><h2>Todas as áreas</h2><button data-c>Fechar</button></div><div class="tudo">${MENU.map(([id,n,ic,sub])=>`<section><a class="t" href="#${this.CENTRAL[id]||id}">${ico(ic)}${n}</a>${sub.filter(s=>s[0]!==(this.CENTRAL[id]||id)).map(([h,x])=>`<a href="#${h}">${x}</a>`).join('')}</section>`).join('')}</div>`,d=>$$('a',d).forEach(a=>a.addEventListener('click',()=>d.close())));
  for(const b of['#pe-novo','#novo'])$(b).onclick=()=>Lanc.abrir()},
 // A capa aparece na primeira visita deste navegador; depois o site abre direto no painel.
 entrou(){try{return localStorage.getItem('avila-entrou')==='1'}catch{return true}},
 marcaEntrada(){try{localStorage.setItem('avila-entrou','1')}catch{}},
 liga(){try{Object.assign(this.filtro,JSON.parse(sessionStorage.getItem('avila-f')||'{}'));this.filtro.propriedade||=localStorage.getItem('avila-fazenda')||''}catch{}this.menu();addEventListener('hashchange',()=>this.pinta());DB.ouv.push(()=>this.atualiza());
  document.addEventListener('click',e=>{const m=e.target.closest('[data-mais]');if(m){(UI._lim??={})[m.dataset.mais]=+m.dataset.q;return this.pinta()}const l=e.target.closest('[data-ir]');if(l&&!e.target.closest('a,button:not([data-ir]),input,select,label'))this.ir(l.dataset.ir)});
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches?.('tr[data-ir]'))this.ir(e.target.dataset.ir)});
  $('#view').addEventListener('focusout',()=>setTimeout(()=>{if(this.velho)this.atualiza()},150));
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>UI._desenha(),120)});this.estado();if(DB.modo==='espera')this.pinta();DB.liga()}
};
