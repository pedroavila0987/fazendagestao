// TALHÃO: contas e ficha compartilhadas. As abas ficam em paginas/talhao-*.js e se registram com Tal.aba().
const Tal={
 _s:null,abas:[],
 SIT:['planejamento','preparo','plantado','desenvolvimento','colhido','encerrado'],
 SITN:{planejamento:'Planejamento',preparo:'Preparo',plantado:'Plantado',desenvolvimento:'Em desenvolvimento',colhido:'Colhido',encerrado:'Encerrado'},
 // Registra uma aba. o={id,n:'Custos',ordem:50,render(box,ctx)}. ctx={f:talhão,s:id da safra,sn:nome da safra,d:dados do talhão na safra,x:Tal.nums(f,s)}
 aba(o){this.abas.push(o);this.abas.sort((a,b)=>a.ordem-b.ordem)},
 // Safra escolhida nas telas de talhão (vale para a lista e para a ficha)
 safra(id){if(id!==undefined)this._s=id;return this._s&&Cad.safra(this._s)?this._s:Cad.safraAtiva().id},
 titulo:f=>/^talh/i.test(f.nome||'')?f.nome:'Talhão '+(f.nome||'sem nome'),
 ativos(){return DB.lista('fields').filter(f=>!f.arquivado).sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR',{numeric:true}))},
 // Dados do talhão numa safra: {cultura,variedade,situacao,plantio,emergencia,populacao,espacamento,meta(sacas/ha),obs}
 dados:(f,s)=>f.safras?.[s]||{},
 salvaDados(id,s,o,motivo){const f=Cad.talhao(id);return f&&DB.salva('fields',{id,safras:{...(f.safras||{}),[s]:{...(f.safras?.[s]||{}),...o}}},{motivo})},
 // Situação: a informada; se não houver, a que os registros mostram (deduzida:true). Sem registro: ''.
 situacao(f,s){const i=this.dados(f,s).situacao;if(i)return{v:i,deduzida:false};const o=this.feitas(f.id,s);return{v:o.some(x=>x.tipo==='colheita')?'colhido':o.some(x=>x.tipo==='plantio')||this.dados(f,s).plantio?'plantado':o.some(x=>['preparo','calcario','dessecacao'].includes(x.tipo))?'preparo':'',deduzida:true}},
 ops:(id,s)=>DB.lista('field_operations').filter(o=>o.talhao===id&&(s===undefined||(o.safra||'')===s)),
 feitas(id,s){return this.ops(id,s).filter(o=>o.situacao!=='planejada').sort((a,b)=>(b.data||'').localeCompare(a.data||''))},
 cargas(id,s){return this.feitas(id,s).filter(o=>o.tipo==='colheita')},
 sacas(id,s){return soma(this.cargas(id,s),o=>o.sacas)},
 // Custo do talhão na safra: só partes do financeiro central (Fin). Nunca grava nada.
 custo(id,s){const c=Fin.custoSafra(s),uso=soma(DB.lista('inventory_movements').filter(m=>m.tipo==='saida'&&m.talhao===id&&m.safra===s),m=>Math.round((m.qtd||0)*(m.custoUn||0)));return{partes:c.partes.filter(p=>p.talhao===id),uso,consumo:c.metodo==='consumo',total:soma(c.itens.filter(p=>p.talhao===id),p=>p.valor)}},
 // ha = custo por hectare (null sem área); prod = sacas/ha (null sem produção ou área). Área colhida informada vale mais que a área do talhão.
 nums(f,s){const c=this.custo(f.id,s),sc=this.sacas(f.id,s),d=this.dados(f,s),a=f.area>0?f.area:0,ac=d.areaColhida>0?d.areaColhida:a;return{f,s,d,c,sc,area:a,areaColhida:ac,ha:a&&c.total?c.total/a:null,prod:ac&&sc?sc/ac:null}},
 ir(id,aba){App.ir('talhoes-'+id+(aba&&aba!=='resumo'?'-'+aba:''))},
 ficha(el,arg){const k=this.abas.find(a=>arg.endsWith('-'+a.id)),id=k?arg.slice(0,-k.id.length-1):arg,f=Cad.talhao(id);
  if(!f){el.innerHTML=UI.cab('Talhão')+UI.vazio('Este talhão não foi encontrado. Ele pode ter sido apagado.','<a class="bt" href="#talhoes">Ver talhões</a>');return}
  const s=this.safra(),at=k||this.abas[0],ctx={f,s,sn:Cad.safra(s).nome,d:this.dados(f,s),x:this.nums(f,s)},st=this.situacao(f,s);
  el.innerHTML=`<a class="volta" href="#talhoes">${ico('volta')}Talhões</a>`+UI.cab(esc(this.titulo(f)),esc([ctx.d.cultura,ctx.d.variedade,f.area>0?N(f.area)+' ha':'',Cad.nome('properties',f.propriedade)].filter(Boolean).join(', ')),f.arquivado?'<button class="go" data-volta>Voltar a usar</button><button data-ed>Editar</button>':'<button class="go" data-op>Registrar atividade</button><button data-gasto>Lançar gasto</button><button data-ed>Editar</button>')
  +`<div class="ac barra"><label class="cor">Safra<select data-safra>${UI.ops(Cad.safras().map(q=>[q.id,q.nome]),s)}</select></label>${UI.etq(st.v?this.SITN[st.v]||st.v:'Situação não informada',st.v==='colhido'?'ouro':st.v?'bom':'')}${st.v&&st.deduzida?'<small>pelos registros</small>':''}${f.arquivado?UI.etq('Arquivado'):''}<button class="lk" data-sf>Dados da safra</button></div>`
  +`<nav class="tal-abas" aria-label="Partes da ficha">${this.abas.map(a=>`<a href="#talhoes-${esc(id)}${a===this.abas[0]?'':'-'+a.id}" ${a===at?'aria-current="page"':''}>${esc(a.n)}</a>`).join('')}</nav><div class="tal-box tal-${at.id}"></div>`;
  const on=(q,fn)=>{const b=$(q,el);if(b)b.onclick=fn};on('[data-sf]',()=>this.formSafra(Cad.talhao(id),s));on('[data-op]',()=>Pag.m.operacoes.form({talhao:id,safra:s}));on('[data-ed]',()=>this.formTalhao(Cad.talhao(id)));on('[data-gasto]',()=>Lanc.form({tipo:'despesa',talhao:id,safra:s,cultura:ctx.d.cultura||'',...(f.propriedade?{propriedade:f.propriedade}:{})}));on('[data-volta]',async()=>{if(await DB.salva('fields',{id,arquivado:false}))UI.aviso('Talhão de volta à lista.')});
  $('[data-safra]',el).onchange=e=>{this.safra(e.target.value);App.pinta()};
  try{at.render($('.tal-box',el),ctx)}catch(e){console.error(e);$('.tal-box',el).innerHTML=UI.vazio('Esta parte encontrou um erro. Os seus dados não foram alterados.')}
  const na=$('.tal-abas',el),c=$('[aria-current]',na);na.scrollLeft=c.offsetLeft-na.clientWidth/2+c.offsetWidth/2}
};
