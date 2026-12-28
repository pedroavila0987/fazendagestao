// TALHÃO, aba Documentos: os do talhão e os que vieram de operações e lançamentos dele (todas as safras).
{
let tipo='';
// documento -> {d, direto, ops:[operações que o citam], txs:[lançamentos do talhão]}
function junta(id){const m=new Map,p=d=>m.get(d.id)||m.set(d.id,{d,direto:false,ops:[],txs:[]}).get(d.id),um=i=>DB.pega('documents',i);
 for(const d of DB.lista('documents'))if(d.talhao===id)p(d).direto=true;
 const ops=Tal.ops(id),ids=new Set(ops.map(o=>o.tx).filter(Boolean));
 for(const o of ops)for(const i of o.docs||[]){const d=um(i);if(d)p(d).ops.push(o)}
 for(const t of Fin.todos()){if(t.talhao!==id&&!t.rateio?.some(r=>r.talhao===id)&&!ids.has(t.id))continue;
  const ds=new Set([...(t.docs||[]),...DB.lista('documents').filter(d=>d.tx===t.id).map(d=>d.id),...(t.parcelas||[]).flatMap(q=>(q.pags||[]).map(g=>g.doc))]);for(const i of ds){const d=i&&um(i);if(d)p(d).txs.push(t)}}
 return[...m.values()].sort((a,b)=>(b.d.data||b.d.criadoEm||'').localeCompare(a.d.data||a.d.criadoEm||''))}

function escolhe(f,ja){const l=DB.lista('documents').filter(d=>!ja.has(d.id)).sort((a,b)=>(b.data||b.criadoEm||'').localeCompare(a.data||a.criadoEm||'')),T=Pag.m.documentos.tipos;
 UI.dialogo(`<h2>Ligar documento ao ${esc(Tal.titulo(f))}</h2><p class="mut">O documento é o mesmo, só passa a aparecer aqui.</p><div class="f"><label class="w">Buscar<input type="search" id="tdq" placeholder="Nome ou tipo"></label></div><div id="tdl"></div><div class="ac fim"><button data-c>Fechar</button></div>`,g=>{
  const pinta=()=>{const q=low($('#tdq',g).value).trim(),v=l.filter(d=>!q||low(d.nome+' '+(T[d.tipo]||'')).includes(q)).slice(0,30);
   $('#tdl',g).innerHTML=v.map(d=>`<div class="ln"><span><b>${esc(d.nome)}</b><br><small>${esc(T[d.tipo]||'Outro')}${d.data?', '+D(d.data):''}${d.talhao&&Cad.talhao(d.talhao)?', hoje em '+esc(Tal.titulo(Cad.talhao(d.talhao))):''}</small></span><button data-d="${esc(d.id)}">Ligar</button></div>`).join('')||'<p class="mut">Nenhum outro documento guardado.</p>';
   $$('[data-d]',g).forEach(b=>b.onclick=async()=>{const d=DB.pega('documents',b.dataset.d);b.disabled=true;
    if(d.talhao&&d.talhao!==f.id&&Cad.talhao(d.talhao)&&!await UI.confirma('Mudar de talhão?',`Este documento está em ${Tal.titulo(Cad.talhao(d.talhao))}. Passar para ${Tal.titulo(f)}?`,'Passar',false)){b.disabled=false;return}
    if(await DB.salva('documents',{id:d.id,talhao:f.id})){UI.aviso('Documento ligado ao talhão.');g.close()}else b.disabled=false})};
  $('#tdq',g).oninput=pinta;pinta()})}

async function desliga(f,x){
 if(!await UI.confirma('Tirar do talhão?','O documento continua guardado em Documentos. Só a ligação com este talhão é desfeita.'+(x.txs.length?' Ele ainda aparece aqui porque está num lançamento deste talhão.':''),'Desligar',false))return;
 for(const o of x.ops)if(!await DB.salva('field_operations',{id:o.id,docs:(o.docs||[]).filter(i=>i!==x.d.id)},{motivo:'Documento desligado'}))return;
 if(x.direto&&!await DB.salva('documents',{id:x.d.id,talhao:''}))return;UI.aviso('Documento desligado do talhão.')}

Tal.aba({id:'documentos',n:'Documentos',ordem:80,render(box,{f}){
 const T=Pag.m.documentos.tipos,l=junta(f.id),tipos=[...new Set(l.map(x=>T[x.d.tipo]?x.d.tipo:'outro'))];if(!tipos.includes(tipo))tipo='';
 const vis=Object.keys(T).filter(k=>tipos.includes(k)&&(!tipo||k===tipo)),fotos=soma(DB.lista('field_notes').filter(n=>n.talhao===f.id),n=>n.fotos?.length||0);
 const linha=x=>{const d=x.d,de=[x.direto&&'ligado ao talhão',...x.ops.map(o=>`da <a href="#operacoes-${esc(o.id)}">operação de ${D(o.data)}</a>`),...x.txs.map(t=>`do <a href="#lancamento-${esc(t.id)}">lançamento ${esc(t.desc)}</a>`)].filter(Boolean).join(', ');
  return`<div class="ln"><span><a href="#documentos-${esc(d.id)}"><b>${esc(d.nome)}</b></a><br><small>${d.data?D(d.data)+', ':''}${d.arquivo?(d.mime==='application/pdf'?'PDF':'foto'):'sem arquivo'}. Vem: ${de}</small></span>${x.direto||x.ops.length?`<button data-x="${esc(d.id)}">Desligar</button>`:''}</div>`};
 box.innerHTML=`<div class="ac"><button class="go" data-novo>${ico('add')}Anexar documento</button><button data-liga>Ligar existente</button></div>`
 +(tipos.length>1?`<label class="filtro-tipo">Tipo<select data-tipo>${UI.ops(Object.entries(T).filter(([k])=>tipos.includes(k)),tipo,'Todos os tipos')}</select></label>`:'')
 +(l.length?vis.map(k=>`<section class="cx"><h2>${esc(T[k])}</h2><div>${l.filter(x=>(T[x.d.tipo]?x.d.tipo:'outro')===k).map(linha).join('')}</div></section>`).join('')+'<p class="mut">Aparecem os documentos de todas as safras.</p>':UI.vazio('Nenhum documento deste talhão. Anexe a análise de solo, a receita, a nota ou uma foto.'))
 +(fotos?`<p class="mut">${fotos===1?'1 foto está':fotos+' fotos estão'} nas observações. <a href="#talhoes-${esc(f.id)}-desenvolvimento">Ver em Desenvolvimento</a>.</p>`:'');
 $('[data-novo]',box).onclick=()=>Pag.m.documentos.novo({talhao:f.id},()=>App.pinta());$('[data-liga]',box).onclick=()=>escolhe(f,new Set(l.filter(x=>x.direto).map(x=>x.d.id)));
 const s=$('[data-tipo]',box);if(s)s.onchange=()=>{tipo=s.value;App.pinta()};
 $$('[data-x]',box).forEach(b=>b.onclick=()=>desliga(f,l.find(x=>x.d.id===b.dataset.x)))}});
}
