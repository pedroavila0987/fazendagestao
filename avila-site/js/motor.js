// MOTOR: entende frases e extratos sem IA externa (regras e palavras-chave). Categoria vem de Cad.cats() e de classification_rules.
const low=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const raiz=w=>w.length<4||/\d/.test(w)?w:w.endsWith('oes')||w.endsWith('aes')?w.slice(0,-3)+'ao':/[aeo]is$/.test(w)&&w.length>5?w.slice(0,-2)+'l':w.endsWith('ns')?w.slice(0,-2)+'m':w.endsWith('res')||w.endsWith('zes')?w.slice(0,-2):w.endsWith('s')?w.slice(0,-1):w;
const VAZIAS=new Set('a o as os um uma de do da dos das no na nos nas em com para pra pro por e que eu foi ao r rs real reais saiu sai gastei gasto gastar paguei pago pagar pagamento comprei compra comprado compramos valor total custo lancar lanca lancei coloca colocar poe bota hoje ontem dia mil milhao milhoes safra pix ted doc enviado envio recebido recebi entrou vendi vendeu venda debito credito cartao boleto compe titulo cobranca liquidacao transferencia conta ltda me sa eireli kg litro l t tonelada saca sc unidade un ha hectare cabeca arroba'.split(' '));
const toks=s=>low(s).replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean).map(raiz);
const frase=s=>toks(s).filter(w=>!['a','o','as','os','um','uma','de','do','da','dos','das','no','na','em','com','para','pra','pro','por','e'].includes(w)).join(' ');
const slug=s=>low(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function dist(a,b,m){if(Math.abs(a.length-b.length)>m)return 9;let p=[...Array(b.length+1).keys()],a2=p; // letras trocadas de lugar contam como um erro
 for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],a2[j-2]+1)}a2=p;p=c}return p[b.length]}
const _fr=new Map;const frz=p=>{let f=_fr.get(p);if(f===undefined)_fr.set(p,f=frase(p));return f};
const dirCat=c=>c.tipo==='neutro'?0:c.tipo==='receita'?1:-1; // 0 serve para os dois lados
// Categoria cuja palavra-chave mais específica aparece no texto; aceita erro pequeno de digitação. Devolve {cat,outras:[cats empatadas]} ou null
function achaCat(txt,entra){const f=' '+frase(txt)+' ',w=f.trim().split(' '),cs=Cad.cats().filter(c=>!c.oculta&&(dirCat(c)===0||dirCat(c)===(entra?1:-1)));let bs=0,l=[];
 for(const c of cs)for(const q of[c.nome,...(c.pal||[])]){const p=frz(q);if(p&&f.includes(' '+p+' ')){if(p.length>bs){bs=p.length;l=[c]}else if(p.length===bs&&!l.includes(c))l.push(c)}}
 if(!l.length)for(const c of cs)for(const q of[c.nome,...(c.pal||[])]){const p=frz(q);if(p.includes(' ')||p.length<5)continue;for(const x of w){if(x.length<4||x[0]!==p[0])continue;const m=p.length>7?2:1,d=dist(x,p,m);if(d<=m&&p.length-d*3>bs){bs=p.length-d*3;l=[c]}}}
 return l.length?{cat:l[0],outras:l.slice(1)}:null}
const EXT={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,quinze:15,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100,duzentos:200,trezentos:300,quatrocentos:400,quinhentos:500};
const nume=s=>{s=String(s).replace(/[^\d,.\-]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return Number(s)||0};
function valorDe(t){ // t em minúsculas, sem acento, já sem safra, data, talhão e modelo de máquina
 t=t.replace(/\b(vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa) e (um|dois|duas|tres|quatro|cinco|seis|sete|oito|nove)\b/g,(m,a,b)=>EXT[a]+EXT[b]);
 t=t.replace(/\b([a-z]+)(?=\s+(?:mil\b|milh|reais))/g,(m,w)=>EXT[w]??m).replace(/(?<!\d\s?)\bmil\b/g,'1 mil').replace(/(\d+) mil e meio\b/,(m,n)=>+n*1000+500+' reais');
 t=t.replace(/(mil\s*e\s*)(cem|duzentos|trezentos|quatrocentos|quinhentos|cinquenta)\b/,(m,a,w)=>a+EXT[w]);
 let m=t.match(/(\d+(?:[.,]\d+)?)\s*milh\w+(?:\s*e\s*(\d+(?:[.,]\d+)?)\s*mil\b)?/);if(m)return{v:nume(m[1])*1e6+(m[2]?nume(m[2])*1e3:0),r:t.replace(m[0],' ')};
 m=t.match(/(\d[\d.,]*)\s*(?:mil\b|k\b)(?:\s*e\s*(\d{1,3})(?!\s*mil)\b)?/);if(m)return{v:nume(m[1])*1e3+(m[2]?+m[2]:0),r:t.replace(m[0],' ')};
 m=t.match(/r\$\s*(\d[\d.,]*)/)||t.match(/(\d[\d.,]*)\s*reais/);if(m)return{v:nume(m[1].replace(/[.,]$/,'')),r:t.replace(m[0],' ')};
 let b=null;for(const x of t.matchAll(/(?<![a-z\d])\d[\d.,]*(?![a-z])/g)){const n=x[0].replace(/[.,]$/,''),dep=t.slice(x.index+x[0].length);if(/^\s*(kg|kilos?|quilos?|l|lt|litros?|t|ton|toneladas?|sc|sacas?|sacos?|un|unidades?|ha|hectares?|alqueires?|cabecas?|arrobas?|@|galoes|galao|baldes?|horas?|%)(?![a-z])/.test(dep))continue;const v=nume(n);if(!b||v>b.v)b={v,r:t.slice(0,x.index)+' '+t.slice(x.index+n.length)}}
 return b||{v:0,r:t}}
const dataOk=(y,m,d)=>{const x=new Date(y,m-1,d);return x.getMonth()===m-1&&x.getDate()===d?x:null};
const nomeSafra=(a,b)=>'20'+String(a).slice(-2)+'/'+String(b).slice(-2);
const ENTRA=/\b(vendi|vendemos|venda|vendeu|recebi|recebemos|recebimento|recebido|entrou|entrada de)\b/;
const UNS={kg:'kg',kilo:'kg',kilos:'kg',quilo:'kg',quilos:'kg',l:'L',lt:'L',litro:'L',litros:'L',t:'t',ton:'t',tonelada:'t',toneladas:'t',sc:'saca',saca:'saca',sacas:'saca',saco:'saco',sacos:'saco',un:'un',unidade:'un',unidades:'un',cabeca:'cabeça',cabecas:'cabeça',arroba:'@',arrobas:'@','@':'@',galao:'galão',galoes:'galão',balde:'balde',baldes:'balde',ha:'ha',hectare:'ha',hectares:'ha',hora:'h',horas:'h'};
/* ---- talhões citados numa frase (texto em minúsculas, sem acento) ---- */
const nomeTal=f=>low(f.nome).replace(/^talh(ao)?\s+/,'').replace(/\s+/g,' ').trim();
const NAO_TAL=new Set('talhao talhoes a as os de da do das dos no na em com que mais menos safra hoje ontem teve tem foi gastou gastei gasto gastamos paguei apliquei adubei plantei colhi usei custo custos total soja por cada para pra sem esta esse este area fazenda sitio lavoura campo casa'.split(' '));
// -> {pedidos:[{txt, ids:[talhões que servem; vazio = não cadastrado; 2 ou mais = perguntar]}], limpo: frase sem os trechos lidos}. Nunca escolhe entre dois.
function achaTalhoes(t){
 const fs=DB.lista('fields').filter(f=>!f.arquivado&&f.nome).map(f=>({id:f.id,n:nomeTal(f),p:f.propriedade})).filter(f=>f.n),nomes=[...new Set(fs.map(f=>f.n))].sort((a,b)=>b.length-a.length);
 const props=DB.lista('properties').filter(p=>{const q=frz(p.nome||'');return q&&(' '+frase(t)+' ').includes(' '+q+' ')}).map(p=>p.id),pedidos=[],trechos=[];
 const poe=(txt,l)=>{const d=l.filter(f=>props.includes(f.p)),ids=(d.length?d:l).map(f=>f.id),k=ids.join()||txt;if(!pedidos.some(p=>(p.ids.join()||p.txt)===k))pedidos.push({txt,ids})};
 const comeca=(s,n)=>s.startsWith(n)&&!/^([a-z0-9]|[.,]\d)/.test(s.slice(n.length));
 const item=s=>{const n=nomes.find(n=>comeca(s,n));if(n)return{txt:n,l:fs.filter(f=>f.n===n),len:n.length,reg:true};
  const m=s.match(/^([a-z]?\d+[a-z]?|[a-z](?![a-z])|[a-z]{3,})(?![a-z0-9])/);if(!m||NAO_TAL.has(m[1]))return null;
  const l=/\d/.test(m[1])||m[1].length<3?[]:fs.filter(f=>(' '+f.n+' ').includes(' '+m[1]+' '));return{txt:m[1],l,len:m[1].length,reg:l.length>0}};
 for(const m of t.matchAll(/\btalh(ao|oes)\b\s*(?:(?:da|do|de)\s+|numero\s+|n[º°]\s*)?/g)){let i=item(t.slice(m.index+m[0].length));if(!i)continue;let fim=m.index+m[0].length+i.len;poe(i.txt,i.l);
  for(;;){const sep=t.slice(fim).match(/^\s*(?:,|e\b|\+)\s*(?:(?:no|na|do|da|o|a)\s+)?(?:talhao\s+)?/);if(!sep)break;const p=fim+sep[0].length;i=item(t.slice(p));if(!i)break;
   if(/^(\s*(reais|mil\b|milh|kg|l\b|lt|litros?|t\b|ton|sacas?|sc\b|ha\b|hectares?|de\b|%|x\b)|[.,]\d)/.test(t.slice(p+i.len))||!(i.reg||m[1]==='oes'&&/^\d{1,3}[a-z]?$/.test(i.txt)))break;poe(i.txt,i.l);fim=p+i.len}
  trechos.push([m.index,fim])}
 // sem a palavra "talhão": só nome cadastrado que não é número, depois de "na", "no", "da"...
 if(!trechos.length)for(const m of t.matchAll(/\b(?:na|no|da|do|nas|nos|das|dos|pra|para|pro)\s+(?=([a-z]))/g)){const p=m.index+m[0].length,s=t.slice(p),n=nomes.find(n=>n.length>2&&!/^\d/.test(n)&&!NAO_TAL.has(n)&&comeca(s,n));let len=n?.length,l=n&&fs.filter(f=>f.n===n),txt=n;
  if(!n){const w=s.match(/^[a-z]{4,}(?![a-z0-9])/)?.[0];if(!w||NAO_TAL.has(w))continue;l=fs.filter(f=>f.n.includes(' ')&&f.n.split(' ')[0]===w);if(!l.length)continue;txt=w;len=w.length}
  poe(txt,l);trechos.push([m.index,p+len])}
 let limpo=t;for(const[a,b]of trechos.sort((x,y)=>y[0]-x[0]))limpo=limpo.slice(0,a)+' '+limpo.slice(b);
 return{pedidos,limpo}}

// Lê UMA frase. Devolve {valor(centavos), tipo, acao:'comprou'|'pagou'|'recebeu'|'vendeu'|'deve'|'consumiu'|'', cat, outras, como:'regra'|'palavra'|'', data, dataDita, safra, safraDita, talhao, talhaoTxt, maquina, maqTxt, lote, qtd, un, pago, vencimento, nParcelas, desc, texto, faltam:[...]}
// Nunca inventa vínculo: talhao/maquina/lote só vêm preenchidos se existir cadastro com aquele nome; o que foi citado e não existe volta em talhaoTxt/maqTxt.
function leFrase(txt){
 let t=low(txt).replace(/\s+/g,' ').trim(),data='',safraTxt='',vencimento='',nParcelas=0;const hj=new Date();
 const acao=/\b(devo|devemos|fiquei devendo|vou pagar|a prazo|fiado|comprei e nao paguei|boleto vence)\b/.test(t)?'deve':/\b(consumi|usei|usamos|gastamos do estoque|apliquei|aplicamos|baixa de|dei baixa)\b/.test(t)?'consumiu':/\b(vendi|vendemos|vendeu)\b/.test(t)?'vendeu':/\b(recebi|recebemos|recebido|entrou)\b/.test(t)?'recebeu':/\b(paguei|pagamos|pago|saiu|gastei|quitei)\b/.test(t)?'pagou':/\b(comprei|compramos|compra)\b/.test(t)?'comprou':'';
 t=t.replace(/safra\s*(?:de\s*)?(20)?(\d\d)\s*[\/\- e]+\s*(20)?(\d\d)\b/,(m,_,a,__,b)=>{safraTxt='20'+a+'/20'+b;return ' '}).replace(/\b20(\d\d)\s*[\/\- ]\s*(?:20)?(\d\d)\b(?![\/\-])/,(m,a,b)=>{if(+b!==(+a+1)%100)return m;safraTxt='20'+a+'/20'+b;return ' '});
 t=t.replace(/\b(?:em|de)?\s*(\d{1,2})\s*(?:x|vezes|parcelas)\b/,(m,n)=>{nParcelas=+n;return ' '});
 t=t.replace(/\b(?:vence|vencimento|vencendo|pra pagar|para pagar)\s*(?:em|dia|no dia)?\s*(\d{1,2})(?:\/(\d{1,2})(?:\/(\d{2,4}))?)?/,(m,d,me,y)=>{let x=dataOk(y?(y.length<4?2000+ +y:+y):hj.getFullYear(),me?+me:hj.getMonth()+1,+d);if(!x)return m;if(!y&&x<new Date(hj.getFullYear(),hj.getMonth(),hj.getDate()))x=me?new Date(x.getFullYear()+1,x.getMonth(),x.getDate()):new Date(x.getFullYear(),x.getMonth()+1,x.getDate());vencimento=isoD(x);return ' '});
 t=t.replace(/\b(anteontem|ontem)\b/,m=>{data=maisDias(hoje(),m==='ontem'?-1:-2);return ' '}).replace(/\bhoje\b/,()=>{data=hoje();return ' '})
  .replace(/(?<![\d.,])(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\d\/])/,(m,d,me,y)=>{let x=dataOk(y?(y.length<4?2000+ +y:+y):hj.getFullYear(),+me,+d);if(!x)return m;if(!y&&x>hj)x=dataOk(hj.getFullYear()-1,+me,+d)||x;data=isoD(x);return ' '})
  .replace(/\bdia\s+(\d{1,2})\b(?!\s*mil)/,(m,d)=>{let x=dataOk(hj.getFullYear(),hj.getMonth()+1,+d);if(!x)return m;if(x>hj)x=dataOk(hj.getFullYear(),hj.getMonth(),+d)||x;data=isoD(x);return ' '});
 const at=achaTalhoes(t);t=at.limpo;
 // vínculos por nome cadastrado (nome inteiro presente na frase)
 const casa=(col,campos)=>DB.lista(col).filter(o=>campos(o).filter(Boolean).some(n=>{const q=frz(n);return q&&(' '+frase(low(txt))+' ').includes(' '+q+' ')}));
 const ms=casa('machines',m=>[m.nome,m.modelo&&m.marca+' '+m.modelo]),ls=casa('livestock_lots',l=>[l.nome]);let maqTxt='';
 t=t.replace(/\b(trator|colheitadeira|colhedora|pulverizador|caminhao|caminhonete|camionete|plantadeira|semeadora|carreta|moto)(\s+(?:john deere|jd|massey|valtra|new holland|nh|case|mf|ford|fiat|s10|hilux|ranger|stara|jacto|scania|volvo|mercedes|agrale|jan|tatu))?(\s+\d{2,4}[a-z]?\b(?![.,]\d|\s*(?:mil|reais|milh)))?/,(m,a,b,c)=>{const resto=t.replace(m,' ');const mod=c&&valorDe(resto).v>0?c:'';maqTxt=(a+(b||'')+mod).trim();return a+(b||'')+(mod?' ':c||'')});
 const um=at.pedidos.length===1?at.pedidos[0]:null,tal=um?.ids.length===1?um.ids[0]:'',talhaoTxt=um&&!um.ids.length?um.txt.toUpperCase():'';
 const {v,r}=valorDe(t);let qtd=0,un='';const mq=r.match(/(\d[\d.,]*)\s*(kg|kilos?|quilos?|lt|litros?|l|ton|toneladas?|t|sc|sacas?|sacos?|un|unidades?|cabecas?|arrobas?|@|galoes|galao|baldes?)(?![a-z])/);if(mq){qtd=nume(mq[1]);un=UNS[mq[2]]||mq[2]}
 const entra=acao==='vendeu'||acao==='recebeu'||(!acao&&ENTRA.test(t));let cat='',outras=[],como='';const f=' '+frase(r)+' ';
 for(const g of DB.lista('classification_rules').filter(g=>g.ativa!==false&&g.pal).sort((a,b)=>b.pal.length-a.pal.length))if(f.includes(' '+frz(g.pal)+' ')){const c=Cad.cat(g.cat);if(c.tipo&&(dirCat(c)===0||dirCat(c)===(entra?1:-1))){cat=c.id;como='regra';break}}
 if(!cat){const a=achaCat(r,entra);if(a){cat=a.cat.id;outras=a.outras.map(c=>c.id);como='palavra'}}
 if(maqTxt&&/\b(comprei|compramos|aquisicao)\b/.test(t)&&!entra&&(!cat||/financiamento/.test(cat))){cat=/caminh|camionete|moto/.test(maqTxt)?'patrimonio-compra-de-veiculos':/plantadeira|semeadora|carreta/.test(maqTxt)?'patrimonio-compra-de-implementos':'patrimonio-compra-de-maquinas'}
 if(cat==='banco-emprestimo-recebido'&&acao==='pagou')cat='banco-pagamento-de-financiamento';
 const c=Cad.cat(cat),saf=safraTxt?Cad.safras().find(s=>s.nome===safraTxt):null,auto=DB.conf().autoSafra||{};
 const sug=!safraTxt&&c.id&&c.tipo!=='neutro'&&auto[c.dep]&&!ls.length?Cad.safraAtiva()?.id||'':'';
 const chave=toks(r.replace(/\d+/g,' ')).filter(w=>!VAZIAS.has(w)&&w.length>1).slice(0,3).join(' '),faltam=[];if(!v)faltam.push('valor');if(!cat)faltam.push('categoria');if(outras.length)faltam.push('duvida');
 const tipo=c.tipo==='neutro'?(c.id==='banco-transferencia-entre-contas'?'transferencia':entra||c.id==='banco-emprestimo-recebido'||/recebido|resgate|estorno|liberacao/.test(t)?'entrada':'saida'):entra?'receita':'despesa';
 return{valor:Math.round(v*100),tipo,acao,cat,outras,como,dep:c.dep||'',data:data||hoje(),dataDita:!!data,safra:saf?.id||(safraTxt?'':sug),safraSugerida:!!sug,safraDita:safraTxt,cultura:/\bsoja\b/.test(low(txt))?'Soja':'',talhao:tal,talhaoTxt,talhoes:at.pedidos,maquina:ms.length===1?ms[0].id:'',maqTxt:ms.length===1?'':maqTxt,lote:ls.length===1?ls[0].id:'',qtd,un,pago:acao!=='deve'&&!vencimento&&nParcelas<2,vencimento,nParcelas,chave,desc:String(txt).trim(),texto:String(txt).trim(),faltam}}
// Frase de campo (sem dinheiro): anotação, operação ou plantio. null = não é; segue como lançamento ou pergunta.
// -> {kind:'nota'|'op'|'plantio', tipo, pedidos, data, dataDita, safra, safraDita, produtos, area, sacas, cultura, comentario, texto}
function leCampo(txt){const o=String(txt||'').trim(),n=low(o).replace(/\s+/g,' ');
 if(!o||/\?\s*$/.test(o)||/^(quanto|quanta|qual|quais|mostr|list|compar|quando|onde|como|o que|ver )/.test(n))return null;
 const nota=/^(?:por favor,? )?(?:anote|anota|anotar|anotacao|observacao|observe|(?:registre|registrar) (?:uma )?(?:observacao|anotacao))\b/.test(n),dp=nota?o.indexOf(':'):-1,cab=dp>0?o.slice(0,dp):o;
 const semNum=low(cab).replace(/\b2[,.]4[- ]?d\b|\b\d+-\d+-\d+\b|\d[\d.,]*\s*(?:mil\s+)?(?:plantas|sementes|cm|graus|mm|dias)\b|\d[\d.,]*\s*%/g,' ');
 if(/r\$|\breais\b|\b(paguei|pagamos|pago|pagar|gastei|gastamos|gasto|despesa|comprei|compramos|compra|recebi|vendi|vendemos|venda|custou|devo)\b/.test(semNum))return null;
 const r=leFrase(semNum);if(r.valor>0)return null;
 const pedidos=r.talhoes.length?r.talhoes:achaTalhoes(n).pedidos;
 const verbo=/\b(apliquei|aplicamos|adubei|adubamos|pulverizei|pulverizamos|plantei|plantamos|semeei|semeamos|dessequei|dessecamos|gradeei|gradeamos|preparei|preparamos|colhi|colhemos|foi (?:plantad|semead|adubad|pulverizad|aplicad|dessecad|colhid|preparad)\w*)\b/.test(n);
 const pede=/^(?:por favor,? )?(?:registre|registrar|registra|lance|lanca|marque|anote|anota|anotar)\b/.test(n)&&/\b(aplicacao|pulverizacao|adubacao|plantio|dessecacao|preparo|gradagem|colheita|calagem|calcario|inoculacao|manejo|operacao|atividade)\b/.test(n);
 const op=dp<0&&(pede||verbo&&pedidos.length);if(!op&&!(nota&&pedidos.length))return null;
 const base={pedidos,data:r.dataDita?r.data:leFrase(o).data,dataDita:r.dataDita||leFrase(o).dataDita,safra:r.safraDita?r.safra:'',safraDita:r.safraDita,produtos:[],area:0,sacas:0,cultura:'',comentario:'',texto:o};
 if(!op)return{...base,kind:'nota',comentario:(dp>0?o.slice(dp+1).trim():'')||o};
 const tipo=[['calcario',/calcar|calag/],['adubacao',/adub/],['dessecacao',/dessec/],['inoculante',/inocul/],['plantio',/plant|seme/],['colheita',/colh/],['preparo',/prepar|grad|arad|subsol/],['pulverizacao',/pulveriz|aplic/],['manejo',/manejo/]].find(x=>x[1].test(n))?.[0]||'outra';
 const num=m=>m?nume(m[1]):0,area=num(n.match(/(\d+(?:[.,]\d+)?)\s*(?:ha|hectares?)\b/));
 if(tipo==='plantio'){const c=[...DB.lista('crops').map(x=>x.nome),'Soja'].find(c=>c&&n.includes(low(c))),m=c?null:n.match(/\b(?:com|plantei|plantamos|semeei|semeamos) ([a-z]{3,})\b/),w=m&&!NAO_TAL.has(m[1])?m[1]:'';
  return{...base,kind:'plantio',tipo,area,cultura:c||(w?w[0].toUpperCase()+w.slice(1):'')}}
 if(tipo==='colheita')return{...base,kind:'op',tipo,area,sacas:num(n.match(/(\d[\d.]*(?:,\d+)?)\s*sacas?\b/))};
 const FIM='(?=\\s+(?:no|na|nos|nas|em|hoje|ontem|anteontem|dia|para|pra)\\b|[,;:](?!\\d)|\\.(?!\\d)|$)';
 let m=o.match(new RegExp('(\\d+(?:[.,]\\d+)?)\\s*(kg|quilos?|ml|g|litros?|lt|l|toneladas?|t|sacas?|sacos?)(?![\\p{L}])(\\s*(?:\\/\\s*ha|por\\s+ha|por\\s+hectare))?\\s+(?:de\\s+)?(.+?)'+FIM,'iu')),p=null;
 if(m){const u=low(m[2]),un=/^(kg|quilo)/.test(u)?'kg':u==='ml'?'ml':u==='g'?'g':/^(l|lt|litro)/.test(u)?'L':/^t/.test(u)?'t':'saca';p={nome:m[4].trim(),un,[m[3]?'dose':'qtd']:nume(m[1])}}
 else if(m=o.match(new RegExp('\\bcom\\s+([\\p{L}\\d][^,;]*?)'+FIM,'iu')))p={nome:m[1].trim()};
 if(p){const it=DB.lista('inventory_items').find(i=>frz(i.nome)&&(' '+frase(p.nome)+' ').includes(' '+frz(i.nome)+' '));base.produtos=[{...p,item:it?.id||''}]}
 return{...base,kind:'op',tipo,area}}
// Uma mensagem pode trazer vários gastos: "filtro 450, diesel 2.300 e graxa 80". -> [resultado de leFrase]
function leTudo(txt){for(const re of [/\n|;|,(?!\d)|\s+e\s+/i,/\n|;|,(?!\d)/i]){const p=txt.split(re).map(s=>s.trim()).filter(Boolean);if(p.length>1){const l=p.map(leFrase);if(l.every(x=>x.valor>0&&x.chave)){const s=l.find(x=>x.safraDita);if(s)l.forEach(x=>{if(x.safra){x.safra=s.safra;x.safraDita=s.safraDita}});return l}}}return[leFrase(txt)]}
// Extrato OFX, CSV ou texto colado. -> [{data,desc,valor(centavos),entra,fit}]
function leExtrato(txt){const out=[];
 if(/<STMTTRN>/i.test(txt)){for(const b of txt.split(/<STMTTRN>/i).slice(1)){const g=k=>(b.match(new RegExp('<'+k+'>([^<\\r\\n]*)','i'))||[])[1]?.trim()||'',d=g('DTPOSTED'),v=Number(g('TRNAMT').replace(',','.'));if(v)out.push({data:d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8),desc:[...new Set([g('NAME'),g('MEMO')])].filter(Boolean).join(' ')||'Sem descrição',valor:Math.round(Math.abs(v)*100),entra:v>0,fit:g('FITID')})}return out}
 let ult='';for(const L of txt.split(/\r?\n/)){let l=L.trim();if(!l)continue;let m=l.match(/(\d{4})-(\d\d)-(\d\d)/),data='';if(m)data=m[0];else if(m=l.match(/(?<!\d)(\d{2})\/(\d{2})(?:\/(\d{4}|\d{2}))?(?![\d\/])/)){const h=new Date();let x=dataOk(m[3]?(m[3].length<3?2000+ +m[3]:+m[3]):h.getFullYear(),+m[2],+m[1]);if(x&&!m[3]&&x>h)x=dataOk(h.getFullYear()-1,+m[2],+m[1]);if(x)data=isoD(x);else m=null}
  if(m)l=l.replace(m[0],' ');if(data)ult=data;if(/\bsaldo\b/i.test(l)&&!/pix|pag/i.test(l))continue;
  const vs=[...l.matchAll(/([-+−]?)\s*(?:R\$)?\s*([-−]?)(?<!\d)(?<!\d[.,])(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2}|\d+\.\d{2})(?!\d)\s*([-−+]|[DC](?![a-z]))?/gi)];if(!vs.length)continue;const x=vs[0],v=nume(x[3]);if(!v)continue;
  const desc=l.replace(/([-+−]?)\s*(?:R\$)?\s*[-−]?(?:\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2}|\d+\.\d{2})(?!\d)\s*(?:[-−+]|[DC](?![a-z]))?/gi,' ').replace(/[;"|\t]+/g,' ').replace(/\s+/g,' ').replace(/^[\s,\-]+|[\s,\-]+$/g,'')||'Sem descrição';
  const sai=/[-−]/.test(x[1]+x[2])||/[-−D]/i.test(x[4]||''),ent=/[+C]/i.test(x[4]||'')||x[1]==='+'||(!sai&&/recebid|dep[oó]sito|cr[eé]dito em conta|resgate/i.test(desc));out.push({data:data||ult||isoD(new Date()),desc,valor:Math.round(v*100),entra:!sai&&ent})}
 // Extrato em que as saídas têm sinal de menos: linha sem sinal é entrada.
 if(/(^|[\s;,"$])[-−]\s*(R\$)?\s*\d+[\d.]*[.,]\d{2}/m.test(txt)&&!/\d[.,]\d{2}\s*[DC]\b/.test(txt)){let k=0;for(const L of txt.split(/\r?\n/)){const r=leLinha1(L);if(r!==null&&out[k]){out[k].entra=!r;k++}}}
 return out}
function leLinha1(L){if(!L.trim()||(/\bsaldo\b/i.test(L)&&!/pix|pag/i.test(L)))return null;const l=L.replace(/\d{4}-\d\d-\d\d|(?<!\d)\d{2}\/\d{2}(\/\d{2,4})?/,' '),m=l.match(/([-−]?)\s*(?:R\$)?\s*([-−]?)(?<!\d)(?<!\d[.,])(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2}|\d+\.\d{2})(?!\d)\s*([-−])?/);return m&&nume(m[3])?!!(m[1]||m[2]||m[4]):null}
