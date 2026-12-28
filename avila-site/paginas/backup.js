// BACKUP E DADOS: #backup (baixar, uso), #backup-restaurar, #backup-verificar, #backup-apagar.
{
const VERSAO=1,LIMITE=25000,APP='grupo-avila-rural';
const H=()=>Pag.m.auditoria.humano,espera=ms=>new Promise(r=>setTimeout(r,ms));
const plural=(n,a,b)=>N(n,0)+' '+(n===1?a:b);
const volta=`<a class="bt" href="#backup">${ico('volta')}Backup</a>`;
// A marca do último backup sozinha não é dado da fazenda.
const soMarca=o=>Object.keys(o).every(k=>['id','ultimoBackup','criadoEm','atualizadoEm'].includes(k));
const total=()=>soma(DB.COLS,c=>DB.lista(c).filter(o=>c!=='settings'||!soMarca(o)).length);
const carimbo=()=>{const d=new Date();return hoje()+'-'+String(d.getHours()).padStart(2,'0')+String(d.getMinutes()).padStart(2,'0')};

/* ---------- baixar ---------- */
async function baixaJson(nome='backup-fazenda'){if(!DB.pronto())return false;
 const col={};for(const c of DB.COLS)col[c]=DB.lista(c);const auditoria=await DB.auditoria();
 const b={app:APP,versao:VERSAO,geradoEm:new Date().toISOString(),data:hoje(),contagem:Object.fromEntries(DB.COLS.map(c=>[c,col[c].length])),aviso:'Fotos e arquivos de documentos não estão neste backup, só os dados deles.',colecoes:col,auditoria};
 if(!await UI.baixar(nome+'-'+carimbo()+'.json',JSON.stringify(b),'application/json'))return false;
 await DB.salva('settings',{id:'geral',ultimoBackup:hoje()},{quieto:true});return true}

// Uma aba por tipo. Dinheiro sai em reais; vínculos saem com o nome.
function abas(){const h=H(),cel=(k,v)=>v===undefined||v===null||v===''?'':h.DINHEIRO.has(k)&&typeof v==='number'?Math.round(v)/100:typeof v==='number'?v:h.valor(k,v).replace(/^vazio$/,'');
 const l=DB.COLS.filter(c=>DB.lista(c).length).map(c=>{const ks=[...new Set(DB.lista(c).flatMap(o=>Object.keys(o)))].filter(k=>k!=='descNorm').sort((a,b)=>(b==='id')-(a==='id')||(a.endsWith('Em')-b.endsWith('Em')));return{nome:h.tipos(c),linhas:[ks.map(k=>h.campo(k)),...DB.lista(c).map(o=>ks.map(k=>cel(k,o[k])))]}});
 const t=Fin.todos(),pc=t.flatMap(x=>(x.parcelas||[]).flatMap(p=>(p.pags?.length?p.pags:[null]).map(g=>[x.id,x.desc,p.n||1,D(p.venc),p.valor/100,g?D(g.data):'',g?g.valor/100:'',g?Cad.nome('accounts',g.conta):'',g?.forma||'']))),rt=t.filter(x=>x.rateio?.length).flatMap(x=>Fin.partes(x).map(p=>[x.id,x.desc,p.valor/100,Cad.cat(p.cat).nome,DEPS[p.dep]?.n||'',Cad.safra(p.safra)?.nome||'',Cad.nome('machines',p.maquina),Cad.nome('fields',p.talhao),Cad.nome('livestock_lots',p.lote)]));
 if(pc.length)l.push({nome:'Parcelas e pagamentos',linhas:[['Código do lançamento','Descrição','Parcela','Vencimento','Valor da parcela','Pago em','Valor pago','Conta','Forma'],...pc]});
 if(rt.length)l.push({nome:'Divisões',linhas:[['Código do lançamento','Descrição','Valor','Categoria','Departamento','Safra','Máquina','Talhão','Lote'],...rt]});return l}
async function baixaPlanilha(){if(!DB.pronto())return;const l=abas();if(!l.length)return UI.aviso('Ainda não há dados para baixar.');
 if(typeof Exporta!=='undefined'&&Exporta.xlsx)return Exporta.xlsx('dados-fazenda-'+hoje()+'.xlsx',l);
 const d=UI.dialogo(`<div class="cab"><h2>Baixar em planilha</h2><button data-c>Fechar</button></div><p class="mut">Um arquivo para cada tipo de dado. Abre no Excel.</p><div>${l.map((a,i)=>`<div class="ln"><span>${esc(a.nome)}<small>${plural(a.linhas.length-1,'linha','linhas')}</small></span><button data-i="${i}">Baixar</button></div>`).join('')}</div><div class="ac fim"><button class="go" data-t>Baixar todos</button></div>`);
 const um=a=>UI.csv(slugId(a.nome)+'-'+hoje()+'.csv',a.linhas);$$('[data-i]',d).forEach(b=>b.onclick=()=>um(l[b.dataset.i]));
 $('[data-t]',d).onclick=async e=>{e.target.disabled=true;for(const a of l){if(!await um(a))break;await espera(300)}e.target.disabled=false}}

function inicio(el){const u=DB.conf().ultimoBackup,dias=u?diasEntre(u,hoje()):null,n=total(),arqs=DB.lista('documents').filter(d=>d.arquivo).length;
 el.innerHTML=UI.cab('Backup e dados','O backup é uma cópia dos seus dados que você guarda no celular, no computador ou no e-mail.')
 +UI.kpis([{rot:'Último backup',val:u?D(u):'Nenhum',sub:dias===null?'Faça o primeiro hoje':dias>30?'Faz '+dias+' dias. Hora de fazer outro':dias?'Há '+plural(dias,'dia','dias'):'Hoje',tom:dias===null||dias>30?'ruim':'bom'},{rot:'Registros guardados',val:`<span data-n>${N(n,0)}</span>`,sub:`<span data-s>de ${N(LIMITE,0)} possíveis</span>`}])
 +`<div class="duo"><section class="cx"><h2>Baixar tudo</h2><p>O arquivo de backup traz todos os cadastros, lançamentos e o histórico. É ele que serve para restaurar.</p><div class="ac"><button class="go" data-j>${ico('baixar')}Baixar backup</button><button data-p>Baixar em planilha</button></div><p class="mut">As fotos e arquivos não vão no backup${arqs?': você tem '+plural(arqs,'arquivo','arquivos')+' em <a href="#documentos">Documentos</a>. Guarde também os originais':''}.</p></section>
 <section class="cx"><h2>Espaço usado</h2><div class="barras" data-u></div><p class="mut" data-a>Contando o histórico…</p></section></div>
 <div class="cards"><a class="card" href="#backup-restaurar">${ico('volta')}<b>Restaurar</b><small>Trazer dados de um arquivo de backup</small></a><a class="card" href="#backup-verificar">${ico('ok')}<b>Verificar dados</b><small>Achar vínculos quebrados e somas que não batem</small></a><a class="card" href="#auditoria">${ico('agenda')}<b>Recuperar um registro</b><small>Pelo histórico de alterações</small></a><a class="card" href="#backup-apagar">${ico('lixo')}<b>Apagar tudo</b><small>Começar do zero</small></a></div>`;
 const bt=$('[data-j]',el);bt.onclick=async()=>{bt.disabled=true;try{if(await baixaJson())UI.aviso('Backup baixado. Guarde o arquivo em lugar seguro.')}finally{bt.disabled=false}};$('[data-p]',el).onclick=baixaPlanilha;
 const usa=n=>`<div class="bar"><span>${N(n,0)} de ${N(LIMITE,0)} registros</span><b>${N(n/LIMITE*100,1)}%</b><i><u style="width:${Math.min(100,n/LIMITE*100)}%${n>LIMITE*.8?';background:var(--ruim)':''}"></u></i></div>`;$('[data-u]',el).innerHTML=usa(n);
 Pag.m.auditoria.busca().then(l=>{if(!el.isConnected)return;const d=new Set(l.map(e=>e.dia)).size,t=n+d;$('[data-n]',el).textContent=N(t,0);$('[data-u]',el).innerHTML=usa(t);$('[data-a]',el).textContent='O histórico ocupa um registro por dia de uso: '+plural(d,'dia','dias')+'.'+(t>LIMITE*.8?' O espaço está acabando.':'')})}

/* ---------- comparar e gravar ---------- */
// Ignora datas de controle e a data do último backup, que mudam sozinhas.
const FORA=new Set(['atualizadoEm','criadoEm','ultimoBackup']);
const ordena=v=>Array.isArray(v)?v.map(ordena):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordena(v[k])])):v;
const canon=o=>JSON.stringify(ordena(Object.fromEntries(Object.entries(o).filter(([k])=>!FORA.has(k)))));
function compara(cols){return DB.COLS.filter(c=>cols[c]).map(c=>{const aqui=new Map(DB.lista(c).map(o=>[o.id,o])),r={c,novos:[],dif:[],datas:[],iguais:0,extras:[],total:cols[c].length};
 for(const o of cols[c]){const a=aqui.get(o.id);if(!a)r.novos.push(o);else if(canon(a)!==canon(o))r.dif.push(o);else{r.iguais++;if(a.atualizadoEm!==o.atualizadoEm||a.criadoEm!==o.criadoEm)r.datas.push(o)}aqui.delete(o.id)}
 r.extras=[...aqui.values()].filter(o=>canon(o)!==canon({id:o.id}));return r})}
// Grava um passo de cada vez, com pausa de 60 ms. Cada passo tenta 3 vezes. -> {feitos,falhou,parou}
async function roda(titulo,passos){let para=false,feitos=0,falhou=false;
 const d=UI.dialogo(`<h2>${esc(titulo)}</h2><p class="mut">Não feche esta tela até terminar.</p><progress max="${passos.length||1}" value="0"></progress><p data-q role="status"></p><div class="ac fim"><button data-pare>Parar</button></div>`),segura=e=>e.preventDefault();
 d.addEventListener('cancel',segura);$('[data-pare]',d).onclick=()=>para=true;
 for(const p of passos){if(para)break;let ok=false;for(let t=0;t<3&&!ok;t++){if(t)await espera(1000*t);ok=!!await p()}if(!ok){falhou=true;break}
  feitos++;const b=$('progress',d);if(b){b.value=feitos;$('[data-q]',d).textContent=N(feitos,0)+' de '+N(passos.length,0)}await espera(60)}
 d.removeEventListener('cancel',segura);return{feitos,falhou,parou:para&&feitos<passos.length}}
const fim=(titulo,html)=>UI.dialogo(`<h2>${esc(titulo)}</h2>${html}<div class="ac fim"><button class="go" data-c>Fechar</button></div>`);
// Cadastros antes, lançamentos e estoque por último: se parar no meio, nenhum vínculo fica solto.
const ordem=a=>[...a].sort((x,y)=>(['financial_transactions','inventory_movements'].indexOf(x.c))-(['financial_transactions','inventory_movements'].indexOf(y.c)));
const Q={quieto:true,exato:true};

/* ---------- restaurar ---------- */
let arq=null,erroArq='',cmp=null;
function valida(txt){let b;try{b=JSON.parse(txt)}catch{throw'Este arquivo não é um backup ou está incompleto.'}
 if(b?.app!==APP||!b.colecoes||typeof b.colecoes!=='object')throw'Este arquivo não é um backup do Grupo Avila Rural.';
 if(!(b.versao>=1))throw'O arquivo não diz a versão do backup.';if(b.versao>VERSAO)throw'Este backup foi feito por uma versão mais nova do aplicativo. Atualize a página e tente de novo.';
 const cols={},avisos=[];for(const[c,l]of Object.entries(b.colecoes)){if(!DB.COLS.includes(c)){avisos.push('O arquivo tem um tipo de dado que este aplicativo não conhece ('+c+'). Ele fica de fora.');continue}
  const n=H().tipos(c);if(!Array.isArray(l))throw'A parte "'+n+'" do arquivo está estragada.';if(b.contagem&&b.contagem[c]!==undefined&&b.contagem[c]!==l.length)throw'Faltam registros em "'+n+'". O arquivo foi alterado ou cortado.';
  const ids=new Set;for(const o of l){if(!o||typeof o!=='object'||Array.isArray(o)||typeof o.id!=='string'||!/^[\w\-.~:@+]+$/.test(o.id)||/^\.+$/.test(o.id))throw'Há um registro sem identificação em "'+n+'".';if(ids.has(o.id))throw'Há registros repetidos em "'+n+'".';ids.add(o.id);
   if(c==='financial_transactions'&&(!Number.isInteger(o.valor)||typeof o.data!=='string'||(o.parcelas!==undefined&&!Array.isArray(o.parcelas))||(o.rateio!==undefined&&!Array.isArray(o.rateio))))throw'O lançamento "'+H().nome(o)+'" está estragado no arquivo.'}
  cols[c]=l}
 const falta=DB.COLS.filter(c=>!cols[c]);if(falta.length===DB.COLS.length)throw'O arquivo está vazio.';if(falta.length)avisos.push('O arquivo não traz: '+falta.map(c=>H().tipos(c)).join(', ')+'. Esses dados não serão mexidos.');
 const ruins=(cols.financial_transactions||[]).filter(t=>Fin.valida(t).length).length;if(ruins)avisos.push(plural(ruins,'lançamento tem','lançamentos têm')+' soma que não bate. Eles voltam como estão no arquivo. Depois use Verificar dados.');
 return{data:b.geradoEm||b.data||'',cols,avisos}}
const compAtual=()=>{if(cmp?.ver!==DB.ver||cmp.arq!==arq)cmp={ver:DB.ver,arq,l:compara(arq.cols)};return cmp.l};

function restaurar(el){
 el.innerHTML=UI.cab('Restaurar backup','Escolha o arquivo que você baixou. Nada muda antes de você ver a prévia e confirmar.',volta)
 +`<section class="cx"><label for="bk-a"><b>Arquivo de backup</b></label><input type="file" id="bk-a" accept=".json,application/json">${erroArq?`<p class="erro" role="alert">${esc(erroArq)}</p>`:''}${arq?`<p>${esc(arq.nome)}${arq.data?', feito em '+esc(H().quando(arq.data)||D(arq.data)):''}</p>`:''}</section><div data-v></div>`;
 $('#bk-a',el).onchange=async e=>{const f=e.target.files[0];if(!f)return;arq=null;erroArq='';try{arq={nome:f.name,...valida(await f.text())}}catch(x){erroArq=typeof x==='string'?x:'Não consegui ler este arquivo.'}App.pinta()};
 if(!arq)return;const l=compAtual(),s=k=>soma(l,x=>x[k].length),nv=s('novos'),df=s('dif'),ex=s('extras'),z=n=>n?N(n,0):'0';
 $('[data-v]',el).innerHTML=arq.avisos.map(a=>`<p class="mut">${esc(a)}</p>`).join('')
 +`<section><h2>Prévia</h2>${UI.kpis([{rot:'Só no backup',val:N(nv,0),sub:'Faltam aqui',tom:nv?'bom':''},{rot:'Diferentes',val:N(df,0),sub:'Mudaram depois',tom:df?'ouro':''},{rot:'Iguais',val:N(soma(l,x=>x.iguais),0)},{rot:'Só aqui',val:N(ex,0),sub:'Criados depois',tom:ex?'ruim':''}])}
 ${UI.tabela([{t:'Tipo',p:1,c:x=>esc(H().tipos(x.c))},{t:'No backup',n:1,c:x=>z(x.total)},{t:'Só no backup',n:1,c:x=>z(x.novos.length)},{t:'Diferentes',n:1,c:x=>z(x.dif.length)},{t:'Iguais',n:1,c:x=>z(x.iguais)},{t:'Só aqui',n:1,c:x=>z(x.extras.length)}],l.filter(x=>x.total||x.extras.length),{id:'prev'})}</section>
 <div class="duo"><section class="cx"><h2>Acrescentar o que falta</h2><p>Traz de volta só ${plural(nv,'registro que não existe','registros que não existem')} mais aqui. Não muda nem apaga nada.</p><button class="go" data-ac ${nv?'':'disabled'}>Acrescentar</button></section>
 <section class="cx"><h2>Voltar exatamente para o backup</h2><p>Traz ${N(nv,0)}, desfaz mudanças em ${N(df,0)} e <b class="ruim">apaga ${N(ex,0)}</b> que não ${ex===1?'existe':'existem'} no backup. Antes, baixa uma cópia de como está agora.</p><button class="perigo" data-vo ${nv+df+ex?'':'disabled'}>Voltar para o backup</button></section></div><p class="mut">O histórico de alterações não é trocado. Fotos e arquivos não voltam pelo backup.</p>`;
 $('[data-ac]',el).onclick=async()=>{if(!DB.pronto()||!await UI.confirma('Acrescentar '+plural(nv,'registro','registros')+'?','Nada do que existe hoje será mudado.','Acrescentar',false))return;const atual=compAtual();await executa('Acrescentando',ordem(atual).flatMap(x=>x.novos.map(o=>()=>DB.pega(x.c,o.id)||DB.salva(x.c,o,Q))),false)};
 $('[data-vo]',el).onclick=()=>UI.form({titulo:'Voltar exatamente para o backup',sub:`${plural(ex,'registro será apagado','registros serão apagados')} e ${plural(df,'voltará','voltarão')} a ser como no arquivo. Primeiro o aplicativo baixa uma cópia do estado atual.`,campos:[{id:'c',rot:'Digite RESTAURAR para confirmar',obrig:1,largo:1}],rotSalvar:'Baixar cópia e restaurar',
  async salvar(v){if(v.c.toUpperCase()!=='RESTAURAR'){UI.aviso('Digite RESTAURAR para confirmar.','erro');return false}if(!DB.pronto())return false;
   if(!await baixaJson('antes-de-restaurar')){UI.aviso('A cópia de segurança não foi baixada, então nada foi mudado.','erro');return false}
   const at=compAtual(),volta1=(c,o)=>{const a=DB.pega(c,o.id)||{},n={...o};for(const k of Object.keys(a))if(!(k in o)&&!FORA.has(k))n[k]=undefined;if(c==='settings')n.ultimoBackup=a.ultimoBackup;return DB.salva(c,n,Q)};
   await executa('Restaurando',[...ordem(at).flatMap(x=>[...x.novos,...x.dif,...x.datas].map(o=>()=>volta1(x.c,o))),...ordem(at).reverse().flatMap(x=>x.extras.map(o=>()=>DB.apaga(x.c,o.id,Q)))],true);return false}})}
async function executa(titulo,passos,exato){const r=await roda(titulo,passos),l=compara(arq.cols),resta=soma(l,x=>x.novos.length+(exato?x.dif.length+x.extras.length:0));
 if(r.feitos)DB.audita('restaurou','settings',{id:'geral',nome:arq.nome},null,(exato?'Voltou exatamente para o backup':'Acrescentou o que faltava')+': '+plural(r.feitos,'registro','registros')+(r.falhou||r.parou?' (não terminou)':''));
 App.pinta();fim(resta?'Não terminou':'Pronto',resta?`<p>${r.falhou?'A gravação falhou.':r.parou?'Você parou no meio.':'Alguns dados mudaram durante a restauração.'} ${plural(r.feitos,'registro foi gravado','registros foram gravados')} e ${plural(resta,'falta','faltam')}. Você pode tocar de novo no botão para continuar de onde parou.</p>`:`<p>${plural(r.feitos,'registro gravado','registros gravados')}. ${exato?'Conferi: os dados estão iguais aos do backup.':'Conferi: tudo o que está no backup existe aqui.'}</p>`)}

/* ---------- apagar tudo ---------- */
function apagar(el){const n=total();el.innerHTML=UI.cab('Apagar todos os dados','Serve para começar do zero, por exemplo depois de um período de teste.',volta)
 +`<section class="cx"><p><b>${plural(n,'registro será apagado','registros serão apagados')}</b>: lançamentos, cadastros, estoque, regras e preferências. Antes, o aplicativo baixa um backup.</p><p class="mut">O histórico de alterações continua guardado. Os arquivos enviados em Documentos não são apagados aqui, mas somem da lista.</p><button class="perigo" data-x ${n?'':'disabled'}>${ico('lixo')}Apagar tudo</button></section>`;
 $('[data-x]',el).onclick=()=>UI.form({titulo:'Apagar todos os dados?',sub:'Só dá para voltar usando o arquivo de backup que será baixado agora.',campos:[{id:'c',rot:'Digite APAGAR TUDO para confirmar',obrig:1,largo:1}],rotSalvar:'Baixar backup e apagar',
  async salvar(v){if(v.c.toUpperCase()!=='APAGAR TUDO'){UI.aviso('Digite APAGAR TUDO para confirmar.','erro');return false}if(!DB.pronto())return false;
   if(!await baixaJson('antes-de-apagar')){UI.aviso('O backup não foi baixado, então nada foi apagado.','erro');return false}
   const ub=DB.conf().ultimoBackup,cs=[...DB.COLS].map(c=>({c})),r=await roda('Apagando',ordem(cs).reverse().flatMap(({c})=>DB.lista(c).map(o=>()=>DB.apaga(c,o.id,Q))));
   if(r.feitos)DB.audita('limpou','settings',{id:'geral',nome:'Todos os dados'},null,'Apagou '+plural(r.feitos,'registro','registros')+(r.falhou||r.parou?' (não terminou)':''));
   if(!r.falhou&&!r.parou)await DB.salva('settings',{id:'geral',ultimoBackup:ub},Q);App.pinta();
   fim(r.falhou||r.parou?'Não terminou':'Pronto',`<p>${plural(r.feitos,'registro apagado','registros apagados')}. ${r.falhou?'A gravação falhou no meio. Tente de novo.':r.parou?'Você parou no meio. O resto continua guardado.':'O arquivo de backup está nos seus downloads.'}</p>`);return false}})}

/* ---------- verificar ---------- */
// [campo, onde deve existir, pode limpar sem perder nada?]. [] = lista. Linhas de extrato ficam de fora: apontar para lançamento apagado ali é normal.
const VINC=(()=>{const v={safra:['harvests',1],talhao:['fields',1],maquina:['machines',1],lote:['livestock_lots',1],propriedade:['properties',1]},p=(...k)=>k.map(x=>[x,...v[x]]),L='financial_transactions';return{
 financial_transactions:[...p('safra','talhao','maquina','lote','propriedade'),['cat','categories'],['item','inventory_items'],['docs[]','documents',1],['ligado',L,1],['contaDest','accounts'],['rateio[].cat','categories'],...p('safra','talhao','maquina','lote').map(([k,...r])=>['rateio[].'+k,...r]),['parcelas[].pags[].conta','accounts'],['parcelas[].pags[].doc','documents',1]],
 fields:p('propriedade'),field_notes:p('safra','talhao'),pastures:p('propriedade','lote'),livestock_lots:p('propriedade'),field_operations:[...p('safra','talhao','maquina'),['tx',L,1],['produtos[].item','inventory_items',1]],sale_contracts:[...p('safra'),['tx[]',L,1]],
 livestock_events:[['lote','livestock_lots'],['loteDest','livestock_lots'],['item','inventory_items',1],['tx',L,1]],maintenance_records:[['maquina','machines'],['tx',L,1],['itens[].item','inventory_items',1]],documents:[['tx',L,1]],
 classification_rules:[['cat','categories']],import_batches:[['conta','accounts']],tasks:p('safra','talhao','maquina','lote'),assets_farm:[...p('maquina'),['tx[]',L,1]],inventory_items:[['cat','categories']],
 inventory_movements:[['item','inventory_items'],['tx',L],['op',['field_operations','maintenance_records','livestock_events'],1],...p('safra','talhao','maquina','lote')],settings:[['safraAtiva','harvests',1]]}})();
// Percorre um caminho tipo 'parcelas[].pags[].conta' e chama f(dono,chave) em cada valor.
function anda(o,ps,f){const[p,...r]=ps,k=p.replace('[]',''),v=o?.[k];if(v===undefined||v===null)return;if(Array.isArray(v)){if(r.length)v.forEach(x=>anda(x,r,f));else for(let i=v.length-1;i>=0;i--)f(v,i)}else r.length?anda(v,r,f):f(o,k)}
function problemas(){const ids={categories:new Set(Cad.cats().map(c=>c.id)),harvests:new Set(Cad.safras().map(s=>s.id))},tem=(alvo,id)=>[].concat(alvo).some(c=>(ids[c]??=new Set(DB.lista(c).map(o=>o.id))).has(id)),out=[],h=H();
 for(const[c,vs]of Object.entries(VINC))for(const o of DB.lista(c))for(const[cam,alvo,limpa]of vs){const ps=cam.split('.'),solto=(d,k)=>typeof d[k]==='string'&&d[k]&&!tem(alvo,d[k]);let n=0;anda(o,ps,(d,k)=>{if(solto(d,k))n++});if(!n)continue;
  const nomeCampo=h.campo(ps.at(-1).replace('[]','')).toLowerCase(),p={c,o,txt:'Aponta para '+nomeCampo+' que não existe mais.'};
  if(limpa)p.fix=x=>anda(x,ps,(d,k)=>{if(solto(d,k))Array.isArray(d)?d.splice(k,1):d[k]=''});
  if(c==='inventory_movements'&&cam==='item'){p.txt='Movimento de um item de estoque que não existe mais.';
   // Sem item, só pesa em alguma conta se for saída com custo para uma safra. Fora disso, apagar é seguro.
   if(!(o.tipo==='saida'&&o.safra&&o.custoUn))p.apaga=1;else p.txt+=' Ele ainda conta no custo da safra: recupere o item no histórico.'}
  if(c==='inventory_movements'&&cam==='tx')p.txt='A compra ligada a este movimento foi apagada, mas o estoque continua contando. Confira o item.';
  out.push(p)}
 for(const t of Fin.todos()){const pa=t.parcelas||[],sp=soma(pa,p=>p.valor),n=pa.length,df=t.valor-sp,u=pa.at(-1);
  if(!n)out.push({c:'financial_transactions',o:t,txt:'Está sem parcela, por isso não aparece em contas a pagar nem no caixa.'});
  else if(df){const sem=Fin.pagoP(u)<=u.valor+df&&u.valor+df>0,ok=sem&&(Math.abs(df)<=n||(n===1&&!Fin.pagoP(u)));out.push({c:'financial_transactions',o:t,txt:`As parcelas somam ${R(sp)}, mas o valor é ${R(t.valor)}.`,fix:ok?x=>{x.parcelas.at(-1).valor+=df}:null})}
  for(const p of pa)if(Fin.pagoP(p)>p.valor)out.push({c:'financial_transactions',o:t,txt:`A parcela ${p.n||1} tem ${R(Fin.pagoP(p))} pagos, mais que o valor dela (${R(p.valor)}).`});
  if(t.rateio?.length){const sr=soma(t.rateio,r=>r.valor),dr=t.valor-sr;if(dr)out.push({c:'financial_transactions',o:t,txt:`A divisão soma ${R(sr)}, mas o valor é ${R(t.valor)}.`,fix:Math.abs(dr)<=t.rateio.length?x=>{const m=x.rateio.reduce((a,b)=>b.valor>a.valor?b:a);m.valor+=dr}:null})}}
 return out}
function verificar(el){const l=problemas(),ok=l.filter(p=>p.fix||p.apaga),h=H();
 el.innerHTML=UI.cab('Verificar dados','Procura vínculos para registros apagados e somas que não batem.',volta)
 +(l.length?UI.kpis([{rot:'Problemas',val:N(l.length,0),tom:'ruim'},{rot:'Com correção segura',val:N(ok.length,0),tom:ok.length?'bom':''},{rot:'Para você conferir',val:N(l.length-ok.length,0)}])
 +(ok.length?`<section class="cx"><h2>Correção segura</h2><p>Tira o vínculo com o que não existe mais, acerta diferença de centavos e apaga movimento de estoque sem item. Nenhum valor de lançamento muda.</p><p class="mut">Se você apagou algo sem querer, <a href="#auditoria">recupere no histórico</a> antes: o vínculo volta sozinho.</p><button class="go" data-ok>Corrigir ${N(ok.length,0)}</button></section>`:'')
 +UI.tabela([{t:'Registro',p:1,c:p=>`${esc(h.nome(p.o))}<small>${esc(h.tipo(p.c))}</small>`},{t:'Problema',c:p=>esc(p.txt)},{t:'Solução',c:p=>p.apaga?UI.etq('Apagar o movimento','ouro'):p.fix?UI.etq('Corrige sozinho','bom'):UI.etq('Conferir')}],l,{ir:p=>h.ir(p.c,p.o.id),id:'ver'})
 :UI.vazio(total()?'Tudo certo. Conferi '+plural(total(),'registro','registros')+' e não achei problema.':'Ainda não há dados para verificar.'));
 const b=$('[data-ok]',el);if(b)b.onclick=async()=>{const del=ok.filter(p=>p.apaga).length;if(!DB.pronto()||!await UI.confirma('Corrigir '+plural(ok.length,'problema','problemas')+'?',(del?plural(del,'movimento de estoque sem item será apagado','movimentos de estoque sem item serão apagados')+'. ':'')+'Tudo fica no histórico de alterações.','Corrigir',!!del))return;
  // Um registro pode ter vários problemas: junta tudo em uma gravação só, sobre a versão atual dele.
  const m=new Map;for(const p of ok){const k=p.c+'/'+p.o.id,x=m.get(k)||{c:p.c,id:p.o.id,fs:[]};p.apaga?x.apaga=1:x.fs.push(p.fix);m.set(k,x)}
  const op={motivo:'Correção da verificação de dados'},r=await roda('Corrigindo',[...m.values()].map(x=>()=>{if(x.apaga)return DB.apaga(x.c,x.id,op);const o=DB.pega(x.c,x.id);if(!o)return true;const n=JSON.parse(JSON.stringify(o));x.fs.forEach(f=>f(n));return DB.salva(x.c,n,op)}));
  App.pinta();fim(r.falhou||r.parou?'Não terminou':'Pronto',`<p>${plural(r.feitos,'registro corrigido','registros corrigidos')}.${r.falhou?' A gravação falhou no meio. Tente de novo.':''}</p>`)}}

const SUB={restaurar,verificar,apagar};
Pag.reg('backup',{titulo:'Backup e dados',menu:'config',render(el,arg){(SUB[arg]||inicio)(el)}});
}
