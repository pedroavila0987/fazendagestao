// Abastecimentos: três origens. Tanque da fazenda = baixa de estoque; posto = um lançamento; só registrar = nem um nem outro.
{
const ORIG={tanque:'Tanque da fazenda',posto:'Posto',registro:'Só registro',estoque:'Saída no estoque'};

Frota.tabAbast=(l,semMaq)=>{const cons={};for(const m of new Set(l.map(x=>x.maquina)))if(m)Object.assign(cons,Object.fromEntries(Object.entries(Frota.consumo(m).por).map(([k,v])=>[k,N(v)+' '+Frota.consumo(m).un])));
 return UI.tabela([{t:'Abastecimento',p:1,c:x=>semMaq?D(x.data):`${esc(Frota.nome(x.maquina))}<small>${D(x.data)}</small>`},{t:'Litros',n:1,c:x=>x.litros?N(x.litros)+' L':'<span class="mut">Não informado</span>'},{t:'Leitura',c:x=>x.h?N(x.h,1)+' '+Frota.un(Cad.maquina(x.maquina)):''},{t:'Consumo',c:x=>cons[x.id]||''},{t:'Origem',c:x=>x.origem==='estoque'?`<a href="#estoque-${esc(x.item)}">${ORIG.estoque}</a>`:ORIG[x.origem]},{t:'Gasto',c:x=>{const t=x.tx&&Fin.pega(x.tx);return t?`<a href="#lancamento-${esc(t.id)}">${R(Frota.valorTx(t,x.maquina))}</a>`:''}},{t:'Ação',c:x=>x.r?`<button data-ab="${esc(x.id)}">Editar</button>`:''}],l,{id:'abast',vazio:'Nenhum abastecimento registrado ainda.'})};
Frota.ligaTabs=el=>$$('[data-ab]',el).forEach(b=>b.onclick=()=>Frota.formAbast(DB.pega('maintenance_records',b.dataset.ab)));

Frota.formAbast=(r={})=>{
 // os códigos nascem com o formulário: tentar salvar de novo não duplica nada
 const edita=!!r.id,idReg=r.id||novoId(),idTx=novoId(),mov=edita?Frota.movDe(r.id)[0]:null,idMov=mov?.id||idReg+'-t',tq=Frota.tanques().filter(i=>!i.un||/^l/i.test(i.un)||i.id===mov?.item),org=edita?(r.origem||(r.tx?'posto':mov?'tanque':'registro')):tq.length?'tanque':'posto',t0=edita&&r.tx?Fin.pega(r.tx):null;let ciente=false;
 const livres=Frota.livres(r.id).filter(t=>Frota.ehComb(t.cat)&&!t.item&&!t.rateio?.length).sort((a,b)=>b.data.localeCompare(a.data)).slice(0,40);
 const op=(k,n,d)=>`<label class="ck w"><input type="radio" name="origem" value="${k}" ${k===org?'checked':''}><span>${n}<small>${d}</small></span></label>`;
 UI.form({titulo:edita?'Editar abastecimento':'Abastecer',campos:[
  {html:edita?`<p class="w mut">Origem: ${ORIG[org]}.${t0?` O valor é alterado no <a href="#lancamento-${esc(t0.id)}">lançamento de ${R(t0.valor)}</a>.`:''}</p>`:op('tanque','Do tanque da fazenda','Dá baixa no estoque. Não cria gasto, porque o combustível já foi pago na compra.')+op('posto','No posto, com pagamento','Cria um gasto no Financeiro. Não mexe no estoque.')+op('registro','Só registrar','Guarda litros e leitura. Não cria gasto nem mexe no estoque.')},
  {id:'maquina',rot:'Máquina',tipo:'maquina',val:r.maquina,vazio:'Não informada'},{id:'litros',rot:'Litros',tipo:'numero',val:r.litros},{id:'horimetro',rot:'Horímetro ou km',tipo:'numero',val:r.horimetro,dica:'Com ele o consumo é calculado'},{id:'data',rot:'Data',tipo:'data',val:r.data||hoje(),obrig:1},
  {id:'item',rot:'Tanque',tipo:'select',ops:tq.map(i=>[i.id,`${i.nome} (saldo ${N(Est.posicao(i.id).saldo)} L)`]),val:mov?.item||tq[0]?.id,largo:1},
  {html:`<p class="w mut" data-semtq>O tanque ainda não está no estoque. Cadastre o item Diesel em litros em <a href="#estoque">Estoque</a> e registre a compra nele.</p>`},
  {id:'gasto',rot:'Gasto',tipo:'select',largo:1,ops:[['','Lançar um gasto novo'],...livres.map(t=>[t.id,`Já lancei: ${D(t.data)}, ${t.desc}, ${R(t.valor)}`])]},
  {id:'valor',rot:'Valor pago',tipo:'dinheiro'},{id:'cat',rot:'Combustível',tipo:'select',ops:[['maquinas-diesel','Diesel'],['maquinas-gasolina-e-etanol','Gasolina ou etanol']],val:'maquinas-diesel'},
  {id:'pago',rot:'Já foi pago',tipo:'check',val:true},{id:'conta',rot:'Conta usada',tipo:'conta'},{id:'vencimento',rot:'Vencimento',tipo:'data'},
  {id:'safra',rot:'Safra',tipo:'safra',val:edita?r.safra:Frota.safra()},{id:'obs',rot:'Observação',val:r.obs}],
  excluir:edita?async()=>{Frota.apagaReg(r,()=>{const d=$('#dlg');if(d.open)d.close()});return false}:null,rotExcluir:'Apagar',
  aoAbrir:f=>{const e=f.elements,ver=(k,s)=>e.namedItem(k).closest('label').hidden=!s;const troca=()=>{const o=edita?org:e.origem.value,novo=!edita&&o==='posto'&&!e.gasto.value;ver('item',o==='tanque'&&tq.length);$('[data-semtq]',f).hidden=!(o==='tanque'&&!tq.length);ver('gasto',!edita&&o==='posto'&&livres.length);for(const k of['valor','cat','pago'])ver(k,novo);ver('conta',novo&&e.pago.checked);ver('vencimento',novo&&!e.pago.checked);ver('safra',o!=='posto'||novo)};
   f.addEventListener('change',troca);$$('a',f).forEach(a=>a.addEventListener('click',()=>$('#dlg').close()));troca()},
  salvar:async(v,f)=>{const o=edita?org:f.elements.origem.value,mq=v.maquina,L=v.litros||0,ex=!edita&&o==='posto'&&v.gasto?Fin.pega(v.gasto):null,novo=!edita&&o==='posto'&&!v.gasto;
   if(v.data>hoje())return Frota.erro(f,'A data do abastecimento ainda não chegou.');
   if(L<0||(o!=='posto'&&!(L>0)))return Frota.erro(f,'Informe os litros.');if(o==='tanque'&&!v.item)return Frota.erro(f,'Cadastre o tanque no estoque ou escolha outra origem.');if(novo&&!(v.valor>0))return Frota.erro(f,'Informe o valor pago.');
   if(!await Frota.confereH(mq,v.horimetro,v.data,r.id))return false;
   if(o==='tanque'){const s=Est.posicao(v.item).saldo+(mov?.item===v.item?mov.qtd:0);if(L>s&&!await UI.confirma('Tanque com menos do que isso',`O sistema mostra ${N(s)} L no tanque e você informou ${N(L)} L. O saldo vai ficar negativo até lançar a compra que falta.`,'Salvar mesmo assim',false))return false}
   let tx=r.tx||'';
   if(novo){const pa=ciente?[]:Fin.parecidos({valor:v.valor,data:v.data,tipo:'despesa',id:idTx});if(pa.length&&!await UI.confirma('Este gasto já foi lançado?',`${pa[0].motivo} Lançamento: ${pa[0].tx.desc}. Se for o mesmo, volte e escolha "Já lancei" no campo Gasto.`,'É outro gasto, lançar',false))return false;ciente=true;
    const t=await Fin.lancar({id:idTx,tipo:'despesa',valor:v.valor,data:v.data,desc:(v.cat==='maquinas-diesel'?'Diesel':'Gasolina ou etanol')+' no posto'+(mq?', '+Frota.nome(mq):''),cat:v.cat,dep:'maquinas',maquina:mq,safra:v.safra,...(L?{qtd:L,un:'L'}:{}),pago:v.pago,conta:v.pago?v.conta:'',vencimento:v.pago?'':v.vencimento});if(!t)return false;tx=t.id}
   if(ex){if(mq&&!ex.maquina&&!await Frota.vincula(ex,mq))return false;tx=ex.id}
   const reg=await DB.salva('maintenance_records',{id:idReg,tipo:'abastecimento',situacao:'feita',origem:o,maquina:mq,litros:L||null,horimetro:v.horimetro,data:v.data,safra:ex?ex.safra||'':v.safra,obs:v.obs,tx});
   if(!reg)return novo?Frota.erro(f,'O gasto foi salvo, mas o abastecimento não. Toque em Salvar de novo para completar.'):false;
   if(o==='tanque'&&!await Est.mover({id:idMov,item:v.item,tipo:'saida',qtd:L,data:v.data,maquina:mq,safra:v.safra,op:idReg,obs:'Abastecimento',custoUn:mov?.item===v.item?mov.custoUn:undefined}))return Frota.erro(f,'O abastecimento foi salvo, mas a baixa do tanque não. Toque em Salvar de novo para completar.');
   // trocou a máquina de um abastecimento de posto: o gasto acompanha
   if(edita&&t0&&!t0.rateio?.length&&(t0.maquina||'')===(r.maquina||'')&&mq!==(r.maquina||'')&&!await Frota.vincula(t0,mq))return false;
   UI.aviso(o==='tanque'?'Abastecimento salvo e tanque atualizado.':novo?'Abastecimento e gasto salvos.':'Abastecimento salvo.')}})};

function pagina(el){const f=App.f(),l=Frota.abast().filter(x=>(!f.de||x.data>=f.de)&&(!f.ate||x.data<=f.ate)&&(!f.safra||x.safra===f.safra)),tq=Frota.tanques(),lit=soma(l,x=>x.litros),gasto=Fin.total({...f,tipo:'despesa',grupo:Cad.grupoId('maquinas','Combustível')});
 const meses=agrupa(l.filter(x=>x.litros),x=>x.data.slice(0,7),x=>x.litros).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,12),porM=agrupa(l,x=>x.maquina,x=>x.litros),L=v=>N(v)+' L';
 const sp=tq.map(i=>({i,...Est.posicao(i.id)}));
 el.innerHTML=UI.cab('Abastecimentos',esc(App.fTexto()),'<button class="go" data-n>Abastecer</button>')
 +UI.kpis([...sp.map(({i,saldo})=>{const b=saldo<0||(i.min>0&&saldo<=i.min);return{rot:'Tanque: '+esc(i.nome),val:N(saldo)+' '+esc(i.un||'L'),tom:b?'ruim':'bom',sub:saldo<0?'Falta lançar compra':b?'Abaixo do mínimo de '+N(i.min):'Saldo de hoje',ir:'estoque-'+i.id}}),{rot:'Litros usados',val:L(lit),sub:l.length+(l.length===1?' abastecimento':' abastecimentos')},{rot:'Gasto com combustível',val:Rk(gasto),sub:'Compras e posto, uma vez só',ir:'categorias-'+Cad.grupoId('maquinas','Combustível')}])
 +(tq.length?'':`<p class="mut">Tem tanque na fazenda? Cadastre o diesel em <a href="#estoque">Estoque</a>, em litros, para controlar o saldo aqui.</p>`)
 +(l.length?`<div class="duo"><section><h2>Litros por mês</h2>${UI.barras(meses.map(([k,v])=>[mesNome(k),v]),{fmt:L})}</section><section><h2>Litros por máquina</h2>${UI.barras(porM.map(([k,v])=>[Frota.nome(k),v,Cad.maquina(k)?'maquinas-'+k:'']),{fmt:L})}</section></div>
 <section><h2>Consumo médio</h2>${(()=>{const c=porM.filter(x=>Cad.maquina(x[0])).map(([k])=>({k,...Frota.consumo(k)})).filter(x=>x.media);return UI.tabela([{t:'Máquina',p:1,c:x=>esc(Frota.nome(x.k))},{t:'Média',c:x=>`<b>${N(x.media)} ${x.un}</b>`},{t:'Litros medidos',c:x=>L(x.litros)},{t:'Rodado',c:x=>N(x.horas,1)+' '+Frota.un(Cad.maquina(x.k))}],c,{ir:x=>'maquinas-'+x.k,id:'cons',vazio:'O consumo aparece quando a mesma máquina tiver dois abastecimentos com litros e leitura.'})+(c.length?'<p class="mut">Conta: litros colocados depois de uma leitura até a leitura seguinte, com as horas ou km entre elas. Usa todo o histórico e fica mais certa enchendo o tanque toda vez.</p>':'')})()}</section>`:'')
 +`<section><h2>Histórico</h2>${l.length?Frota.tabAbast([...l].reverse()):UI.vazio('Nenhum abastecimento neste período. Registre com os litros e, se puder, a leitura do horímetro.','<button data-n>Abastecer</button>')}</section>`;
 $$('[data-n]',el).forEach(b=>b.onclick=()=>Frota.formAbast());Frota.ligaTabs(el)}

Pag.reg('abastecimentos',{titulo:'Abastecimentos',menu:'maquinas',usaFiltro:true,render:pagina});
}
