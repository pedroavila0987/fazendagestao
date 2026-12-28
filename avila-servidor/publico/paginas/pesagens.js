// PESAGENS: peso por lote, ganho médio diário, arrobas e projeção pedida pela pessoa. Lista = '#pesagens', lote = '#pesagens-<lote>'.
{
const kg=v=>N(v,1)+' kg',arr=v=>N(v/30,1)+' @',ganho=v=>(v>0?'+':'')+v.toLocaleString('pt-BR',{minimumFractionDigits:3,maximumFractionDigits:3})+' kg/dia';
const MUDA=['entrada','saida','compra','venda','nascimento','morte','transferencia'];
const deLote=id=>DB.lista('livestock_events').filter(e=>e.lote===id||e.loteDest===id);
const cabecas=id=>{if(typeof Reb!=='undefined'&&Reb.cabecas)return Reb.cabecas(id)||0;
  return(Cad.lote(id)?.cabecas||0)+soma(deLote(id),e=>(e.cabecas||0)*(e.tipo==='transferencia'?(e.loteDest===id?1:-1):{entrada:1,compra:1,nascimento:1,saida:-1,venda:-1,morte:-1}[e.tipo]||0))};
const pesagens=id=>DB.lista('livestock_events').filter(e=>e.tipo==='pesagem'&&e.lote===id&&e.pesoMedio>0&&e.data).sort((a,b)=>a.data.localeCompare(b.data)||(a.criadoEm||'').localeCompare(b.criadoEm||''));
// Um ponto por dia. Duas pesagens no mesmo dia viram uma média, ponderada pelas cabeças quando todas têm a quantidade.
const serie=id=>{const dias=new Map;for(const e of pesagens(id))dias.set(e.data,[...(dias.get(e.data)||[]),e]);
  const pts=[...dias].map(([data,ev])=>{const pond=ev.every(e=>e.cabecas>0),peso=e=>pond?e.cabecas:1;return{data,ev,kg:soma(ev,e=>e.pesoMedio*peso(e))/soma(ev,peso)}});
  pts.forEach((p,i)=>{const a=pts[i-1];if(!a)return;p.ant=a;p.dias=diasEntre(a.data,p.data);p.gmd=(p.kg-a.kg)/p.dias;p.mudou=deLote(id).some(e=>MUDA.includes(e.tipo)&&e.data>=a.data&&e.data<=p.data)});return pts};
const resumo=id=>{const s=serie(id),u=s.at(-1),p=s[0];return{s,u,p,dias:s.length>1?diasEntre(p.data,u.data):0,total:s.length>1?(u.kg-p.kg)/diasEntre(p.data,u.data):null}};
const conta=(a,b,d)=>`(${kg(b)} − ${kg(a)}) ÷ ${d} ${d===1?'dia':'dias'}`;
// Lista colada: vírgula só é decimal quando vem com 1 ou 2 algarismos e sem espaço (312,5).
const lePesos=txt=>{const pesos=[],ruins=[];for(const x of String(txt||'').replace(/\s*(kg|quilos?|kilos?)(?![a-z])\.?/gi,' ').replace(/,(?=\d{3}(?!\d)|\s|$)/g,' ').split(/[\s;|/]+/).filter(Boolean)){const v=/^\d+([.,]\d{1,2})?$/.test(x)?Number(x.replace(',','.')):0;v>0&&v<=2000?pesos.push(v):ruins.push(x)}return{pesos,ruins}};
const r2=v=>Math.round(v*100)/100;
// Devolve {pesoMedio,cabecas,...} ou {erro}
const calcula=v=>{let o;
  if(v.modo==='lista'){const{pesos,ruins}=lePesos(v.lista);if(ruins.length)return{erro:'Não entendi: '+ruins.slice(0,4).join(', ')+'. Deixe só os pesos, em kg.'};if(!pesos.length)return{erro:'Digite ou cole os pesos.'};
    o={pesoMedio:r2(soma(pesos)/pesos.length),cabecas:pesos.length,pesoTotal:r2(soma(pesos)),pesoMin:Math.min(...pesos),pesoMax:Math.max(...pesos),pesos}}
  else if(v.modo==='total'){if(!(v.pesoTotal>0)||!(v.cabecas>0)||!Number.isInteger(v.cabecas))return{erro:'Informe o peso total e quantas cabeças foram pesadas.'};o={pesoMedio:r2(v.pesoTotal/v.cabecas),cabecas:v.cabecas,pesoTotal:v.pesoTotal}}
  else{if(!(v.pesoMedio>0))return{erro:'Informe o peso médio.'};if(v.cabecas!=null&&!(v.cabecas>0&&Number.isInteger(v.cabecas)))return{erro:'A quantidade de cabeças precisa ser um número inteiro.'};o={pesoMedio:v.pesoMedio,cabecas:v.cabecas??undefined}}
  if(o.pesoMedio>2000)return{erro:'Média de '+kg(o.pesoMedio)+' por cabeça. Confira o peso e a quantidade.'};
  return{modo:v.modo,cabecas:undefined,pesoTotal:undefined,pesoMin:undefined,pesoMax:undefined,pesos:undefined,...o}};
const abre=(e={})=>{const lotes=DB.lista('livestock_lots').filter(l=>l.situacao!=='encerrado'||l.id===e.lote).map(l=>[l.id,l.nome]);
  const campos=[{id:'lote',rot:'Lote',tipo:'select',ops:lotes,vazio:lotes.length>1?'Escolha o lote':undefined,val:e.lote,obrig:1},{id:'data',rot:'Data da pesagem',tipo:'data',val:e.data||hoje(),obrig:1},
    {id:'modo',rot:'Como você pesou',tipo:'select',ops:[['media','Já sei o peso médio'],['total','Peso total do lote'],['lista','Peso de cada animal']],val:e.modo||(e.pesos?'lista':'media'),largo:1},
    {id:'pesoMedio',rot:'Peso médio (kg)',tipo:'numero',val:e.pesoMedio},{id:'pesoTotal',rot:'Peso total (kg)',tipo:'numero',val:e.pesoTotal},{id:'cabecas',rot:'Cabeças pesadas',tipo:'numero',val:e.cabecas},
    {id:'lista',rot:'Pesos, em kg',tipo:'area',largo:1,ph:'312 298,5 305',val:(e.pesos||[]).map(x=>String(x).replace('.',',')).join('\n'),dica:'Um por linha ou separados por espaço. Só os pesos, sem o número do brinco.'},
    {html:'<p class="w peso-conta" role="status"></p>'},
    {id:'escore',rot:'Escore corporal (opcional)',tipo:'numero',val:e.escore,dica:'De 1 (muito magro) a 5 (muito gordo)'},{id:'obs',rot:'Observação',val:e.obs}];
  UI.form({titulo:e.id?'Alterar pesagem':'Registrar pesagem',campos,
    excluir:e.id?async()=>await UI.confirma('Excluir pesagem?','A pesagem de '+D(e.data)+' sai do gráfico e das contas.','Excluir')&&DB.apaga('livestock_events',e.id):null,
    async salvar(v,f){const er=t=>{const p=$('.erro',f);p.textContent=t;p.hidden=false;return false},c=calcula(v);if(c.erro)return er(c.erro);
      if(v.data>hoje())return er('A data da pesagem ainda não chegou.');if(v.escore!=null&&(v.escore<1||v.escore>5))return er('O escore vai de 1 a 5.');
      const ant=serie(v.lote).filter(p=>p.data<v.data).at(-1),g=ant&&(c.pesoMedio-ant.kg)/diasEntre(ant.data,v.data);
      if(ant&&(Math.abs(g)>3||c.pesoMedio<ant.kg*.7)&&!await UI.confirma('Confira o peso','A média passou de '+kg(ant.kg)+' em '+D(ant.data)+' para '+kg(c.pesoMedio)+'. Está certo?','Está certo, salvar',false))return false;
      const s=await DB.salva('livestock_events',{...(e.id?{id:e.id}:{}),tipo:'pesagem',lote:v.lote,data:v.data,...c,escore:v.escore??undefined,obs:v.obs||undefined});if(!s)return false;UI.aviso('Pesagem salva: média de '+kg(s.pesoMedio)+'.')},
    aoAbrir(f){const rot=n=>f.elements[n].closest('label'),ve=()=>{const v=UI.le(f,campos.filter(c=>!c.html)),m=v.modo;rot('pesoMedio').hidden=m!=='media';rot('pesoTotal').hidden=m!=='total';rot('cabecas').hidden=m==='lista';rot('lista').hidden=m!=='lista';
        const c=calcula(v),tem=m==='lista'?v.lista:m==='total'?v.pesoTotal&&v.cabecas:v.pesoMedio,n=v.lote?cabecas(v.lote):0;
        $('.peso-conta',f).textContent=!tem?'':c.erro||`Média ${kg(c.pesoMedio)} (${arr(c.pesoMedio)})`+(c.pesos?`, mínimo ${kg(c.pesoMin)}, máximo ${kg(c.pesoMax)}, ${c.cabecas} ${c.cabecas===1?'animal':'animais'}`:m==='total'?` = ${kg(c.pesoTotal)} ÷ ${c.cabecas}`:'')+'.'+(c.cabecas&&n&&c.cabecas>n?` Atenção: o lote tem ${N(n)} cabeças hoje.`:'')};
      f.addEventListener('input',ve);f.addEventListener('change',ve);ve()}})};
const grafico=(s,W)=>{W=Math.max(280,W);const H=240,l=52,r=30,t=26,b=28,ks=s.map(p=>p.kg),folga=Math.max(5,(Math.max(...ks)-Math.min(...ks))*.15),mn=Math.max(0,Math.min(...ks)-folga),mx=Math.max(...ks)+folga,tot=diasEntre(s[0].data,s.at(-1).data);
  const x=p=>l+diasEntre(s[0].data,p.data)/tot*(W-l-r),y=v=>t+(mx-v)/(mx-mn)*(H-t-b),ult=s.length-1;let o='';
  for(let i=0;i<4;i++){const v=mn+(mx-mn)*i/3;o+=`<line x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linha)"/><text x="0" y="${y(v)+4}">${N(v,0)} kg</text>`}
  o+=`<polyline class="linha" points="${s.map(p=>x(p)+','+y(p.kg)).join(' ')}"/>`+s.map((p,i)=>`<g data-pt="${i}"><circle class="alvo" cx="${x(p)}" cy="${y(p.kg)}" r="20"/><circle class="pt" cx="${x(p)}" cy="${y(p.kg)}" r="5"/>${i===0||i===ult?`<text class="val" x="${x(p)}" y="${y(p.kg)+(i===0&&s[1].kg>p.kg?22:-12)}" text-anchor="${i?'end':'start'}">${kg(p.kg)}</text>`:''}</g>`).join('');
  o+=`<text x="${l}" y="${H-6}">${D(s[0].data)}</text><text x="${W}" y="${H-6}" text-anchor="end">${D(s[ult].data)}</text>`;
  return`<figure class="graf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Peso médio em cada pesagem">${o}</svg><p class="mut" data-leitura>Toque em um ponto para ver a pesagem.</p></figure>`};
const baixa=ids=>UI.csv('pesagens.csv',[['Lote','Data','Peso médio (kg)','Arrobas (kg/30)','Cabeças pesadas','Mínimo (kg)','Máximo (kg)','Escore','Observação','Pesos (kg)'],...ids.flatMap(id=>pesagens(id).map(e=>[Cad.lote(id)?.nome||'',D(e.data),e.pesoMedio,r2(e.pesoMedio/30),e.cabecas??'',e.pesoMin??'',e.pesoMax??'',e.escore??'',e.obs||'',(e.pesos||[]).map(x=>N(x)).join(' ')]))]);
const METODO='<p class="mut">Ganho diário: diferença entre os pesos médios ÷ dias entre as pesagens. Arroba (@): peso vivo ÷ 30.</p>';
const proj={}; // por lote: {data,base}

const lista=el=>{const lotes=DB.lista('livestock_lots'),l=lotes.map(x=>({l:x,n:cabecas(x.id),...resumo(x.id)})).sort((a,b)=>a.l.nome.localeCompare(b.l.nome,'pt-BR',{numeric:true})),com=l.filter(x=>x.u),sem=l.filter(x=>!x.u&&x.l.situacao!=='encerrado'),gan=com.filter(x=>x.total!=null);
  if(!lotes.length){el.innerHTML=UI.cab('Pesagens')+UI.vazio('Para registrar peso, primeiro cadastre um lote de gado.','<a class="bt go" href="#pecuaria">Cadastrar lote</a>');return}
  el.innerHTML=UI.cab('Pesagens','Peso e ganho de cada lote.',`${com.length?`<button data-csv>${ico('baixar')}Baixar planilha</button>`:''}<button class="go" data-novo>${ico('add')}Registrar pesagem</button>`)+
   (com.length?`<section><h2>Comparação entre lotes</h2>${UI.tabela([{t:'Lote',p:1,c:x=>esc(x.l.nome)+`<small>${x.l.situacao==='encerrado'?'Encerrado':x.n?N(x.n)+' cabeças hoje':''}</small>`},{t:'Última pesagem',c:x=>D(x.u.data)},{t:'Peso médio',n:1,c:x=>kg(x.u.kg)},{t:'Arrobas',n:1,c:x=>arr(x.u.kg)},{t:'Ganho desde a anterior',n:1,c:x=>x.u.ant?ganho(x.u.gmd):'Falta outra pesagem'},{t:'Ganho no total',n:1,c:x=>x.total!=null?ganho(x.total):''}],com,{ir:x=>'pesagens-'+x.l.id,id:'pes-lotes'})}${METODO}</section>
   ${com.length>1?`<div class="duo"><section class="cx"><h2>Peso médio na última pesagem</h2>${UI.barras(com.map(x=>[x.l.nome,x.u.kg,'pesagens-'+x.l.id]),{fmt:kg})}</section>${gan.length>1?`<section class="cx"><h2>Ganho por dia, no total</h2>${UI.barras(gan.map(x=>[x.l.nome+' ('+x.dias+' dias)',x.total,'pesagens-'+x.l.id]),{fmt:ganho,max:Math.max(.001,...gan.map(x=>x.total))})}<p class="mut">Cada lote usa o próprio período, da primeira à última pesagem.</p></section>`:''}</div>`:''}`:UI.vazio('Nenhuma pesagem ainda. Registre a primeira para ver o peso, e a segunda para ver o ganho por dia.'))+
   (sem.length&&com.length?`<section><h2>Lotes sem pesagem</h2><div class="ac">${sem.map(x=>`<button data-lt="${esc(x.l.id)}">${ico('add')}${esc(x.l.nome)}</button>`).join('')}</div></section>`:'');
  $('[data-novo]',el).onclick=()=>abre();const c=$('[data-csv]',el);if(c)c.onclick=()=>baixa(com.map(x=>x.l.id));$$('[data-lt]',el).forEach(b=>b.onclick=()=>abre({lote:b.dataset.lt}))};

const ficha=(el,l)=>{const{s,u,p,dias,total}=resumo(l.id),n=cabecas(l.id),esco=pesagens(l.id).filter(e=>e.escore).at(-1),volta='<a href="#pesagens">Todas as pesagens</a>, <a href="#pecuaria-'+esc(l.id)+'">ver o lote</a>';
  el.innerHTML=UI.cab('Pesagens: '+esc(l.nome),volta,`${u?`<button data-csv>${ico('baixar')}Baixar planilha</button>`:''}<button class="go" data-novo>${ico('add')}Registrar pesagem</button>`)+
   (!u?UI.vazio('Este lote ainda não tem pesagem.'):UI.kpis([{rot:'Peso médio',val:kg(u.kg),sub:'em '+D(u.data)},{rot:'Arrobas por cabeça',val:arr(u.kg),sub:`${kg(u.kg)} ÷ 30`},
     ...(u.ant?[{rot:'Ganho desde a anterior',val:ganho(u.gmd),tom:u.gmd<0?'ruim':'bom',sub:conta(u.ant.kg,u.kg,u.dias)},{rot:'Ganho no total',val:ganho(total),tom:total<0?'ruim':'bom',sub:conta(p.kg,u.kg,dias)}]:[]),
     ...(n>0?[{rot:'Lote inteiro',val:N(n*u.kg/30,0)+' @',sub:`${N(n)} cabeças × ${arr(u.kg)}`}]:[]),...(esco?[{rot:'Escore corporal',val:N(esco.escore,1),sub:'de 1 a 5, em '+D(esco.data)}]:[])])+
   (s.length>1?`${s.some(x=>x.mudou)?'<p class="mut">Entrou ou saiu gado entre pesagens deste lote. A média também muda por isso, não só por ganho de peso.</p>':''}
   <div class="duo"><section class="cx"><h2>Evolução do peso médio</h2>${grafico(s,Math.min(el.clientWidth-38,el.clientWidth>=742?(el.clientWidth-22)/2-38:1e4))}</section>
   <section class="cx"><h2>Projeção de peso</h2><p class="mut">Escolha a data. A conta só repete o ganho que já aconteceu.</p><div class="f"><label>Data<input type="date" data-pd min="${maisDias(u.data,1)}" value="${esc(proj[l.id]?.data||'')}"></label><label>Ganho usado<select data-pb>${UI.ops([['ult','Desde a anterior: '+ganho(u.gmd)],['total','No total: '+ganho(total)]],proj[l.id]?.base)}</select></label></div><div data-pr role="status"></div></section></div>`:UI.vazio('Com mais uma pesagem, em outro dia, aparecem o gráfico, o ganho por dia e a projeção.'))+
   `<section><h2>Todas as pesagens</h2>${UI.tabela([{t:'Data',p:1,c:({e})=>D(e.data)+(e.obs?`<small>${esc(e.obs)}</small>`:'')},{t:'Peso médio',n:1,c:({e})=>kg(e.pesoMedio)},{t:'Arrobas',n:1,c:({e})=>arr(e.pesoMedio)},{t:'Mínimo e máximo',c:({e})=>e.pesos?kg(e.pesoMin)+' a '+kg(e.pesoMax):''},{t:'Pesadas',n:1,c:({e})=>e.cabecas?N(e.cabecas):''},{t:'Ganho desde a anterior',c:({x})=>x.ant?ganho(x.gmd)+`<small>${conta(x.ant.kg,x.kg,x.dias)}${x.ev.length>1?', média do dia':''}</small>`:''},{t:'Escore',n:1,c:({e})=>e.escore?N(e.escore,1):''},{t:'Ação',c:({e})=>`<button class="lk" data-ed="${esc(e.id)}">Alterar</button>`}],[...s].reverse().flatMap(x=>x.ev.map(e=>({e,x}))),{id:'pes-'+l.id})}${METODO}</section>`);
  $('[data-novo]',el).onclick=()=>abre({lote:l.id});const c=$('[data-csv]',el);if(c)c.onclick=()=>baixa([l.id]);$$('[data-ed]',el).forEach(b=>b.onclick=()=>abre(DB.pega('livestock_events',b.dataset.ed)));
  $$('[data-pt]',el).forEach(g=>g.onpointerenter=g.onclick=()=>{const x=s[g.dataset.pt];$('[data-leitura]',el).textContent=D(x.data)+': '+kg(x.kg)+' ('+arr(x.kg)+')'+(x.ant?', '+ganho(x.gmd):'')});
  const pd=$('[data-pd]',el);if(!pd)return;const pb=$('[data-pb]',el),mostra=()=>{proj[l.id]={data:pd.value,base:pb.value};const g=pb.value==='total'?total:u.gmd,d=pd.value?diasEntre(u.data,pd.value):0,v=u.kg+g*d;
    $('[data-pr]',el).innerHTML=!pd.value?'':d<=0?`<p class="ruim">Escolha uma data depois de ${D(u.data)}.</p>`:v<=0?'<p class="ruim">Com esse ganho a conta não faz sentido até essa data.</p>':`<p class="peso-proj">${kg(v)} <span>(${arr(v)})</span></p><p class="mut">Mantendo o ganho de ${ganho(g).replace('+','')} por ${d} ${d===1?'dia':'dias'}, a partir de ${kg(u.kg)} em ${D(u.data)}. É uma conta, não uma garantia.</p>`};
  pd.onchange=pb.onchange=mostra;mostra()};

Pag.reg('pesagens',{usaFazenda:true,titulo:'Pesagens',menu:'pecuaria',render(el,arg){if(!arg)return lista(el);const l=Cad.lote(arg)||Cad.lote(DB.pega('livestock_events',arg)?.lote);
  l?ficha(el,l):el.innerHTML=UI.cab('Pesagens')+UI.vazio('Não encontrei este lote.','<a class="bt" href="#pesagens">Ver todas as pesagens</a>')}});
}
