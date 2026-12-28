// Máquinas e frota. Frota = contas e formulários usados também por manutencoes.js, abastecimentos.js e patrimonio.js.
const Frota={
 TIPOS:['Trator','Colheitadeira','Plantadeira','Pulverizador','Implemento','Caminhão','Veículo','Outro'],
 PLURAL:{Trator:'Tratores',Colheitadeira:'Colheitadeiras',Plantadeira:'Plantadeiras',Pulverizador:'Pulverizadores',Implemento:'Implementos','Caminhão':'Caminhões','Veículo':'Veículos',Outro:'Outros'},
 SIT:[['em uso','Em uso'],['em manutenção','Em manutenção'],['parada','Parada'],['vendida','Vendida']],
 AVISO:{dias:30,h:50,km:1000}, // com quanta folga a revisão vira "próxima"
 un:m=>['Caminhão','Veículo'].includes(m?.tipo)?'km':'h',
 rotH(m){return this.un(m)==='km'?'Quilometragem':'Horímetro'},
 safra:()=>DB.conf().autoSafra?.maquinas?Cad.safraAtiva()?.id||'':'',
 nome:id=>Cad.nome('machines',id)||(id?'Máquina removida':'Máquina não informada'),
 sit:m=>UI.etq(m.arquivado?'Arquivada':(Frota.SIT.find(s=>s[0]===m.situacao)||Frota.SIT[0])[1],m.arquivado?'':{'em manutenção':'ouro',parada:'ruim',vendida:''}[m.situacao]??'bom'),
 volta:(h,n)=>`<p><a href="#${h}">Voltar para ${n}</a></p>`,
 abas:(l,v)=>`<div class="abas">${l.map(([k,n])=>`<button data-aba="${k}" aria-pressed="${k===v}">${n}</button>`).join('')}</div>`,
 erro(f,txt){const e=$('.erro',f);e.textContent=txt;e.hidden=false;e.scrollIntoView({block:'nearest'});return false},

 /* ---- horímetro ---- */
 regs:mid=>DB.lista('maintenance_records').filter(r=>r.maquina===mid),
 dataCad:m=>m.horimetroEm||(m.criadoEm?isoD(new Date(m.criadoEm)):''),
 // leituras com data, da mais antiga para a mais nova
 leituras(mid,menos){const m=Cad.maquina(mid),l=this.regs(mid).filter(r=>r.horimetro>0&&r.situacao!=='agendada'&&r.id!==menos).map(r=>({data:r.data,h:r.horimetro})).concat(DB.lista('field_operations').filter(o=>o.maquina===mid&&o.horimetro>0&&o.situacao!=='planejada'&&o.data).map(o=>({data:o.data,h:o.horimetro})));
  if(m?.horimetro>0&&this.dataCad(m))l.push({data:this.dataCad(m),h:m.horimetro});return l.sort((a,b)=>a.data.localeCompare(b.data)||a.h-b.h)},
 atual(mid){return Math.max(0,Cad.maquina(mid)?.horimetro||0,...this.leituras(mid).map(l=>l.h))},
 mostraH(m){const h=this.atual(m.id);return h?N(h,1)+' '+this.un(m):''},
 // Confere a leitura digitada com as outras; pergunta quando não bate.
 async confereH(mid,h,data,idReg){if(!h||!mid)return true;const m=Cad.maquina(mid),u=this.un(m),l=this.leituras(mid,idReg),a=Math.max(0,...l.filter(x=>x.data<=data).map(x=>x.h)),d=Math.min(Infinity,...l.filter(x=>x.data>data).map(x=>x.h));
  const p=h<a?`Já existe uma leitura maior antes desta data: ${N(a,1)} ${u}.`:h>d?`Já existe uma leitura menor depois desta data: ${N(d,1)} ${u}.`:a&&h-a>(u==='km'?30000:1500)?`A leitura anterior era ${N(a,1)} ${u}. São ${N(h-a,1)} ${u} de diferença.`:'';
  return!p||UI.confirma('Confira a leitura',p+` Você digitou ${N(h,1)} ${u}. Está certo?`,'Está certo',false)},
 // Custo por hora (ou km): gastos lançados entre a primeira e a última leitura, divididos pelas horas rodadas.
 custoHora(mid){const l=this.leituras(mid);if(l.length<2)return null;const a=l[0],b=l[l.length-1],horas=b.h-a.h;if(horas<=0||a.data===b.data)return null;const custo=Fin.total({maquina:mid,tipo:'despesa',inv:false,de:a.data,ate:b.data});if(!custo)return null;return{a,b,horas,custo,valor:Math.round(custo/horas)}},

 /* ---- custos ---- */
 grupoCusto(cat){const c=Cad.cat(cat);return cat==='maquinas-filtros'?'Filtros':cat==='maquinas-pneus'?'Pneus':{'Óleos e graxas':'Óleos e graxas','Peças':'Peças','Combustível':'Combustível','Oficina e manutenção':'Oficina'}[c.dep==='maquinas'?c.grupo:'']||'Outros gastos'},
 semMaquina:f=>Fin.filtra({...f,tipo:'despesa',dep:'maquinas'}).filter(p=>!p.maquina),
 // valor do gasto ligado, só a parte desta máquina quando o gasto é dividido
 valorTx(t,mid){const p=Fin.partes(t),m=p.filter(x=>x.maquina===mid);return soma(m.length?m:p,x=>x.valor)},
 // Põe a máquina em um gasto (ou em uma parte da divisão dele). O valor não muda.
 async vincula(t,mid,parte){if(t.rateio?.length){const i=t.rateio.findIndex(r=>!r.maquina&&(!parte||((r.cat||t.cat)===parte.cat&&r.valor===parte.valor)));if(i<0||!parte)return t;return DB.salva('financial_transactions',{id:t.id,rateio:t.rateio.map((r,j)=>j===i?{...r,maquina:mid}:r)},{motivo:'Máquina informada'})}
  return DB.salva('financial_transactions',{id:t.id,maquina:mid},{motivo:'Máquina informada'})},
 lancar(m){Lanc.form({tipo:'despesa',dep:'maquinas',maquina:m.id,safra:this.safra(),data:hoje()})},
 // Escolher um gasto já lançado. linhas: lançamentos. fn(tx) devolve false para manter aberto.
 escolheTx({titulo,sub='',linhas,vazio,fn}){let q='';const l=[...linhas].sort((a,b)=>b.data.localeCompare(a.data));
  UI.dialogo(`<div class="cab"><h2>${esc(titulo)}</h2><button data-c>Fechar</button></div>${sub?`<p class="mut">${sub}</p>`:''}${l.length>6?'<p><input type="search" aria-label="Procurar gasto" placeholder="Procurar por nome ou valor"></p>':''}<div data-l></div>`,d=>{
   const pinta=()=>{const v=l.filter(t=>slugId(t.desc+' '+Cad.cat(t.cat).nome+' '+(t.pessoa||'')+' '+R(t.valor)).includes(slugId(q)));$('[data-l]',d).innerHTML=v.slice(0,40).map(t=>`<div class="ln"><span>${esc(t.desc)}<br><small>${D(t.data)}, ${esc(Cad.cat(t.cat).nome)}${t.maquina?', '+esc(Frota.nome(t.maquina)):''}</small><br><b>${R(t.valor)}</b></span><button data-tx="${esc(t.id)}">Ligar</button></div>`).join('')+(v.length>40?'<p class="mut">Mostrando 40. Use a procura para achar os outros.</p>':'')||UI.vazio(vazio||'Nenhum gasto encontrado.');
    $$('[data-tx]',d).forEach(b=>b.onclick=async()=>{b.disabled=true;if(await fn(Fin.pega(b.dataset.tx))===false)b.disabled=false;else d.close()})};
   const s=$('input',d);if(s)s.oninput=()=>{q=s.value;pinta()};pinta()})},

 /* ---- abastecimento e consumo ---- */
 ehComb(cat){return Cad.cat(cat).dep==='maquinas'&&Cad.cat(cat).grupo==='Combustível'&&cat!=='maquinas-arla'},
 tanques(todos){return DB.lista('inventory_items').filter(i=>this.ehComb(i.cat)&&(todos||!i.arquivado))},
 movDe:id=>DB.lista('inventory_movements').filter(m=>m.op===id),
 // Abastecimentos registrados mais as saídas de combustível dadas direto no estoque. Do mais antigo para o mais novo.
 abast(mid){const rs=DB.lista('maintenance_records').filter(r=>r.tipo==='abastecimento'),ids=new Set(rs.map(r=>r.id)),tq=new Set(this.tanques(true).map(i=>i.id));
  return[...rs.map(r=>({id:r.id,data:r.data,maquina:r.maquina||'',litros:r.litros||0,h:r.horimetro||0,safra:r.safra||'',tx:r.tx,criadoEm:r.criadoEm||'',origem:r.origem||(r.tx?'posto':this.movDe(r.id).length?'tanque':'registro'),r})),
   ...DB.lista('inventory_movements').filter(m=>m.tipo==='saida'&&tq.has(m.item)&&!ids.has(m.op)).map(m=>({id:m.id,data:m.data,maquina:m.maquina||'',litros:m.qtd,h:0,safra:m.safra||'',criadoEm:m.criadoEm||'',origem:'estoque',item:m.item}))]
   .filter(x=>mid===undefined||x.maquina===mid).sort((a,b)=>a.data.localeCompare(b.data)||a.criadoEm.localeCompare(b.criadoEm))},
 // Litros colocados depois de uma leitura até a seguinte, divididos pelas horas entre elas. Trecho com litros faltando fica de fora.
 consumo(mid){const km=this.un(Cad.maquina(mid))==='km',por={};let h0=0,lit=0,ok=true,L=0,H=0;
  for(const x of this.abast(mid)){if(h0){lit+=x.litros;if(!x.litros)ok=false}if(!x.h)continue;if(!h0){h0=x.h;continue}const dh=x.h-h0;if(dh<=0)continue;if(ok&&lit>0){por[x.id]=km?dh/lit:lit/dh;L+=lit;H+=dh}h0=x.h;lit=0;ok=true}
  return{por,media:H?(km?H/L:L/H):0,litros:L,horas:H,un:km?'km/L':'L/h'}},

 /* ---- revisões ---- */
 // O que está por fazer: agendadas e "próxima" das já feitas. -> [{r,maq,data,hor,estado,txt}]
 previstas(mid){const o={vencida:0,proxima:1,ok:2};return DB.lista('maintenance_records').filter(r=>r.tipo!=='abastecimento'&&(mid===undefined||r.maquina===mid)&&(r.situacao==='agendada'||r.proximaData||r.proximoHorimetro>0)).map(r=>{
   const maq=Cad.maquina(r.maquina),u=this.un(maq),data=r.proximaData||(r.situacao==='agendada'?r.data:'')||'',hor=r.proximoHorimetro||0,at=this.atual(r.maquina),dias=data?diasEntre(hoje(),data):null,falta=hor&&at?hor-at:null;
   const estado=(dias!==null&&dias<0)||(falta!==null&&falta<=0)?'vencida':(dias!==null&&dias<=this.AVISO.dias)||(falta!==null&&falta<=this.AVISO[u])?'proxima':'ok';
   const txt=[data&&D(data)+(dias<0?` (passou ${-dias} ${dias===-1?'dia':'dias'})`:dias===0?' (hoje)':` (em ${dias} ${dias===1?'dia':'dias'})`),hor&&`${N(hor,1)} ${u}`+(falta===null?' (sem leitura atual)':falta<=0?` (passou ${N(-falta,1)} ${u})`:` (faltam ${N(falta,1)} ${u})`)].filter(Boolean).join(' ou ')||'Sem data marcada';
   return{r,maq,data,hor,dias,falta,estado,txt}}).filter(x=>!x.maq?.arquivado&&x.maq?.situacao!=='vendida').sort((a,b)=>o[a.estado]-o[b.estado]||(a.data||'9999').localeCompare(b.data||'9999')||(a.falta??1e9)-(b.falta??1e9))},
 etqPrev:p=>p.estado==='ok'?UI.etq('No prazo','bom'):UI.etq(p.estado==='vencida'?'Vencida':'Próxima',p.estado==='vencida'?'ruim':'ouro'),
 // Peças, filtros e óleos usados: das manutenções e das saídas de estoque para a máquina.
 itensUsados(mid){const rs=this.regs(mid).filter(r=>r.tipo!=='abastecimento'&&r.situacao!=='agendada'),ids=new Set(DB.lista('maintenance_records').map(r=>r.id)),comb=new Set(this.tanques(true).map(i=>i.id)),m=new Map;
  const pe=(item,nome,qtd,data)=>{const it=DB.pega('inventory_items',item),k=item||'n-'+slugId(nome),x=m.get(k)||{item:it?item:'',nome:it?.nome||nome||'Item removido',un:it?.un||'',qtd:0,data:''};x.qtd+=qtd||0;if(data>x.data)x.data=data;m.set(k,x)};
  for(const r of rs)for(const i of r.itens||[])pe(i.item,i.nome,i.qtd,r.data);
  for(const v of DB.lista('inventory_movements'))if(v.tipo==='saida'&&v.maquina===mid&&!ids.has(v.op)&&!comb.has(v.item))pe(v.item,'',v.qtd,v.data);
  return[...m.values()].sort((a,b)=>b.data.localeCompare(a.data))},

 /* ---- documentos ---- */
 docs(reg,txs){const s=new Set(txs.map(t=>t.id)),d2=new Set([...(reg.docs||[]),...txs.flatMap(t=>t.docs||[])]);return DB.lista('documents').filter(d=>d2.has(d.id)||s.has(d.tx))},
 secDocs(reg,txs){const l=this.docs(reg,txs);return`<section><div class="cab"><h2>Documentos</h2><button data-doc>Ligar documento</button></div>${UI.tabela([{t:'Documento',p:1,c:d=>esc(d.nome)},{t:'Data',c:d=>D(d.data)},{t:'Vencimento',c:d=>D(d.venc)},{t:'Origem',c:d=>(reg.docs||[]).includes(d.id)?`<button class="lk" data-desdoc="${esc(d.id)}">Desligar</button>`:'Veio de um lançamento'}],l,{ir:d=>'documentos-'+d.id,id:'docs',vazio:'Nenhum documento ligado. Guarde o arquivo em <a href="#documentos">Documentos</a> e ligue aqui.'})}</section>`},
 ligaDocs(el,col,reg){const b=$('[data-doc]',el);if(b)b.onclick=()=>{const l=DB.lista('documents').filter(d=>!(reg.docs||[]).includes(d.id));if(!l.length)return UI.aviso('Não há documento guardado para ligar. Guarde primeiro em Documentos.');
   UI.form({titulo:'Ligar documento',campos:[{id:'doc',rot:'Documento',tipo:'select',vazio:'Escolha',ops:l.map(d=>[d.id,d.nome+(d.data?', '+D(d.data):'')]),obrig:1,largo:1}],rotSalvar:'Ligar',salvar:async v=>{const a=DB.pega(col,reg.id);return!!await DB.salva(col,{id:reg.id,docs:[...(a.docs||[]),v.doc]})}})};
  $$('[data-desdoc]',el).forEach(b=>b.onclick=()=>DB.salva(col,{id:reg.id,docs:(reg.docs||[]).filter(x=>x!==b.dataset.desdoc)}))},

 /* ---- cadastro ---- */
 formMaquina(m={}){const novo=!m.id,extra=['marca','modelo','ano','serie','situacao','obs'];
  UI.form({titulo:novo?'Nova máquina':'Editar máquina',sub:novo?'Só o nome e o tipo são necessários.':'',campos:[
   {id:'nome',rot:'Nome',val:m.nome,obrig:1,ph:'Como você chama a máquina'},{id:'tipo',rot:'Tipo',tipo:'select',ops:this.TIPOS.map(t=>[t,t]),val:m.tipo,vazio:'Escolha',obrig:1},
   {id:'horimetro',rot:'Horímetro ou km de hoje',tipo:'numero',val:m.horimetro,dica:'Opcional'},{id:'marca',rot:'Marca',val:m.marca},{id:'modelo',rot:'Modelo',val:m.modelo},{id:'ano',rot:'Ano',tipo:'numero',val:m.ano},{id:'serie',rot:'Número de série',val:m.serie},
   Faz.campo(m.propriedade,novo),{id:'situacao',rot:'Situação',tipo:'select',ops:this.SIT,val:m.situacao||'em uso'},{id:'obs',rot:'Observações',tipo:'area',val:m.obs,largo:1}],
   extra:novo?'<p class="ac"><button type="button" class="lk" data-extra>Mais dados (opcional)</button></p>':'',
   aoAbrir:f=>{if(!novo)return;const l=extra.map(k=>f.elements[k].closest('label'));l.forEach(x=>x.hidden=true);$('[data-extra]',f).onclick=e=>{l.forEach(x=>x.hidden=false);e.target.closest('p').hidden=true}},
   salvar:async(v,f)=>{if(v.horimetro<0)return Frota.erro(f,'O horímetro não pode ser negativo.');if(DB.lista('machines').some(x=>x.id!==m.id&&slugId(x.nome)===slugId(v.nome)))return Frota.erro(f,'Já existe uma máquina com esse nome.');
    if(v.horimetro!==(m.horimetro??null)&&v.horimetro)v.horimetroEm=hoje();const r=await DB.salva('machines',{...v,id:m.id});if(!r)return false;UI.aviso('Máquina salva.');if(novo)App.ir('maquinas-'+r.id)}})},
 // Tem algo ligado? Então não apaga, só arquiva.
 usos(id){const c=['maintenance_records','inventory_movements','field_operations','tasks','assets_farm'].reduce((s,k)=>s+DB.lista(k).filter(x=>x.maquina===id).length,0);return c+new Set(Fin.filtra({maquina:id}).map(p=>p.tx.id)).size+(Fin.todos().some(t=>t.maquina===id)?1:0)+(Cad.maquina(id)?.docs?.length||0)},
 async tira(m){if(m.arquivado){if(await DB.salva('machines',{id:m.id,arquivado:false}))UI.aviso('Máquina de volta à frota.');return}
  if(this.usos(m.id)){if(await UI.confirma('Arquivar '+m.nome+'?','Esta máquina tem gastos ou registros ligados, por isso não pode ser apagada. Arquivada, ela sai da lista e o histórico continua guardado.','Arquivar',false)&&await DB.salva('machines',{id:m.id,arquivado:true}))UI.aviso('Máquina arquivada.');return}
  if(await UI.confirma('Apagar '+m.nome+'?','Não há nenhum registro ligado a ela.','Apagar')&&await DB.apaga('machines',m.id)){UI.aviso('Máquina apagada.');App.ir('maquinas')}},
 // Apaga manutenção ou abastecimento: devolve o estoque e pergunta sobre o gasto.
 async apagaReg(r,depois){const t=r.tx&&Fin.pega(r.tx),mv=this.movDe(r.id),est=mv.length?' O que saiu do estoque volta para o saldo.':'';
  const faz=async comGasto=>{for(const m of mv)if(!await DB.apaga('inventory_movements',m.id,{motivo:'Registro de máquina apagado'}))return;if(comGasto&&!await Fin.excluir(t.id,'Apagado junto com o registro da máquina'))return;if(await DB.apaga('maintenance_records',r.id)){
   // a revisão que este registro cumpria volta para a agenda
   for(const x of DB.lista('maintenance_records').filter(x=>x.proximaFeita===r.id))await DB.salva('maintenance_records',{id:x.id,proximaData:x.proximaAntes?.data||'',proximoHorimetro:x.proximaAntes?.h||null,proximaFeita:'',proximaAntes:null});
   UI.aviso('Registro apagado.');depois?.()}};
  if(!t){if(await UI.confirma('Apagar este registro?','O registro sai do histórico da máquina.'+est,'Apagar'))await faz(false);return}
  UI.dialogo(`<h2>Apagar este registro?</h2><p>Há um gasto ligado: ${esc(t.desc)}, ${R(t.valor)}.${est} O que fazer com o gasto?</p><div class="ac fim"><button data-c>Cancelar</button><button class="perigo" data-g>Apagar também o gasto</button><button class="go" data-r>Manter o gasto</button></div>`,d=>{$('[data-r]',d).onclick=()=>{d.close();faz(false)};$('[data-g]',d).onclick=()=>{d.close();faz(true)}})}
};

{
let aba='resumo',verArq=false,ultima='',loteMaq='';
const marcados=new Set();

function lista(el){
 const f=App.f(),todas=DB.lista('machines'),ativas=todas.filter(m=>!m.arquivado),arq=todas.filter(m=>m.arquivado),sem=Frota.semMaquina(f),prev=Frota.previstas(),venc=prev.filter(p=>p.estado==='vencida').length,prox=prev.filter(p=>p.estado==='proxima').length;
 const cols=[{t:'Máquina',p:1,c:m=>`${esc(m.nome)}<small>${esc([m.marca,m.modelo,m.ano].filter(Boolean).join(' '))}</small>`},{t:'Horímetro ou km',c:m=>Frota.mostraH(m)||'<span class="mut">Sem leitura</span>'},
  {t:'Próxima revisão',c:m=>{const p=prev.find(x=>x.r.maquina===m.id);return p?`${p.estado==='ok'?'':Frota.etqPrev(p)+' '}${esc(p.txt)}`:'<span class="mut">Nada marcado</span>'}},{t:'Situação',c:Frota.sit},{t:'Custo no período',n:1,c:m=>`<b>${R(Fin.total({...f,maquina:m.id,tipo:'despesa',inv:false}))}</b>`}];
 const tipos=[...Frota.TIPOS,...new Set(todas.map(m=>m.tipo).filter(t=>!Frota.TIPOS.includes(t)))],ord=l=>[...l].sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR',{numeric:true}));
 el.innerHTML=UI.cab('Máquinas e frota',esc(App.fTexto()),'<button class="go" data-nova>Nova máquina</button>')
 +UI.kpis([{rot:'Máquinas na frota',val:ativas.length},{rot:'Gastos com máquinas',val:Rk(Fin.total({...f,dep:'maquinas',tipo:'despesa'})),sub:'Sem contar compra de máquina',ir:'categorias-d-maquinas'},{rot:'Sem máquina informada',val:Rk(soma(sem,p=>p.valor)),sub:sem.length?sem.length+(sem.length===1?' gasto':' gastos'):'Tudo informado',ir:'maquinas-sem'},{rot:'Revisões',val:venc?venc+(venc===1?' vencida':' vencidas'):prox?prox+(prox===1?' próxima':' próximas'):'Em dia',tom:venc?'ruim':prox?'ouro':'',sub:prev.length?'Ver a agenda':'Nenhuma marcada',ir:'manutencoes'}])
 +(ativas.length?tipos.map(t=>[t,ord(ativas.filter(m=>m.tipo===t))]).filter(x=>x[1].length).map(([t,l])=>`<section><h2>${esc(Frota.PLURAL[t]||t||'Sem tipo')}</h2>${UI.tabela(cols,l,{ir:m=>'maquinas-'+m.id,id:'fr-'+slugId(t)})}</section>`).join(''):UI.vazio('Nenhuma máquina na frota. Cadastre a primeira com o nome e o tipo. Os gastos já lançados podem ser ligados a ela depois.','<button data-nova>Cadastrar máquina</button>'))
 +(arq.length?`<section><button class="lk" data-arq>${verArq?'Esconder':'Mostrar'} arquivadas (${arq.length})</button>${verArq?UI.tabela(cols,ord(arq),{ir:m=>'maquinas-'+m.id,id:'fr-arq'}):''}</section>`:'');
 $$('[data-nova]',el).forEach(b=>b.onclick=()=>Frota.formMaquina());const a=$('[data-arq]',el);if(a)a.onclick=()=>{verArq=!verArq;App.pinta()}}

function semMaquina(el){const l=Frota.semMaquina(App.f()).sort((a,b)=>b.data.localeCompare(a.data)),ms=DB.lista('machines').some(m=>!m.arquivado);
 // cada linha é um gasto ou uma parte sem máquina de um gasto dividido
 const vez={},chave=l.map(p=>{const k=p.tx.id+'|'+p.cat+'|'+p.valor;return k+'|'+(vez[k]=(vez[k]||0)+1)});
 for(const k of marcados)if(!chave.includes(k))marcados.delete(k);
 el.innerHTML=Frota.volta('maquinas','Máquinas')+UI.cab('Gastos sem máquina informada',esc(App.fTexto())+'. Informar a máquina é opcional: estes gastos já contam nos totais da fazenda.')
 +(ms||!l.length?'':UI.vazio('Para ligar um gasto a uma máquina, cadastre a máquina primeiro.','<button data-nova>Cadastrar máquina</button>'))
 +(ms&&l.length?`<p class="mut">Marque vários gastos para ligar todos de uma vez, ou escolha a máquina em cada linha.</p><div class="ac lote"><button data-todos></button><select data-lm aria-label="Máquina para os gastos marcados">${UI.opsDe('machines',loteMaq,'Escolha a máquina')}</select><button class="go" data-ligar></button></div>`:'')
 +UI.tabela([...(ms?[{t:'Marcar',c:p=>{const i=l.indexOf(p);return`<label class="marca"><input type="checkbox" data-m="${i}" ${marcados.has(chave[i])?'checked':''} aria-label="Marcar ${esc(p.tx.desc)}"></label>`}}]:[]),{t:'Gasto',p:1,c:p=>`${esc(p.tx.desc)}<small>${esc(Cad.cat(p.cat).nome)}${p.tx.rateio?.length?', parte de um gasto dividido':''}</small>`},{t:'Data',c:p=>D(p.data)},{t:'Valor',n:1,c:p=>`<b>${R(p.valor)}</b>`},...(ms?[{t:'Máquina',c:p=>`<select data-v="${l.indexOf(p)}" aria-label="Máquina de ${esc(p.tx.desc)}">${UI.opsDe('machines','','Não informada')}</select>`}]:[])],l,{ir:p=>'lancamento-'+p.tx.id,id:'semmaq',vazio:'Todos os gastos de Máquinas neste período já têm a máquina informada.'});
 const n=$('[data-nova]',el);if(n)n.onclick=()=>Frota.formMaquina();
 // liga as linhas escolhidas e oferece desfazer
 const ligar=async(idx,mid)=>{const antes=new Map;let ok=0;for(const i of idx){const p=l[i],t=Fin.pega(p.tx.id);if(!t)continue;if(!antes.has(t.id))antes.set(t.id,t);if(!await Frota.vincula(t,mid,t.rateio?.length?p:null))break;ok++;marcados.delete(chave[i])}
  if(ok)UI.aviso((ok===1?'1 gasto ligado a ':ok+' gastos ligados a ')+Frota.nome(mid)+'.','',{rot:'Desfazer',fn:async()=>{for(const t of antes.values())await DB.salva('financial_transactions',t.rateio?.length?{id:t.id,rateio:t.rateio}:{id:t.id,maquina:''})}});document.activeElement?.blur();App.atualiza();return ok};
 $$('[data-v]',el).forEach(s=>s.onchange=async()=>{if(!s.value)return;s.disabled=true;if(!await ligar([+s.dataset.v],s.value)){s.disabled=false;s.value=''}});
 const bt=$('[data-ligar]',el);if(!bt)return;const tb=$('[data-todos]',el),cxs=$$('[data-m]',el);
 const rotulos=()=>{bt.textContent=marcados.size?`Ligar ${marcados.size} ${marcados.size===1?'marcado':'marcados'}`:'Ligar marcados';tb.textContent=cxs.every(c=>c.checked)?'Desmarcar todos':'Marcar todos'};
 cxs.forEach(c=>c.onchange=()=>{c.checked?marcados.add(chave[+c.dataset.m]):marcados.delete(chave[+c.dataset.m]);rotulos()});
 tb.onclick=()=>{const v=!cxs.every(c=>c.checked);cxs.forEach(c=>{c.checked=v;v?marcados.add(chave[+c.dataset.m]):marcados.delete(chave[+c.dataset.m])});rotulos()};
 $('[data-lm]',el).onchange=e=>loteMaq=e.target.value;
 bt.onclick=async()=>{const idx=chave.map((k,i)=>marcados.has(k)?i:-1).filter(i=>i>=0);if(!idx.length)return UI.aviso('Marque pelo menos um gasto.','erro');if(!loteMaq)return UI.aviso('Escolha a máquina.','erro');bt.disabled=true;await ligar(idx,loteMaq);bt.disabled=false};
 rotulos()}

function ficha(el,id){const m=Cad.maquina(id);if(!m){el.innerHTML=UI.cab('Máquina')+UI.vazio('Esta máquina não foi encontrada. Ela pode ter sido apagada.','<a class="bt" href="#maquinas">Ver máquinas</a>');return}
 if(ultima!==id){aba='resumo';ultima=id}
 const f=App.f(),u=Frota.un(m),ps=Fin.filtra({...f,maquina:id}),gastos=ps.filter(p=>p.tipo==='despesa'&&p.dep!=='patrimonio'),inv=ps.filter(p=>p.tipo==='despesa'&&p.dep==='patrimonio'),ch=Frota.custoHora(id),cs=Frota.consumo(id),h=Frota.mostraH(m),prev=Frota.previstas(id),bem=DB.lista('assets_farm').find(b=>b.maquina===id);
 const txs=[...new Set(Fin.filtra({maquina:id}).map(p=>p.tx))],ab=Frota.abast(id),tanque=soma(ab.filter(x=>x.origem==='tanque'||x.origem==='estoque'),x=>x.litros);
 const abre=(rot,k)=>`<button class="lk" data-aba="${k}">${rot}</button>`;
 const resumo=()=>{const g=agrupa(gastos,p=>Frota.grupoCusto(p.cat),p=>p.valor),dados=[['Tipo',m.tipo],['Marca',m.marca],['Modelo',m.modelo],['Ano',m.ano],['Número de série',m.serie],['Observações',m.obs]].filter(x=>x[1]);
  return`<div class="duo"><section><h2>Custos por categoria</h2>${g.length?UI.barras(g):UI.vazio('Nenhum gasto desta máquina no período.')}${tanque?`<p class="mut">Além disso, ${N(tanque)} L saíram do tanque da fazenda para esta máquina. Esse combustível já virou gasto na compra e não é somado de novo.</p>`:''}${inv.length?`<p class="mut">Compra e parcelas da máquina no período: ${R(soma(inv,p=>p.valor))}. É investimento e fica fora destes custos.</p>`:''}</section>
  <section><h2>Próximas revisões</h2>${prev.length?prev.slice(0,4).map(p=>`<div class="ln"><span><a href="#manutencoes-${esc(p.r.id)}">${esc(p.r.descricao||'Manutenção')}</a><br><small>${esc(p.txt)}</small></span>${Frota.etqPrev(p)}</div>`).join(''):UI.vazio('Nada marcado. Ao registrar uma manutenção, informe quando será a próxima.')}</section></div>
  <div class="duo"><section><h2>Contas de uso</h2><p>${ch?`<b>${R(ch.valor)} por ${u==='km'?'km':'hora'}.</b> Conta: ${R(ch.custo)} de gastos lançados de ${D(ch.a.data)} a ${D(ch.b.data)}, divididos por ${N(ch.horas,1)} ${u} (de ${N(ch.a.h,1)} a ${N(ch.b.h,1)}). Combustível do tanque e compra da máquina não entram.`:`O custo por ${u==='km'?'km':'hora'} aparece quando houver duas leituras do ${u==='km'?'hodômetro':'horímetro'} em datas e valores diferentes, com gastos lançados entre elas. Hoje ${Frota.leituras(id).length===1?'há uma leitura com data':Frota.leituras(id).length?'há '+Frota.leituras(id).length+' leituras, sem intervalo com gasto':'faltam leituras com data'}.`}</p>
  <p>${cs.media?`<b>${N(cs.media)} ${cs.un}.</b> Conta: ${u==='km'?`${N(cs.horas,1)} km divididos por ${N(cs.litros)} L`:`${N(cs.litros)} L divididos por ${N(cs.horas,1)} h`}, entre abastecimentos com leitura. Fica mais certo enchendo o tanque toda vez.`:'O consumo médio aparece depois de dois abastecimentos com litros e leitura.'}</p></section>
  <section><h2>Dados da máquina</h2>${dados.map(([a,b])=>`<div class="ln"><span class="mut">${a}</span><span>${esc(b)}</span></div>`).join('')}<div class="ln"><span class="mut">Patrimônio</span>${bem?`<a href="#patrimonio-${esc(bem.id)}">${esc(bem.nome)}</a>`:'<button class="lk" data-bem>Registrar como bem</button>'}</div><p class="ac"><button data-ed>Editar dados</button><button class="${m.arquivado?'':'perigo'}" data-tira>${m.arquivado?'Voltar para a frota':Frota.usos(id)?'Arquivar':'Apagar'}</button></p></section></div>`};
 const itens=Frota.itensUsados(id);
 const corpo={resumo,
  manut:()=>`<section><h2>Manutenções</h2>${Frota.tabManut(Frota.regs(id).filter(r=>r.tipo!=='abastecimento'),true)}</section>${itens.length?`<section><h2>Filtros, óleos e peças usados</h2>${UI.tabela([{t:'Item',p:1,c:i=>i.item?`<a href="#estoque-${esc(i.item)}">${esc(i.nome)}</a>`:esc(i.nome)},{t:'Quantidade',c:i=>i.qtd?N(i.qtd)+' '+esc(i.un):''},{t:'Último uso',c:i=>D(i.data)}],itens,{id:'usados'})}</section>`:''}`,
  abast:()=>`<section><h2>Abastecimentos</h2>${Frota.tabAbast([...ab].reverse(),true)}</section>`,
  lanc:()=>`<section><h2>Lançamentos</h2><p class="mut">${esc(App.fTexto())}. Quando um gasto é dividido, aparece só a parte desta máquina.</p>${UI.tabTx(ps,{id:'txm'})}</section>`,
  docs:()=>Frota.secDocs(m,txs)};
 el.innerHTML=Frota.volta('maquinas','Máquinas')+UI.cab(esc(m.nome),`${Frota.sit(m)} ${esc([m.tipo,m.marca,m.modelo,m.ano].filter(Boolean).join(', '))}`,'<button class="go" data-gasto>Lançar gasto</button><button data-man>Registrar manutenção</button><button data-aba2>Abastecer</button>')
 +UI.kpis([{rot:Frota.rotH(m),val:h||'Sem leitura',sub:h?'Maior leitura registrada':'Informe ao abastecer'},{rot:'Custo no período',val:Rk(soma(gastos,p=>p.valor)),sub:esc(App.fTexto())},{rot:u==='km'?'Custo por km':'Custo por hora',val:ch?R(ch.valor):'Falta leitura',sub:ch?`${D(ch.a.data)} a ${D(ch.b.data)}`:'Precisa de leituras e gastos'},{rot:'Consumo médio',val:cs.media?N(cs.media)+' '+cs.un:'Falta registro',sub:cs.media?N(cs.litros)+' L medidos':'Precisa de dois abastecimentos'}])
 +Frota.abas([['resumo','Resumo'],['manut','Manutenções'],['abast','Abastecimentos'],['lanc','Lançamentos'],['docs','Documentos']],aba)+corpo[aba]();
 $$('[data-aba]',el).forEach(b=>b.onclick=()=>{aba=b.dataset.aba;App.pinta()});
 $('[data-gasto]',el).onclick=()=>Frota.lancar(m);$('[data-man]',el).onclick=()=>Frota.formManut({maquina:id});$('[data-aba2]',el).onclick=()=>Frota.formAbast({maquina:id});
 if(aba==='resumo'){$('[data-ed]',el).onclick=()=>Frota.formMaquina(m);$('[data-tira]',el).onclick=()=>Frota.tira(m);const b=$('[data-bem]',el);if(b)b.onclick=()=>Frota.formBem({nome:m.nome,tipo:u==='km'?'veiculo':'maquina',maquina:id})}
 Frota.ligaTabs(el);Frota.ligaDocs(el,'machines',m)}

Pag.reg('maquinas',{titulo:'Máquinas',menu:'maquinas',usaFiltro:true,render(el,arg){arg==='sem'?semMaquina(el):arg?ficha(el,arg):lista(el)}});
}
