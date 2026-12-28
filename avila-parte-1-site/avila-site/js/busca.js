// BUSCA GERAL: lista suspensa do campo #busca (combobox acessível). Só lê o banco.
{
const MAX=6,inp=$('#busca'),topo=$('#topo'),cx=document.createElement('div'),vivo=document.createElement('span');
cx.className='busca-lista';cx.id='busca-lista';cx.hidden=true;cx.setAttribute('role','listbox');cx.setAttribute('aria-label','Resultados da busca');
vivo.className='busca-vivo';vivo.setAttribute('role','status');topo.classList.add('busca-topo');topo.append(cx,vivo);
for(const[k,v]of Object.entries({role:'combobox','aria-expanded':'false','aria-controls':'busca-lista','aria-autocomplete':'list','aria-haspopup':'listbox',autocomplete:'off',enterkeyhint:'search'}))inp.setAttribute(k,v);
let ops=[],sel=-1,relogio,feita='';
// Outras palavras com que a pessoa procura uma página
const APELIDO={contas:'boleto divida vencimento devo parcelas',importar:'extrato banco ofx csv conciliar',pecuaria:'gado boi vaca',pesagens:'peso gado',manejo:'vacina remedio vermifugo',comercial:'contrato saca comprador',bancos:'saldo conta caixa',fluxo:'saldo futuro',abastecimentos:'diesel combustivel',manutencoes:'oficina oleo revisao',documentos:'nota fiscal recibo car licenca foto',agenda:'calendario lembrete compromisso',backup:'copia exportar restaurar',regras:'palavra chave aprender',financeiro:'gastos despesas receitas lancamentos',categorias:'gastos por tipo',talhoes:'area terra',ajuda:'como usar duvida guia',ia:'claude pergunta conversa',estoque:'insumos produtos',relatorios:'resumo excel',credito:'emprestimo financiamento custeio',patrimonio:'bens terra'};
const paginas=()=>{const v=new Map;for(const[id,n,,sub]of MENU){if(!sub.length)v.set(id,[n,'']);for(const[h,x]of sub)v.set(h,[x,n])}return[...v]};

// Texto sem acento com o mesmo tamanho do original, para marcar o trecho certo.
const claro=s=>{const o=String(s??'').normalize('NFC'),l=low(o);return{o,l:l.length===o.length?l:o.toLowerCase()}};
function marca(s,ps){const{o,l}=claro(s),m=new Uint8Array(o.length);for(const p of ps)for(let i=l.indexOf(p);p&&i>=0;i=l.indexOf(p,i+p.length))m.fill(1,i,i+p.length);
 let h='';for(let i=0;i<o.length;){let j=i;while(j<o.length&&m[j]===m[i])j++;const x=esc(o.slice(i,j));h+=m[i]?`<mark>${x}</mark>`:x;i=j}return h}
const trecho=(s,ps)=>{const{o,l}=claro(s),i=Math.min(...ps.map(p=>l.indexOf(p)).filter(i=>i>=0));if(!isFinite(i))return'';const a=Math.max(0,i-24);return(a?'…':'')+o.slice(a,a+90)+(o.length>a+90?'…':'')};

// "adubo 2.400" -> palavras ['adubo','2.400'], a segunda também com valor 240000 centavos
function pedacos(q){const t=low(q).replace(/r\$\s*/g,'').replace(/(\d[\d.,]*)\s*mil\b/g,(m,n)=>String(nume(n)*1000).replace('.',','));
 return t.split(/\s+/).map(p=>p.replace(/^[^a-z0-9@]+|[^a-z0-9@]+$/g,'')).filter(p=>p&&!['de','do','da','o','a','e','no','na','com','para'].includes(p)).map(p=>({p,v:/^\d[\d.,]*$/.test(p)?Math.round(nume(p)*100):0}))}
// nota do registro (0 = não serve). Toda palavra precisa aparecer no nome, no resto ou bater com um valor.
function nota(ps,nome,resto='',valores=[]){const n=low(nome),r=low(resto);let s=0;for(const{p,v}of ps){const i=n.indexOf(p);
  if(v&&valores.includes(v))s+=6;else if(i===0)s+=5;else if(i>0)s+=/[a-z0-9]/.test(n[i-1])?2:4;else if(r.includes(p))s+=1;else return 0}return s}

function buscar(q){
 const ps=pedacos(q),pal=ps.map(x=>x.p),gs=[];if(!ps.length)return{gs,pal};
 // l: registros; f: registro -> {nome,resto,valores,sub,ir,fim,ord}
 const grupo=(tit,l,f)=>{const a=[];for(const x of l){const d=f(x),s=nota(ps,d.nome,d.resto,d.valores);if(s)a.push({...d,s})}if(a.length)gs.push({tit,n:a.length,l:a.sort((x,y)=>y.s-x.s||(y.ord||'').localeCompare(x.ord||'')||String(x.nome).localeCompare(y.nome,'pt-BR',{numeric:true})).slice(0,MAX)})};
 const V=(...a)=>a.filter(Boolean).join(', ');
 grupo('Páginas',paginas(),([h,[n,pai]])=>({nome:n,resto:pai+' '+(APELIDO[h]||''),sub:pai,ir:h}));
 grupo('Lançamentos',Fin.todos(),t=>({nome:t.desc,resto:[t.pessoa,Cad.cat(t.cat).nome,t.obs,t.textoOriginal,/\d\/\d/.test(q)?D(t.data):''].join(' '),valores:[t.valor,Fin.aberto(t),...(t.parcelas||[]).flatMap(p=>[p.valor,p.valor-Fin.pagoP(p),...(p.pags||[]).map(g=>g.valor)])].filter(v=>v>0),sub:V(D(t.data),t.pessoa,Cad.cat(t.cat).nome),extra:t.obs,fim:(Fin.sinal(t)>0?'+ ':'')+R(t.valor),ir:'lancamento-'+t.id,ord:t.data}));
 grupo('Categorias',Cad.cats().filter(c=>!c.oculta),c=>({nome:c.nome,resto:(c.pal||[]).join(' ')+' '+c.grupo,sub:V(DEPS[c.dep]?.n,c.grupo),ir:'categorias-'+c.id}));
 grupo('Máquinas',DB.lista('machines'),m=>({nome:m.nome,resto:V(m.tipo,m.marca,m.modelo,m.ano,m.serie,m.obs),sub:V(m.tipo,m.marca,m.modelo),ir:'maquinas-'+m.id}));
 grupo('Talhões',DB.lista('fields'),f=>({nome:/^talh/.test(low(f.nome))?f.nome:'Talhão '+f.nome,resto:V(Cad.nome('properties',f.propriedade),f.solo,f.obs),sub:V(f.area?N(f.area)+' ha':'',Cad.nome('properties',f.propriedade)),ir:'talhoes-'+f.id}));
 grupo('Lotes de gado',DB.lista('livestock_lots'),l=>({nome:l.nome,resto:V('lote',l.categoria,l.brincos,l.origem,l.obs),sub:V(l.categoria,l.situacao==='encerrado'?'encerrado':''),ir:'pecuaria-'+l.id}));
 grupo('Itens do estoque',DB.lista('inventory_items'),i=>({nome:i.nome,resto:V(Cad.cat(i.cat).nome,i.local),sub:V(i.un,i.local),ir:'estoque-'+i.id}));
 grupo('Documentos',DB.lista('documents'),d=>({nome:d.nome||'Documento',resto:V(d.tipo,d.obs),sub:V(D(d.data),d.venc?'vence em '+D(d.venc):''),ir:'documentos-'+d.id,ord:d.data}));
 grupo('Contratos de venda',DB.lista('sale_contracts'),c=>({nome:c.comprador||'Contrato sem comprador',resto:V('contrato soja',c.obs,Cad.safra(c.safra)?.nome),valores:[c.precoSaca,(c.precoSaca||0)*(c.sacas||0)].filter(Boolean),sub:V(c.sacas?N(c.sacas)+' sacas':'',c.entrega?'entrega em '+D(c.entrega):'',c.situacao),ir:'comercial',ord:c.entrega}));
 grupo('Tarefas',DB.lista('tasks'),t=>({nome:t.titulo,resto:V(t.obs,...Cad.vinculos({maquina:t.maquina,talhao:t.talhao,lote:t.lote})),sub:V(t.feita?'concluída':D(t.data),t.hora),ir:'agenda-'+t.id,ord:(t.feita?'0':'1')+(t.data||'')}));
 grupo('Safras',Cad.safras(),s=>({nome:s.nome,resto:V('safra',s.cultura,s.nome.replace(/\b20(\d\d)/g,'$1'),s.obs),sub:V(s.cultura,s.situacao),ir:'lavouras-'+s.id}));
 gs.sort((x,y)=>y.l[0].s-x.l[0].s); // o grupo com o acerto mais direto vem primeiro
 return{gs,pal}}

/* ---------- ações quando a frase é um gasto ou uma pergunta ---------- */
const lancar=t=>Lanc.abrir({texto:t});
function perguntar(t){let r=null;try{r=Consulta.responder(t)}catch(e){console.error(e)}
 if(r?.html){UI.dialogo(`<div class="cab"><h2>${esc(t)}</h2><button data-c>Fechar</button></div><div class="busca-resp">${r.html}</div><div class="ac fim"><a class="bt" href="#ia">Abrir o assistente</a></div>`,d=>$$('a',d).forEach(a=>a.addEventListener('click',()=>d.close())));return}
 App.ir('ia');setTimeout(()=>{const c=$('.pag-ia textarea,.pag-ia input:not([type]),.pag-ia input[type=text]');if(c){c.value=t;c.dispatchEvent(new Event('input',{bubbles:true}));c.focus()}},250)}
function acoes(q,achou){let f={};try{f=leFrase(q)}catch(e){console.error(e)}const perg=/^\s*(quanto|quantos|quantas|qual|quais|quando|onde|quem|como|o que)\b|\?\s*$/.test(low(q)),l=[];
 const gasto=f.valor>0&&f.chave&&!perg&&(!achou||f.acao);if(gasto)l.push({nome:'Lançar isso',sub:R(f.valor)+(f.cat?', '+Cad.cat(f.cat).nome:''),ic:'add',fn:()=>lancar(q)});
 if(perg||!achou)l.push({nome:'Perguntar ao assistente',sub:q,ic:'ia',fn:()=>perguntar(q)});return l}

/* ---------- lista suspensa ---------- */
function posiciona(){const w=topo.clientWidth,cel=w<700;cx.style.left=(cel?10:inp.offsetLeft)+'px';cx.style.width=(cel?w-20:Math.min(Math.max(inp.offsetWidth,420),720))+'px';cx.style.top=inp.offsetTop+inp.offsetHeight+6+'px';
 const v=window.visualViewport;cx.style.maxHeight=Math.max(200,(v?v.height+v.offsetTop:innerHeight)-inp.getBoundingClientRect().bottom-16)+'px'}
function fecha(){clearTimeout(relogio);cx.hidden=true;ops=[];sel=-1;feita='';inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant')}
function marcaSel(i){sel=i;$$('[role=option]',cx).forEach((o,k)=>o.setAttribute('aria-selected',k===i));const o=i>=0&&$('#busca-o'+i);if(o){inp.setAttribute('aria-activedescendant',o.id);o.scrollIntoView({block:'nearest'})}else inp.removeAttribute('aria-activedescendant')}
function mostra(){clearTimeout(relogio);const q=inp.value.trim();if(q.length<2)return fecha();
 if(DB.modo==='espera'){cx.innerHTML='<p class="busca-nada">Ainda abrindo os seus dados…</p>';ops=[];sel=-1}
 else{const{gs,pal}=buscar(q),ac=acoes(q,gs.length>0);ops=[];
  const op=(x,h)=>{const i=ops.push(x)-1,at=`id="busca-o${i}" role="option" aria-selected="false" tabindex="-1" class="busca-op" data-i="${i}"`;return x.ir?`<a ${at} href="#${esc(x.ir)}">${h}</a>`:`<div ${at}>${h}</div>`};
  const hAc=ac.length?`<div role="group" aria-label="O que fazer">${ac.map(a=>op(a,`${ico(a.ic)}<span class="busca-tx"><b>${a.nome}</b><small>${esc(a.sub)}</small></span>`)).join('')}</div>`:'';
  const hGs=()=>gs.map((g,k)=>`<div role="group" aria-labelledby="busca-g${k}"><p class="busca-gr" id="busca-g${k}">${g.tit}${g.n>g.l.length?` <span>${g.l.length} de ${g.n}</span>`:''}</p>${g.l.map(x=>{const noNome=pal.some(p=>low(x.nome).includes(p)),ob=!noNome&&x.extra&&!pal.some(p=>low(x.sub).includes(p))?trecho(x.extra,pal):'';return op(x,`<span class="busca-tx"><b>${marca(x.nome,pal)}</b>${x.sub||ob?`<small>${marca(ob||x.sub,pal)}</small>`:''}</span>${x.fim?`<span class="busca-fim">${esc(x.fim)}</span>`:''}`)}).join('')}</div>`).join('');
  cx.innerHTML=(gs.length?'':'<p class="busca-nada">Nada encontrado com essas palavras.</p>')+hAc+hGs();
  const n=soma(gs,g=>g.n);vivo.textContent=n?n+(n===1?' resultado':' resultados'):'Nada encontrado'}
 feita=q;cx.hidden=false;cx.scrollTop=0;sel=-1;inp.setAttribute('aria-expanded','true');inp.removeAttribute('aria-activedescendant');posiciona()}
function escolhe(i){const x=ops[i];if(!x)return;fecha();inp.value='';vivo.textContent='';inp.blur();x.fn?x.fn():App.ir(x.ir)}

inp.addEventListener('input',()=>{clearTimeout(relogio);if(inp.value.trim().length<2)return fecha();relogio=setTimeout(mostra,170)});
inp.addEventListener('focus',()=>{if(cx.hidden&&inp.value.trim().length>1)mostra()});
inp.addEventListener('keydown',e=>{if(e.isComposing)return;const n=ops.length;
 if(e.key==='Escape'){if(!cx.hidden){e.preventDefault();fecha()}}
 else if(e.key==='Tab')fecha();
 else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(cx.hidden){mostra();if(ops.length)marcaSel(e.key==='ArrowDown'?0:ops.length-1)}else if(n)marcaSel(e.key==='ArrowDown'?(sel+1)%n:(sel<=0?n:sel)-1)}
 else if(e.key==='Enter'){e.preventDefault();if(cx.hidden||feita!==inp.value.trim())mostra();if(ops.length)escolhe(Math.max(0,sel))}});
cx.addEventListener('mousedown',e=>e.preventDefault()); // mantém o foco no campo
cx.addEventListener('click',e=>{const o=e.target.closest('.busca-op');if(!o)return;if(o.href&&(e.ctrlKey||e.metaKey||e.shiftKey))return;e.preventDefault();escolhe(+o.dataset.i)});
document.addEventListener('pointerdown',e=>{if(!cx.hidden&&!cx.contains(e.target)&&e.target!==inp)fecha()});
addEventListener('hashchange',fecha);addEventListener('resize',()=>{if(!cx.hidden)posiciona()});window.visualViewport?.addEventListener('resize',()=>{if(!cx.hidden)posiciona()});
}
