// DADOS: fontes prontas do banco, agrupamento, estatística, fórmulas e gráficos. Só lê; quem grava é a página Gráficos e tabelas.
const Dados={
 GRAO:{dia:'Dia',mes:'Mês',tri:'Trimestre',ano:'Ano'},
 AGG:{soma:'Soma',media:'Média',mediana:'Mediana',min:'Menor valor',max:'Maior valor',conta:'Quantidade de registros'},
 // Campo: [id, nome, tipo, linha=>valor]. tipos: txt, data, num, din (centavos), kg, ha...
 FONTES:{
  dinheiro:{n:'Gastos e vendas',data:'data',c:[['data','Data','data',p=>p.data],['tipo','Tipo','txt',p=>p.tipo==='receita'?'Receita':'Despesa'],['categoria','Categoria','txt',p=>Cad.cat(p.cat).nome],['grupo','Grupo','txt',p=>Cad.cat(p.cat).grupo||'Sem grupo'],['dep','Área','txt',p=>DEPS[p.dep]?.n||'Sem área'],['safra','Safra','txt',p=>Cad.safra(p.safra)?.nome||'Sem safra'],['fazenda','Fazenda','txt',p=>Cad.nome('properties',p.propriedade)||'Sem fazenda'],['talhao','Talhão','txt',p=>Cad.nome('fields',p.talhao)||'Sem talhão'],['maquina','Máquina','txt',p=>Cad.nome('machines',p.maquina)||'Sem máquina'],['lote','Lote de gado','txt',p=>Cad.nome('livestock_lots',p.lote)||'Sem lote'],['pessoa','Para quem ou de quem','txt',p=>p.tx.pessoa||'Não informado'],['valor','Valor','din',p=>p.valor]],
   l:f=>Fin.filtra({de:f.de,ate:f.ate,safra:f.safra,propriedade:f.propriedade,dep:f.dep}).filter(p=>p.tipo==='receita'||p.tipo==='despesa')},
  caixa:{n:'Dinheiro que entrou e saiu',data:'data',c:[['data','Data','data',m=>m.data],['tipo','Movimento','txt',m=>m.valor<0?'Saída':'Entrada'],['conta','Conta','txt',m=>Cad.nome('accounts',m.conta)||'Sem conta'],['forma','Forma de pagamento','txt',m=>m.pag.forma||'Não informada'],['valor','Valor','din',m=>Math.abs(m.valor)],['liquido','Entrada menos saída','din',m=>m.valor]],l:f=>Fin.caixa().filter(m=>m.tx.tipo!=='transferencia'&&(!f.propriedade||Faz.de(m.tx)===f.propriedade))},
  contas:{n:'Contas a pagar e receber',data:'venc',c:[['venc','Vencimento','data',o=>o.venc],['tipo','Tipo','txt',o=>o.tipo==='pagar'?'A pagar':'A receber'],['status','Situação','txt',o=>Fin.STATUS[o.status]],['categoria','Categoria','txt',o=>Cad.cat(o.tx.cat).nome],['pessoa','Pessoa','txt',o=>o.tx.pessoa||'Não informado'],['aberto','Valor em aberto','din',o=>o.aberto],['valor','Valor da parcela','din',o=>o.valor]],l:f=>Fin.obrigacoes().filter(o=>!f.propriedade||Faz.de(o.tx)===f.propriedade)},
  rebanho:{n:'Rebanho por lote',c:[['lote','Lote','txt',l=>l.nome],['categoria','Categoria','txt',l=>l.categoria||'Sem categoria'],['fazenda','Fazenda','txt',l=>Cad.nome('properties',Faz.de(l))||'Sem fazenda'],['pasto','Pasto','txt',l=>Reb.pasto(l.id)?.nome||'Sem pasto'],['cabecas','Cabeças','num',l=>Reb.cabecas(l.id)],['peso','Último peso médio (kg)','num',l=>Reb.pesoAtual(l.id)||null],['gmd','Ganho diário (kg)','num',l=>Reb.gmd(l.id)?.kgDia??null]],l:f=>DB.lista('livestock_lots').filter(l=>l.situacao!=='encerrado'&&Faz.do(l,f.propriedade))},
  pesagens:{n:'Pesagens do gado',data:'data',c:[['data','Data','data',e=>e.data],['lote','Lote','txt',e=>Cad.nome('livestock_lots',e.lote)||'Sem lote'],['peso','Peso médio (kg)','num',e=>e.pesoMedio||null]],l:f=>DB.lista('livestock_events').filter(e=>e.tipo==='pesagem'&&Faz.do(e,f.propriedade))},
  eventos:{n:'Manejo e movimentos do gado',data:'data',c:[['data','Data','data',e=>e.data],['tipo','Tipo','txt',e=>e.tipo],['lote','Lote','txt',e=>Cad.nome('livestock_lots',e.lote)||'Sem lote'],['produto','Produto','txt',e=>e.produto||'Sem produto'],['cabecas','Cabeças','num',e=>e.cabecas||0]],l:f=>DB.lista('livestock_events').filter(e=>e.tipo!=='pesagem'&&Faz.do(e,f.propriedade))},
  colheita:{n:'Colheita',data:'data',c:[['data','Data','data',o=>o.data],['talhao','Talhão','txt',o=>Cad.nome('fields',o.talhao)||'Sem talhão'],['safra','Safra','txt',o=>Cad.safra(o.safra)?.nome||'Sem safra'],['destino','Destino','txt',o=>o.destino||'Não informado'],['sacas','Sacas de 60 kg','num',o=>o.sacas||0],['umidade','Umidade (%)','num',o=>o.umidade||null]],l:f=>DB.lista('field_operations').filter(o=>o.tipo==='colheita'&&o.situacao!=='planejada'&&(!f.safra||o.safra===f.safra)&&Faz.do(o,f.propriedade))},
  operacoes:{n:'Operações de campo',data:'data',c:[['data','Data','data',o=>o.data],['tipo','Operação','txt',o=>Tal.OPN?.[o.tipo]||o.tipo],['talhao','Talhão','txt',o=>Cad.nome('fields',o.talhao)||'Sem talhão'],['safra','Safra','txt',o=>Cad.safra(o.safra)?.nome||'Sem safra'],['maquina','Máquina','txt',o=>Cad.nome('machines',o.maquina)||'Sem máquina'],['area','Área trabalhada (ha)','num',o=>o.area||0]],l:f=>DB.lista('field_operations').filter(o=>o.situacao!=='planejada'&&(!f.safra||o.safra===f.safra)&&Faz.do(o,f.propriedade))},
  talhoes:{n:'Talhões na safra',c:[['talhao','Talhão','txt',x=>x.f.nome],['cultura','Cultura','txt',x=>x.d.cultura||'Não informada'],['area','Área (ha)','num',x=>x.area||null],['custo','Custo','din',x=>x.c.total],['custoHa','Custo por hectare','din',x=>x.ha],['sacas','Sacas','num',x=>x.sc],['prod','Sacas por hectare','num',x=>x.prod]],l:f=>Tal.ativos().filter(t=>Faz.do(t,f.propriedade)).map(t=>Tal.nums(t,f.safra||Cad.safraAtiva().id))},
  chuvas:{n:'Chuvas',data:'data',c:[['data','Data','data',c=>c.data],['mm','Milímetros','num',c=>c.mm||0]],l:()=>DB.lista('rain_records')},
  estoque:{n:'Estoque atual',c:[['item','Item','txt',i=>i.nome],['grupo','Grupo','txt',i=>Cad.cat(i.cat).grupo||'Outros'],['saldo','Saldo','num',i=>Est.posicao(i.id).saldo],['valor','Valor parado','din',i=>Est.posicao(i.id).valor]],l:f=>DB.lista('inventory_items').filter(i=>!i.arquivado&&Faz.do(i,f.propriedade))},
  abastecimentos:{n:'Abastecimentos',data:'data',c:[['data','Data','data',m=>m.data],['maquina','Máquina','txt',m=>Cad.nome('machines',m.maquina)||'Sem máquina'],['litros','Litros','num',m=>m.litros||0]],l:f=>DB.lista('maintenance_records').filter(m=>m.tipo==='abastecimento'&&Faz.do(m,f.propriedade))}
 },
 // fonte por id; 't:<id>' = tabela criada pela pessoa
 fonte(id){if(!String(id).startsWith('t:'))return this.FONTES[id]||null;const t=DB.pega('studio_tables',id.slice(2));if(!t)return null;const T={numero:'num',dinheiro:'din',data:'data',formula:'num',formulaR:'din'};
  return{n:t.nome,tabela:t,data:t.cols.find(c=>c.tipo==='data')?.id,c:t.cols.map(c=>[c.id,c.nome,T[c.tipo==='formula'&&c.fmt==='dinheiro'?'formulaR':c.tipo]||'txt',l=>{const v=l[c.id];return c.tipo==='check'?(v?'Sim':'Não'):T[c.tipo]?v??null:v||'Vazio'}]),l:()=>Tabela.calcula(t)}},
 fontes(){return[...Object.entries(this.FONTES).map(([k,f])=>[k,f.n]),...DB.lista('studio_tables').map(t=>['t:'+t.id,'Minha tabela: '+t.nome])]},
 campo(F,id){return F.c.find(c=>c[0]===id)},dims:F=>F.c.filter(c=>c[2]==='txt'||c[2]==='data'),meds:F=>F.c.filter(c=>c[2]==='num'||c[2]==='din'),
 periodo(c){const F=App.filtro,o={per:c.per||'tudo',de:c.de||'',ate:c.ate||''};if(o.per==='topo')return App.f();const g={...F};Object.assign(F,o);const r=App.f();Object.assign(F,g);return r},
 // Linhas da fonte já filtradas. conf.f={per,de,ate,safra,propriedade('topo'|''|id),dep,so:[campo,valor]}
 linhas(conf){const F=this.fonte(conf.fonte);if(!F)return[];const f=conf.f||{},p=this.periodo(f),q={de:p.de,ate:p.ate,safra:f.safra==='ativa'?Cad.safraAtiva().id:f.safra||'',dep:f.dep||'',propriedade:f.propriedade==='topo'?Faz.atual():f.propriedade||''};let l=F.l(q);
  if(F.data&&(q.de||q.ate)){const g=this.campo(F,F.data)[3];l=l.filter(x=>{const d=g(x)||'';return d&&(!q.de||d>=q.de)&&(!q.ate||d<=q.ate)})}
  for(const[c,v]of f.so||[]){const k=this.campo(F,c);if(k&&v)l=l.filter(x=>String(k[3](x))===v)}return l},
 grao(d,g){if(!d)return'Sem data';return g==='dia'?d.slice(0,10):g==='ano'?d.slice(0,4):g==='tri'?d.slice(0,4)+'-T'+Math.ceil(+d.slice(5,7)/3):d.slice(0,7)},
 graoNome(k,g){return k==='Sem data'?k:g==='dia'?D(k):g==='ano'?k:g==='tri'?k.slice(5)+'/'+k.slice(2,4):mesNome(k)},
 junta(vs,a){if(a==='conta')return vs.length;const n=vs.filter(v=>v!==null&&v!==undefined&&!isNaN(v));if(!n.length)return null;return a==='media'?soma(n)/n.length:a==='mediana'?Estat.quantil(n,.5):a==='min'?Math.min(...n):a==='max'?Math.max(...n):soma(n)},
 fmt(F,conf){const m=this.campo(F,conf.med);return conf.agg==='conta'?v=>N(v,0):m?.[2]==='din'?v=>R(Math.round(v)):v=>N(v,2)},
 // -> {rot:[nomes],chaves,series:[{n,v:[]}],fmt,n(registros)} ou {erro}
 agrega(conf){const F=this.fonte(conf.fonte);if(!F)return{erro:'A fonte de dados deste gráfico não existe mais.'};const dim=this.campo(F,conf.dim),med=this.campo(F,conf.med),ser=conf.serie&&conf.serie!==conf.dim?this.campo(F,conf.serie):null,ag=conf.agg||'soma';if(!dim||(!med&&ag!=='conta'))return{erro:'Escolha o que mostrar.'};
  const l=this.linhas(conf),g=conf.grao||'mes',dt=dim[2]==='data',m=new Map,ss=new Map;for(const x of l){const v=ag==='conta'?1:med[3](x);let k=dt?this.grao(dim[3](x),g):String(dim[3](x)),s=ser?(ser[2]==='data'?this.grao(ser[3](x),'ano'):String(ser[3](x))):'';if(!m.has(k))m.set(k,new Map);const q=m.get(k);if(!q.has(s))q.set(s,[]);q.get(s).push(v);ss.set(s,(ss.get(s)||0)+Math.abs(+v||0))}
  let ks=[...m.keys()];const tot=k=>this.junta([...m.get(k).values()].flat(),ag)??-Infinity;
  if(dt){ks.sort();if(g==='mes'&&ks.length>1&&ks[0]!=='Sem data'){const c=[];let a=ks[0],z=ks.filter(k=>k!=='Sem data').at(-1);for(let i=0;a<=z&&i<240;i++){c.push(a);a=maisMeses(a+'-01',1).slice(0,7)}ks=[...c,...(ks.includes('Sem data')?['Sem data']:[])]}}
  else ks.sort((a,b)=>conf.ordem==='nome'?a.localeCompare(b,'pt-BR',{numeric:true}):conf.ordem==='menor'?tot(a)-tot(b):tot(b)-tot(a));
  let resto=null;const top=+conf.top||0;if(top&&!dt&&ks.length>top){if(ag==='soma'||ag==='conta')resto=ks.slice(top);ks=ks.slice(0,top)}
  let sn=[...ss].sort((a,b)=>b[1]-a[1]).map(x=>x[0]),so=[];if(sn.length>6){so=sn.slice(5);sn=sn.slice(0,5)}
  const val=(kl,sl)=>this.junta(kl.flatMap(k=>sl.flatMap(s=>m.get(k)?.get(s)||[])),ag);
  const series=[...sn.map(s=>[s,[s]]),...(so.length?[['Outros',so]]:[])].map(([n,sl])=>({n:n||(ag==='conta'?'Registros':med[1]),v:[...ks.map(k=>val([k],sl)),...(resto?[val(resto,sl)]:[])]}));
  if(conf.acum&&dt)for(const s of series){let a=0;s.v=s.v.map(v=>a+=v||0)}
  return{rot:[...ks.map(k=>dt?this.graoNome(k,g):k),...(resto?['Outros ('+resto.length+')']:[])],chaves:ks,series,fmt:this.fmt(F,conf),n:l.length,dt,F,med}},
 descreve(conf){const F=this.fonte(conf.fonte);if(!F)return'';const f=conf.f||{},p=this.periodo(f),x=[F.n];x.push(p.de||p.ate?(D(p.de)||'início')+' a '+(D(p.ate)||'hoje'):'todo o período');if(f.safra)x.push('safra '+(f.safra==='ativa'?Cad.safraAtiva().nome:Cad.safra(f.safra)?.nome||''));const z=f.propriedade==='topo'?Faz.atual():f.propriedade;if(z)x.push(Cad.nome('properties',z));if(f.dep)x.push(DEPS[f.dep]?.n);for(const[c,v]of f.so||[])if(v)x.push((this.campo(F,c)?.[1]||'')+': '+v);return x.join(', ')}
};

/* ================= ESTATÍSTICA ================= */
const Estat={
 quantil(a,q){const s=[...a].sort((x,y)=>x-y),p=(s.length-1)*q,i=Math.floor(p);return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(p-i)},
 resumo(vs){const a=vs.filter(v=>v!==null&&v!==undefined&&!isNaN(v)).map(Number),n=a.length;if(!n)return null;const s=soma(a),m=s/n,dp=n>1?Math.sqrt(soma(a,x=>(x-m)**2)/(n-1)):null,q1=this.quantil(a,.25),q3=this.quantil(a,.75),lim=[q1-1.5*(q3-q1),q3+1.5*(q3-q1)];return{n,soma:s,media:m,mediana:this.quantil(a,.5),dp,cv:dp!==null&&m?dp/Math.abs(m):null,min:Math.min(...a),max:Math.max(...a),q1,q3,lim,fora:n>3?a.filter(x=>x<lim[0]||x>lim[1]).length:0}},
 // reta de mínimos quadrados: y = a + b.x (x = 0,1,2...)
 reta(v){const n=v.length;if(n<3)return null;const mx=(n-1)/2,my=soma(v)/n;let sxy=0,sxx=0,syy=0;v.forEach((y,x)=>{sxy+=(x-mx)*(y-my);sxx+=(x-mx)**2;syy+=(y-my)**2});const b=sxy/sxx;return{b,a:my-b*mx,r2:syy?sxy*sxy/(sxx*syy):null}},
 correl(x,y){const n=x.length;if(n<3)return null;const a=soma(x)/n,b=soma(y)/n;let p=0,q=0,r=0;for(let i=0;i<n;i++){p+=(x[i]-a)*(y[i]-b);q+=(x[i]-a)**2;r+=(y[i]-b)**2}return q&&r?p/Math.sqrt(q*r):null},
 faixas(vs,k){const a=vs.filter(v=>v!==null&&!isNaN(v)),mn=Math.min(...a),mx=Math.max(...a);k||=Math.max(3,Math.min(10,Math.ceil(Math.log2(a.length)+1)));if(mn===mx)return[[mn,mx,a.length]];const w=(mx-mn)/k;return Array.from({length:k},(_,i)=>[mn+w*i,mn+w*(i+1),a.filter(v=>Math.min(k-1,Math.floor((v-mn)/w))===i).length])}
};

/* ================= TABELAS COM FÓRMULA =================
 studio_tables: {nome,desc,propriedade,cols:[{id,nome,tipo:'texto'|'numero'|'dinheiro'|'data'|'lista'|'check'|'formula',ops:[],fx,fmt:'numero'|'dinheiro',total:'soma'|'media'|''}],linhas:[{_:id,<col>:valor}]}
 Fórmula por linha: [Quantidade]*[Preço]; funções SOMA MEDIA MIN MAX SE ARRED ABS. Sem eval: leitor próprio. */
const Tabela={
 MAXL:2000,
 lexico(s){const t=[],re=/\s*(?:(\d+(?:,\d+)?)|\[([^\]]+)\]|([A-Za-zÀ-ú]+)|"([^"]*)"|(<=|>=|<>|[-+*\/()^;<>=%]))/y;let m;s=String(s).replace(/^=/,'').trim();re.lastIndex=0;while(re.lastIndex<s.length&&(m=re.exec(s)))t.push(m[1]?{n:+m[1].replace(',','.')}:m[2]!==undefined?{c:m[2].trim()}:m[3]?{f:slugId(m[3])}:m[4]!==undefined?{s:m[4]}:{o:m[5]});if(re.lastIndex<s.length&&!m)throw Error('Não entendi a fórmula perto de "'+s.slice(t.length?re.lastIndex:0).slice(0,12)+'".');return t},
 compila(fx,cols){const t=this.lexico(fx);let i=0;const o=()=>t[i]?.o,exige=x=>{if(o()!==x)throw Error('Falta "'+x+'" na fórmula.');i++};
  const FN={soma:a=>soma(a),media:a=>a.length?soma(a)/a.length:0,min:a=>Math.min(...a),max:a=>Math.max(...a),abs:a=>Math.abs(a[0]),arred:a=>{const p=10**(a[1]||0);return Math.round(a[0]*p)/p},se:a=>a[0]?a[1]:a[2]??0};
  const num=v=>typeof v==='number'?v:v===true?1:v?(isNaN(v)?0:+v):0;
  const prim=()=>{const k=t[i++];if(!k)throw Error('A fórmula está incompleta.');if('n'in k)return o()==='%'?(i++,()=>k.n/100):()=>k.n;if('s'in k)return()=>k.s;
   if('c'in k){const c=cols.find(c=>slugId(c.nome)===slugId(k.c));if(!c)throw Error('Não existe a coluna "'+k.c+'".');return(l,v)=>v(c,l)}
   if(k.f){if(!FN[k.f])throw Error('Função desconhecida: '+k.f.toUpperCase()+'.');exige('(');const a=[];if(o()!==')')do a.push(comp());while(o()===';'&&++i);exige(')');return(l,v)=>FN[k.f](k.f==='se'?a.map(x=>x(l,v)):a.map(x=>num(x(l,v))))}
   if(k.o==='('){const e=comp();exige(')');return e}if(k.o==='-'){const e=pot();return(l,v)=>-num(e(l,v))}if(k.o==='+')return pot();throw Error('Não esperava "'+k.o+'" aqui.')};
  const pot=()=>{const a=prim();if(o()==='^'){i++;const b=pot();return(l,v)=>num(a(l,v))**num(b(l,v))}return a};
  const mul=()=>{let a=pot();while(o()==='*'||o()==='/'){const q=t[i++].o,x=a,b=pot();a=(l,v)=>{const y=num(b(l,v));return q==='*'?num(x(l,v))*y:y?num(x(l,v))/y:null}}return a};
  const adi=()=>{let a=mul();while(o()==='+'||o()==='-'){const q=t[i++].o,x=a,b=mul();a=(l,v)=>num(x(l,v))+(q==='+'?1:-1)*num(b(l,v))}return a};
  const comp=()=>{const a=adi(),q=o();if(!['<','>','=','<=','>=','<>'].includes(q))return a;i++;const b=adi();return(l,v)=>{let x=a(l,v),y=b(l,v);if(typeof x!=='string'||typeof y!=='string'){x=num(x);y=num(y)}return q==='<'?x<y:q==='>'?x>y:q==='='?x===y:q==='<='?x<=y:q==='>='?x>=y:x!==y}};
  const e=comp();if(i<t.length)throw Error('Sobrou algo no fim da fórmula.');return e},
 // Dinheiro fica em centavos no banco, mas na fórmula vale em reais.
 calcula(t){const fs=new Map;for(const c of t.cols)if(c.tipo==='formula')try{fs.set(c.id,this.compila(c.fx||'0',t.cols))}catch{fs.set(c.id,null)}
  return(t.linhas||[]).map(l=>{const r={...l},em=new Set,v=(c,x)=>{if(c.tipo!=='formula')return c.tipo==='dinheiro'?(x[c.id]||0)/100:x[c.id];const f=fs.get(c.id);if(!f||em.has(c.id))return null;em.add(c.id);const y=f(x,v);em.delete(c.id);return y};
   for(const c of t.cols)if(c.tipo==='formula'){let y=v(c,l);if(typeof y==='boolean')y=y?1:0;if(typeof y==='number'&&!isFinite(y))y=null;r[c.id]=typeof y==='number'?(c.fmt==='dinheiro'?Math.round(y*100):Math.round(y*1e6)/1e6):y??null}return r})},
 din:c=>c.tipo==='dinheiro'||(c.tipo==='formula'&&c.fmt==='dinheiro'),num:c=>['numero','dinheiro','formula'].includes(c.tipo),
 mostra(c,v){if(v===null||v===undefined||v==='')return'';return this.din(c)&&typeof v==='number'?R(v):c.tipo==='data'?D(v):c.tipo==='check'?(v?'Sim':'Não'):typeof v==='number'?N(v,4):String(v)},
 le(c,s){s=String(s??'').trim();if(c.tipo==='check')return/^(sim|s|x|1|true|verdadeiro)$/i.test(s);if(s==='')return null;if(c.tipo==='dinheiro')return Math.round(nume(s)*100);if(c.tipo==='numero')return nume(s);if(c.tipo==='data'){const m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);if(m){const x=dataOk(m[3].length<4?2000+ +m[3]:+m[3],+m[2],+m[1]);return x?isoD(x):null}return/^\d{4}-\d\d-\d\d/.test(s)?s.slice(0,10):null}return s.slice(0,500)}
};

/* ================= GRÁFICOS ================= */
const Graf={
 COR:['light-dark(#2f8a47,#6fbf62)','light-dark(#257de0,#5aa5f5)','light-dark(#c98a00,#e0b03c)','light-dark(#6a4ce2,#a597f3)','light-dark(#d95a1a,#f08a50)','light-dark(#c93f7c,#ee7fac)'],OUT:'light-dark(#8b968c,#7d8c81)',
 TIPOS:{colunas:'Colunas',pilha:'Colunas empilhadas',barras:'Barras',linha:'Linha',area:'Área',rosca:'Rosca',ponto:'Pontos',numero:'Número grande',tabela:'Tabela'},
 _v:[],
 cor(s,i){return s.n==='Outros'?this.OUT:this.COR[i%6]},
 // Coloca o gráfico em el. Redesenha quando a tela muda de tamanho.
 poe(el,conf){const r=Dados.agrega(conf);this._v=this._v.filter(x=>x[0].isConnected);this._v.push([el,conf]);this.pinta(el,conf,r);return r},
 curto(r){const din=r.med?.[2]==='din'&&r.fmt(100).startsWith('R$');return v=>din?Rk(v):Math.abs(v)>=1e4?N(v/1e3,1)+' mil':N(v,1)},
 pinta(el,conf,r){if(r.erro){el.innerHTML=UI.vazio(esc(r.erro));return}const t=conf.tipo||'colunas',S=r.series,f=r.fmt,vazio=!r.rot.length||S.every(s=>s.v.every(v=>v===null));
  if(vazio){el.innerHTML='<p class="gv">Sem dados neste filtro. O gráfico aparece quando houver lançamentos.</p>';return}
  if(t==='numero'){const v=Dados.junta(S.flatMap(s=>s.v.filter(x=>x!==null)),conf.agg==='conta'?'soma':conf.agg);el.innerHTML=`<p class="gn"><b>${esc(f(v))}</b><span>${esc(Dados.AGG[conf.agg||'soma'])}${conf.agg==='conta'?'':' de '+esc(r.med[1].toLowerCase())}, ${N(r.n,0)} registros</span></p>`;return}
  if(t==='tabela'){el.innerHTML=this.tab(r);return}
  const leg=S.length>1?`<figcaption>${S.map((s,i)=>`<span><i style="background:${this.cor(s,i)}"></i>${esc(s.n)}</span>`).join('')}</figcaption>`:'';
  if(t==='barras'){const tt=r.rot.map((_,k)=>soma(S,s=>s.v[k]||0)),mx=Math.max(1e-9,...tt.map(Math.abs));el.innerHTML=`<figure class="graf">${leg}<div class="barras">${r.rot.map((n,k)=>`<div class="bar"><span>${esc(n)}</span><b>${esc(f(tt[k]))}</b><i class="mult">${S.map((s,i)=>`<u style="width:${Math.abs(s.v[k]||0)/mx*100}%;background:${this.cor(s,i)}" title="${esc(s.n+': '+f(s.v[k]||0))}"></u>`).join('')}</i></div>`).join('')}</div></figure>`;return}
  if(t==='rosca'){const v=r.rot.map((n,k)=>[n,Math.max(0,soma(S,s=>s.v[k]||0))]).filter(x=>x[1]),a=v.length>6?[...v.slice(0,5),['Outros',soma(v.slice(5),x=>x[1])]]:v;el.innerHTML=UI.rosca(a.map(([n,x],i)=>[n,x,'',n==='Outros'?this.OUT:this.COR[i]]),this.curto(r)(soma(a,x=>x[1])));return}
  const W=Math.max(280,el.clientWidth||600),H=W<480?250:300,cu=this.curto(r),pilha=t==='pilha',n=r.rot.length,topo=pilha?r.rot.map((_,k)=>soma(S,s=>Math.max(0,s.v[k]||0))):S.flatMap(s=>s.v.map(v=>v??0)),mxr=Math.max(0,...topo),mn=Math.min(0,...S.flatMap(s=>s.v.map(v=>v??0))),passo=this.passo((mxr-mn)||1),mx=Math.ceil(mxr/passo)*passo||passo,mi=Math.floor(mn/passo)*passo,ticks=[];for(let v=mi;v<=mx+passo/9;v+=passo)ticks.push(v);
  const pl=Math.min(92,Math.max(...ticks.map(v=>cu(v).length))*7.2+10),pr=8,pt=12,pb=28,y=v=>pt+(mx-v)/(mx-mi)*(H-pt-pb),bw=(W-pl-pr)/n,x=k=>pl+bw*(k+.5);
  let o=ticks.map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" class="${v===0?'zero':''}"/><text x="${pl-8}" y="${y(v)+4}" text-anchor="end">${esc(cu(v))}</text>`).join('');
  const dica=(s,k)=>`<title>${esc((S.length>1?s.n+', ':'')+r.rot[k]+': '+f(s.v[k]))}</title>`;
  if(t==='colunas'||pilha){const w=Math.min(46,bw*.74/(pilha?1:S.length));r.rot.forEach((_,k)=>{let b=0;S.forEach((s,i)=>{const v=s.v[k];if(v===null||!v)return;const x0=pilha?x(k)-w/2:x(k)-w*S.length/2+i*w,a=pilha?y(b+v):Math.min(y(v),y(0)),h=pilha?y(b)-y(b+v):Math.abs(y(v)-y(0));o+=`<rect x="${x0+(pilha?0:.8)}" y="${a}" width="${Math.max(1.5,w-(pilha?0:1.6))}" height="${Math.max(1,h-(pilha?1:0))}" rx="2" style="fill:${this.cor(s,i)}">${dica(s,k)}</rect>`;b+=v})})}
  else S.forEach((s,i)=>{const p=s.v.map((v,k)=>v===null?null:[x(k),y(v),k]).filter(Boolean),c=this.cor(s,i);if(t==='area'&&p.length>1)o+=`<path d="M${p[0][0]} ${y(0)}L${p.map(q=>q[0]+' '+q[1]).join('L')}L${p.at(-1)[0]} ${y(0)}Z" style="fill:${c};opacity:.18"/>`;if(t!=='ponto')o+=`<polyline points="${p.map(q=>q[0]+','+q[1]).join(' ')}" style="fill:none;stroke:${c};stroke-width:2.5;stroke-linejoin:round"/>`;o+=p.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="${t==='ponto'?5:n>40?2:3.6}" style="fill:${c}">${dica(s,q[2])}</circle>`).join('')});
  if(conf.tend&&S.length===1){const v=S[0].v.map(q=>q??0),q=Estat.reta(v);if(q)o+=`<line class="tend" x1="${x(0)}" y1="${y(q.a)}" x2="${x(n-1)}" y2="${y(q.a+q.b*(n-1))}"/>`}
  const cab=Math.max(1,Math.floor(bw/7)),larg=Math.min(18,Math.max(...r.rot.map(q=>q.length))),pula=r.dt?Math.ceil(n*(larg*7.5+10)/(W-pl)):bw<34?Math.ceil(34/bw):1;r.rot.forEach((q,k)=>{if(k%pula===0){const m=r.dt?larg:Math.max(4,cab*pula);o+=`<text x="${x(k)}" y="${H-8}" text-anchor="middle">${esc(q.length>m?q.slice(0,m-1)+'…':q)}<title>${esc(q)}</title></text>`}});
  el.innerHTML=`<figure class="graf gx">${leg}<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(conf.titulo||'Gráfico')}">${o}</svg></figure>`},
 passo(d){const b=d/4,p=10**Math.floor(Math.log10(b)),m=b/p;return(m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p},
 tab(r){const S=r.series,tt=S.length>1;return`<div class="scroll"><table class="tab livre"><thead><tr><th></th>${S.map(s=>`<th class="n">${esc(s.n)}</th>`).join('')}${tt?'<th class="n">Total</th>':''}</tr></thead><tbody>${r.rot.map((q,k)=>`<tr><th scope="row">${esc(q)}</th>${S.map(s=>`<td class="n">${s.v[k]===null?'':esc(r.fmt(s.v[k]))}</td>`).join('')}${tt?`<td class="n"><b>${esc(r.fmt(soma(S,s=>s.v[k]||0)))}</b></td>`:''}</tr>`).join('')}</tbody></table></div>`},
 matriz(r){const din=r.med?.[2]==='din'&&r.fmt(100).startsWith('R$'),d=v=>v===null?'':din?v/100:Math.round(v*1e4)/1e4;return[['',...r.series.map(s=>s.n)],...r.rot.map((q,k)=>[q,...r.series.map(s=>d(s.v[k]))])]},
 // PNG do gráfico: copia as cores já resolvidas para um SVG solto e pinta num canvas
 async png(el,titulo){const s=$('svg',el);if(!s){UI.aviso('Este formato não vira imagem. Use a planilha.','erro');return}const c=s.cloneNode(true),a=[s,...$$('*',s)],b=[c,...$$('*',c)];a.forEach((e,i)=>{const g=getComputedStyle(e);for(const p of['fill','stroke','stroke-width','opacity','font-size','stroke-dasharray'])b[i].style[p]=g[p];if(e.tagName==='text')b[i].style.fontFamily='Arial,sans-serif'});
  const V=s.viewBox.baseVal,W=V.width,H=V.height,k=2;c.setAttribute('xmlns','http://www.w3.org/2000/svg');c.setAttribute('width',W);c.setAttribute('height',H);const im=new Image;await new Promise((ok,x)=>{im.onload=ok;im.onerror=x;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c))});
  const cv=document.createElement('canvas'),q=cv.getContext('2d'),gc=getComputedStyle(document.body);cv.width=W*k;cv.height=(H+44)*k;q.scale(k,k);q.fillStyle=gc.backgroundColor;q.fillRect(0,0,W,H+44);q.fillStyle=gc.color;q.font='600 17px Arial';q.fillText(titulo||'Gráfico',12,28,W-24);q.drawImage(im,0,40,W,H);const bl=await new Promise(ok=>cv.toBlob(ok,'image/png'));await UI.baixar(slugId(titulo||'grafico')+'.png',bl)}
};
{let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{for(const[e,c]of Graf._v)if(e.isConnected&&$('svg',e))Graf.pinta(e,c,Dados.agrega(c))},150)})}
