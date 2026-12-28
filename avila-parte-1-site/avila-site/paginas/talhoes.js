// TALHÕES: lista, croqui desenhado pela pessoa e ficha de cada talhão.
{
const est={vista:'lista',cor:'cultura',arq:false,pastos:true,ed:null,q:'',prop:'',cult:'',sit:'',ord:'nome'};
let assets; // undefined = ainda não perguntou; null = sem armazenamento
const OPS={analise:'Análise de solo',preparo:'Preparo do solo',calcario:'Calcário e corretivos',tratamento:'Tratamento de sementes',inoculante:'Inoculante',adubacao:'Adubação',dessecacao:'Dessecação',plantio:'Plantio',pulverizacao:'Pulverização',manejo:'Manejo',colheita:'Colheita',frete:'Frete',outra:'Outra operação'};
const FASES=[['Solo e preparo',['analise','preparo','calcario','dessecacao'],'light-dark(#8a4b1f,#9a4f22)'],['Plantio e adubação',['tratamento','inoculante','adubacao','plantio'],'light-dark(#2f9e4c,#2f9e4c)'],['Manejo e aplicações',['pulverizacao','manejo','outra'],'light-dark(#257de0,#338ced)'],['Colheita e frete',['colheita','frete'],'light-dark(#f2a600,#dda62a)']];
const CORSIT={planejamento:'light-dark(#6a4ce2,#9887ef)',preparo:'light-dark(#8a4b1f,#b8743f)',plantado:'light-dark(#257de0,#338ced)',desenvolvimento:'light-dark(#2f9e4c,#4bb865)',colhido:'light-dark(#f2a600,#dda62a)',encerrado:'light-dark(#52605a,#93a59a)'};
const RAMPA=['light-dark(#cfe5c4,#274d34)','light-dark(#93c383,#3f7d4a)','light-dark(#4f9a55,#6fb75f)','light-dark(#1f6b3a,#b5e39c)'];
const SEM='light-dark(#c9cec4,#566259)';

/* ---------- contas (as de dinheiro, área e colheita ficam em js/talhao.js) ---------- */
const titulo=Tal.titulo,feitas=(id,s)=>Tal.feitas(id,s),nums=(f,s)=>Tal.nums(f,s);
const ordena=l=>[...l].sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR',{numeric:true}));
const sitTxt=(st,sem='Não informada')=>st.v?(Tal.SITN[st.v]||st.v)+(st.deduzida?' (pelos registros)':''):sem;
const haTxt=a=>a>0?N(a)+' ha':'Área não informada';
const vinculos=id=>[[Fin.todos().filter(t=>t.talhao===id||t.rateio?.some(r=>r.talhao===id)).length,'lançamento','lançamentos'],[Tal.ops(id).length,'operação','operações'],[DB.lista('field_notes').filter(x=>x.talhao===id).length,'anotação','anotações'],[DB.lista('inventory_movements').filter(x=>x.talhao===id).length,'uso de estoque','usos de estoque'],[DB.lista('rain_records').filter(x=>x.local===id).length,'chuva','chuvas'],[DB.lista('tasks').filter(x=>x.talhao===id).length,'tarefa','tarefas'],[DB.lista('documents').filter(x=>x.talhao===id).length,'documento','documentos']].filter(x=>x[0]).map(([n,u,p])=>n+' '+(n>1?p:u));

/* ---------- desenho ---------- */
const pts=o=>(Array.isArray(o?.desenho)?o.desenho:[]).map(p=>Array.isArray(p)?[+p[0]||0,+p[1]||0]:[+p?.x||0,+p?.y||0]);
const tem=o=>pts(o).length>2;
const cam=p=>p.map(q=>q.join(',')).join(' ');
const centro=p=>{let a=0,x=0,y=0;p.forEach((q,i)=>{const r=p[(i+1)%p.length],k=q[0]*r[1]-r[0]*q[1];a+=k;x+=(q[0]+r[0])*k;y+=(q[1]+r[1])*k});return Math.abs(a)<.01?[soma(p,q=>q[0])/p.length,soma(p,q=>q[1])/p.length]:[x/(3*a),y/(3*a)]};
const cruza=p=>{const l=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),n=p.length;for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(!i&&j===n-1)continue;const a=p[i],b=p[i+1],c=p[j],d=p[(j+1)%n];if(l(a,b,c)*l(a,b,d)<0&&l(c,d,a)*l(c,d,b)<0)return true}return false};
const rot=(p,txt,cls='')=>{const[x,y]=centro(p);return`<span class="rot ${cls}" style="left:${Math.max(12,Math.min(88,x))}%;top:${Math.max(5,Math.min(95,y))}%">${txt}</span>`};
const fundo=()=>{const id=DB.conf().mapaFundo;return id?`<image href="/_blob/${esc(encodeURIComponent(id))}" width="100" height="100" preserveAspectRatio="xMidYMid meet"/>`:''};
const pastosDes=()=>DB.lista('pastures').filter(tem);

// Como pintar: devolve a cor e o texto de cada talhão e a legenda.
function pintura(l){
 const val={},cor={};let leg=[];
 if(est.cor==='cultura'){const pal=['light-dark(#257de0,#338ced)','light-dark(#f47230,#e76624)','light-dark(#ee7fac,#e24d8b)'],outras=[...new Set([...DB.lista('crops').map(c=>c.nome),...l.map(x=>x.d.cultura)])].filter(c=>c&&c!=='Soja').sort(),c1=c=>c==='Soja'?'light-dark(#2f9e4c,#2f9e4c)':pal[outras.indexOf(c)]||'light-dark(#6a4ce2,#9887ef)';
  for(const x of l){val[x.f.id]=x.d.cultura||'';cor[x.f.id]=x.d.cultura?c1(x.d.cultura):SEM}
  leg=[...new Set(l.map(x=>x.d.cultura).filter(Boolean))].map(c=>[c,c1(c)])}
 else if(est.cor==='sit'){for(const x of l){const v=Tal.situacao(x.f,x.s).v;val[x.f.id]=v?Tal.SITN[v]||v:'';cor[x.f.id]=CORSIT[v]||SEM}
  leg=Tal.SIT.filter(v=>l.some(x=>Tal.situacao(x.f,x.s).v===v)).map(v=>[Tal.SITN[v],CORSIT[v]])}
 else if(est.cor==='op'){for(const x of l){const o=feitas(x.f.id,x.s)[0],i=o?FASES.findIndex(z=>z[1].includes(o.tipo)):-1;val[x.f.id]=o?(OPS[o.tipo]||o.tipo)+', '+D(o.data).slice(0,5):'';cor[x.f.id]=o?FASES[i<0?2:i][2]:SEM}
  leg=FASES.filter(z=>Object.values(cor).includes(z[2])).map(z=>[z[0],z[2]])}
 else{const k=est.cor,fmt=k==='ha'?v=>R(Math.round(v)):v=>N(v,1)+' sc/ha',vs=l.map(x=>x[k]).filter(v=>v!==null),mn=Math.min(...vs),mx=Math.max(...vs),n=mx>mn?4:1,passo=(mx-mn)/4,faixa=v=>n===1?2:Math.min(3,Math.floor((v-mn)/passo));
  for(const x of l){const v=x[k];val[x.f.id]=v===null?'':fmt(v)+(k==='ha'?'/ha':'');cor[x.f.id]=v===null?SEM:RAMPA[faixa(v)]}
  if(vs.length)leg=n===1?[[fmt(mn),RAMPA[2]]]:RAMPA.map((c,i)=>[fmt(mn+passo*i)+' a '+fmt(mn+passo*(i+1)),c])}
 if(l.some(x=>tem(x.f)&&cor[x.f.id]===SEM))leg.push([{cultura:'Sem cultura informada',sit:'Situação não informada',op:'Sem operação feita',ha:'Sem área ou sem gasto',prod:'Sem área ou sem colheita'}[est.cor],SEM]);
 return{val,cor,leg}}

/* ---------- formulários ---------- */
const DA_SAFRA=['cultura','variedade','situacao','plantio','emergencia','populacao','espacamento','meta'];
const culturas=f=>[...new Set(['Soja',...DB.lista('crops').map(c=>c.nome),...Object.values(f?.safras||{}).map(x=>x.cultura)].filter(Boolean))].map(c=>[c,c]);
// Opção vazia da situação: diz o que os registros mostram, sem gravar isso.
const semSit=(f,s)=>{const v=f&&Tal.situacao({...f,safras:{[s]:{...Tal.dados(f,s),situacao:''}}},s).v;return v?'Pelos registros: '+Tal.SITN[v]:'Não informada'};
function camposSafra(f,s){const d=f?Tal.dados(f,s):{};return Object.fromEntries([{id:'cultura',rot:'Cultura',tipo:'select',ops:culturas(f),vazio:'Não informada'},{id:'variedade',rot:'Variedade'},{id:'situacao',rot:'Situação',tipo:'select',ops:Tal.SIT.map(k=>[k,Tal.SITN[k]]),vazio:semSit(f,s)},
 {id:'plantio',rot:'Data do plantio',tipo:'data'},{id:'emergencia',rot:'Data da emergência',tipo:'data'},{id:'populacao',rot:'População (plantas por hectare)',tipo:'numero'},{id:'espacamento',rot:'Espaçamento entre linhas (cm)',tipo:'numero'},{id:'meta',rot:'Meta (sacas por hectare)',tipo:'numero'}].map(c=>[c.id,{...c,val:d[c.id]}]))}
function erroSafra(v){
 if([v.populacao,v.espacamento,v.meta,v.areaColhida].some(n=>n!=null&&!(n>0)))return'População, espaçamento, meta e área colhida precisam ser maiores que zero. Se não souber, deixe em branco.';
 if(v.plantio&&v.emergencia&&v.emergencia<v.plantio)return'A emergência não pode ser antes do plantio.';return''}
const campoProp=val=>DB.lista('properties').length?{id:'propriedade',rot:'Propriedade',tipo:'propriedade',val}:{id:'propNova',rot:'Propriedade',ph:'Nome da fazenda ou sítio',dica:'Se preencher, ela já fica cadastrada.'};
// Cadastro rápido: usa a propriedade de mesmo nome ou cria. null = não salvou.
async function propriedade(v){const n=v.propNova;if(!n)return v.propriedade||'';return DB.lista('properties').find(p=>slugId(p.nome)===slugId(n))?.id||(await DB.salva('properties',{nome:n}))?.id||null}
const repetido=(id,nome,prop)=>DB.lista('fields').some(x=>x.id!==id&&!x.arquivado&&slugId(x.nome)===slugId(nome)&&(x.propriedade||'')===prop);
function formTalhao(f){
 const novo=!f,s=Tal.safra(),c=camposSafra(f,s),mais=['plantio','emergencia','populacao','espacamento','meta'],aberto=!!(f&&(f.solo||f.analise||mais.some(k=>c[k].val)));
 const campos=[{id:'nome',rot:'Nome ou código',obrig:1,largo:1,val:f?.nome,ph:'Ex.: 1, Baixada'},campoProp(f?.propriedade),{id:'area',rot:'Área (hectares)',tipo:'numero',val:f?.area,dica:'Sem a área não dá para calcular custo e sacas por hectare.'},
  {id:'safra',rot:'Safra',tipo:'select',ops:Cad.safras().map(q=>[q.id,q.nome]),val:s},c.cultura,c.variedade,c.situacao,{id:'obs',rot:'Observações',tipo:'area',largo:1,val:f?.obs},
  {html:`<details class="w tal-mais" ${aberto?'open':''}><summary><b>Mais detalhes</b></summary><div class="f">`},...mais.map(k=>c[k]),{id:'solo',rot:'Tipo de solo',val:f?.solo,ph:'Ex.: argiloso'},{id:'analise',rot:'Análise de solo',tipo:'area',largo:1,val:f?.analise,ph:'Anote os resultados, se tiver'},{html:'</div></details>'}];
 UI.form({titulo:novo?'Novo talhão':'Editar '+titulo(f),sub:'Só o nome é necessário.',campos,rotExcluir:f?.arquivado?'Apagar':'Apagar ou arquivar',excluir:novo?undefined:()=>tira(f.id),
  aoAbrir:fm=>{const sel=fm.elements.namedItem('safra');if(f)sel.onchange=()=>{const n=camposSafra(f,sel.value);for(const k of DA_SAFRA){const e=fm.elements.namedItem(k);if(k==='situacao')e.options[0].text=n[k].vazio;e.value=String(n[k].val??'');if(n[k].tipo==='numero')e.value=e.value.replace('.',',')}}},
  salvar:async v=>{const{safra,propNova,propriedade:pid,...x}=v,sd=Object.fromEntries(DA_SAFRA.map(k=>[k,x[k]]));for(const k of DA_SAFRA)delete x[k];
   const erro=x.area!==null&&!(x.area>0)?'A área precisa ser maior que zero. Se não souber, deixe em branco.':erroSafra(sd);if(erro){UI.aviso(erro,'erro');return false}
   const ja=propNova?DB.lista('properties').find(p=>slugId(p.nome)===slugId(propNova))?.id:pid;
   if(repetido(f?.id,x.nome,ja??(propNova?null:f?.propriedade||''))){UI.aviso('Já existe um talhão com esse nome.','erro');return false}
   const prop=await propriedade(v);if(prop===null)return false;
   const at=f&&Cad.talhao(f.id);if(f&&!at){UI.aviso('Este talhão foi apagado. Nada foi salvo.','erro');return false}
   if(pid!==undefined||prop)x.propriedade=prop;
   if(at?.safras?.[safra]||Object.values(sd).some(q=>q!==null&&q!==''))x.safras={...(at?.safras||{}),[safra]:{...(at?.safras?.[safra]||{}),...sd}};
   const r=await DB.salva('fields',{...(f?{id:f.id}:{}),...x});if(!r)return false;UI.aviso('Talhão salvo.');if(x.safras)Tal.safra(safra);if(novo)App.ir('talhoes-'+r.id);else App.pinta()}})}
async function tira(id){
 const f=Cad.talhao(id),v=vinculos(id);if(!f)return;
 if(v.length){if(f.arquivado){UI.aviso('Este talhão tem '+v.join(', ')+'. Por isso fica guardado como arquivado.');return false}
  if(!await UI.confirma('Arquivar '+titulo(f)+'?','Ele tem '+v.join(', ')+' e por isso não pode ser apagado. Arquivado, ele sai das listas e do mapa, mas o histórico e os gastos continuam guardados.','Arquivar',false))return false;
  if(!await DB.salva('fields',{id,arquivado:true}))return false;UI.aviso('Talhão arquivado.');App.ir('talhoes');return}
 if(!await UI.confirma('Apagar '+titulo(f)+'?','O cadastro, os dados das safras e o desenho deste talhão serão apagados. Não dá para desfazer.','Apagar'))return false;
 if(!await DB.apaga('fields',id))return false;if(est.ed?.id===id)est.ed=null;UI.aviso('Talhão apagado.');App.ir('talhoes')}
function formSafra(f,s){
 const d=Tal.dados(f,s),c=camposSafra(f,s);
 UI.form({titulo:titulo(f)+' na safra '+(Cad.safra(s)?.nome||''),sub:'Preencha o que souber.',campos:[...DA_SAFRA.map(k=>c[k]),{id:'areaColhida',rot:'Área colhida (hectares)',tipo:'numero',val:d.areaColhida,dica:'Só se for diferente da área do talhão.'},{id:'obs',rot:'Observações desta safra',tipo:'area',largo:1,val:d.obs}],
  salvar:async v=>{const at=Cad.talhao(f.id),erro=erroSafra(v)||(at?.area>0&&v.areaColhida>at.area?'A área colhida não pode ser maior que a área do talhão ('+N(at.area)+' ha).':'');if(erro){UI.aviso(erro,'erro');return false}
   if(!at||!await DB.salva('fields',{id:f.id,safras:{...(at.safras||{}),[s]:{...Tal.dados(at,s),...v}}}))return false;UI.aviso('Dados da safra salvos.')}})}

/* ---------- cadastrar vários: uma linha por talhão, "nome, área" ---------- */
function leLinhas(txt,prop){
 const ja=new Set(Tal.ativos().filter(f=>(f.propriedade||'')===prop).map(f=>slugId(f.nome)));
 return txt.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^([^;\t]*)[;\t](.*)$/)||l.match(/^([^,]*),(.*)$/),nome=(m?m[1]:l).trim(),a=(m?m[2]:'').trim().replace(/\s*(ha|hectares?)\.?$/i,''),ok=/^(\d{1,3}(\.\d{3})+|\d+)([.,]\d+)?$/.test(a)&&nume(a)>0,k=slugId(nome),
  erro=!nome?'Falta o nome':a&&!ok?'Não entendi a área "'+a+'"':'',rep=!erro&&ja.has(k);if(!erro)ja.add(k);return{nome,area:ok?nume(a):null,erro,rep,linha:l}})}
function formVarios(){
 const le=fm=>{const p=fm.elements.namedItem('propriedade'),n=fm.elements.namedItem('propNova')?.value.trim();return leLinhas(fm.elements.namedItem('linhas').value,p?p.value:DB.lista('properties').find(q=>slugId(q.nome)===slugId(n))?.id||(n?null:''))};
 UI.form({titulo:'Cadastrar vários talhões',sub:'Um por linha, com o nome e a área separados por vírgula. A área pode ficar em branco.',rotSalvar:'Cadastrar',
  campos:[campoProp(''),{id:'linhas',rot:'Talhões',tipo:'area',largo:1,obrig:1,ph:'1, 45\n2, 32,5\nBaixada'},{html:'<div class="w" data-previa aria-live="polite"></div>'}],
  aoAbrir:fm=>{const ve=()=>{const l=le(fm),n=l.filter(x=>!x.erro&&!x.rep).length;$('[data-previa]',fm).innerHTML=l.length?`<p><b>${n===1?'1 talhão será cadastrado':n+' talhões serão cadastrados'}</b></p>${l.map(x=>`<div class="ln"><span>${x.erro?esc(x.linha):esc(x.nome)}</span><span class="${x.erro?'ruim':'mut'}">${x.erro?esc(x.erro):x.rep?'Já existe, não será repetido':haTxt(x.area)}</span></div>`).join('')}`:''};fm.oninput=fm.onchange=ve},
  salvar:async(v,fm)=>{const l=le(fm),bons=l.filter(x=>!x.erro&&!x.rep);
   if(l.some(x=>x.erro)){UI.aviso('Corrija as linhas marcadas na prévia antes de cadastrar.','erro');return false}
   if(!bons.length){UI.aviso('Nenhum talhão novo para cadastrar.','erro');return false}
   const prop=await propriedade(v);if(prop===null)return false;let n=0;
   for(const x of bons){if(!await DB.salva('fields',{nome:x.nome,area:x.area,...(prop?{propriedade:prop}:{})})){UI.aviso(n+' de '+bons.length+' foram salvos. Toque em Cadastrar de novo para salvar os outros.','erro');return false}n++}
   UI.aviso(n===1?'1 talhão cadastrado.':n+' talhões cadastrados.');App.pinta()}})}

/* ---------- foto de fundo ---------- */
async function reduz(arq){
 const url=URL.createObjectURL(arq);
 try{const im=new Image();im.src=url;await im.decode();const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return await new Promise(ok=>c.toBlob(ok,'image/jpeg',.85))}finally{URL.revokeObjectURL(url)}}
async function poeFoto(arq){
 if(!arq||!assets||!DB.pronto())return;
 if(DB.conf().mapaFundo&&DB.lista('fields').some(tem)&&!await UI.confirma('Trocar a foto?','Os desenhos ficam onde estão e podem não bater com a foto nova.','Trocar',false))return;
 UI.aviso('Preparando a foto…');let b=null,r=null;
 try{b=await reduz(arq)}catch{}if(!b){UI.aviso('Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.','erro');return}
 try{r=await assets.upload(b)}catch{}if(!r?.id){UI.aviso('Não consegui guardar a foto. Confira a internet e tente de novo.','erro');return}
 if(await DB.salvaConf({mapaFundo:r.id})){UI.aviso('Foto colocada no fundo do mapa.');App.pinta()}}

/* ---------- editor: marca, arrasta, desfaz, fecha e salva ---------- */
function abreEditor(id){const p=pts(Cad.talhao(id));est.ed={id,pts:p,fechado:p.length>2,hist:[],sel:-1};est.vista='mapa';App.ir('talhoes')}
function editor(el){
 const E=est.ed,f=Cad.talhao(E.id);
 el.innerHTML=UI.cab('Desenhar '+esc(titulo(f)),'Croqui feito à mão, só para se localizar. Não é medida oficial.')+`<p class="dica" role="status"></p><div class="croqui edita"><svg viewBox="0 0 100 100" role="img" aria-label="Área de desenho do talhão">${fundo()}<g class="outros">${Tal.ativos().filter(x=>x.id!==f.id&&tem(x)).map(x=>`<polygon points="${cam(pts(x))}"/>`).join('')}</g><g class="meu"></g></svg>${Tal.ativos().filter(x=>x.id!==f.id&&tem(x)).map(x=>rot(pts(x),esc(x.nome),'fraco')).join('')}</div>
 <div class="ac"><button data-desfaz>Desfazer</button><button data-tira>Tirar este canto</button><button data-fecha>Fechar a forma</button><button data-limpa>Recomeçar</button></div>
 <div class="ac"><button class="go" data-salva>Salvar desenho</button><button data-sai>Cancelar</button>${tem(f)?'<button class="perigo" data-apaga>Apagar desenho</button>':''}</div>`;
 const svg=$('.croqui svg',el),b=n=>$(`[data-${n}]`,el);let arr=null;
 const guarda=()=>{E.hist.push({pts:E.pts.map(p=>[...p]),fechado:E.fechado});if(E.hist.length>100)E.hist.shift()};
 const tela=()=>{const n=E.pts.length,r=svg.getBoundingClientRect().width||358,px=100/r,ult=E.pts[n-1];
  $('.meu',svg).innerHTML=(E.fechado?`<polygon points="${cam(E.pts)}"/>`:`<polyline points="${cam(E.pts)}"/>${n>2?`<line class="falta" x1="${ult[0]}" y1="${ult[1]}" x2="${E.pts[0][0]}" y2="${E.pts[0][1]}"/>`:''}`)+E.pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${(i===E.sel?10:7)*px}" class="${i===E.sel?'sel':''} ${!i&&!E.fechado&&n>2?'ini':''}"/>`).join('');
  $('.dica',el).textContent=E.fechado?(cruza(E.pts)?'As linhas estão se cruzando. Arraste os cantos para acertar.':'Forma fechada. Arraste um canto para ajustar ou toque numa linha para criar outro canto.'):n<3?'Toque em cada canto do talhão, seguindo a volta dele. '+(n?'Marcados: '+n+'.':''):'Continue marcando ou toque no primeiro canto para fechar a forma.';
  b('desfaz').disabled=!E.hist.length;b('tira').disabled=E.sel<0||(E.fechado&&n<4);b('fecha').disabled=E.fechado||n<3;b('limpa').disabled=!n;b('salva').disabled=!E.fechado};
 const pos=e=>{const r=svg.getBoundingClientRect();return[(e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100].map(v=>Math.round(Math.max(0,Math.min(100,v))*10)/10)};
 const perto=(p,raio)=>{let m=-1,d=raio;E.pts.forEach((q,i)=>{const x=Math.hypot(q[0]-p[0],q[1]-p[1]);if(x<=d){d=x;m=i}});return m};
 const naLinha=(p,raio)=>{let m=-1,d=raio;E.pts.forEach((a,i)=>{const c=E.pts[(i+1)%E.pts.length],vx=c[0]-a[0],vy=c[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/(vx*vx+vy*vy||1))),x=Math.hypot(a[0]+vx*t-p[0],a[1]+vy*t-p[1]);if(x<=d){d=x;m=i}});return m};
 svg.onpointerdown=e=>{if(arr||!e.isPrimary||e.button)return;e.preventDefault();const p=pos(e),raio=(e.pointerType==='mouse'?12:22)*100/svg.getBoundingClientRect().width;let i=perto(p,raio),novo=false;
  if(i<0){if(E.fechado){const k=naLinha(p,raio);if(k<0){E.sel=-1;return tela()}guarda();E.pts.splice(k+1,0,p);i=k+1}else{guarda();E.pts.push(p);i=E.pts.length-1}novo=true}
  E.sel=i;arr={i,novo,mexeu:false,x:e.clientX,y:e.clientY,id:e.pointerId};try{svg.setPointerCapture(e.pointerId)}catch{}tela()};
 svg.onpointermove=e=>{if(!arr||e.pointerId!==arr.id)return;if(!arr.mexeu){if(Math.hypot(e.clientX-arr.x,e.clientY-arr.y)<5)return;arr.mexeu=true;if(!arr.novo)guarda()}E.pts[arr.i]=pos(e);tela()};
 svg.onpointerup=svg.onpointercancel=e=>{if(!arr||e.pointerId!==arr.id)return;const a=arr;arr=null;if(e.type==='pointerup'&&!a.novo&&!a.mexeu&&!a.i&&!E.fechado&&E.pts.length>2){guarda();E.fechado=true;E.sel=-1}tela()};
 b('desfaz').onclick=()=>{const h=E.hist.pop();if(h){E.pts=h.pts;E.fechado=h.fechado;E.sel=-1;tela()}};
 b('tira').onclick=()=>{guarda();E.pts.splice(E.sel,1);E.sel=-1;tela()};
 b('fecha').onclick=()=>{guarda();E.fechado=true;E.sel=-1;tela()};
 b('limpa').onclick=()=>{guarda();E.pts=[];E.fechado=false;E.sel=-1;tela()};
 b('salva').onclick=async()=>{b('salva').disabled=true;if(await DB.salva('fields',{id:E.id,desenho:E.pts})){est.ed=null;UI.aviso('Desenho salvo.');App.pinta()}else tela()};
 b('sai').onclick=async()=>{if(E.hist.length&&!await UI.confirma('Sair sem salvar?','O que você desenhou agora será perdido.','Sair sem salvar'))return;est.ed=null;App.pinta()};
 if(b('apaga'))b('apaga').onclick=async()=>{if(await UI.confirma('Apagar o desenho?','O talhão continua cadastrado, só o croqui é apagado.','Apagar desenho')&&await DB.salva('fields',{id:E.id,desenho:[]})){est.ed=null;UI.aviso('Desenho apagado.');App.pinta()}};
 fotoFalhou(el);tela()}
const fotoFalhou=el=>{const im=$('.croqui image',el);if(im)im.onerror=()=>{im.remove();$('.semfoto',el)?.removeAttribute('hidden')}};

/* ---------- mapa ---------- */
function mapa(l){
 const des=l.filter(x=>tem(x.f)),P=pintura(l),ps=pastosDes(),foto=DB.conf().mapaFundo,verP=est.pastos&&ps.length;
 return`<section><div class="ac"><label class="cor">Pintar por<select data-cor>${UI.ops([['cultura','Cultura'],['sit','Situação'],['ha','Custo por hectare'],['prod','Produtividade'],['op','Última operação']],est.cor)}</select></label>${ps.length?`<label class="ck"><input type="checkbox" data-pastos ${est.pastos?'checked':''}><span>Mostrar pastagens</span></label>`:''}</div>
 <p class="mut">Croqui feito à mão, só para se localizar. Não é medida oficial.</p>
 <div class="duo"><div>${des.length||verP||foto?`<div class="croqui ${foto?'comfoto':''}"><svg viewBox="0 0 100 100" role="group" aria-label="Croqui dos talhões">${fundo()}${verP?ps.map(p=>`<polygon class="pasto" points="${cam(pts(p))}"/>`).join(''):''}${des.map(x=>`<a href="#talhoes-${esc(x.f.id)}" aria-label="${esc(titulo(x.f)+(P.val[x.f.id]?', '+P.val[x.f.id]:''))}"><polygon points="${cam(pts(x.f))}" style="fill:${P.cor[x.f.id]}"><title>${esc(titulo(x.f)+(P.val[x.f.id]?', '+P.val[x.f.id]:''))}</title></polygon></a>`).join('')}</svg>${verP?ps.map(p=>rot(pts(p),esc(p.nome),'fraco')).join(''):''}${des.map(x=>rot(pts(x.f),`<b>${esc(x.f.nome)}</b>${x.f.area>0?`<br>${N(x.f.area)} ha`:''}${est.cor!=='cultura'&&P.val[x.f.id]?`<br>${esc(P.val[x.f.id])}`:''}`)).join('')}</div>`:UI.vazio('Nenhum talhão desenhado ainda. Toque em Desenhar ao lado do nome e marque os cantos.')}
 <p class="mut semfoto" hidden>A foto de fundo não abriu. Os desenhos continuam guardados.</p></div>
 <div class="lado">${des.length?`<ul class="legenda">${P.leg.map(([n,c])=>`<li><i style="background:${c}"></i>${esc(n)}</li>`).join('')}${verP?'<li><i class="pasto"></i>Pastagem</li>':''}</ul>`:''}
 ${[['Sem desenho',l.filter(x=>!tem(x.f))],['No mapa',des]].filter(g=>g[1].length).map(([g,q])=>`<div class="nomes"><h3>${g}</h3>${q.map(x=>`<div class="ln"><a href="#talhoes-${esc(x.f.id)}">${esc(titulo(x.f))}<small>${esc([haTxt(x.f.area),est.cor==='sit'?sitTxt(Tal.situacao(x.f,x.s),'Situação não informada'):P.val[x.f.id]||{cultura:'Sem cultura informada',op:'Sem operação feita',ha:'Sem área ou sem gasto',prod:'Sem área ou sem colheita'}[est.cor]].filter(Boolean).join(', '))}</small></a><button data-des="${esc(x.f.id)}">${tem(x.f)?'Ajustar':'Desenhar'}</button></div>`).join('')}</div>`).join('')}
 ${assets?`<div class="ac"><label class="bt foto">${ico('mapa')}${foto?'Trocar foto de fundo':'Pôr foto aérea de fundo'}<input type="file" accept="image/*" data-foto></label>${foto?'<button data-semfoto>Tirar foto</button>':''}</div><p class="mut">Pode ser um print do mapa do celular. Serve de guia para desenhar.</p>`:''}</div></div></section>`}

/* ---------- lista ---------- */
const ORDENS={nome:['Nome'],area:['Maior área',x=>x.area],custo:['Maior custo',x=>x.c.total],cultura:['Cultura',0,x=>x.d.cultura||'\uffff'],situacao:['Situação',x=>x.st.v?Tal.SIT.length-Tal.SIT.indexOf(x.st.v):0]};
function filtra(l){
 const q=slugId(est.q),o=ORDENS[est.ord]||ORDENS.nome;
 const r=l.filter(x=>(!q||slugId(titulo(x.f)).includes(q))&&(!est.prop||(x.f.propriedade||'-')===est.prop)&&(!est.cult||(x.d.cultura||'-')===est.cult)&&(!est.sit||(x.st.v||'-')===est.sit));
 return o[1]?r.sort((a,b)=>o[1](b)-o[1](a)):o[2]?r.sort((a,b)=>o[2](a).localeCompare(o[2](b),'pt-BR')):r}
function cartao(x,sn){const li=(r,v)=>`<div><dt>${r}</dt><dd>${v}</dd></div>`,nao='<span class="mut">Não informada</span>',p=Cad.nome('properties',x.f.propriedade);
 return`<a class="card tcard" href="#talhoes-${esc(x.f.id)}"><div><b>${esc(titulo(x.f))}</b>${p?`<small>${esc(p)}</small>`:''}</div><dl>${li('Área',x.area?N(x.area)+' ha':nao)}${li('Cultura',esc([x.d.cultura,x.d.variedade].filter(Boolean).join(', '))||nao)}${li('Safra',esc(sn))}${li('Situação',x.st.v?esc(sitTxt(x.st)):nao)}${li('Custo acumulado',x.c.total?R(x.c.total):'<span class="mut">Nenhum gasto lançado</span>')}${x.ha===null?'':li('Custo por hectare',R(Math.round(x.ha)))}${x.prod===null?'':li('Sacas por hectare',N(x.prod,1))}</dl></a>`}
function lista(el){
 const todos=DB.lista('fields'),at=Tal.ativos(),arq=ordena(todos.filter(f=>f.arquivado)),s=Tal.safra(),sn=Cad.safra(s).nome;
 if(est.ed){if(Cad.talhao(est.ed.id))return editor(el);est.ed=null}
 if(!todos.length){el.innerHTML=UI.cab('Talhões')+UI.vazio('Talhão é opcional. Você pode lançar gastos, acompanhar a safra e ver os relatórios sem cadastrar nenhum. Cadastre se quiser saber o custo e as sacas de cada área.','<button class="go" data-novo>Cadastrar talhão</button><button data-varios>Cadastrar vários</button><a class="bt" href="#lavouras">Ver safras</a>');$('[data-novo]',el).onclick=()=>formTalhao();$('[data-varios]',el).onclick=formVarios;return}
 const base=at.map(f=>({...nums(f,s),st:Tal.situacao(f,s)}));
 // Opções dos filtros: só o que existe. Filtro que deixou de existir é desligado.
 const opc=(k,vals,nome,sem)=>{const u=[...new Set(vals)],o=u.filter(Boolean).map(v=>[v,nome(v)]).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'));if(u.includes(''))o.push(['-',sem]);if(est[k]&&!o.some(q=>q[0]===est[k]))est[k]='';return o};
 const props=opc('prop',base.map(x=>Cad.nome('properties',x.f.propriedade)?x.f.propriedade:''),v=>Cad.nome('properties',v),'Sem propriedade'),cults=opc('cult',base.map(x=>x.d.cultura||''),v=>v,'Não informada'),
  sits=opc('sit',base.map(x=>x.st.v),v=>Tal.SITN[v]||v,'Não informada').sort((a,b)=>(Tal.SIT.indexOf(a[0])+1||99)-(Tal.SIT.indexOf(b[0])+1||99));
 const sel=(k,rot,ops,todas)=>`<label>${rot}<select data-f="${k}">${UI.ops(ops,est[k],todas)}</select></label>`;
 el.innerHTML=UI.cab('Talhões','Área, cultura, situação e custo de cada pedaço da lavoura.','<button class="go" data-novo>Novo talhão</button><button data-varios>Cadastrar vários</button>')
 +`<div class="alterna" role="group" aria-label="Forma de ver"><button data-v="lista" aria-pressed="${est.vista==='lista'}">Lista</button><button data-v="mapa" aria-pressed="${est.vista==='mapa'}">Mapa</button></div>
 <div class="filtros-tal"><label class="q">Buscar<input type="search" data-q value="${esc(est.q)}" placeholder="Nome ou código" autocomplete="off"></label><label>Safra<select data-safra>${UI.ops(Cad.safras().map(q=>[q.id,q.nome]),s)}</select></label>${props.length>1||est.prop?sel('prop','Propriedade',props,'Todas'):''}${sel('cult','Cultura',cults,'Todas')}${sel('sit','Situação',sits,'Todas')}${est.vista==='lista'?sel('ord','Ordenar por',Object.entries(ORDENS).map(([k,o])=>[k,o[0]])):''}</div>
 <div data-res></div>`
 +(arq.length?`<section><button class="lk" data-arq>${est.arq?'Esconder':'Mostrar'} arquivados (${arq.length})</button>${est.arq?arq.map(f=>`<div class="ln"><a href="#talhoes-${esc(f.id)}">${esc(titulo(f))}</a>${UI.etq('Arquivado')}</div>`).join(''):''}</section>`:'');
 const res=$('[data-res]',el),liga=(q,fn,ev='onclick',onde=el)=>$$(q,onde).forEach(b=>b[ev]=()=>fn(b));
 // Só esta parte é redesenhada ao buscar e filtrar, para o campo de busca não perder o foco.
 const mostra=()=>{const l=filtra(base),comArea=l.filter(x=>x.area),tot=soma(l,x=>x.c.total),semT=soma(Fin.custoSafra(s).partes.filter(p=>!p.talhao),p=>p.valor),filtrado=l.length<base.length;
  res.innerHTML=!at.length?UI.vazio('Todos os talhões estão arquivados.'):!l.length?UI.vazio('Nenhum talhão com essa busca ou esses filtros.','<button data-limpa>Limpar filtros</button>')
  :UI.kpis([{rot:filtrado?'Talhões filtrados':'Talhões',val:N(l.length),sub:filtrado?'de '+base.length:''},{rot:'Área conhecida',val:comArea.length?N(soma(comArea,x=>x.area))+' ha':'Não informada',sub:l.length>comArea.length&&comArea.length?(l.length-comArea.length)+' sem área':''},{rot:'Custo acumulado',val:tot?Rk(tot):'Sem gasto',sub:'na safra '+esc(sn)}])
  +(est.vista==='mapa'?mapa(l):`<section><div class="cards">${l.map(x=>cartao(x,sn)).join('')}</div><p class="mut">O custo soma só os gastos lançados com o talhão.${semT?` Outros <a href="#lavouras-${esc(s)}">${R(semT)} da safra</a> não têm talhão informado.`:''}</p></section>`);
  liga('[data-limpa]',()=>{Object.assign(est,{q:'',prop:'',cult:'',sit:''});App.pinta()},'onclick',res);liga('[data-des]',b=>abreEditor(b.dataset.des),'onclick',res);
  liga('[data-cor]',b=>{est.cor=b.value;mostra()},'onchange',res);liga('[data-pastos]',b=>{est.pastos=b.checked;mostra()},'onchange',res);liga('[data-foto]',b=>{const a=b.files[0];b.value='';poeFoto(a)},'onchange',res);
  liga('[data-semfoto]',async()=>{if(await UI.confirma('Tirar a foto de fundo?','Os desenhos dos talhões continuam no mapa.','Tirar foto')&&await DB.salvaConf({mapaFundo:''}))UI.aviso('Foto tirada do mapa.')},'onclick',res);
  fotoFalhou(res)};
 liga('[data-novo]',()=>formTalhao());liga('[data-varios]',formVarios);liga('[data-v]',b=>{est.vista=b.dataset.v;App.pinta()});liga('[data-arq]',()=>{est.arq=!est.arq;App.pinta()});
 liga('[data-safra]',b=>{Tal.safra(b.value);App.pinta()},'onchange');liga('[data-f]',b=>{est[b.dataset.f]=b.value;mostra()},'onchange');liga('[data-q]',b=>{est.q=b.value;mostra()},'oninput');
 mostra()}

/* ---------- peças que as abas da ficha usam (casca em js/talhao.js) ---------- */
const produto=p=>esc([p.nome||Cad.nome('inventory_items',p.item)||'Produto',p.dose?(typeof p.dose==='number'?N(p.dose)+(p.un?' '+p.un+'/ha':''):p.dose):'',p.qtd?'total '+N(p.qtd)+(p.un?' '+p.un:''):''].filter(Boolean).join(', '));
function linhaTempo(l){
 return`<ol class="tempo">${l.map(o=>{const pl=o.situacao==='planejada',col=[o.sacas?N(o.sacas)+' sacas':'',o.umidade?'umidade '+N(o.umidade)+'%':'',o.impureza?'impureza '+N(o.impureza)+'%':'',o.destino].filter(Boolean),d=[o.area?N(o.area)+' ha':'',Cad.nome('machines',o.maquina),o.responsavel,o.clima].filter(Boolean);
  return`<li class="${pl?'plan':''}"><time>${D(o.data)||'Sem data'}</time><div><a href="#operacoes-${esc(o.id)}">${esc(OPS[o.tipo]||o.tipo||'Operação')}</a> ${pl?UI.etq('Planejada','ouro'):''}${(o.produtos||[]).length?`<p>${o.produtos.map(produto).join('<br>')}</p>`:''}${col.length?`<p>${esc(col.join(', '))}</p>`:''}${d.length?`<small>${esc(d.join(', '))}</small>`:''}${o.obs?`<small>${esc(o.obs)}</small>`:''}</div></li>`}).join('')}</ol>`}
// Chuva: usa as medidas do próprio talhão; se não houver, as da propriedade. Nunca soma as duas.
function chuvas(f){const de=(id,n)=>DB.lista('rain_records').filter(r=>r.local&&(r.local===id||r.local===n)),a=de(f.id,f.nome),p=f.propriedade?Cad.nome('properties',f.propriedade):'';return{l:(a.length||!p?a:de(f.propriedade,p)).sort((x,y)=>(y.data||'').localeCompare(x.data||'')),onde:a.length||!p?'neste talhão':'em '+p}}
const fimSafra=(id,s)=>feitas(id,s).find(o=>o.tipo==='colheita')?.data||'';
const caixa=p=>{const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),l=Math.max(Math.max(...xs)-x,Math.max(...ys)-y,1)*1.1;return[(x+Math.max(...xs)-l)/2,(y+Math.max(...ys)-l)/2,l,l].map(v=>v.toFixed(2)).join(' ')};

Pag.reg('talhoes',{titulo:'Talhões',menu:'lavouras',usaFiltro:false,render(el,arg){
 if(assets===undefined){assets=null;Promise.resolve(window.claude?.use?.('assets')).then(a=>{if(a){assets=a;if(App.rota[0]==='talhoes'&&!App.rota[1]&&!est.ed)App.atualiza()}}).catch(()=>{})}
 arg?Tal.ficha(el,arg):lista(el)}});
Object.assign(Tal,{formTalhao,formSafra,abreEditor,linhaTempo,produto,chuvas,fimSafra,caixa,cam,pts,tem});
}
