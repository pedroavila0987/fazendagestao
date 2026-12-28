// CONSULTA: responde perguntas com regras locais, sem IA externa. Todo número sai de Fin.* e Est.*.
// Palavra que o motor não reconhece nunca é ignorada em silêncio: ou vira busca na descrição, ou a resposta é null.
const Consulta=(()=>{
const NMES=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],RM=NMES.join('|');
const conj=s=>new Set(toks(s));
// Palavras sem efeito no filtro, aceitas em qualquer pergunta
const BASE=conj('quanto quanta quantos quantas qual quais que mostre mostra mostrar liste lista listar total todo toda todos todas tudo quero queria saber ver veja me mim diga diz dizer favor eu nos minha meu meus minhas nosso nossa ja foi foram ser sao era esta estao estou tem tenho temos teve tive tiveram houve ate agora atual valor dinheiro real reais fazenda ficou deu existe existem ao aos pelo pela pelos pelas num numa se voce geral oi ola bom boa');
// Palavras que cada intenção entende
const PAL={gasto:'gastei gasto gastos gastamos gastar gastou gastaram despesa despesas custo custos custou custa custaram custar pago paguei pagamos pagou compra compras comprei compramos saiu lancamento lancamentos lancei registro registros investi',
 receita:'receita receitas venda vendas vendi vendemos vendido vendeu recebi recebemos recebido recebimento recebimentos entrou faturei faturamento ganhei lancamento lancamentos',
 contas:'conta contas vence vencem vencer vencendo vencimento vencida vencidas vencido vencidos atrasada atrasadas atrasado atraso aberto aberta abertas pagar devo devemos devendo falta receber boleto boletos parcela parcelas para pendente pendentes despesa divida dividas',
 saldo:'saldo saldos conta contas banco bancos bancaria caixa',estoque:'estoque item itens produto produtos resta restam restou sobrou sobra saldo baixo baixos acabando minimo falta faltando repor abaixo',
 cabecas:'cabeca cabecas gado rebanho animal animais lote lotes',resultado:'resultado lucro prejuizo sobrou lucrei',
 compara:'compare comparar compara comparacao comparando diferenca entre versus vs x safra safras resultado',ordem:'maior maiores mais por cada maquina maquinas talhao talhoes lote lotes safra safras categoria categorias departamento departamentos setor area onde',ha:'hectare hectares ha por'};
const TODAS=conj(Object.values(PAL).join(' '));
const MANUT=['Óleos e graxas','Oficina e manutenção','Peças'];
const arruma=s=>low(s).replace(/\bqto\b/g,'quanto').replace(/\bqta\b/g,'quanta').replace(/\bqt[oa]s\b/g,'quantos').replace(/\btorr(ei|amos|ou)\b/g,'gast$1').replace(/[?!,;:()"'“”]/g,' ').replace(/\.(?=\s|$)/g,' ').replace(/\s+/g,' ').trim();
const PERG=/^(?:(?:oi|ola|e|me|por favor|entao|claude|quero|queria)\s+)*(?:quanto|quanta|quantos|quantas|qual|quais|mostr\w+|list\w+|total|saber|ver|diga|diz|quem|quando|onde|como|compar\w+|cade|existe|tem|tenho|saldo|resultado|o que|em que|com que|de quem|para quem)\b/;
const CITA=/\b(quanto|quanta|quantos|quantas|qual|quais)\b/;
const VERBO=/^(?:eu |hoje |ontem )?(?:paguei|pagamos|gastei|gastamos|comprei|compramos|recebi|recebemos|vendi|vendemos|saiu|entrou|devo|consumi|usei|apliquei|quitei)\b/;

/* ---- safra e período: tiram o trecho do texto e devolvem o filtro ---- */
function safras(t,r){
 t=t.replace(/(safras?\s*(?:de\s*)?)?(?<![\d\/\-])(20)?(\d\d)\s*[\/\-]\s*(?:20)?(\d\d)(?![\d\/\-])/g,(m,pre,s,a,b)=>{if(!(pre||s||r.safras.length)||+b!==(+a+1)%100)return m;const n='20'+a+'/20'+b,x=Cad.safras().find(z=>z.nome===n);if(x)r.safras.push(x);else r.falta='Não há safra '+n+' cadastrada.';return' '});
 t=t.replace(/\bsafra\s*(?:de\s*)?(20\d\d)\b/,(m,a)=>{r.falta='Safra '+a+' pode ser '+(a-1)+'/'+a+' ou '+a+'/'+(+a+1)+'. Escreva os dois anos.';return' '});
 t=t.replace(/\b(?:safra (?:passada|anterior|retrasada)|ultima safra)\b/,m=>{const l=Cad.safras(),i=l.findIndex(s=>s.id===Cad.safraAtiva()?.id),x=l[i+(/retras/.test(m)?2:1)];if(x)r.safras.push(x);else r.falta='Não há safra anterior cadastrada.';return' '});
 if(!r.safras.length&&!r.falta&&!/\b(por|cada|qual|que) safra\b/.test(t))t=t.replace(/\b(?:nesta|desta|nessa|dessa|esta|essa|na|da|a)?\s*safra(?: atual)?\b/,()=>{const s=Cad.safraAtiva();if(s)r.safras.push(s);return' '});
 return t}
function periodo(t,r,futuro){const h=hoje(),[y,m]=h.split('-').map(Number),mm=(a,b)=>{const de=a+'-'+String(b).padStart(2,'0')+'-01';return[de,maisDias(maisMeses(de,1),-1)]};
 const seg=maisDias(h,-((new Date(h+'T12:00').getDay()+6)%7)),NUM='(\\d{1,3}|'+Object.keys(EXT).join('|')+')',nn=s=>+s||EXT[s];
 const anoDe=(i,a)=>a?(/passado/.test(a)?y-1:+a):futuro?(i<m?y+1:y):(i>m?y-1:y),quando=(d,me,a)=>{const x=dataOk(a?(a.length<4?2000+ +a:+a):y,+me,+d);return x?isoD(x):''};
 const usa=(re,f)=>{if(r.per)return;t=t.replace(re,(...a)=>{const v=f(...a);if(!v||!v[0]&&!v[1])return a[0];r.de=v[0];r.ate=v[1];r.per=v[2]||a[0].trim().replace(/^(?:em|no|na|de|do|da|neste|nesta|deste|desta|nos|nas|dos|das)\s+/,'');return' '})};
 const dt='(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{4}|\\d{2}))?';
 usa(new RegExp('(?:\\b(?:de|entre|do dia)\\s+)?'+dt+'\\s+(?:a|ate|e)\\s+(?:o dia\\s+)?'+dt),(_,a,b,c,d,e,f)=>{const de=quando(a,b,c||f),ate=quando(d,e,f||c);return de&&ate&&de<=ate&&[de,ate,D(de)+' a '+D(ate)]});
 usa(new RegExp('\\b(?:(?:em|no dia|dia)\\s+)?(?<!\\d)'+dt+'(?![\\d\\/])'),(_,a,b,c)=>{const d=quando(a,b,c);return d&&[d,d,D(d)]});
 usa(new RegExp('\\b(?:n?[oa]s?\\s+)?(?:proxim[oa]s)\\s+'+NUM+'\\s+(dias?|semanas?|mes(?:es)?)\\b'),(_,n,u)=>[h,u[0]==='m'?maisMeses(h,nn(n)):maisDias(h,nn(n)*(u[0]==='s'?7:1)),'próximos '+nn(n)+' '+u.replace('mes','mes')]);
 usa(new RegExp('\\b(?:(?:em|daqui a|dentro de)\\s+)'+NUM+'\\s+dias\\b'),(_,n)=>futuro&&[h,maisDias(h,nn(n)),'próximos '+nn(n)+' dias']);
 usa(new RegExp('\\b(?:n?[oa]s?\\s+|d[oa]s\\s+)?(?:ultim[oa]s)\\s+'+NUM+'\\s+(dias?|semanas?|mes(?:es)?|anos?)\\b'),(_,n,u)=>[u[0]==='m'||u[0]==='a'?maisDias(maisMeses(h,-nn(n)*(u[0]==='a'?12:1)),1):maisDias(h,1-nn(n)*(u[0]==='s'?7:1)),h,'últimos '+nn(n)+' '+u]);
 usa(/\b(?:semana que vem|(?:na )?proxima semana)\b/,()=>[maisDias(seg,7),maisDias(seg,13),'próxima semana']);
 usa(/\b(?:mes que vem|(?:no )?proximo mes)\b/,()=>[...mm(m===12?y+1:y,m%12+1),'próximo mês']);
 usa(/\b(?:n?a |da )?semana passada\b/,()=>[maisDias(seg,-7),maisDias(seg,-1),'semana passada']);
 usa(/\b(?:nesta|desta|esta|nessa|dessa|essa|na|da) semana\b/,()=>[seg,maisDias(seg,6),'esta semana']);
 usa(/\b(?:no |do |n?o )?mes (?:passado|anterior)\b/,()=>[...mm(m===1?y-1:y,m===1?12:m-1),'mês passado']);
 usa(/\b(?:neste|deste|este|nesse|desse|esse|no|do) mes(?: atual)?\b(?! de)/,()=>[...mm(y,m),'este mês']);
 usa(/\b(?:no |do )?ano (?:passado|anterior)\b/,()=>[(y-1)+'-01-01',(y-1)+'-12-31','ano passado']);
 usa(/\b(?:neste|deste|este|nesse|desse|esse|no|do) ano(?: atual)?\b(?! de)/,()=>[y+'-01-01',y+'-12-31','este ano']);
 usa(/\b(?:de )?hoje\b/,()=>/\bate hoje\b/.test(t)?null:[h,h,'hoje']);usa(/\b(?:de )?ontem\b/,()=>[maisDias(h,-1),maisDias(h,-1),'ontem']);usa(/\bamanha\b/,()=>[maisDias(h,1),maisDias(h,1),'amanhã']);
 const AN='(?:\\s*(?:de|do|\\/)?\\s*(20\\d\\d|ano passado))?';
 usa(new RegExp('\\b(?:(?:de|entre)\\s+)?('+RM+')'+AN+'\\s+(?:a|ate|e)\\s+('+RM+')'+AN+'\\b'),(_,a,b,c,d)=>{const i=NMES.indexOf(a)+1,j=NMES.indexOf(c)+1,y2=anoDe(j,d||b),y1=b?anoDe(i,b):i>j?y2-1:y2;return[mm(y1,i)[0],mm(y2,j)[1],a+' de '+y1+' a '+c+' de '+y2]});
 usa(new RegExp('\\bdesde\\s+(?:o mes de\\s+)?('+RM+')'+AN+'\\b'),(_,a,b)=>{const i=NMES.indexOf(a)+1,yy=anoDe(i,b);return[mm(yy,i)[0],h,'desde '+a+' de '+yy]});
 usa(new RegExp('\\b(?:(?:em|de|no mes de|do mes de|mes de)\\s+)?('+RM+')'+AN+'\\b'),(_,a,b)=>{const i=NMES.indexOf(a)+1,yy=anoDe(i,b);return[...mm(yy,i),a+' de '+yy]});
 usa(/\b(?:(?:em|de|no ano de|do ano de|ano de|ano)\s+)?(20\d\d)\b(?![\/\-])/,(_,a)=>[a+'-01-01',a+'-12-31','ano de '+a]);
 if(!r.per)t=t.replace(/\b(?:no|do|neste|deste) periodo\b/,()=>{const x=App.f();r.de=x.de;r.ate=x.ate;r.per=x.de||x.ate?'período escolhido no topo das telas':'todo o período';return' '});
 r.per=(r.per||'').replace(/\bmarco\b/g,'março').replace(/\bmes\b/g,'mês');
 return t.replace(/\bate hoje\b/,' ')}

/* ---- leitura completa da pergunta ---- */
const tem=(F,p)=>p&&F.includes(' '+p+' '),tira=(F,p)=>F.replace(' '+p+' ',' ');
function le(txt,tipo,futuro){const r={safras:[],de:'',ate:'',per:'',tipo,notas:[]};let t=periodo(safras(arruma(txt),r),r,futuro);
 // talhão citado (com ou sem a palavra "talhão"); dois que servem = perguntar, nunca escolher
 const at=achaTalhoes(t);if(at.pedidos.length){t=at.limpo;const q=forca||(at.pedidos.length===1&&at.pedidos[0].ids.length===1?at.pedidos[0].ids[0]:'');r.pedidos=at.pedidos;
  if(q)r.talhao=Cad.talhao(q);else{const s=at.pedidos.find(p=>!p.ids.length),d=at.pedidos.find(p=>p.ids.length>1);if(s)r.falta='Não achei o talhão "'+s.txt.toUpperCase()+'" no cadastro.';else if(d)r.duvida=d;else r.talhoes=at.pedidos.map(p=>p.ids[0])}}
 let F=' '+frase(t)+' ';
 const nome=col=>DB.lista(col).map(o=>[o,frz(o.nome||'')]).filter(([o,p])=>p.length>3&&tem(F,p)&&!TODAS.has(p)).sort((a,b)=>b[1].length-a[1].length)[0];
 let a;if(a=nome('livestock_lots')){r.lote=a[0];F=tira(F,a[1])}
 if(a=nome('machines')){r.maquinas=[a[0]];F=tira(F,a[1])}
 a=[...new Set(Fin.todos().map(x=>x.pessoa).filter(Boolean))].map(p=>[p,frz(p)]).filter(x=>x[1].length>2&&tem(F,x[1])).sort((x,y)=>y[1].length-x[1].length)[0];if(a){r.pessoa=a[0];F=tira(F,a[1])}
 // categoria, grupo ou departamento: vale a expressão mais comprida
 let m={p:'',cs:[]};const serve=c=>c.tipo==='neutro'||(tipo==='receita')===(c.tipo==='receita');
 if(tipo!=='nada'){for(const c of Cad.cats())if(serve(c))for(const q of[c.nome,...(c.pal||[])]){const p=frz(q);if(!tem(F,p)||p.split(' ').every(w=>TODAS.has(w)||BASE.has(w)||w==='soja'&&tipo!=='receita')||(/manutencao/.test(p)&&!/conta/.test(p)&&c.nome!==q))continue;if(p.length>m.p.length)m={p,cs:[c]};else if(p.length===m.p.length&&!m.cs.includes(c))m.cs.push(c)}
  if(tipo!=='receita'){const gs=new Map(Cad.cats().filter(c=>c.tipo==='despesa').map(c=>[Cad.grupoId(c.dep,c.grupo),c]));
   for(const[id,c]of gs){const p=frz(c.grupo);if(tem(F,p)&&p.length>=m.p.length)m={p,cs:[],grupos:[id],rot:'grupo '+c.grupo}}
   if(tem(F,'manutencao')&&m.p.length<=10)m={p:'manutencao',cs:[],grupos:MANUT.map(g=>Cad.grupoId('maquinas',g)),rot:'manutenção (oficina, peças, óleos e graxas)'}}
  if(m.p){F=tira(F,m.p);if(m.grupos){r.grupos=m.grupos;r.grupoRot=m.rot}else{r.cat=m.cs[0];
   // palavra curta demais para uma categoria só ("óleo", "semente"): dizer quais ficaram de fora
   const p=m.p,par=Cad.cats().filter(c=>!c.oculta&&serve(c)&&c!==m.cs[0]&&!m.cs.slice(1).includes(c)&&(' '+frz(c.nome)+' ').includes(' '+p+' ')),fora=[...m.cs.slice(1),...(frz(r.cat.nome)===p?[]:par)];
   if(fora.length)r.notas.push('Somei só '+r.cat.nome+'. A palavra também serve para '+fora.map(c=>c.nome).join(', ')+', que '+(fora.length>1?'não entraram':'não entrou')+' na conta.')}}}
 // máquina pelo tipo, marca ou modelo
 if(!r.maquinas){let ms=null;for(const w of F.trim().split(' ')){if(w.length<2||BASE.has(w)||TODAS.has(w))continue;const l=DB.lista('machines').filter(x=>toks([x.nome,x.tipo,x.marca,x.modelo].filter(Boolean).join(' ')).includes(w));if(l.length){const n=ms?ms.filter(x=>l.includes(x)):l;if(n.length){ms=n;F=tira(F,w)}}}if(ms)r.maquinas=ms}
 if(/ soja /.test(F)){r.soja=true;F=tira(F,'soja')}
 for(const[d,re]of Object.entries({lavoura:/ lavoura /,pecuaria:/ (pecuaria|gado|rebanho) /,maquinas:/ (maquina|frota) /,administrativo:/ (administrativo|administracao) /,patrimonio:/ (patrimonio|investimento|investi) /}))if(!r.dep&&re.test(F)){r.depPal=F.match(re)[1];r.dep=d}
 // erro de digitação: só quando sobrou uma única palavra desconhecida
 const sob=F.trim().split(' ').filter(w=>w&&!BASE.has(w)&&!TODAS.has(w)&&w!==r.depPal);if(tipo!=='nada'&&!r.cat&&!r.grupos&&sob.length===1&&sob[0].length>4&&!noTexto(sob).length){const c=achaCat(sob[0],tipo==='receita');if(c){r.cat=c.cat;F=tira(F,sob[0])}}
 r.F=F;r.t=t;return r}
const palTx=t=>new Set(toks([t.desc,t.pessoa,t.obs].filter(Boolean).join(' ')));
const noTexto=ws=>Fin.todos().filter(t=>{const s=palTx(t);return ws.every(w=>s.has(w))});
// Confere se sobrou palavra não entendida. busca:true aceita procurar a palavra na descrição dos lançamentos.
function fecha(r,pal,busca){const ok=conj(pal),l=[...new Set(r.F.trim().split(' ').filter(w=>w&&!BASE.has(w)&&!ok.has(w)&&w!==r.depPal))];if(!l.length)return true;if(busca&&!l.some(w=>TODAS.has(w)||/^\d+$/.test(w)||w.length<3)&&noTexto(l).length){r.texto=l;return true}return false}

/* ---- soma e descrição do filtro: também usadas pelas ferramentas do Claude ---- */
function partes(r){const inv=r.tipo==='despesa'&&r.dep!=='patrimonio'&&r.cat?.dep!=='patrimonio'&&!r.comInv?false:undefined;
 return Fin.filtra({tipo:r.tipo||undefined,de:r.de,ate:r.ate,safra:r.safras?.[0]?.id,dep:r.dep,cat:r.cat?.id,talhao:r.talhao?.id,lote:r.lote?.id,inv}).filter(p=>(!r.grupos||r.grupos.includes(Cad.grupoId(Cad.cat(p.cat).dep,Cad.cat(p.cat).grupo)))&&(!r.talhoes||r.talhoes.includes(p.talhao))&&(!r.maquinas||r.maquinas.some(m=>m.id===p.maquina))&&(!r.soja||/soja/i.test(Cad.safra(p.safra)?.cultura||p.tx.cultura||''))&&(!r.pessoa||p.tx.pessoa===r.pessoa)&&(!r.texto||r.texto.every(w=>palTx(p.tx).has(w))))}
function descreve(r){const p=[];if(r.cat)p.push('categoria '+r.cat.nome);if(r.grupoRot)p.push(r.grupoRot);if(r.dep)p.push('departamento '+DEPS[r.dep].n);if(r.soja)p.push('cultura Soja');if(r.safras?.length)p.push('safra '+r.safras.map(s=>s.nome).join(' e '));if(r.maquinas)p.push('máquina '+r.maquinas.map(m=>m.nome).join(', '));if(r.talhao)p.push('talhão '+r.talhao.nome);if(r.talhoes)p.push('talhões '+r.talhoes.map(i=>Cad.nome('fields',i)).join(' e '));if(r.lote)p.push('lote '+r.lote.nome);if(r.pessoa)p.push('pessoa ou empresa '+r.pessoa);if(r.texto)p.push('descrição com "'+r.texto.join(' ')+'"');
 p.push(r.de||r.ate?(r.per?r.per+' ':'')+'('+(r.de===r.ate?D(r.de):(D(r.de)||'início')+' a '+(D(r.ate)||'hoje'))+')':'todo o período');return p.join(', ')}
const nTx=ps=>new Set(ps.map(p=>(p.tx||p).id)).size,plural=(n,a,b)=>n+' '+(n===1?a:b),lanc=n=>plural(n,'lançamento','lançamentos');
const soValor=ps=>soma(ps,p=>p.valor);
const ligacao=r=>r.cat?['categorias-'+r.cat.id,'Abrir '+r.cat.nome]:r.grupos?.length===1?['categorias-'+r.grupos[0],'Abrir o grupo']:r.maquinas?.length===1?['maquinas-'+r.maquinas[0].id,'Abrir '+r.maquinas[0].nome]:r.talhao?['talhoes-'+r.talhao.id,'Abrir o talhão']:r.lote?['pecuaria-'+r.lote.id,'Abrir o lote']:r.dep?['categorias-d-'+r.dep,'Abrir '+DEPS[r.dep].n]:r.safras?.length?['lavouras-'+r.safras[0].id,'Abrir a safra']:['financeiro','Abrir o livro de lançamentos'];
// monta {html,texto}. num e frase são texto puro; tab já é html seguro.
function monta({num='',frase:f='',filtro='',base='',notas=[],tab='',link}){const n=notas.filter(Boolean);return{texto:[num,f,filtro&&'Filtro: '+filtro+'.',base,...n].filter(Boolean).join(' '),
 html:`${num?`<p class="num">${esc(num)}</p>`:''}${f?`<p>${esc(f)}</p>`:''}${filtro||base?`<p class="mut">${esc([filtro&&'Filtro: '+filtro+'.',base].filter(Boolean).join(' '))}</p>`:''}${n.map(x=>`<p class="mut">${esc(x)}</p>`).join('')}${tab}${link?`<p><a class="abre" href="#${esc(link[0])}">${esc(link[1])}</a></p>`:''}`}}
// registros usados: os primeiros à vista, o resto em "ver os outros"
function tabela(cols,l,ir,n=6){if(!l.length)return'';const T=x=>UI.tabela(cols,x,{ir,lim:1e9});return T(l.slice(0,n))+(l.length>n?`<details><summary>Ver os outros ${l.length-n}</summary>${T(l.slice(n))}</details>`:'')}
const tabPartes=(ps,ord)=>tabela(UI.colsTx,[...ps].sort(ord||((a,b)=>b.data.localeCompare(a.data))),p=>'lancamento-'+p.tx.id);
const aberto=ps=>{const n=new Set(ps.filter(p=>Fin.aberto(p.tx)>0).map(p=>p.tx.id)).size;return n?(n===1?'1 deles ainda não foi quitado por completo.':n+' deles ainda não foram quitados por completo.'):''};
const invest=r=>{if(r.tipo!=='despesa'||r.dep==='patrimonio'||r.cat?.dep==='patrimonio')return'';const v=soValor(partes({...r,comInv:true}))-soValor(partes(r));return v?'Investimentos em patrimônio ('+R(v)+') ficam à parte e não entraram nesta soma.':''};
const semDado=(f,link)=>monta({frase:f,link});

/* ---- intenções ---- */
function total(r,verbo){const ps=partes(r),v=soValor(ps),n=nTx(ps);
 if(!n)return monta({num:R(0),frase:'Nenhum lançamento encontrado com este filtro.',filtro:descreve(r),notas:[...r.notas,invest(r)],link:ligacao(r)});
 return monta({num:R(v),frase:verbo||(r.tipo==='receita'?'É o total das receitas.':'É o total das despesas.'),filtro:descreve(r),base:'Somei '+lanc(n)+', pela data do lançamento.',notas:[aberto(ps),...r.notas,invest(r)],tab:tabPartes(ps),link:ligacao(r)})}
function custo(r){const s=r.safras[0],c=Fin.custoSafra(s.id),n=nTx(c.partes);
 return monta({num:R(c.total),frase:'É o custo da safra '+s.nome+(s.cultura?' ('+s.cultura+')':'')+'.',filtro:'despesas ligadas à safra '+s.nome+', sem investimentos em patrimônio',base:n?'Somei '+lanc(n)+(c.metodo==='consumo'?' e '+R(c.consumo)+' de estoque consumido, pelo custo médio.':', pela data da compra.'):'Nenhum lançamento ligado a esta safra ainda.',notas:[aberto(c.partes)],tab:tabPartes(c.partes),link:['lavouras-'+s.id,'Abrir a safra '+s.nome]})}
function porHa(r){if(!r.safras.length)r.safras=[Cad.safraAtiva()].filter(Boolean);const s=r.safras[0];if(!s)return null;const so=!r.cat&&!r.grupos&&!r.dep&&!r.maquinas&&!r.talhao&&!r.lote&&!r.pessoa&&!r.texto&&!r.per;
 const area=r.talhao?+r.talhao.area:+s.areaPlantada||+s.areaTotal;if(!area)return semDado('Falta informar a área '+(r.talhao?'do talhão '+r.talhao.nome:'da safra '+s.nome)+' para calcular o custo por hectare.',r.talhao?['talhoes-'+r.talhao.id,'Informar a área']:['lavouras-'+s.id,'Informar a área']);
 const c=so?Fin.custoSafra(s.id):null,ps=c?c.partes:partes(r),v=c?c.total:soValor(ps),q=r.talhao?'área do talhão':+s.areaPlantada?'área plantada':'área total da safra';
 return monta({num:R(Math.round(v/area))+' por hectare',frase:'Conta: '+R(v)+' dividido por '+N(area)+' ha ('+q+').',filtro:descreve(r),base:'Somei '+lanc(nTx(ps))+(c?.metodo==='consumo'?' e '+R(c.consumo)+' de estoque consumido.':'.'),notas:[aberto(ps),...r.notas],tab:tabPartes(ps),link:['lavouras-'+s.id,'Abrir a safra '+s.nome]})}
// receita, custo e resultado de uma safra inteira usam o mesmo custo da ficha da safra
const daSafra=s=>{const c=Fin.custoSafra(s.id),rec=Fin.receitaSafra(s.id);return{s,custo:c.total,rec,res:rec-c.total,partes:c.partes,ha:+s.areaPlantada||0}};
function resultado(r){r.tipo='';const inteira=r.safras.length&&!r.de&&!r.ate&&!r.dep&&!r.maquinas&&!r.talhao&&!r.lote&&!r.pessoa&&!r.texto;const ps=[...partes({...r,tipo:'receita'}),...partes({...r,tipo:'despesa'})];let rec,des;
 if(inteira){const x=daSafra(r.safras[0]);rec=x.rec;des=x.custo}else{rec=soValor(ps.filter(p=>p.tipo==='receita'));des=soValor(ps.filter(p=>p.tipo==='despesa'))}
 return monta({num:R(rec-des),frase:'Receitas de '+R(rec)+' menos despesas de '+R(des)+'.',filtro:descreve(r),base:'Usei '+lanc(nTx(ps))+(inteira&&DB.conf().metodoEstoque==='consumo'?' e o estoque consumido na safra':'')+', já contando o que ainda não foi pago ou recebido.',notas:[invest({...r,tipo:'despesa'})],tab:tabPartes(ps),link:ligacao(r)})}
function contas(r,receber,vencidas){const ids=r.cat||r.grupos||r.dep||r.safras.length||r.maquinas||r.talhao||r.lote||r.soja?new Set(partes({...r,tipo:'',de:'',ate:''}).map(p=>p.tx.id)):null;
 const todas=Fin.obrigacoes().filter(o=>o.aberto>0&&o.tipo===(receber?'receber':'pagar')&&(!ids||ids.has(o.tx.id))&&(!r.pessoa||o.tx.pessoa===r.pessoa)),l=todas.filter(o=>(!vencidas||o.status==='vencido')&&(!r.de||o.venc>=r.de)&&(!r.ate||o.venc<=r.ate)).sort((a,b)=>a.venc.localeCompare(b.venc));
 const fora=!vencidas&&r.de?todas.filter(o=>o.status==='vencido'&&!l.includes(o)):[],q=(receber?'a receber':'a pagar')+(vencidas?', só as vencidas':'');
 return monta({num:R(soma(l,o=>o.aberto)),frase:l.length?plural(l.length,'parcela em aberto','parcelas em aberto')+' '+(receber?'para receber.':'para pagar.'):'Nenhuma parcela '+(vencidas?'vencida':'em aberto')+' com este filtro.',filtro:'contas '+q+', '+descreve(r).replace('todo o período','todos os vencimentos'),base:l.length?'Somei só o que falta, pela data de vencimento.':'',notas:[fora.length&&'Além destas, há '+plural(fora.length,'parcela já vencida','parcelas já vencidas')+': '+R(soma(fora,o=>o.aberto))+'.'],
  tab:tabela([{t:'Vence',c:o=>D(o.venc)},{t:'Conta',p:1,c:o=>esc(o.tx.desc)+(o.tx.parcelas.length>1?`<small>Parcela ${+o.p.n||''} de ${o.tx.parcelas.length}</small>`:'')},{t:'Situação',c:o=>UI.status(o.status)},{t:'Falta',n:1,c:o=>'<b>'+R(o.aberto)+'</b>'}],l,o=>'lancamento-'+o.tx.id),link:['contas','Abrir contas a pagar e receber']})}
function saldos(r){const cs=DB.lista('accounts').filter(c=>!c.arquivado);if(!cs.length)return semDado('Nenhuma conta ou caixa cadastrado. Cadastre para ver o saldo.',['bancos','Cadastrar conta']);
 const l=(r.conta?[r.conta]:cs).map(c=>({c,v:Fin.saldo(c.id,r.ate||undefined)})),sem=Fin.caixa().filter(m=>!m.conta).length;
 return monta({num:R(soma(l,x=>x.v)),frase:r.conta?'É o saldo de '+r.conta.nome+'.':'É a soma do saldo de '+plural(l.length,'conta','contas')+'.',filtro:(r.conta?'conta '+r.conta.nome:'todas as contas')+(r.ate?', até '+D(r.ate):', até o último lançamento'),base:'Conta: saldo inicial mais o que entrou, menos o que saiu.',notas:[sem&&plural(sem,'pagamento está','pagamentos estão')+' sem conta informada e não '+(sem===1?'entrou':'entraram')+' no saldo.'],tab:UI.tabela([{t:'Conta',p:1,c:x=>esc(x.c.nome)},{t:'Saldo',n:1,c:x=>'<b>'+R(x.v)+'</b>'}],l,{ir:x=>'bancos-'+x.c.id,lim:1e9}),link:['bancos','Abrir bancos e caixa']})}
const achaItem=F=>{const l=DB.lista('inventory_items').map(i=>[i,toks(i.nome)]);const cheio=l.filter(([i])=>tem(F,frz(i.nome)));return(cheio.length?cheio:l.filter(([i,w])=>w.some(x=>x.length>2&&!BASE.has(x)&&F.includes(' '+x+' ')))).map(x=>x[0])};
function estoque(l,q){const v=l.map(i=>({item:i,...Est.posicao(i.id)})),um=v.length===1;
 return monta({num:um?N(v[0].saldo)+' '+v[0].item.un:plural(v.length,'item','itens'),frase:um?'É o saldo de '+v[0].item.nome+' no estoque.':q,filtro:um?'item '+v[0].item.nome:'',base:um?'Conta: entradas menos saídas, em '+plural(Est.movs(v[0].item.id).length,'movimento','movimentos')+'.':'Saldo é entradas menos saídas de cada item.',notas:[um&&v[0].custoMedio&&'Vale '+R(v[0].valor)+' pelo custo médio.',um&&v[0].item.min>0&&v[0].saldo<=v[0].item.min&&'Está no mínimo ou abaixo dele ('+N(v[0].item.min)+' '+v[0].item.un+').'],
  tab:tabela([{t:'Item',p:1,c:x=>esc(x.item.nome)},{t:'Saldo',n:1,c:x=>'<b>'+N(x.saldo)+' '+esc(x.item.un)+'</b>'},{t:'Mínimo',n:1,c:x=>x.item.min?N(x.item.min)+' '+esc(x.item.un):''},{t:'Valor',n:1,c:x=>x.custoMedio?R(x.valor):''}],v,x=>'estoque-'+x.item.id),link:um?['estoque-'+v[0].item.id,'Abrir o item']:['estoque','Abrir o estoque']})}
// Usa Reb.cabecas (pecuaria.js); sem ela, faz a mesma conta: cadastro mais entradas menos saídas.
const cabLote=l=>{if(typeof Reb!=='undefined'&&Reb.cabecas)return Reb.cabecas(l.id);let n=+l.cabecas||0;for(const e of DB.lista('livestock_events')){const q=+e.cabecas||0;if(e.lote===l.id)n+=/^(entrada|compra|nascimento)$/.test(e.tipo)?q:/^(saida|venda|morte|transferencia)$/.test(e.tipo)?-q:0;if(e.tipo==='transferencia'&&e.loteDest===l.id)n+=q}return n};
function cabecas(r,F){let l=DB.lista('livestock_lots').filter(x=>x.situacao!=='encerrado'),q='todos os lotes ativos';if(!l.length)return semDado('Nenhum lote de gado cadastrado ainda.',['pecuaria','Cadastrar lote']);
 if(r.lote){l=l.filter(x=>x.id===r.lote.id);q='lote '+r.lote.nome}else for(const w of F.trim().split(' ').filter(w=>w&&!BASE.has(w)&&!conj(PAL.cabecas).has(w))){l=l.filter(x=>toks(x.nome+' '+(x.categoria||'')).includes(w));q='lotes de '+w;if(!l.length)return null}
 return monta({num:N(soma(l,cabLote),0)+' cabeças',frase:'Em '+plural(l.length,'lote','lotes')+'.',filtro:q,base:'Conta: cadastro do lote mais entradas, menos saídas.',tab:tabela([{t:'Lote',p:1,c:x=>esc(x.nome)},{t:'Categoria',c:x=>esc(x.categoria||'')},{t:'Cabeças',n:1,c:x=>'<b>'+N(cabLote(x),0)+'</b>'}],l,x=>'pecuaria-'+x.id),link:['pecuaria','Abrir o rebanho']})}
function compara(r){const l=(r.safras.length>1?r.safras:Cad.safras().filter(s=>!s.virtual)).map(daSafra);if(l.length<2)return semDado('Só há uma safra cadastrada. Para comparar é preciso ter duas.',['lavouras','Abrir safras']);
 const[a,b]=l,d=a.custo-b.custo;return monta({num:'Diferença de '+R(Math.abs(d)),frase:'A safra '+(d>=0?a:b).s.nome+' custou '+(d?'mais':'o mesmo')+' que a '+(d>=0?b:a).s.nome+'.',filtro:'safras '+l.map(x=>x.s.nome).join(', '),base:'Custo é a soma das despesas ligadas à safra, sem investimentos. Usei '+lanc(soma(l,x=>nTx([...x.partes,...Fin.filtra({tipo:'receita',safra:x.s.id})])))+'.',notas:[l.some(x=>!x.ha)&&'Sem área plantada informada, o custo por hectare fica em branco.',l.some(x=>x.s.situacao==='em andamento'||x.s.situacao==='planejamento')&&'Safra ainda não concluída pode receber mais custos.'],
  tab:UI.tabela([{t:'Safra',p:1,c:x=>esc(x.s.nome)},{t:'Custo',n:1,c:x=>R(x.custo)},{t:'Custo por ha',n:1,c:x=>x.ha?R(Math.round(x.custo/x.ha)):''},{t:'Receita',n:1,c:x=>R(x.rec)},{t:'Resultado',n:1,c:x=>'<b>'+R(x.res)+'</b>'}],l,{ir:x=>'lavouras-'+x.s.id,lim:1e9}),link:['lavouras','Abrir safras']})}
const DIM={maquina:['máquina','machines','maquinas-'],talhao:['talhão','fields','talhoes-'],lote:['lote','livestock_lots','pecuaria-'],safra:['safra','harvests','lavouras-'],cat:['categoria','','categorias-'],dep:['departamento','','categorias-d-']};
function ordem(r,d){const ps=partes(r),nm=k=>d==='cat'?Cad.cat(k).nome:d==='dep'?DEPS[k]?.n||'Sem departamento':d==='safra'?Cad.safra(k)?.nome||k:Cad.nome(DIM[d][1],k)||'Cadastro removido',com=d==='cat'||d==='dep'?ps:ps.filter(p=>p[d]),g=agrupa(com,p=>p[d],p=>p.valor),sem=ps.filter(p=>!com.includes(p)),oq=r.tipo==='receita'?'receitas':'despesas',aviso=sem.length&&R(soValor(sem))+' em '+lanc(nTx(sem))+' '+(nTx(sem)===1?'está':'estão')+' sem '+DIM[d][0]+' e não '+(nTx(sem)===1?'entrou':'entraram')+' na comparação.';
 if(!g.length)return monta({frase:'Nenhum lançamento com '+DIM[d][0]+' informada neste filtro.'.replace('informada',/maquina|safra|cat/.test(d)?'informada':'informado'),filtro:descreve(r),notas:[aviso],tab:tabPartes(sem),link:ligacao(r)});
 const emp=g.filter(x=>x[1]===g[0][1]);return monta({num:emp.map(x=>nm(x[0])).join(' e '),frase:(emp.length>1?'Empate em ':'Maior total: ')+R(g[0][1])+'.',filtro:oq+' por '+DIM[d][0]+', '+descreve(r),base:'Somei '+lanc(nTx(com))+'.',notas:[aviso,...r.notas,invest(r)],tab:UI.barras(g.slice(0,10).map(([k,v])=>[nm(k),v,k?DIM[d][2]+k:'',d==='dep'?DEPS[k]?.cor:'']))+tabPartes(com),link:ligacao(r)})}
function maior(r){const ps=partes(r).sort((a,b)=>b.valor-a.valor),p=ps[0];if(!p)return total(r);return monta({num:R(p.valor),frase:p.tx.desc+', em '+D(p.data)+(p.valor!==p.tx.valor?' (parte de um lançamento de '+R(p.tx.valor)+')':'')+'.',filtro:(r.tipo==='receita'?'maior receita, ':'maior despesa, ')+descreve(r),base:'Comparei '+lanc(nTx(ps))+'. Abaixo, os maiores.',notas:[...r.notas,invest(r)],tab:tabPartes(ps.slice(0,5),(a,b)=>b.valor-a.valor),link:['lancamento-'+p.tx.id,'Abrir este lançamento']})}

/* ---- talhões ---- */
let forca='';
const APLICA=['calcario','tratamento','inoculante','adubacao','dessecacao','pulverizacao','manejo'];
const OPN={analise:'Análise de solo',preparo:'Preparo do solo',calcario:'Calcário',tratamento:'Tratamento de sementes',inoculante:'Inoculante',adubacao:'Adubação',dessecacao:'Dessecação',plantio:'Plantio',pulverizacao:'Pulverização',manejo:'Manejo',colheita:'Colheita',frete:'Frete',outra:'Outra operação'};
const talRot=f=>[Tal.titulo(f),f.propriedade?Cad.nome('properties',f.propriedade):'',f.area>0?N(f.area)+' ha':''].filter(Boolean).join(', ');
const prodTxt=o=>(o.produtos||[]).map(p=>[p.nome||Cad.nome('inventory_items',p.item),p.dose?N(p.dose,3)+' '+(p.un||'')+' por ha':'',p.qtd?N(p.qtd,3)+' '+(p.un||''):''].filter(Boolean).join(' ')).join('; ');
function pergTal(txt,d){const l=d.ids.map(i=>Cad.talhao(i));return{texto:'Há mais de um talhão para "'+d.txt+'": '+l.map(talRot).join(' ou ')+'. Qual deles?',
 html:`<div class="cons-resp"><p>Há mais de um talhão para “${esc(d.txt)}”. Qual deles?</p><div class="ac">${l.map(f=>`<button type="button" data-ctal-q="${esc(f.id)}" data-q="${esc(txt)}">${esc(talRot(f))}</button>`).join('')}</div></div>`}}
const tabOps=l=>tabela([{t:'Data',c:o=>D(o.data)},{t:'Operação',p:1,c:o=>esc(OPN[o.tipo]||'Operação')},{t:'Talhão',c:o=>esc(Cad.nome('fields',o.talhao))},{t:'Produtos',c:o=>esc(prodTxt(o))},{t:'Área (ha)',n:1,c:o=>o.area?N(o.area):''}],l,o=>'operacoes-'+o.id,8);
function talhoes(n){
 const rot=t=>Tal.titulo(t)+(t.propriedade&&Tal.ativos().some(o=>o.id!==t.id&&o.nome===t.nome)?' ('+Cad.nome('properties',t.propriedade)+')':'');
 const l=le(n,'nada'),safra=l.safras[0],dito=l.pedidos?.length,plural_=/\btalhoes\b|\b(cada|por|entre os) talhao\b/.test(n);
 const comp=/\bcompar\w+|\bcada talhao\b|\bpor talhao\b|\bentre os talhoes\b|\b(custos?|gastos?) (d[oe]s )?talhoes\b/.test(n)&&!/\b(maior|mais)\b/.test(n);
 const dinheiro=/\b(gast\w+|cust\w+|despesas?|paguei|pagamos|receita\w*|vend\w+)\b/.test(n);
 const ops=!dinheiro&&/\b(aplicac\w+|aplicad\w+|apliquei|pulverizac\w+|adubac\w+|operac\w+|atividades?|plantio|plantad\w+|o que (foi )?(feito|fizemos|fiz))\b/.test(n);
 const prod=!dinheiro&&/\b(produtividade|producao|produziu|colheu|colhi\w*|rendeu|sacas)\b/.test(n),area=!dinheiro&&!prod&&!ops&&/\b(area|tamanho|quantos hectares)\b/.test(n);
 if(!(comp&&(plural_||(l.talhoes?.length>1)))&&!(dito&&(ops||prod||area)))return dito&&l.duvida?pergTal(n,l.duvida):undefined;
 if(l.falta)return semDado(l.falta+(/talhão/.test(l.falta)?' Cadastre o talhão ou pergunte sem ele.':''),['talhoes','Ver talhões']);
 if(l.duvida)return pergTal(n,l.duvida);
 const s=safra||Cad.safra(Tal.safra())||Cad.safraAtiva(),f=l.talhao,lista=f?[f]:l.talhoes?l.talhoes.map(i=>Cad.talhao(i)):Tal.ativos();
 if(!lista.length)return semDado('Nenhum talhão cadastrado ainda.',['talhoes','Cadastrar talhão']);
 if(comp&&!ops&&!prod){if(l.de||l.ate)return null;const x=lista.map(t=>Tal.nums(t,s.id)),tot=Fin.custoSafra(s.id).total,sem=tot-soma(Tal.ativos(),t=>Tal.custo(t.id,s.id).total);
  const linhas=[...x].sort((a,b)=>b.c.total-a.c.total);
  return monta({num:'Safra '+s.nome,frase:'Custo de cada talhão. '+linhas.map(a=>rot(a.f)+': '+R(a.c.total)+(a.ha?' ('+R(Math.round(a.ha))+' por ha)':'')).join('; ')+'.',filtro:'safra '+s.nome+', gastos ligados a cada talhão no financeiro',notas:[!l.talhoes&&'Gasto da safra sem talhão: '+R(sem)+'. Custo total da safra: '+R(tot)+'.',x.some(a=>!a.area)&&'Sem área cadastrada não há custo por hectare.'],
   tab:UI.tabela([{t:'Talhão',p:1,c:a=>esc(rot(a.f))},{t:'Área (ha)',n:1,c:a=>a.area?N(a.area):''},{t:'Custo',n:1,c:a=>R(a.c.total)},{t:'Custo por ha',n:1,c:a=>a.ha?R(Math.round(a.ha)):''}],linhas,{ir:a=>'talhoes-'+a.f.id,lim:1e9}),link:['relatorios-talhoes-comparar','Abrir a comparação']})}
 const nomeF=f?Tal.titulo(f):'os talhões',fil=(f?'talhão '+f.nome:'talhões')+(safra?', safra '+s.nome:'')+(l.per?', '+l.per:'');
 if(area){if(!f)return null;return f.area>0?monta({num:N(f.area)+' ha',frase:'É a área cadastrada do '+nomeF+'.',link:['talhoes-'+f.id,'Abrir o talhão']}):semDado('A área do '+nomeF+' não foi informada.',['talhoes-'+f.id,'Informar a área'])}
 if(prod){if(!f)return null;const x=Tal.nums(f,s.id);if(!x.sc)return semDado('Não há colheita lançada no '+nomeF+' na safra '+s.nome+'.',['talhoes-'+f.id+'-colheita','Abrir a colheita']);
  return monta({num:x.prod?N(x.prod,1)+' sacas por ha':N(x.sc)+' sacas',frase:x.prod?'Conta: '+N(x.sc)+' sacas divididas por '+N(x.areaColhida)+' ha ('+(x.d.areaColhida>0?'área colhida':'área do talhão')+').':'Falta a área para calcular a produtividade.',filtro:'talhão '+f.nome+', safra '+s.nome,base:'Sacas informadas nas colheitas.',link:['talhoes-'+f.id+'-colheita','Abrir a colheita']})}
 const so=/\b(aplic\w+|pulveriz\w+)\b/.test(n)?o=>APLICA.includes(o.tipo):/adub/.test(n)?o=>o.tipo==='adubacao':/plant/.test(n)?o=>o.tipo==='plantio':()=>true;
 const oque=/\b(aplic\w+|pulveriz\w+)\b/.test(n)?['aplicação','aplicações']:/adub/.test(n)?['adubação','adubações']:/plant/.test(n)?['plantio','plantios']:['operação','operações'];
 let os=lista.flatMap(t=>Tal.feitas(t.id)).filter(o=>so(o)&&(!safra||o.safra===safra.id)&&(!l.de||o.data>=l.de)&&(!l.ate||o.data<=l.ate)).sort((a,b)=>(b.data||'').localeCompare(a.data||''));
 const link=f?['talhoes-'+f.id+(oque[0]==='aplicação'?'-aplicacoes':'-operacoes'),'Abrir o talhão']:['operacoes','Abrir operações'];
 if(!os.length)return monta({frase:'Nenhum registro de '+oque[0]+' em '+fil+'.',link});
 const ult=/\bultim[ao]\b/.test(n);if(ult)os=os.slice(0,1);
 return monta({num:ult?D(os[0].data):plural(os.length,...oque),frase:(ult?'Último registro: ':'')+os.slice(0,8).map(o=>(OPN[o.tipo]||'Operação')+' em '+D(o.data)+(prodTxt(o)?' com '+prodTxt(o):'')).join('; ')+'.',filtro:fil,base:'Só operações marcadas como feitas.',tab:tabOps(os),link})}

function responder(txt,op={}){forca=op.talhao||'';try{return responde(txt)}finally{forca=''}}
function responde(txt){let n=arruma(txt).replace(/\b(?:ainda )?nao (?:paguei|pagamos|foram pagas|foi pag[oa])\b/g,'em aberto').replace(/\b(?:vou|vamos|tenho que|tenho de|temos que|preciso|precisamos) (pagar|receber)\b/g,'a $1');if(!n)return null;const perg=ehPergunta(txt);if(!perg&&ehLancamento(txt))return null;
 // condições que as regras não sabem tratar: melhor não responder do que responder outra coisa
 if(/\b(exceto|menos|menor|menores|sem|nao|tirando|fora|acima|media|medio|por ?que|previsao|prever|deveria|devo (?!r)\w+r\b|vale a pena|percentual|porcentagem|por cento|por saca|por cabeca|por animal|por arroba|evolucao)\b|%/.test(n)||/\babaixo\b/.test(n)&&!/\bestoque\b|\bminimo\b/.test(n))return null;
 const gasto=/\b(gast\w+|despesas?|cust\w+|pag(?:uei|amos|ou|o)|compr(?:ei|as?|amos)|saiu|investi\w*)\b/.test(n);let r;
 if(/\btalh(ao|oes)\b/.test(n)||achaTalhoes(n).pedidos.length){const x=talhoes(n);if(x!==undefined)return x}
 const fim=(r,f)=>r.duvida?pergTal(n,r.duvida):r.falta?semDado(r.falta,/talhão/.test(r.falta)?['talhoes','Ver talhões']:['lavouras','Ver safras']):f();
 // estoque
 if(!gasto&&/\bestoque\b|\b(acabando|abaixo do minimo)\b/.test(n)||!gasto&&/\b(tem|tenho|temos|resta|restam|sobrou|sobra|ainda)\b/.test(n)&&!/\b(contas?|banco|caixa|saldo|pagar|receber|venc\w+|abert\w+|resultado|lucro|cabecas?)\b/.test(n)&&achaItem(' '+frase(n)+' ').length&&!DB.lista('livestock_lots').some(l=>tem(' '+frase(n)+' ',frz(l.nome)))){
  r=le(n,'nada');if(r.per||r.talhao||r.maquinas)return null;let F=r.F;const l=achaItem(' '+frase(n)+' ');for(const i of l)for(const w of toks(i.nome))F=F.replace(' '+w+' ',' ');if(!fecha({...r,F},PAL.estoque))return null;
  if(!DB.lista('inventory_items').length)return semDado('Nenhum item no estoque ainda.',['estoque','Cadastrar item']);
  if(/\b(baixo|baixos|acabando|minimo|falta|faltando|repor)\b/.test(n)&&!l.length){const b=Est.baixo().map(x=>x.item);return b.length?b.length===1?estoque(b):estoque(b,'Estão no mínimo ou abaixo dele.'):semDado('Nenhum item está no mínimo. O aviso só vale para itens com quantidade mínima informada.',['estoque','Abrir o estoque'])}
  return estoque(l.length?l:DB.lista('inventory_items'),l.length?'Itens com este nome no estoque.':'É tudo o que está no estoque.')}
 // cabeças de gado
 if(!gasto&&/\b(cabecas?|rebanho)\b|\bquant[oa]s?\s+(gado|animais|bois?|vacas?|novilh\w+|bezerr\w+|garrotes?|touros?)\b/.test(n)&&!/\b(vend\w+|receb\w+|resultado|lucro)\b/.test(n)){r=le(n,'nada');if(r.per||r.safras.length||r.talhao||r.maquinas)return null;return cabecas(r,r.F)}
 // saldo de banco
 if(!gasto&&/\bsaldos?\b|\b(no|em|nos|tenho em|tenho no) (banco|bancos|caixa)\b/.test(n)&&!/\bestoque\b/.test(n)){// o nome da conta sai antes da leitura, para uma palavra dele não virar máquina ou categoria
  const c=DB.lista('accounts').filter(c=>tem(' '+frase(n)+' ',frz(c.nome))).sort((a,b)=>b.nome.length-a.nome.length)[0];let s=n;if(c){const ws=toks(c.nome);s=n.split(' ').filter(w=>!ws.includes(raiz(w))).join(' ')}
  r=le(s,'nada');if(c)r.conta=c;if(r.dep||r.lote||r.maquinas||r.talhao||r.safras.length||!fecha(r,PAL.saldo))return null;return saldos(r)}
 // comparação de safras
 if(/\bcompar\w+|\bdiferenca\b|\bversus\b|\bvs\b/.test(n)){r=le(n,'despesa');return fim(r,()=>(r.safras.length>1||/\bsafras\b/.test(n))&&!r.cat&&!r.grupos&&!r.dep&&!r.per&&!r.maquinas&&!r.talhao&&!r.lote&&!r.pessoa&&fecha(r,PAL.compara+' '+PAL.gasto)?compara(r):null)}
 // contas a pagar e receber
 const receber=/\b(a|para|pra) receber\b|\bme devem\b/.test(n);
 if(receber||/\b(venc\w+|atrasad\w+|atraso|em aberto|abertas?|devo|devemos|devendo|pendentes?)\b|\b(a|para|pra) pagar\b/.test(n)||/\bcontas\b/.test(n)&&!gasto){r=le(n.replace(/\bme devem\b/,' '),'contas',true);r.tipo='';if(r.safras.length>1)return null;return fim(r,()=>fecha(r,PAL.contas+' '+(gasto?PAL.gasto:''))?contas(r,receber,/\b(vencid\w+|atrasad\w+|atraso)\b/.test(n)):null)}
 const rec=!gasto&&/\b(receitas?|vend\w+|receb\w+|entrou|faturei|faturamento|ganhei)\b/.test(n),tipo=rec?'receita':'despesa',base=PAL[rec?'receita':'gasto'];
 // período que ainda não começou: um total zerado pareceria resposta
 if(le(n,'nada').de>hoje())return semDado('Esse período ainda não começou e eu não faço previsão. O que já está marcado aparece nas contas: pergunte, por exemplo, quanto vou pagar mês que vem.',['contas','Abrir contas a pagar e receber']);
 // resultado
 if(!gasto&&/\b(resultado|lucro|lucrei|prejuizo|sobrou)\b/.test(n)){r=le(n,'nada');return fim(r,()=>r.safras.length<2&&fecha(r,PAL.resultado)?resultado(r):null)}
 r=le(n,tipo);if(r.falta||r.duvida)return fim(r);if(r.safras.length>1)return null;
 if(/\b(hectares?|por ha)\b/.test(n))return fecha(r,PAL.gasto+' '+PAL.ha)&&!rec?porHa(r):null;
 // qual máquina, talhão, lote, safra ou categoria teve mais
 const q=n.match(/\b(?:qual|quais|que|por|cada)\s+(?:as |os |a |o )?(?:foi |foram )?(?:as |os |a |o )?(maquinas?|talhao|talhoes|lotes?|safras?|categorias?|departamentos?|setor)\b/)||(/\b(onde|em que|com o que|no que|com que)\b/.test(n)&&/\bmais\b/.test(n)?[0,'categoria']:null);
 if(q&&(/\b(mais|maior|maiores)\b/.test(n)||/\b(por|cada)\s/.test(q[0]||''))){const d=/^maq/.test(q[1])?'maquina':/^talh/.test(q[1])?'talhao':/^lote/.test(q[1])?'lote':/^saf/.test(q[1])?'safra':/^cat/.test(q[1])?'cat':'dep';if(r.depPal==='maquina')r.dep='';return fecha(r,base+' '+PAL.ordem)?ordem(r,d):null}
 if(/\bmaior(es)?\b|\bmais (alt[oa]|car[oa])\b/.test(n)){r.F=r.F.replace(/ (alto|alta|caro|cara) /,' ');return fecha(r,base+' maior maiores mais',true)?maior(r):null}
 if(!gasto&&!rec&&!perg&&!r.cat&&!r.grupos)return null;
 if(!gasto&&!rec&&!r.cat&&!r.grupos&&!/\b(total|lancamentos?|mostr\w+|list\w+)\b/.test(n))return null;
 // lançamentos em geral: despesas e receitas separadas
 if(!gasto&&!rec&&/\blancamentos?\b/.test(n)&&!r.cat&&!r.grupos){r.tipo='';if(!fecha(r,base,true))return null;const ps=partes(r),v=k=>soValor(ps.filter(p=>p.tipo===k)),o=ps.filter(p=>!/^(receita|despesa)$/.test(p.tipo)).length;return monta({num:lanc(nTx(ps)),frase:'Despesas de '+R(v('despesa'))+' e receitas de '+R(v('receita'))+'.',filtro:descreve(r),notas:[v('despesa')&&'As despesas aqui incluem investimentos em patrimônio.',o&&plural(o,'é movimento','são movimentos')+' do banco, que não '+(o===1?'conta':'contam')+' como despesa nem receita.'],tab:tabPartes(ps),link:ligacao(r)})}
 if(!fecha(r,base,true))return null;
 // custo da safra inteira
 if(!rec&&(r.safras.length||r.soja&&!r.per)&&!r.cat&&!r.grupos&&!r.maquinas&&!r.talhao&&!r.lote&&!r.pessoa&&!r.texto&&!r.per&&!r.dep){if(!r.safras.length){const s=Cad.safraAtiva();if(!s)return null;r.safras=[s]}if(!r.soja||/soja/i.test(r.safras[0].cultura||''))return custo(r)}
 if(r.cat?.tipo==='neutro'){r.tipo='';return total(r,'É a soma destes movimentos do banco. Não contam como despesa nem receita.')}
 return total(r)}

const ehPergunta=txt=>{const n=arruma(txt);return/\?/.test(txt)||PERG.test(n)||CITA.test(n)&&!VERBO.test(n)};
// Lançamento: tem valor (tirando safra e período) ou diz o que fez com uma quantidade, e não é pergunta.
const ehLancamento=txt=>{if(ehPergunta(txt))return false;if(leCampo(txt))return true;const x=leFrase(txt);if(x.acao&&(x.valor>0||x.qtd>0))return true;const r={safras:[]},t=periodo(safras(arruma(txt),r),r);return valorDe(t).v>0};

// Transforma nomes vindos do Claude em filtro. Devolve {erro} em vez de adivinhar.
function resolve(i={}){const r={safras:[],tipo:i.tipo==='receita'||i.tipo==='despesa'?i.tipo:'',de:'',ate:'',per:'',notas:[]},sl=slug,um=(l,v,nm)=>l.find(x=>x.id===v)||l.find(x=>sl(nm(x))===sl(v))||(z=>z.length===1?z[0]:null)(l.filter(x=>sl(nm(x)).includes(sl(v))&&sl(v)));
 for(const k of['de','ate'])if(i[k]){if(!/^\d{4}-\d\d-\d\d$/.test(i[k]))return{erro:'Data deve ser AAAA-MM-DD.'};r[k]=i[k]}
 if(i.categoria){const cs=Cad.cats().filter(c=>!r.tipo||c.tipo===r.tipo||c.tipo==='neutro');r.cat=cs.find(c=>c.id===i.categoria)||cs.find(c=>sl(c.nome)===sl(i.categoria));if(!r.cat){const a=achaCat(i.categoria,r.tipo==='receita');if(!a)return{erro:'Categoria não encontrada. Use a ferramenta cadastros.'};r.cat=a.cat}}
 if(i.grupo){const c=Cad.cats().filter(c=>sl(c.grupo)===sl(i.grupo));if(!c.length)return{erro:'Grupo não encontrado. Use a ferramenta cadastros.'};r.grupos=[...new Set(c.map(x=>Cad.grupoId(x.dep,x.grupo)))];r.grupoRot='grupo '+c[0].grupo}
 if(i.departamento){r.dep=Object.keys(DEPS).find(k=>k===sl(i.departamento)||sl(DEPS[k].n)===sl(i.departamento));if(!r.dep)return{erro:'Departamento não encontrado.'}}
 if(i.safra){const s=/atual|ativa/.test(low(i.safra))?Cad.safraAtiva():um(Cad.safras(),i.safra,x=>x.nome);if(!s)return{erro:'Safra não encontrada. Use a ferramenta cadastros.'};r.safras=[s]}
 if(i.talhao){const p=achaTalhoes('talhao '+low(i.talhao).replace(/^talh(ao)?\s+/,'')).pedidos[0],ids=DB.pega('fields',i.talhao)?[i.talhao]:p?.ids||[];if(ids.length!==1)return{erro:ids.length?'Há mais de um talhão com este nome. Pergunte à pessoa qual: '+ids.map(x=>talRot(Cad.talhao(x))).join(' | '):'Talhão não cadastrado.'};r.talhao=Cad.talhao(ids[0])}
 for(const[k,col]of[['maquina','machines'],['lote','livestock_lots']])if(i[k]){const x=um(DB.lista(col),String(i[k]),o=>o.nome);if(!x)return{erro:'Não achei "'+String(i[k]).slice(0,40)+'" ou há mais de um com este nome. Use a ferramenta cadastros.'};k==='maquina'?r.maquinas=[x]:r[k]=x}
 if(i.texto)r.texto=toks(i.texto);return r}
// Botões de "qual talhão?" (valem em qualquer tela que mostre a resposta)
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ctal-q]');if(!b||e.defaultPrevented)return;const x=responder(b.dataset.q,{talhao:b.dataset.ctalQ}),c=b.closest('.cons-resp');if(c)c.innerHTML=x?.html||'<p>Não consegui responder.</p>';c?.querySelector('a[href^="#"]')?.addEventListener('click',()=>$('#dlg').close())});
return{responder,ehPergunta,ehLancamento,resolve,partes,descreve,cabecas:cabLote}})();
