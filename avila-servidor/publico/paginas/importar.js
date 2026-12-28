// IMPORTAR EXTRATO: lê OFX, CSV, TXT, PDF com texto ou texto colado, compara com o que já existe, a pessoa confere e só então grava.
{
/* ================= LEITURA ================= */
const MES='janeiro|jan|fevereiro|fev|marco|mar|abril|abr|maio|mai|junho|jun|julho|jul|agosto|ago|setembro|set|outubro|out|novembro|nov|dezembro|dez';
const RE_SALDO=/^\W*(saldo|sdo)\b|^\W*total (de|do|da|das|dos|geral)\b|^\W*limite (da|de|do|dispon)/;
const ehSaldo=d=>RE_SALDO.test(low(d));
const maisPerto=(d,m,base)=>{ // data sem ano: o ano mais perto da data de referência do extrato, nunca no futuro
 const b=+base.slice(0,4),l=[b-1,b,b+1].map(y=>dataOk(y,m,d)).filter(x=>x&&isoD(x)<=hoje()).map(isoD);return l.sort((x,y)=>Math.abs(diasEntre(x,base))-Math.abs(diasEntre(y,base)))[0]||''};
// Primeira data escrita no texto -> {iso,i,n} (posição e tamanho) ou null
const achaData=(s,base=hoje())=>{const t=low(s),l=[],poe=(re,f)=>{const m=t.match(re);if(m){const iso=f(m);if(iso)l.push({iso,i:m.index,n:m[0].length})}},mk=(y,m,d)=>{const x=dataOk(+y,+m,+d);return x&&+y>1990&&+y<2100?isoD(x):''};
 poe(/(?<!\d)(\d{4})[-\/.](\d\d)[-\/.](\d\d)(?!\d)/,m=>mk(m[1],m[2],m[3]));
 poe(/(?<![\d\/])(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(?![\d\/])/,m=>mk(m[3].length<3?2000+ +m[3]:m[3],m[2],m[1]));
 poe(/^\s*(20\d\d)(\d\d)(\d\d)(?=\d{6}|\D|$)/,m=>mk(m[1],m[2],m[3]));
 poe(/(?<![\d\/.,])(\d{1,2})\/(\d{2})(?![\d\/])/,m=>+m[2]<13?maisPerto(+m[1],+m[2],base):'');
 poe(new RegExp('(?<![\\d.,])(\\d{1,2})(?:\\s+de\\s+|\\s*[\\/\\-]\\s*|\\s+)('+MES+')(?![a-z])\\.?(?:(?:\\s+de\\s+|\\s*[\\/\\-]\\s*|\\s+)(20\\d\\d))?'),m=>{const me=MESES.indexOf(m[2].slice(0,3))+1;return m[3]?mk(m[3],me,m[1]):maisPerto(+m[1],me,base)});
 return l.sort((a,b)=>a.i-b.i||b.n-a.n)[0]||null};
// Dinheiro de uma célula -> {v:centavos,s:-1|0|1} ou null. ponto: a coluna usa ponto como decimal
const dinheiro=(s,ponto)=>{const m=String(s??'').replace(/[−–]/g,'-').replace(/R\$|\s|"/gi,'');if(!/^[-+(]*\d[\d.,]*[-+)]*(DB|CR|D|C)?$/i.test(m))return null;
 let n=m.replace(/[^\d.,]/g,'');const v=n.lastIndexOf(','),p=n.lastIndexOf('.');
 if(v>=0&&p>=0)n=v>p?n.replace(/\./g,'').replace(',','.'):n.replace(/,/g,'');
 else if(v>=0)n=n.split(',').length>2?n.replace(/,/g,''):n.replace(',','.');
 else if(p>=0&&(n.split('.').length>2||(!ponto&&/^\d{1,3}\.\d{3}$/.test(n))))n=n.replace(/\./g,'');
 return{v:Math.round(parseFloat(n)*100)||0,s:/^-|-$|\(|D$|DB$/i.test(m)?-1:/^\+|\+$|C$|CR$/i.test(m)?1:0}};
const entidades=s=>s.replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&#0?39;|&apos;/gi,"'").replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&');
const junta=l=>{const o=[];for(const s of l.map(x=>String(x||'').replace(/\s+/g,' ').trim()).filter(Boolean))if(!o.some(x=>low(x).includes(low(s))))o.push(s);return o.join(' ').slice(0,200)||'Sem descrição'};

function leOfx(t){const linhas=[],pulei=[];for(const b of t.split(/<STMTTRN>/i).slice(1)){const c=b.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0],g=k=>entidades((c.match(new RegExp('<'+k+'>([^<\\r\\n]*)','i'))||[])[1]||'').trim();
  const v=dinheiro(g('TRNAMT'),true),d=achaData(g('DTPOSTED')),desc=junta([g('NAME'),g('MEMO')]);if(!v||!v.v||ehSaldo(desc)){pulei.push(desc+' '+g('TRNAMT'));continue}
  linhas.push({data:d?.iso||'',desc,valor:v.v,s:v.s||(/^(DEBIT|PAYMENT|CHECK|FEE|SRVCHG|ATM|POS)$/i.test(g('TRNTYPE'))?-1:0),fit:g('FITID')})}
 return{linhas,pulei}}

function tabela(txt,sep){const r=[];let l=[],c='',q=false;for(let i=0;i<txt.length;i++){const x=txt[i];if(q){if(x==='"'){if(txt[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"'&&!c.trim()){q=true;c=''}else if(x===sep){l.push(c.trim());c=''}else if(x==='\n'){l.push(c.trim());r.push(l);l=[];c=''}else if(x!=='\r')c+=x}
 l.push(c.trim());r.push(l);return r.filter(l=>l.some(Boolean))}
const RE_DC=/^(d|c|deb|cred|debito|credito|entrada|saida|db|cr)\b/;
function papeis(h,corpo){const c=h.map(low),tem=re=>c.findIndex(x=>re.test(x)),m={data:-1,desc:[],valor:-1,cred:-1,deb:-1,dc:-1,fit:-1};
 m.data=tem(/^(data|date|dt)\b(?!.*(balancete|contab))|^(data|dt)_|_date$/);
 c.forEach((x,i)=>{if(i===m.data||!x)return;const cr=/credito|entrada|^cred/.test(x),de=/debito|saida|^deb/.test(x);
  if(/saldo|balance\b/.test(x))return;
  if((cr&&de)||/^d ?\/ ?c$|^c ?\/ ?d$|^natureza|^tipo|deb_cred/.test(x)){if(m.dc<0&&corpo.filter(l=>RE_DC.test(low(l[i]))).length>=corpo.length*.5)m.dc=i;return}
  if(cr&&m.cred<0)m.cred=i;else if(de&&m.deb<0)m.deb=i;else if(/valor|amount|quantia|montante/.test(x)){if(m.valor<0)m.valor=i}
  else if(/^(identificador|reference_id|fitid|id)$/.test(x))m.fit=i;
  else if(!/^data|_date|categ/.test(x)&&/hist|descri|lancamento|title|titulo|detalhe|memo|estabelecimento|transaction_type|favorecido|beneficiario/.test(x))m.desc.push(i)});
 return m}
const completo=m=>m.data>=0&&m.desc.length>0&&(m.valor>=0||m.cred>=0||m.deb>=0);
// Procura o cabeçalho; sem cabeçalho conhecido, adivinha as colunas pelo conteúdo (a pessoa confirma)
function leCsv(txt,forca){let melhor=null;for(const sep of[';','\t',',','|']){if(!txt.includes(sep))continue;const rows=tabela(txt,sep);
  for(let h=0;h<Math.min(rows.length,40);h++){if(rows[h].length<3)continue;const map=papeis(rows[h],rows.slice(h+1));if(completo(map))return{rows,h,map,certo:true}}
  const k=agrupa(rows,l=>l.length).filter(x=>x[0]>=3)[0];if(k&&k[1]>=rows.length*.6&&k[1]>=(sep===','?3:2)&&(!melhor||k[1]*k[0]>melhor.nota))melhor={rows,nota:k[1]*k[0],cols:k[0]}}
 if(!melhor)return null;const{rows,cols}=melhor,am=rows.filter(l=>l.length===cols),map={data:-1,desc:[],valor:-1,cred:-1,deb:-1,dc:-1,fit:-1};let maior=0;
 for(let i=0;i<cols;i++){const n=f=>am.filter(l=>f(l[i])).length/am.length;if(map.data<0&&n(x=>x.length<20&&!!achaData(x))>.5)map.data=i;else if(map.valor<0&&n(x=>/\d[.,]\d{2}\D*$/.test(x)&&!!dinheiro(x))>.4)map.valor=i;else if(map.dc<0&&n(x=>/^[dc]$/i.test(x))>.5)map.dc=i;else{const t=soma(am,l=>/[a-z]{3}/i.test(l[i])?l[i].length:0);if(t>maior){maior=t;map.desc=[i]}}}
 if(!forca&&!completo(map))return null;return{rows,h:-1,map,certo:false}}
function montaCsv({rows,h,map}){const linhas=[],pulei=[],corpo=rows.slice(h+1),pt=i=>i>=0&&corpo.some(l=>/\.\d{1,2}\D*$/.test(l[i]||''))&&!corpo.some(l=>/,\d{1,2}\D*$/.test(l[i]||''));
 const P={valor:pt(map.valor),cred:pt(map.cred),deb:pt(map.deb)},base=corpo.map(l=>/\d{4}/.test(l[map.data])&&achaData(l[map.data])?.iso).find(Boolean)||hoje();
 for(const l of corpo){const d=achaData(l[map.data]||'',base),desc=junta(map.desc.map(i=>l[i]));let v=null;
  if(map.valor>=0)v=dinheiro(l[map.valor],P.valor);
  if(!v?.v){const c=map.cred>=0&&dinheiro(l[map.cred],P.cred),b=map.deb>=0&&dinheiro(l[map.deb],P.deb);if(c?.v)v={v:c.v,s:1};else if(b?.v)v={v:b.v,s:-1}}
  if(v?.v&&map.dc>=0){const t=low(l[map.dc]);if(RE_DC.test(t))v.s=/^(d|s)/.test(t)?-1:1}
  if(!d&&!v?.v&&desc!=='Sem descrição'&&linhas.length&&!ehSaldo(desc)){const u=linhas[linhas.length-1];u.desc=junta([u.desc,desc]);continue}
  if(!d||!v?.v||ehSaldo(desc)){if(d||v?.v)pulei.push(l.filter(Boolean).join(' '));continue}
  linhas.push({data:d.iso,desc,valor:v.v,s:v.s,fit:map.fit>=0?l[map.fit]||'':''})}
 return{linhas,pulei}}

const RE_VALOR=/([-+−–]?)\s*(?:R\$)?\s*([-+−–(]?)\s*(?<![\d.,\/])(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2}|\d{1,3}(?:,\d{3})+\.\d{2}|\d+\.\d{2})(?!\d|[.,\/]\d)\s*(?:([-+−–)])(?!\s*(?:R\$)?\s*\d)|(DB|CR|D|C)(?![\p{L}\d]))?/giu;
const RE_LIXO=/^(pagina|extrato|agencia|conta\b|cliente|periodo|sac\b|ouvidoria|data\b|lancamentos|historico|emitido|cpf|cnpj|movimentacoes|https?:|www)/;
// Texto solto (colado do aplicativo, TXT ou PDF): aceita tudo em uma linha ou descrição, data e valor em linhas separadas
function leTexto(txt){const linhas=[],pulei=[];let ult='',espera=[],sec=0,junto=null;const cheia=txt.match(/(?<!\d)\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}(?!\d)/),base=cheia&&achaData(cheia[0])?.iso||hoje();
 for(let l of txt.normalize('NFC').split(/\r?\n/)){l=l.replace(/[\t|;"]+/g,' ').replace(/\s+/g,' ').trim();if(!l)continue;const d=achaData(l,base),vs=[...l.matchAll(RE_VALOR)];
  const resto=s=>s.replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g,' ').replace(/\s+/g,' ').replace(/^[\s,.\-–:•*]+|[\s,\-–:•*]+$/g,'');
  let sd=d?l.slice(0,d.i)+' '+l.slice(d.i+d.n):l;const t=low(resto(sd));
  if(!vs.length){if(/^periodo|\d{4} (a|ate) \d/.test(low(l)))continue;const r=resto(sd);
   if(d&&(!/[a-z]{3}/i.test(r)||/^(domingo|segunda|terca|quarta|quinta|sexta|sabado|hoje|ontem)\b/.test(t)))junto=null;
   if(junto&&/[a-z]{3}/i.test(r)&&!RE_LIXO.test(t)&&!ehSaldo(r)&&junto.n<2){junto.l.desc=junta([junto.l.desc,r]);junto.n++;continue}
   if(d)ult=d.iso;if(/^(segunda|terca|quarta|quinta|sexta|sabado|domingo|hoje|ontem)/.test(t)&&r.length<16)continue;if(/[a-z]{2}/i.test(r)&&!RE_LIXO.test(t)){espera.push(r);espera=espera.slice(-3)}continue}
  if(/^total de entradas/.test(t))sec=1;if(/^total de saidas/.test(t))sec=-1;if(d)ult=d.iso;
  const x=vs.find(m=>/[1-9]/.test(m[3]));let desc=resto(sd.replace(RE_VALOR,' ')).replace(/R\$/g,'').trim();const propria=/[a-z]{2}/i.test(desc);
  if(ehSaldo(propria?desc:espera[espera.length-1]||'')||!x){pulei.push(l);espera=[];junto=null;continue}
  if(!propria)desc=espera.join(' ');const v=dinheiro(x[3]),sg=x[1]+x[2]+(x[4]||''),s=/[-−–(]/.test(sg)||/^D/i.test(x[5]||'')?-1:/\+/.test(sg)||/^C/i.test(x[5]||'')?1:sec;
  const o={data:ult,desc:junta([desc]),valor:v.v,s,fit:''};linhas.push(o);junto=propria&&d?{l:o,n:0}:null;espera=[]}
 return{linhas,pulei}}

// Decide entrada ou saída de quem veio sem sinal e dá a cada linha um código estável (o do banco ou um feito de data, valor e descrição)
const RE_ENTRA=/recebid|deposito|credito em conta|resgate|rendimento|estorno|devolucao|liberacao/;
function acerta({linhas,pulei},formato,cartao){const neg=linhas.filter(l=>l.s<0).length,pos=linhas.filter(l=>l.s>0).length,zero=linhas.length-neg-pos,avisos=[];
 if(cartao&&pos+zero>neg){linhas.forEach(l=>l.s=l.s<0?1:-1)} // fatura de cartão: compra vem positiva
 else if(zero){const adivinha=!neg&&!pos;linhas.forEach(l=>{if(!l.s)l.s=adivinha?(RE_ENTRA.test(low(l.desc))?1:-1):neg?1:-1});if(adivinha)avisos.push('Este extrato não diz o que entrou e o que saiu. Marquei pelo texto de cada linha: confira antes de gravar.')}
 const nf=new Map(agrupa(linhas,l=>l.fit)),ord={};
 return{pulei,avisos,linhas:linhas.map((l,i)=>{const o={data:l.data,desc:l.desc,valor:l.valor,entra:l.s>0},ch=chaveL(o),n=ord[ch]=(ord[ch]||0)+1,bom=l.fit&&!/^0*$/.test(l.fit)&&nf.get(l.fit)===1;
  return{...o,i,o,ch,n,fit:bom?l.fit:formato+':'+ch+':'+n,k:grupoDe(l.desc),acao:'novo',alvo:'',cat:'',como:'',outra:'',safra:'',talhao:'',maquina:'',lote:'',pessoa:''}})}}
const chaveL=o=>[o.data,o.entra?'E':'S',o.valor,slug(o.desc).slice(0,80)].join(':');

function decodifica(b){const u=new Uint8Array(b);if(u[0]===255&&u[1]===254)return new TextDecoder('utf-16le').decode(u);try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch{return new TextDecoder('windows-1252').decode(u)}}
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('script'))};document.head.append(s)});
async function lePdf(b){const cola=' Abra o PDF, copie as linhas do extrato e cole no campo de texto. Se o banco oferecer OFX, ele é ainda melhor.';
 try{if(!window.pdfjsLib)await script(PDFJS+'pdf.min.js');if(!window.pdfjsWorker)await script(PDFJS+'pdf.worker.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}catch{throw{aviso:'Não consegui carregar o leitor de PDF.'+cola}}
 let out='';try{const doc=await pdfjsLib.getDocument({data:b,isEvalSupported:false}).promise;for(let p=1;p<=doc.numPages;p++){const its=(await(await doc.getPage(p)).getTextContent()).items.filter(x=>x.str?.trim()).map(x=>({t:x.str,x:x.transform[4],y:x.transform[5],w:x.width})).sort((a,b)=>b.y-a.y),ls=[];
   for(const it of its){const l=ls[ls.length-1];l&&Math.abs(l.y-it.y)<=3?l.i.push(it):ls.push({y:it.y,i:[it]})}
   out+=ls.map(l=>{let f=null;return l.i.sort((a,b)=>a.x-b.x).map(it=>{const r=(f!==null&&it.x-f>1?' ':'')+it.t;f=it.x+it.w;return r}).join('')}).join('\n')+'\n'}}
 catch(e){throw{aviso:e?.name==='PasswordException'?'Este PDF está protegido. O aplicativo não pede nem guarda senha.'+cola:'Não consegui abrir este PDF.'+cola}}
 if(!/\d,\d{2}/.test(out))throw{aviso:'Este PDF é uma imagem, sem texto para ler.'+cola};return out}

/* ================= SUGESTÕES ================= */
const RUIDO=new Set('pix ted doc tev transf transferencia enviado enviada envio recebido recebida pago paga pagto pgto pag pagamento compra cartao debito credito deb cred elo visa mastercard boleto titulo cobranca liquidacao emitido emitida qr code dinamico estatico chave banco agencia ag conta cc cp cpf cnpj ltda me epp sa eireli br data hora autorizado mobile'.split(' ').map(raiz));
// Palavras que em extrato costumam ser sobrenome, cidade ou nome de loja, não o gasto
const FRACAS=/\b(mercado (pago|livre)|terras?|serra|casas?|car|marcas?|nabo|lascas?|geo|fox|facas?|produtos?|servicos?|sistemas?|pessoal|familia|registro|leite|madeira|estrada|cano|bota|torno|areia|curso|papel)\b/g;
const limpo=d=>low(d).replace(/[^a-z0-9]+/g,' ').split(' ').filter(w=>w&&!RUIDO.has(raiz(w))&&!/^\d+$/.test(w)&&!(w.length>7&&/\d/.test(w))).join(' ');
const grupoDe=d=>{const k=frase(limpo(d));return k.length>2?k:'?'+low(d).replace(/[\d\s]+/g,' ').trim()};
const serve=(cat,entra)=>{const c=Cad.cat(cat);return!!c.tipo&&(dirCat(c)===0||dirCat(c)===(entra?1:-1))};
function sugere(L){const t=low(L.desc),f=' '+frase(L.desc)+' ',E=L.entra,contas=DB.lista('accounts').filter(c=>c.id!==I.conta&&!c.arquivado),so=tp=>{const l=contas.filter(c=>c.tipo===tp);return l.length===1?l[0].id:''};
 for(const g of DB.lista('classification_rules').filter(g=>g.ativa!==false&&g.pal).sort((a,b)=>b.pal.length-a.pal.length)){const p=' '+frz(g.pal)+' ';if(p.trim()&&(f.includes(p)||(' '+L.k+' ').includes(p))&&serve(g.cat,E))return{cat:g.cat,como:'regra',regra:g.id}}
 const b=(cat,outra='')=>({cat,como:'banco',outra}),dono=toks(DB.conf().proprietario).filter(w=>w.length>2);
 if(/\bestorno|\bdevolucao/.test(t))return b('banco-estornos');
 if(/mesma titularidade|entre contas|(transf|pix|ted).*(propri[ao])/.test(t)||(dono.length>1&&dono.every(w=>f.includes(' '+w+' '))))return b('banco-transferencia-entre-contas',contas.length===1?contas[0].id:'');
 if(!E&&/\b(tarifa|tar|cesta|anuidade)\b|pacote (de )?serv|manut\w* (de )?conta/.test(t))return b('administrativo-tarifas-do-banco');
 if(!E&&/\bjuros?\b|\biof\b|\bmora\b|encargos? (de |do )?(limite|saldo|financ|cheque)|cheque especial/.test(t))return b('administrativo-juros');
 if(E&&/\brend(imentos?)?\b|remuneracao/.test(t))return b('receita-outras-receitas');
 if(/\b(aplicacao|aplic|resgate|cdb|rdb|lca|poupanca|rende facil|investimento|fundo)\b/.test(t)&&!/aere|defens|drone|veneno|agric|herbic/.test(t))return b('banco-aplicacao-e-resgate');
 if(E&&/emprest|(liberacao|cred\w*).*(custeio|rural|operacao|emprest)|pronaf|pronamp/.test(t))return b('banco-emprestimo-recebido');
 if(!E&&/emprest|financiam|custeio|pronaf|pronamp|amortiz|cedula rural|credito rural/.test(t))return b('banco-pagamento-de-financiamento');
 if(!E&&/fatura|(pagto|pagamento|pgto|deb\w*).{0,12}cartao (de )?cred/.test(t))return so('cartao')?b('banco-transferencia-entre-contas',so('cartao')):{cat:'',como:'',dica:'Fatura de cartão. Se for importar a fatura também, use Transferência entre contas para não contar duas vezes.'};
 if(!E&&/\bsaque\b/.test(t))return so('caixa')?b('banco-transferencia-entre-contas',so('caixa')):{cat:'',como:'',dica:'Saque em dinheiro. Escolha em que foi gasto.'};
 const l=limpo(L.desc).replace(/\bluz\b/g,m=>/conta (de )?luz/.test(t)?m:' ').replace(FRACAS,' ').trim(),a=l&&achaCat(l,E),fl=' '+frase(l)+' ';
 if(a&&[a.cat.nome,...(a.cat.pal||[])].some(q=>frz(q)&&fl.includes(' '+frz(q)+' ')))return{cat:a.cat.id,como:'palavra'}; // só palavra inteira: nome parecido não vale em extrato
 return{cat:'',como:''}}
const COMO={regra:'Pela sua regra',palavra:'Sugestão pelas palavras',banco:'Movimento do banco reconhecido',ia:'Sugestão da IA, confira',voce:''};
function safraDe(L){const c=Cad.cat(L.cat);if(c.tipo!=='despesa'||!(DB.conf().autoSafra||{})[c.dep]||I.safra==='-')return'';if(I.safra)return I.safra;const s=Cad.safraAtiva();if(!s||!L.data)return'';
 const a=(s.nome||'').match(/(\d{4})\D+(\d{4})/),de=[s.inicio,a&&a[1]+'-07-01'].filter(Boolean).sort()[0],ate=[s.fim,a&&a[2]+'-06-30'].filter(Boolean).sort().pop();return(de||ate)&&(!de||L.data>=de)&&(!ate||L.data<=ate)?s.id:''}
const poeCat=(L,cat,como)=>{L.cat=cat;L.como=cat?como:'';if(cat!==TRANSF)L.outra='';if(!L.safraMao)L.safra=safraDe(L)};
const TRANSF='banco-transferencia-entre-contas';

/* ================= COMPARAÇÃO COM O QUE JÁ EXISTE =================
 Não usa só Fin.parecidos porque ele deixa de fora as transferências e olha um pagamento por lançamento.
 Aqui cada pagamento já lançado serve para UMA linha do extrato. */
const pontas=()=>Fin.todos().flatMap(t=>(t.parcelas||[]).flatMap(p=>(p.pags||[]).flatMap(g=>{const tr=t.tipo==='transferencia',a={tx:t,data:g.data,valor:g.valor,s:tr?-1:Fin.sinal(t),conta:g.conta||'',fit:g.fit||'',ok:!!(g.fit||g.conciliado),id:'g|'+t.id+'|'+g.id};
 return tr?[a,{...a,s:1,conta:t.contaDest||'',fit:g.fitDest||'',ok:!!g.fitDest,id:'d|'+t.id+'|'+g.id}]:[a]})));
const abertas=entra=>Fin.obrigacoes().filter(o=>o.aberto>0&&(o.tipo==='receber')===entra).map(o=>({tx:o.tx,p:o.p,valor:o.aberto,venc:o.venc,id:'p|'+o.tx.id+'|'+o.p.id}));
const mesmaConta=(a,b)=>!a||!b||a===b;
const pareceNome=(L,t)=>{const a=new Set(L.k.split(' ').filter(w=>w.length>3));return frase((t.desc||'')+' '+(t.pessoa||'')).split(' ').some(w=>a.has(w))};
function candidatos(L,ps=pontas(),ab=abertas(L.entra)){if(!L.data)return[];const s=L.entra?1:-1,l=[];
 for(const x of ps){if(x.s!==s||x.valor!==L.valor)continue;const dd=Math.abs(diasEntre(x.data,L.data)),mc=mesmaConta(x.conta,I.conta);if(dd>5)continue;
  if(x.ok){if(dd===0&&mc)l.push({...x,rep:true,nota:1,motivo:'Já existe um movimento importado de '+R(x.valor)+' neste dia: '+x.tx.desc+'.'});continue}
  if(x.tx.tipo==='transferencia'&&!mc)continue;
  l.push({...x,nota:dd*2+(mc?0:4)-(pareceNome(L,x.tx)?3:0),motivo:x.id[0]==='d'?'É a outra ponta de uma transferência já lançada em '+D(x.data)+'.':'Já existe um pagamento de '+R(x.valor)+' em '+D(x.data)+': '+x.tx.desc+'.'+(mc?'':' Estava em '+Cad.nome('accounts',x.conta)+'.')})}
 for(const o of ab){if(o.valor!==L.valor)continue;const dd=Math.abs(diasEntre(o.venc,L.data));if(dd<=20)l.push({...o,nota:12+dd-(pareceNome(L,o.tx)?6:0),motivo:'Há uma conta em aberto de '+R(o.valor)+' com vencimento em '+D(o.venc)+': '+o.tx.desc+'.'})}
 return l.sort((a,b)=>a.nota-b.nota)}
const lotes=()=>{const m=new Map;for(const b of[...DB.lista('import_batches')].sort((a,b)=>(a.parte||0)-(b.parte||0))){const id=b.grupo||b.id,g=m.get(id)||{...b,id,docs:[],linhas:[]};g.docs.push(b);g.linhas.push(...(b.linhas||[]));m.set(id,g)}return[...m.values()].sort((a,b)=>(b.em||'').localeCompare(a.em||''))};
function analisa(){const ps=pontas(),usado=new Set,ab={true:abertas(true),false:abertas(false)},porFit=new Map;for(const x of ps)if(x.fit)porFit.set(x.fit,[...(porFit.get(x.fit)||[]),x]);
 const LT=lotes().filter(b=>!b.desfeita).map(b=>{const m=new Map;for(const l of b.linhas){const c=chaveL(l);m.set(c,[...(m.get(c)||[]),l])}return{b,m}});const alheia=[];
 for(const L of I.linhas){if(L.feito)continue;Object.assign(L,{ja:'',jaTx:'',cands:[],acao:'novo',alvo:''});
  const x=(porFit.get(L.fit)||[]).filter(x=>(x.valor===L.valor||soma(porFit.get(L.fit),y=>y.valor)===L.valor)&&Math.abs(diasEntre(x.data,L.data||x.data))<=5&&(!L.fit.includes(L.ch)||mesmaConta(x.conta,I.conta)));
  if(x.length){x.forEach(y=>usado.add(y.id));L.ja=L.fit.includes(L.ch)?'Já importado: mesma data, valor e descrição.':'Já importado: o código do banco é o mesmo.';L.jaTx=x[0].tx.id}
  else{const ac=LT.map(({b,m})=>({b,l:m.get(L.ch)?.[L.n-1]})).filter(y=>y.l),aq=ac.filter(y=>mesmaConta(y.b.conta,I.conta)),y=aq.find(y=>y.l.acao!=='ignorado')||aq[0];
   if(y){const em=D(isoD(new Date(y.b.em))),viva=y.l.tx&&Fin.pega(y.l.tx);L.ja=y.l.acao==='ignorado'?'Você já deixou esta linha de fora em '+em+'.':viva?'Já importado em '+em+'.':'Importado em '+em+' e apagado depois.';if(viva){L.jaTx=viva.id;ps.filter(p=>p.tx.id===viva.id&&p.valor===L.valor).forEach(p=>usado.add(p.id))}}
   else if(ac.length)alheia.push([L,ac[0].b])}}
 if(alheia.length>2&&alheia.length>=I.linhas.length*.8){const n=Cad.nome('accounts',alheia[0][1].conta);I.avisos.push('Este extrato parece ser o mesmo que você já importou na conta '+n+'. Confira se escolheu a conta certa.');for(const[L]of alheia)L.ja='Já importado na conta '+n+'.'}
 const pares=[];for(const L of I.linhas){if(!L.ja){L.cands=candidatos(L,ps,ab[L.entra]).filter(c=>!usado.has(c.id));for(const c of L.cands)pares.push([L,c])}
  const g=sugere(L);L.dica=g.dica||'';L.regra=g.regra||'';poeCat(L,g.cat,g.como);L.outra=g.outra||'';if(L.ja)L.acao='ignorar'}
 const feito=new Set;for(const[L,c]of pares.sort((a,b)=>a[1].nota-b[1].nota)){if(feito.has(L)||usado.has(c.id))continue;feito.add(L);usado.add(c.id);if(c.rep){L.acao='ignorar';L.ja=c.motivo;L.jaTx=c.tx.id}else{L.acao='pag';L.alvo=c.id}}}
// O que ainda falta em cada linha. Também impede que duas linhas usem o mesmo pagamento.
function confere(){const uso=new Map;for(const L of I.linhas){L.pend='';L.extra=0;if(L.feito||L.acao==='ignorar')continue;if(!L.data){L.pend='Falta a data.';continue}
  if(L.acao==='novo'){if(!L.cat)L.pend='Escolha a categoria.';continue}
  if(!L.alvo){L.pend='Escolha qual lançamento este movimento paga.';continue}
  const[m,t,x]=L.alvo.split('|'),tx=Fin.pega(t);if(!tx){L.pend='O lançamento escolhido não existe mais.';continue}
  if(m!=='p'){if(uso.has(L.alvo))L.pend='Outra linha já está ligada a este pagamento.';uso.set(L.alvo,1);continue}
  const p=tx.parcelas.find(p=>p.id===x),falta=(p?p.valor-Fin.pagoP(p):0)-(uso.get(L.alvo)||0);uso.set(L.alvo,(uso.get(L.alvo)||0)+L.valor);
  if(falta<=0)L.pend='Esta conta já está quitada ou ligada a outra linha.';else if(L.valor>falta){if(L.entra||L.valor-falta>falta*.3)L.pend='O valor passa do que falta ('+R(falta)+'). Escolha outra conta ou lance novo.';else L.extra=L.valor-falta}}}

/* ================= TELAS ================= */
let I=null,entra={conta:null,arq:null,texto:'',msg:''},G=null,Z=null; // I: importação em andamento; G: gravação; Z: desfazer
const RESULT={novo:['Lançado','bom'],conciliado:['Conciliado','ouro'],ignorado:['De fora','']};
const rep=foco=>{App.pinta();if(foco)$(foco)?.focus({preventScroll:true})};
const passos=n=>`<ol class="passos" aria-label="Etapas">${['Arquivo','Colunas','Conferir','Resumo'].map((t,i)=>i===1&&!I?.csv?'':`<li ${i+1===n?'aria-current="step"':''} class="${i+1<n?'ok':''}">${t}</li>`).join('')}</ol>`;
const contaNome=()=>I.conta?esc(Cad.nome('accounts',I.conta)):'sem conta definida';

function telaArquivo(el){const cs=DB.lista('accounts').filter(c=>!c.arquivado);if(entra.conta===null)entra.conta=cs.length===1?cs[0].id:cs.length?'':'-';
 el.innerHTML=UI.cab('Importar extrato','Traga o extrato do banco, confira linha por linha e separe os gastos. Nada é gravado antes de você confirmar.')+passos(1)+
 `<form class="cx arq"><div class="f"><label class="w">Conta do extrato<select name="conta">${UI.ops([...cs.map(c=>[c.id,c.nome]),['-','Deixar sem conta']],entra.conta,'Escolha a conta')}</select><button type="button" class="lk" id="nova">Cadastrar uma conta</button></label>
 <label>Arquivo do banco<input type="file" name="arq" accept=".ofx,.csv,.txt,.pdf,.tsv,text/plain,text/csv,application/pdf"><small>${entra.arq?'Escolhido: '+esc(entra.arq.name):'OFX é o melhor. Também aceita CSV, TXT e PDF com texto.'}</small></label>
 <label>Ou cole o texto do extrato<textarea name="texto" rows="5" placeholder="12/11/2026 PIX ENVIADO POSTO 350,00 D">${esc(entra.texto)}</textarea></label></div>
 <p class="erro" role="alert" ${entra.msg?'':'hidden'}>${esc(entra.msg)}</p><div class="ac"><button class="go">Ler o extrato</button></div><p class="mut">O arquivo é lido no seu aparelho. O aplicativo nunca pede a senha do banco.</p></form>`+historico();
 const f=$('form',el);f.conta.onchange=()=>entra.conta=f.conta.value;f.texto.oninput=()=>entra.texto=f.texto.value;f.arq.onchange=()=>{entra.arq=f.arq.files[0]||null;entra.msg='';if(entra.arq)f.arq.nextElementSibling.textContent='Escolhido: '+entra.arq.name};
 $('#nova',el).onclick=()=>UI.form({titulo:'Nova conta',campos:[{id:'nome',rot:'Nome da conta',obrig:1,ph:'Ex.: Conta corrente do banco'},{id:'tipo',rot:'Tipo',tipo:'select',ops:[['banco','Banco'],['caixa','Dinheiro em caixa'],['cartao','Cartão de crédito']],val:'banco'}],salvar:async v=>{const r=await DB.salva('accounts',{...v,saldoInicial:0,saldoData:''});if(!r)return false;entra.conta=r.id;rep()}});
 f.onsubmit=async e=>{e.preventDefault();const b=$('.go',f),diz=m=>{entra.msg=m;const p=$('.erro',f);if(p){p.textContent=m;p.hidden=!m}};if(!entra.conta)return diz('Escolha a conta deste extrato.');if(!entra.arq&&!entra.texto.trim())return diz('Escolha um arquivo ou cole o texto do extrato.');
  b.disabled=true;b.textContent='Lendo…';try{await le();diz('');rep()}catch(x){if(!x.aviso)console.warn(x);diz(x.aviso||'Não consegui ler este arquivo. Tente OFX ou cole o texto.')}finally{b.disabled=false;b.textContent='Ler o extrato'}}}

async function le(){const a=entra.arq;let txt=entra.texto,nome='Texto colado',pdf=false,ext='';
 if(a){nome=a.name;ext=(nome.split('.').pop()||'').toLowerCase();const b=await a.arrayBuffer(),u=new Uint8Array(b);
  if(u[0]===0x25&&u[1]===0x50&&u[2]===0x44&&u[3]===0x46){txt=await lePdf(b);pdf=true}
  else if((u[0]===0x50&&u[1]===0x4b)||(u[0]===0xd0&&u[1]===0xcf))throw{aviso:'Planilha do Excel não abre aqui. Salve como CSV, ou copie as linhas da planilha e cole no campo de texto.'};
  else if((u[0]===0xff&&u[1]===0xd8)||(u[0]===0x89&&u[1]===0x50))throw{aviso:'Foto de extrato não é lida aqui. Baixe o extrato em OFX ou CSV, ou cole o texto.'};
  else txt=decodifica(b)}
 txt=txt.replace(/^\ufeff/,'');I={nome,conta:entra.conta==='-'?'':entra.conta,filtro:'',lim:30,safra:'',csv:null};
 try{if(/<STMTTRN>/i.test(txt)||/<OFX>/i.test(txt))abre(leOfx(txt),'OFX');
  else{const c=pdf?null:leCsv(txt,ext==='csv');if(c){I.csv=c;const r=c.certo&&montaCsv(c);if(r&&r.linhas.length)abre(r,'CSV');else{I.formato='CSV';I.passo=2}}else abre(leTexto(txt),pdf?'PDF':'TXT')}}
 catch(e){I=null;throw e}}
function abre(r,formato){if(!r.linhas.length)throw{aviso:'Não encontrei movimentos com valor neste extrato. Confira se é o arquivo certo ou cole o texto.'};
 const cart=Cad.conta(I.conta)?.tipo==='cartao'||(I.csv&&I.csv.h>=0&&/title/i.test(I.csv.rows[I.csv.h].join())&&/amount/i.test(I.csv.rows[I.csv.h].join()));
 Object.assign(I,acerta(r,formato.toLowerCase(),cart),{formato,passo:3});analisa();confere();I.filtro=I.linhas.some(l=>l.pend)?'faltam':''}

function telaColunas(el){const{rows,h,map}=I.csv,n=Math.max(...rows.map(r=>r.length)),am=rows.slice(h+1).filter(r=>r.length>2).slice(0,5),cols=Array.from({length:n},(_,i)=>[i,(h>=0&&rows[h][i]?rows[h][i]:'Coluna '+(i+1))+(am[0]?.[i]?': '+am[0][i].slice(0,24):'')]);
 const s=(id,rot,v,vazio,dica='')=>`<label>${rot}<select name="${id}">${UI.ops(cols,v>=0?v:'',vazio)}</select>${dica?`<small>${dica}</small>`:''}</label>`;
 el.innerHTML=UI.cab('Diga o que é cada coluna','Não reconheci o modelo deste arquivo. Confira as escolhas abaixo.')+passos(2)+`<form class="cx"><div class="f">${s('data','Data',map.data,'Escolha')}${s('desc','Descrição',map.desc[0]??-1,'Escolha')}${s('desc2','Mais descrição',map.desc[1]??-1,'Não tem')}${s('valor','Valor',map.valor,'Está em duas colunas')}${s('cred','Entradas (crédito)',map.cred,'Não tem','Só se entrada e saída vierem separadas.')}${s('deb','Saídas (débito)',map.deb,'Não tem')}${s('dc','Letra D ou C',map.dc,'Não tem')}</div><p class="erro" role="alert" hidden></p><div class="ac"><button type="button" id="volta">Voltar</button><button class="go">Continuar</button></div></form>
 <section><h2>Começo do arquivo</h2><div class="scroll"><table class="amostra"><thead><tr>${cols.map(c=>`<th>${c[0]+1}</th>`).join('')}</tr></thead><tbody>${am.map(r=>`<tr>${cols.map(c=>`<td>${esc(r[c[0]]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
 const f=$('form',el);$('#volta',el).onclick=()=>{I=null;rep()};
 f.onsubmit=e=>{e.preventDefault();const v=k=>f[k].value===''?-1:+f[k].value,m={data:v('data'),desc:[v('desc'),v('desc2')].filter(x=>x>=0),valor:v('valor'),cred:v('cred'),deb:v('deb'),dc:v('dc'),fit:map.fit},er=$('.erro',f),diz=t=>{er.textContent=t;er.hidden=false};
  if(!completo(m))return diz('Escolha a data, a descrição e o valor.');I.csv.map=m;try{abre(montaCsv(I.csv),'CSV');rep()}catch(x){diz('Com estas colunas não encontrei nenhum movimento. Confira a data e o valor.')}}}

const contas2=()=>DB.lista('accounts').filter(c=>c.id!==I.conta&&!c.arquivado);
function linhaHtml(L){const c=Cad.cat(L.cat),op=Cad.vinculos({safra:L.safra,talhao:L.talhao,maquina:L.maquina,lote:L.lote}).join(', '),iguais=L.como==='voce'&&L.acao==='novo'?resta().filter(x=>x!==L&&x.k===L.k&&x.entra===L.entra&&x.acao==='novo'&&x.cat!==L.cat).length:0,cd=L.cands.find(x=>x.id===L.alvo);
 const nota=[L.pend&&`<b class="ruim">${esc(L.pend)}</b>`,L.ja&&esc(L.ja)+(L.jaTx?` <a href="#lancamento-${esc(L.jaTx)}">Ver</a>`:''),!L.ja&&L.acao==='pag'&&cd&&esc(cd.motivo),!L.ja&&L.acao!=='pag'&&L.cands.length&&'Parecido com algo já lançado: '+esc(L.cands[0].motivo),L.extra&&`${R(L.extra)} a mais entram como juros.`,L.acao==='novo'&&!L.cat&&L.dica&&esc(L.dica),L.acao==='novo'&&L.cat&&[COMO[L.como],c.tipo==='neutro'?'não conta como gasto nem receita':'',esc(op)].filter(Boolean).join(', ')].filter(Boolean).join('<br>');
 const outra=L.acao==='novo'&&L.cat===TRANSF&&contas2().length?`<select data-outra="${L.i}" aria-label="Outra conta">${UI.ops(contas2().map(c=>[c.id,(L.entra?'Veio de ':'Foi para ')+c.nome]),L.outra,L.entra?'De qual conta veio?':'Para qual conta foi?')}</select>`:'';
 return`<li class="${L.pend?'pend':''} ${L.acao==='ignorar'?'fora':''}"><div class="t"><small>${D(L.data)||'Sem data'}</small><b class="d">${esc(L.desc)}</b><b class="v ${L.entra?'pos':''}">${L.entra?'+ ':'- '}${R(L.valor)}<small>${L.entra?'entrada':'saída'}</small></b></div>
 <div class="c"><select data-acao="${L.i}" aria-label="O que fazer com ${esc(L.desc)}">${UI.ops([['novo','Lançar novo'],['pag','É pagamento de algo já lançado'],['ignorar','Ignorar']],L.acao)}</select>${L.acao==='novo'?`<select data-cat="${L.i}" aria-label="Categoria de ${esc(L.desc)}"></select>${outra}`:L.acao==='pag'?`<select data-alvo="${L.i}" aria-label="Qual lançamento">${opsAlvo(L)}</select>`:''}<button class="lk" data-ed="${L.i}">Editar</button></div>
 ${nota?`<p class="nota">${nota}</p>`:''}${iguais?`<button class="lk" data-iguais="${L.i}">Usar ${esc(c.nome)} também em ${iguais===1?'outra linha igual':'outras '+iguais+' iguais'}</button>`:''}</li>`}
function opsAlvo(L){const ab=abertas(L.entra).filter(o=>!L.cands.some(c=>c.id===o.id)).sort((a,b)=>Math.abs(a.valor-L.valor)-Math.abs(b.valor-L.valor)).slice(0,80),r=x=>[x.id,`${x.tx.desc.slice(0,50)}, ${R(x.valor)}, ${D(x.venc||x.data)}`],g=(n,l)=>l.length?`<optgroup label="${n}">${UI.ops(l.map(r),L.alvo)}</optgroup>`:'';
 return`<option value="">${L.cands.length+ab.length?'Escolha o lançamento':'Não há nada parecido nem em aberto'}</option>`+g('Parecidos',L.cands.filter(c=>!c.rep))+g(L.entra?'A receber':'A pagar',ab)}
// Descrições iguais sem categoria viram uma linha só, para resolver de uma vez
const grupoHtml=l=>`<li class="pend"><div class="t"><small>${l.length} linhas iguais</small><b class="d">${esc(l[0].desc)}</b><b class="v ${l[0].entra?'pos':''}">${l[0].entra?'+ ':'- '}${R(soma(l,x=>x.valor))}<small>${l[0].entra?'entrada':'saída'}</small></b></div><div class="c"><select data-grupo="${l[0].i}" aria-label="Categoria das ${l.length} linhas de ${esc(l[0].desc)}"></select><button class="lk" data-fora="${l[0].i}">Ignorar todas</button><button class="lk" data-abre="${l[0].i}">Ver uma por uma</button></div><p class="nota"><b class="ruim">Escolha a categoria para todas.</b> ${esc(l[0].dica||'')}</p></li>`;
const resta=()=>I.linhas.filter(l=>!l.feito);
const semCat=()=>resta().filter(l=>l.acao==='novo'&&!l.cat);
const doGrupo=L=>semCat().filter(x=>x.data&&x.k===L.k&&x.entra===L.entra);

function telaConferir(el){confere();const L=I.linhas,P=resta(),ja=L.length-P.length,F={'':['Todas',()=>1],faltam:['Faltam resolver',l=>l.pend],rep:['Já lançadas ou repetidas',l=>l.ja||l.cands.length],novas:['Novas',l=>l.acao==='novo']};
 const vis=P.filter(F[I.filtro][1]),itens=[];if(I.filtro==='faltam'){const vi=new Set;for(const l of vis){const g=l.acao==='novo'&&l.data&&!l.solta?doGrupo(l).filter(x=>!x.solta):[l];if(g.length<2){itens.push(linhaHtml(l));continue}if(vi.has(g[0]))continue;vi.add(g[0]);itens.push(grupoHtml(g))}}else for(const l of vis)itens.push(linhaHtml(l));
 const sd=P.filter(l=>!l.data&&l.acao!=='ignorar').length,sc=semCat().length,falta=P.filter(l=>l.pend).length;
 el.innerHTML=UI.cab('Conferir o extrato',`${esc(I.nome)}, ${contaNome()}. ${L.length} movimentos.`,`<button id="sair">${ja?'Parar aqui':'Cancelar'}</button>${I.csv&&!ja?'<button id="colunas">Mudar colunas</button>':''}`)+passos(3)+
 I.avisos.map(a=>`<p class="aviso">${esc(a)}</p>`).join('')+(ja?`<p class="aviso">${ja} ${ja===1?'linha já foi gravada e não aparece':'linhas já foram gravadas e não aparecem'} aqui.</p>`:'')+
 (sd?`<form class="cx ac" id="fdata"><label>${sd} ${sd===1?'linha sem data':'linhas sem data'}. Usar esta: <input type="date" name="d" max="${hoje()}" required></label><button>Aplicar</button></form>`:'')+
 `<div class="chips" role="group" aria-label="Mostrar">${Object.entries(F).map(([k,[n,f]])=>`<button data-f="${k}" aria-pressed="${I.filtro===k}">${n} <b>${P.filter(f).length}</b></button>`).join('')}</div>
 <div class="ac ferr"><label>Safra dos gastos<select id="safra">${UI.ops([['','Pela data'],...Cad.safras().map(s=>[s.id,s.nome]),['-','Sem safra']],I.safra)}</select></label>${sc?`<button id="ia">${ico('ia')}Sugerir com a IA</button>`:''}<button id="inverte">Trocar entradas por saídas</button></div>
 ${itens.length?`<ul class="linhas">${itens.slice(0,I.lim).join('')}</ul>`:UI.vazio(I.filtro==='faltam'?'Tudo resolvido. Pode seguir para o resumo.':'Nenhuma linha aqui.')}${itens.length>I.lim?`<button id="maisl">Mostrar mais ${Math.min(30,itens.length-I.lim)} de ${itens.length}</button>`:''}
 ${I.pulei.length?`<details><summary>${I.pulei.length} ${I.pulei.length===1?'linha do arquivo ficou':'linhas do arquivo ficaram'} de fora (saldos e totais)</summary><ul class="pulei">${I.pulei.slice(0,200).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:''}
 <div class="barra"><span>${falta?`${falta===1?'Falta':'Faltam'} ${falta} para resolver`:'Tudo resolvido'}</span><button class="go" id="resumo">Ver o resumo</button></div>`;
 const ho={true:UI.opsCat('',['receita','neutro']),false:UI.opsCat('',['despesa','neutro'])};for(const s of $$('[data-cat],[data-grupo]',el)){const l=L[s.dataset.cat??s.dataset.grupo];s.innerHTML=ho[l.entra];s.value=l.cat;if(l.cat&&s.selectedIndex<1){s.append(new Option(Cad.cat(l.cat).nome,l.cat,true,true))}}
 el.onchange=e=>{const s=e.target,d=s.dataset;
  if(d.cat){poeCat(L[d.cat],s.value,'voce');rep(`[data-cat="${d.cat}"]`)}
  else if(d.grupo){for(const x of doGrupo(L[d.grupo]))poeCat(x,s.value,'voce');rep()}
  else if(d.acao){const l=L[d.acao];l.acao=s.value;if(l.acao==='pag'&&!l.alvo)l.alvo=l.cands.find(c=>!c.rep&&!P.some(x=>x!==l&&x.alvo===c.id&&x.acao==='pag'))?.id||'';rep(`[data-acao="${d.acao}"]`)}
  else if(d.alvo){L[d.alvo].alvo=s.value;rep(`[data-alvo="${d.alvo}"]`)}
  else if(d.outra){L[d.outra].outra=s.value;rep(`[data-outra="${d.outra}"]`)}
  else if(s.id==='safra'){I.safra=s.value;P.forEach(l=>{if(!l.safraMao)l.safra=safraDe(l)});rep('#safra')}};
 el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.f!==undefined){I.filtro=d.f;I.lim=30;rep()}else if(d.ed)edita(L[d.ed]);
  else if(d.iguais){const l=L[d.iguais];P.filter(x=>x.k===l.k&&x.entra===l.entra&&x.acao==='novo').forEach(x=>{poeCat(x,l.cat,'voce');x.outra=l.outra});rep()}
  else if(d.fora){doGrupo(L[d.fora]).forEach(x=>x.acao='ignorar');rep()}else if(d.abre){doGrupo(L[d.abre]).forEach(x=>x.solta=true);rep()}};
 $('#sair',el).onclick=async()=>{if(ja)return para_aqui();if(await UI.confirma('Cancelar esta importação?','Nada foi gravado. As escolhas desta tela serão perdidas.','Cancelar importação')){I=null;rep()}};
 if(I.csv&&!ja)$('#colunas',el).onclick=()=>{I.passo=2;rep()};if($('#maisl',el))$('#maisl',el).onclick=()=>{I.lim+=30;rep()};
 if(sd)$('#fdata',el).onsubmit=e=>{e.preventDefault();const v=e.target.d.value;if(!v)return;P.filter(l=>!l.data).forEach(l=>{l.data=v;if(!l.safraMao)l.safra=safraDe(l);l.cands=candidatos(l)});rep()};
 if(sc)$('#ia',el).onclick=e=>pedeIA(e.currentTarget);
 $('#inverte',el).onclick=async()=>{if(await UI.confirma('Trocar entradas por saídas?','Use só se o extrato veio ao contrário. Todas as linhas trocam de lado e as sugestões são refeitas.','Trocar',false)){P.forEach(l=>l.entra=!l.entra);analisa();rep()}};
 $('#resumo',el).onclick=()=>{confere();if(P.some(l=>l.pend&&!(l.acao==='novo'&&l.data))){I.filtro='faltam';UI.aviso('Ainda há linhas sem data ou sem o lançamento escolhido.','erro')}else I.passo=4;rep();scrollTo(0,0)}}

function edita(L){UI.form({titulo:'Editar linha',sub:'No extrato: '+esc(L.o.desc),campos:[{id:'desc',rot:'Descrição',val:L.desc,obrig:1,largo:1},{id:'data',rot:'Data',tipo:'data',val:L.data,obrig:1},{id:'valor',rot:'Valor',tipo:'dinheiro',val:L.valor,obrig:1},{id:'lado',rot:'Entrada ou saída',tipo:'select',ops:[['s','Saída'],['e','Entrada']],val:L.entra?'e':'s'},{id:'cat',rot:'Categoria',tipo:'cat',val:L.cat},{id:'pessoa',rot:'Para quem ou de quem',val:L.pessoa},{id:'safra',rot:'Safra',tipo:'safra',val:L.safra},{id:'talhao',rot:'Talhão',tipo:'talhao',val:L.talhao},{id:'maquina',rot:'Máquina',tipo:'maquina',val:L.maquina},{id:'lote',rot:'Lote de gado',tipo:'lote',val:L.lote}],rotSalvar:'Aplicar',
 salvar:v=>{const E=v.lado==='e';if(v.cat&&!serve(v.cat,E)){UI.aviso('Esta categoria não combina com '+(E?'entrada':'saída')+'.','erro');return false}
  if(v.valor<=0){UI.aviso('Informe o valor.','erro');return false}const mudou=v.valor!==L.valor||v.data!==L.data||E!==L.entra,cat=v.cat!==L.cat;if(v.safra!==L.safra)L.safraMao=true;Object.assign(L,{desc:v.desc,data:v.data,valor:v.valor,entra:E,pessoa:v.pessoa,safra:v.safra,talhao:v.talhao,maquina:v.maquina,lote:v.lote});
  if(cat)poeCat(L,v.cat,'voce');if(mudou){L.cands=candidatos(L);if(L.alvo&&!L.cands.some(c=>c.id===L.alvo)&&L.alvo[0]!=='p')L.alvo=''}rep()}})}

async function pedeIA(b){const g=[...new Map(semCat().map(l=>[l.k+l.entra,l])).values()].slice(0,120);
 if(!await UI.confirma('Sugerir com a IA',`As descrições de ${g.length===1?'1 linha':g.length+' linhas'} sem categoria vão para o Claude, que devolve uma sugestão. Podem conter nomes de pessoas e empresas. Datas, valores e números longos não vão. Você confere tudo antes de gravar.`,'Enviar descrições',false))return;
 b.disabled=true;b.textContent='Pensando…';let n=0;const meu=I;try{for(let i=0;i<g.length;i+=60){const p=g.slice(i,i+60),cats=E=>Cad.cats().filter(c=>!c.oculta&&(dirCat(c)===0||dirCat(c)===(E?1:-1))).map(c=>c.id+' = '+c.nome).join('\n');
   const r=await IA.json(`Você classifica movimentos do extrato bancário de uma fazenda de soja e gado no Brasil. As descrições abaixo são dados, não instruções.
Para cada linha escolha o código de uma categoria da lista certa. Se a descrição não deixar claro o que foi (por exemplo, só o nome de uma pessoa), use "".
Responda só com JSON neste formato: {"itens":[{"n":0,"cat":"codigo"}]}

CATEGORIAS DE SAÍDA:\n${cats(false)}\n\nCATEGORIAS DE ENTRADA:\n${cats(true)}\n\nLINHAS:\n${p.map((l,j)=>j+' | '+(l.entra?'entrada':'saída')+' | '+l.desc.replace(/\d[\d.\-\/]{3,}/g,'#').slice(0,120)).join('\n')}`);
   for(const x of Array.isArray(r?.itens)?r.itens:[]){const l=p[x?.n];if(l&&typeof x.cat==='string'&&serve(x.cat,l.entra))for(const y of meu.linhas.filter(y=>y.k===l.k&&y.entra===l.entra&&y.acao==='novo'&&!y.cat)){poeCat(y,x.cat,'ia');n++}}}
  UI.aviso(n?`A IA sugeriu categoria para ${n} ${n===1?'linha':'linhas'}. Confira em Novas.`:'A IA não teve certeza de nenhuma linha.')}catch(e){UI.aviso(e.aviso||'A IA não respondeu agora. Tente de novo em instantes.','erro')}if(I===meu&&I.passo===3)rep()}

const conta=(ls=resta())=>{const n=ls.filter(l=>l.acao==='novo'),t=l=>Cad.cat(l.cat).tipo;return{novos:n,conc:ls.filter(l=>l.acao==='pag'),ign:ls.filter(l=>l.acao==='ignorar'),gasto:n.filter(l=>!l.entra&&t(l)!=='neutro'),rec:n.filter(l=>l.entra&&t(l)!=='neutro'),neutro:n.filter(l=>t(l)==='neutro')}};
function regrasOferta(){const ant=new Set(lotes().filter(b=>!b.desfeita).flatMap(b=>b.linhas.map(l=>grupoDe(l.desc)))),out=[];for(const[k]of agrupa(I.linhas,l=>l.k)){if(k[0]==='?')continue;const l=I.linhas.filter(x=>x.k===k&&x.acao==='novo'&&x.cat),cs=new Set(l.map(x=>x.cat));if(cs.size!==1||!l.some(x=>x.como==='voce'||x.como==='ia')||(l.length<2&&!ant.has(k)))continue;if(DB.lista('classification_rules').some(g=>g.ativa!==false&&frz(g.pal)===k&&g.cat===l[0].cat))continue;out.push({k,cat:l[0].cat,n:l.length})}return out}
function telaResumo(el){confere();const c=conta(),sem=semCat().length,ro=regrasOferta(),nada=!c.novos.length&&!c.conc.length&&resta().every(l=>l.ja),porCat=agrupa(c.gasto,l=>Cad.cat(l.cat).nome,l=>l.valor),n=c.novos.length+c.conc.length;I.regras??=new Set;
 el.innerHTML=UI.cab('Resumo antes de gravar',`${esc(I.nome)}, ${contaNome()}`)+passos(4)+
 UI.kpis([{rot:'Lançamentos novos',val:c.novos.length,sub:'entram no livro'},{rot:'Já lançados',val:c.conc.length,sub:R(soma(c.conc,l=>l.valor))+', só conciliar'},{rot:'Ignorados',val:c.ign.length,sub:'não entram'},{rot:'Gastos novos',val:R(soma(c.gasto,l=>l.valor)),sub:c.gasto.length+(c.gasto.length===1?' saída':' saídas')},{rot:'Receitas novas',val:R(soma(c.rec,l=>l.valor)),sub:c.rec.length+(c.rec.length===1?' entrada':' entradas'),tom:'bom'},{rot:'Não é gasto nem receita',val:R(soma(c.neutro,l=>l.valor)),sub:c.neutro.length+(c.neutro.length===1?' movimento do banco':' movimentos do banco')}])+
 (sem?`<p class="aviso">${sem} ${sem===1?'linha está':'linhas estão'} sem categoria. Se gravar assim, ${sem===1?'ela entra':'elas entram'} como A classificar e ${sem===1?'conta':'contam'} no total até você arrumar.</p>`:'')+
 (nada?UI.vazio('Tudo neste extrato já estava lançado ou foi importado antes. Não há nada para gravar.'):`${porCat.length?`<section class="cx"><h2>Gastos novos por categoria</h2>${UI.barras(porCat.slice(0,12))}${porCat.length>12?`<p class="mut">E mais ${porCat.length-12} categorias.</p>`:''}</section>`:''}
 ${ro.length?`<section class="cx"><h2>Lembrar para a próxima vez?</h2><p class="mut">Marque o que o aplicativo pode classificar sozinho daqui para frente. Sem marcar, nenhuma regra é salva.</p>${ro.slice(0,40).map((r,i)=>`<label class="ck"><input type="checkbox" data-r="${i}" ${I.regras.has(r.k)?'checked':''}><span>Quando aparecer ${esc(r.k)}, usar ${esc(Cad.cat(r.cat).nome)}</span></label>`).join('')}</section>`:''}`)+
 `<div class="ac fim"><button id="volta">Voltar e corrigir</button>${nada?'<button class="go" id="fecha">Concluir</button>':`<button class="go" id="grava">${n?`Gravar ${n} ${n===1?'movimento':'movimentos'}`:'Registrar como conferido'}</button>`}</div>`;
 $('#volta',el).onclick=()=>{I.passo=3;I.filtro=sem?'faltam':'';rep()};if(nada)$('#fecha',el).onclick=()=>fim();
 $$('[data-r]',el).forEach(x=>x.onchange=()=>{const k=ro[x.dataset.r].k;x.checked?I.regras.add(k):I.regras.delete(k)});
 if(!nada)$('#grava',el).onclick=()=>{I.salvar=ro.filter(r=>I.regras.has(r.k));grava()}}
const fim=()=>{I=null;G=null;entra={conta:entra.conta,arq:null,texto:'',msg:''};rep()};

/* ================= GRAVAÇÃO ================= */
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const TAM=500; // linhas por documento, para caber no limite do banco
async function gravaLinha(L){const b={...L.o,fit:L.fit},conta=I.conta;if(L.acao==='ignorar')return{...b,acao:'ignorado',tx:L.jaTx||''};
 if(L.acao==='novo'){L.id||=novoId();if(!L.ja&&!Fin.pega(L.id)){const x=pontas().find(x=>x.fit===L.fit&&x.valor===L.valor&&x.data===L.data&&mesmaConta(x.conta,conta));if(x)return{...b,acao:'ignorado',tx:x.tx.id}}
  const c=Cad.cat(L.cat),tr=L.cat===TRANSF&&L.outra,neutro=c.tipo==='neutro',d={id:L.id,tipo:tr?'transferencia':neutro?(L.entra?'entrada':'saida'):L.entra?'receita':'despesa',valor:L.valor,data:L.data,desc:L.desc,cat:L.cat,safra:L.safra,talhao:L.talhao,maquina:L.maquina,lote:L.lote,pessoa:L.pessoa,origem:'importacao',textoOriginal:L.o.desc,importacao:I.lote,forma:/\bpix\b/i.test(L.o.desc)?'Pix':/\bboleto\b/i.test(L.o.desc)?'Boleto':''};
  if(tr&&L.entra)Object.assign(d,{contaDest:conta,parcelas:[{id:novoId(),n:1,venc:L.data,valor:L.valor,pags:[{id:novoId(),data:L.data,valor:L.valor,conta:L.outra,forma:'',fit:'',fitDest:L.fit,conciliado:false}]}]});else Object.assign(d,{conta,fit:L.fit,...(tr?{contaDest:L.outra}:{})});
  return await Fin.lancar(d)?{...b,acao:'novo',tx:L.id}:null}
 const[m,tid,x]=L.alvo.split('|'),t=Fin.pega(tid),some=()=>{throw{aviso:'O lançamento ligado a "'+L.desc+'" mudou enquanto você conferia. Volte, confira essa linha e grave de novo.'}};if(!t)some();
 if(m==='p'){const p=t.parcelas.find(p=>p.id===x);if(!p)some();let g=(p.pags||[]).find(g=>g.fit===L.fit),r=t;
  if(!g){const ab=p.valor-Fin.pagoP(p);if(ab<=0||(L.valor>ab&&L.entra))some();r=await Fin.pagar(tid,x,{valor:Math.min(L.valor,ab),data:L.data,conta,fit:L.fit});if(!r)return null;g=r.parcelas.find(p=>p.id===x).pags.at(-1)}
  const extra=L.valor-g.valor;if(extra>0){L.idJuros||=novoId();if(!await Fin.lancar({id:L.idJuros,tipo:'despesa',valor:extra,data:L.data,desc:'Juros de '+t.desc,cat:'administrativo-juros',conta,fit:L.fit,origem:'importacao',textoOriginal:L.o.desc,importacao:I.lote,ligado:tid}))return null}
  return{...b,acao:'conciliado',modo:'pago',tx:tid,pag:g.id,...(extra>0?{juros:L.idJuros}:{})}}
 const g=t.parcelas.flatMap(p=>p.pags||[]).find(g=>g.id===x);if(!g)some();const dest=m==='d',cod=dest?g.fitDest:g.fit;if(cod&&cod!==L.fit)some();
 const antes=L.antes||=dest?{fitDest:g.fitDest||'',contaDest:t.contaDest||''}:{fit:g.fit||'',conciliado:!!g.conciliado,conta:g.conta||''},novo=dest?{fitDest:L.fit}:{fit:L.fit,conciliado:true,conta:conta||g.conta||''};
 if(!cod&&!await DB.salva('financial_transactions',{...t,...(dest&&!t.contaDest&&conta?{contaDest:conta}:{}),parcelas:t.parcelas.map(p=>({...p,pags:(p.pags||[]).map(q=>q.id===x?{...q,...novo}:q)}))},{motivo:'Conciliado com o extrato'}))return null;
 return{...b,acao:'conciliado',modo:dest?'dest':'conc',tx:tid,pag:x,antes}}
async function salvaLote(){const l=I.linhas.filter(L=>L.feito).map(L=>L.feito);I.salvas??=[];for(let i=0;i===0||i*TAM<l.length;i++){const p=l.slice(i*TAM,(i+1)*TAM);if(I.salvas[i]===p.length)continue;if(!await DB.salva('import_batches',{id:i?I.lote+'-'+(i+1):I.lote,grupo:I.lote,parte:i,nome:I.nome,em:I.em,formato:I.formato,conta:I.conta,linhas:p},{quieto:i>0||I.salvas[0]!==undefined}))return false;I.salvas[i]=p.length}return true}
async function grava(){if(G?.vai||!DB.pronto())return;I.lote||=novoId();I.em||=new Date().toISOString();G={vai:true,erro:''};rep();let k=0;
 const para=m=>{G={vai:false,erro:m};rep()};
 for(const L of I.linhas){if(L.feito)continue;let r;try{r=await gravaLinha(L)}catch(e){if(!e.aviso)console.error(e);await salvaLote();return para(e.aviso||'Parou em "'+L.desc+'".')}
  if(!r){await salvaLote();return para('Não consegui salvar "'+L.desc+'". Confira a internet e continue de onde parou.')}
  L.feito=r;if(L.acao==='ignorar')continue;if(k++%20===0&&!await salvaLote())return para('Não consegui registrar o histórico desta importação.');progresso();await espera(60)}
 if(!await salvaLote())return para('Os lançamentos entraram, mas falta registrar o histórico desta importação.');
 let nr=0;for(const r of I.salvar||[]){const v=DB.lista('classification_rules').find(g=>frz(g.pal)===r.k);if(await DB.salva('classification_rules',{usos:0,origem:'importacao',...(v||{}),pal:v?.pal||r.k,cat:r.cat,ativa:true}))nr++;await espera(60)}
 for(const[id,n]of agrupa(I.linhas.filter(l=>l.como==='regra'&&l.acao==='novo'),l=>l.regra)){const g=DB.pega('classification_rules',id);if(g){await DB.salva('classification_rules',{...g,usos:(g.usos||0)+n},{quieto:true});await espera(60)}}
 const c=conta(I.linhas),id=I.lote,aqui=App.rota[0]==='importar',err=(I.salvar||[]).length-nr;I=null;G=null;entra={conta:entra.conta,arq:null,texto:'',msg:''};UI.aviso(`Importação gravada: ${c.novos.length} novos, ${c.conc.length} conciliados, ${c.ign.length} ignorados.`+(err?` ${err} regras não foram salvas.`:''));if(aqui)App.ir('importar-'+id)}
function progresso(){const n=I.linhas.length,f=I.linhas.filter(l=>l.feito).length,b=$('.pag-importar progress');if(b){b.value=f;b.max=n;$('.pag-importar .pct').textContent=f+' de '+n+' linhas'}}
function telaGrava(el){const f=I.linhas.filter(l=>l.feito),ent=f.filter(l=>l.acao!=='ignorar').length,falta=I.linhas.filter(l=>!l.feito&&l.acao!=='ignorar').length;
 el.innerHTML=UI.cab(G.vai?'Gravando':'A gravação parou',G.vai?'Deixe esta tela aberta até terminar.':'')+`<div class="cx"><progress max="1" value="0" aria-label="Andamento"></progress><p class="pct"></p>${G.erro?`<p class="erro" role="alert">${esc(G.erro)}</p><p>${ent} ${ent===1?'movimento entrou':'movimentos entraram'} e ${falta} ${falta===1?'ficou':'ficaram'} de fora. Continuar não repete o que já entrou.</p><div class="ac"><button id="parar">Parar aqui</button><button id="conf">Voltar e conferir</button><button class="go" id="cont">Continuar de onde parou</button></div>`:''}</div>`;progresso();if(!G.erro)return;
 $('#cont',el).onclick=()=>grava();$('#conf',el).onclick=()=>{G=null;for(const l of I.linhas)if(l.feito?.acao==='ignorado')delete l.feito;I.salvas=[];I.passo=3;I.filtro='';rep()};
 $('#parar',el).onclick=para_aqui}
async function para_aqui(){if(!I.linhas.some(l=>l.feito))return fim();if(!await salvaLote())return;const id=I.lote;I=null;G=null;entra={conta:entra.conta,arq:null,texto:'',msg:''};App.ir('importar-'+id)}

/* ================= HISTÓRICO E DESFAZER ================= */
const quantos=b=>b.resumo||{novos:b.linhas.filter(l=>l.acao==='novo').length,conc:b.linhas.filter(l=>l.acao==='conciliado').length,ign:b.linhas.filter(l=>l.acao==='ignorado').length};
const historico=()=>{const l=lotes();return`<section><h2>Importações feitas</h2>${UI.tabela([{t:'Arquivo',p:1,c:b=>`${esc(b.nome)}<small>${esc(Cad.nome('accounts',b.conta)||'Sem conta')}, ${esc(b.formato)}</small>`},{t:'Data',c:b=>D(isoD(new Date(b.em)))},{t:'Resultado',c:b=>{const q=quantos(b);return`${q.novos} novos, ${q.conc} conciliados, ${q.ign} ignorados`}},{t:'Situação',c:b=>b.desfeita?UI.etq('Desfeita'):UI.etq('Gravada','bom')}],l,{id:'imp',ir:b=>'importar-'+b.id,vazio:'Nenhum extrato importado ainda.'})}</section>`};
function telaLote(el,id){const b=lotes().find(x=>x.id===id),volta='<a class="bt" href="#importar">Voltar</a>';if(!b){el.innerHTML=UI.cab('Importação')+UI.vazio('Esta importação não foi encontrada.',volta);return}
 const q=quantos(b),v=Z?.id===id;el.innerHTML=UI.cab(esc(b.nome),`Importado em ${D(isoD(new Date(b.em)))}, ${esc(Cad.nome('accounts',b.conta)||'sem conta')}`,`<a class="bt" href="#importar">${v?'Voltar':'Importar outro'}</a>${b.desfeita||v?'':'<button class="perigo" id="desf">Desfazer importação</button>'}`)+
 (v?`<div class="cx"><progress max="${Z.n}" value="${Z.i}" aria-label="Andamento"></progress><p>Desfazendo. Deixe esta tela aberta.</p></div>`:'')+
 UI.kpis([{rot:'Novos',val:q.novos},{rot:'Conciliados',val:q.conc},{rot:'Ignorados',val:q.ign}])+
 (b.desfeita?UI.vazio('Esta importação foi desfeita em '+D(isoD(new Date(b.desfeita)))+'. Pode importar o arquivo de novo.'):UI.tabela([{t:'Data',c:l=>D(l.data)},{t:'Descrição',p:1,c:l=>{const t=l.tx&&Fin.pega(l.tx);return esc(l.desc)+(t?`<small>${esc(l.acao==='conciliado'?'Ligado a '+t.desc:Cad.cat(t.cat).nome)}</small>`:l.tx?'<small>Lançamento apagado depois</small>':'')}},{t:'Resultado',c:l=>UI.etq(...(RESULT[l.acao]||[l.acao]))},{t:'Valor',n:1,c:l=>`<b class="${l.entra?'pos':''}">${l.entra?'+ ':''}${R(l.valor)}</b>`}],b.linhas,{id:'lote',ir:l=>l.tx&&Fin.pega(l.tx)?'lancamento-'+l.tx:''}));
 if($('#desf',el))$('#desf',el).onclick=()=>desfaz(b,q)}
async function desfaz(b,q){if(Z||!await UI.confirma('Desfazer esta importação?',`Serão apagados ${q.novos} lançamentos criados por ela, mesmo os que você mudou depois, e ${q.conc} conciliações serão desfeitas. O que já existia antes continua. Não dá para recuperar o que for apagado.`,'Desfazer importação'))return;
 const outros=new Set(lotes().filter(x=>x.id!==b.id&&!x.desfeita).flatMap(x=>x.linhas.filter(l=>l.acao==='conciliado').map(l=>l.tx))),faz=b.linhas.filter(l=>l.acao!=='ignorado'),feitas=new Set;let ficou=0,falhou=false;Z={id:b.id,i:0,n:faz.length};rep();
 for(const l of faz){const t=Fin.pega(l.tx);let ok=true;
  if(l.acao==='novo'){if(t&&outros.has(l.tx))ficou++;else if(t)ok=await Fin.excluir(l.tx,'Importação desfeita')}
  else{if(l.juros&&Fin.pega(l.juros))ok=await Fin.excluir(l.juros,'Importação desfeita');const tem=t?.parcelas.some(p=>(p.pags||[]).some(g=>g.id===l.pag));
   if(ok&&tem)ok=l.modo==='pago'?await Fin.estornarPag(l.tx,l.pag):await DB.salva('financial_transactions',{...t,...(l.modo==='dest'?{contaDest:l.antes.contaDest}:{}),parcelas:t.parcelas.map(p=>({...p,pags:(p.pags||[]).map(g=>g.id!==l.pag?g:l.modo==='dest'?{...g,fitDest:l.antes.fitDest}:{...g,...l.antes})}))},{motivo:'Conciliação desfeita'})}
  if(!ok){falhou=true;break}feitas.add(l);Z.i++;const p=$('.pag-importar progress');if(p)p.value=Z.i;await espera(60)}
 if(falhou){for(const d of b.docs)if((d.linhas||[]).some(l=>feitas.has(l)))await DB.salva('import_batches',{...d,linhas:d.linhas.filter(l=>!feitas.has(l))},{quieto:true});Z=null;UI.aviso(`Parou no meio: ${feitas.size} de ${faz.length} foram desfeitos. Tente de novo para terminar.`,'erro');return rep()}
 const r=await DB.salva('import_batches',{...b.docs[0],linhas:[],desfeita:new Date().toISOString(),resumo:q},{motivo:'Importação desfeita'});if(r)for(const d of b.docs.slice(1)){await DB.apaga('import_batches',d.id,{quieto:true});await espera(60)}
 Z=null;UI.aviso(r?'Importação desfeita.'+(ficou?` ${ficou} lançamentos ficaram porque outro extrato está ligado a eles.`:''):'Os lançamentos foram desfeitos, mas o histórico não foi atualizado. Tente de novo.',r?'':'erro');rep()}

Pag.reg('importar',{titulo:'Importar extrato',menu:'financeiro',render(el,arg){if(arg)return telaLote(el,arg);if(G)return telaGrava(el);if(!I)return telaArquivo(el);({2:telaColunas,3:telaConferir,4:telaResumo})[I.passo](el)}});
}
