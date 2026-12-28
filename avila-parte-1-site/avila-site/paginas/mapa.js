// MAPA DO DINHEIRO: todos os gastos em ramos (departamento, grupo, categoria, lançamento) e, do outro lado, as receitas.
{
const LARG=208,VAO=34,ALTO=66,BAIXO=48,GRAO=44,MAXTX=8; // medidas do desenho no computador; GRAO = grossura do ramo de 100%
const abertos=new Map();let completo=false,largo=null;

// Árvore: cada nó {k,n,v,h (link),cor,fs}. O valor de um nó é sempre a soma das partes que o Fin devolveu.
const no=(k,n,h='',cor='')=>({k,n,h,cor,v:0,qt:0,ps:[],m:new Map});
function planta(raiz,passos,p){let x=raiz;if(p){x.v+=p.valor;x.qt++}for(const[k,n,h,cor]of passos){if(!x.m.has(k))x.m.set(k,no(x.k+'/'+k,n,h,cor||x.cor));x=x.m.get(k);if(p){x.v+=p.valor;x.qt++}}if(p)x.ps.push(p);return raiz}
const passosGasto=(dep,c)=>{const d=DEPS[dep],g=c.grupo?Cad.grupoId(c.dep,c.grupo):'';return[
 [dep||'sem',d?.n||'Sem departamento',d?'categorias-d-'+dep:'',d?.cor||'var(--mut)'],
 [g||'sem',c.grupo?c.grupo+(c.dep!==dep&&d?' ('+DEPS[c.dep]?.n+')':''):'A classificar',g&&'categorias-'+g],
 [c.id||'sem',c.nome,c.grupo?'categorias-'+c.id:'']]};
const passoReceita=c=>[[c.id||'sem',c.nome,c.grupo?'categorias-'+c.id:'']];
function filhos(x){ // ordena e transforma as partes finais em lançamentos
 const l=[...x.m.values()];l.forEach(filhos);const ps=[...x.ps].sort((a,b)=>b.valor-a.valor),fica=ps.length>MAXTX+1?ps.slice(0,MAXTX):ps;
 fica.forEach((p,i)=>l.push({k:x.k+'/t'+i+p.tx.id,n:p.tx.desc,sub:D(p.data),v:p.valor,h:'lancamento-'+p.tx.id,cor:x.cor,fs:[],folha:1}));
 if(fica.length<ps.length)l.push({k:x.k+'/resto',n:'Outros '+(ps.length-fica.length)+' lançamentos',v:soma(ps.slice(MAXTX),p=>p.valor),h:x.h||'financeiro',cor:x.cor,fs:[],folha:1,resto:1});
 x.fs=l.sort((a,b)=>(a.resto?1:0)-(b.resto?1:0)||b.v-a.v||a.n.localeCompare(b.n));return x}
function arvores(f,tudo){
 const g=no('g','Gastos','','var(--ruim)'),r=no('r','Receitas','','var(--ouro2)');
 if(tudo)for(const c of Cad.cats())if(!c.oculta){if(c.tipo==='despesa')planta(g,passosGasto(c.dep,c));else if(c.tipo==='receita')planta(r,passoReceita(c))}
 for(const p of Fin.filtra({...f,tipo:'despesa'}))planta(g,passosGasto(p.dep,Cad.cat(p.cat)),p);
 for(const p of Fin.filtra({...f,tipo:'receita'}))planta(r,passoReceita(Cad.cat(p.cat)),p);
 return[filhos(g),filhos(r)]}

const pct=(v,t)=>t&&v?N(v/t*100,1)+'%':'';
const VAI='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16l9-9M10 7h7v7"/></svg>';
function caixa(x,total,ab,est=''){const abre=x.fs.length>0,val=x.v?`<small><b>${x.v<1e8?R(x.v):Rk(x.v)}</b> ${x.sub||pct(x.v,total)}</small>`:'',nome=`<span class="nm">${esc(x.n)}</span>${val}`;
 if(!abre)return`<div class="no ${x.v?'':'zero'}" style="${est}">${x.h?`<a class="corpo" href="#${esc(x.h)}" title="${esc(x.n)}">${nome}</a>`:`<div class="corpo">${nome}</div>`}</div>`;
 return`<div class="no ${x.v?'':'zero'} ${ab?'ab':''}" style="${est}"><button class="corpo" data-k="${esc(x.k)}" aria-expanded="${ab}" title="${esc(x.n+(x.v?', '+R(x.v):''))}">${nome}<i aria-hidden="true">${ab?'−':'+'}</i></button>${x.h?`<a class="vai" href="#${esc(x.h)}" aria-label="Abrir a página de ${esc(x.n)}">${VAI}</a>`:''}</div>`}

/* computador: árvore deitada, com as ligações em SVG */
function deitado(g,r,esta,centro){
 const esc1=GRAO/Math.max(g.v,r.v,1),alt=x=>x.v?ALTO:BAIXO,nos=[],lig=[];let fundo=[0,0];
 const poe=(x,nv,y0)=>{x.nv=nv;fundo[x.lado]=Math.max(fundo[x.lado],nv);const vis=esta(x,nv)?x.fs:[];let y=y0;for(const c of vis){c.lado=x.lado;y=poe(c,nv+1,y)}
  x.y=vis.length?(vis[0].y+vis.at(-1).y)/2:y0+alt(x)/2;x.vis=vis;nos.push(x);return Math.max(y,y0+alt(x)+10)};
 const lado=(raiz,i)=>{let y=0;for(const c of raiz.fs){c.lado=i;y=poe(c,1,y)}return y};
 const hg=lado(g,0),hr=lado(r,1),hc=150,cy=Math.max(hc/2,Math.min(Math.max(hg,hr)/2,240)),dy=[Math.max(0,cy-hg/2),Math.max(0,cy-hr/2)];
 nos.forEach(x=>x.y+=dy[x.lado]);const H=Math.max(hg+dy[0],hr+dy[1],cy+hc/2),passo=LARG+VAO,cx=fundo[1]*passo,W=cx+LARG+fundo[0]*passo;
 const xDe=(lado,nv)=>lado?cx-nv*passo:cx+nv*passo;
 const liga=(pai,ld,nv,fs)=>{const w=fs.map(c=>c.v?Math.max(1.5,c.v*esc1):1);let y=pai-soma(w)/2;fs.forEach((c,i)=>{const a=ld?xDe(1,nv):xDe(0,nv)+LARG,b=ld?a-VAO:a+VAO,m=(a+b)/2,ya=y+w[i]/2;y+=w[i];lig.push(`<path d="M${a} ${ya}C${m} ${ya} ${m} ${c.y} ${b} ${c.y}" stroke-width="${w[i].toFixed(2)}" style="stroke:${c.v?c.cor:'var(--borda)'}"/>`)})};
 liga(cy,0,0,g.fs);liga(cy,1,0,r.fs);nos.forEach(x=>x.vis.length&&liga(x.y,x.lado,x.nv,x.vis));
 // ordem de leitura: de cima para baixo dentro de cada lado
 nos.sort((a,b)=>a.lado-b.lado||a.k.localeCompare(b.k));
 return`<div class="deitado" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}" aria-hidden="true">${lig.join('')}</svg><div class="centro" style="left:${cx}px;top:${cy-hc/2}px;width:${LARG}px;height:${hc}px">${centro}</div>${nos.map(x=>caixa(x,x.lado?r.v:g.v,x.vis.length>0,`left:${xDe(x.lado,x.nv)}px;top:${x.y-alt(x)/2}px;width:${LARG}px;height:${alt(x)}px`)).join('')}</div>`}

/* celular: árvore em pé, recuada; o traço ao lado engrossa com o valor */
function empe(g,r,esta,centro){
 const maior=Math.max(g.v,r.v,1),ramo=(fs,nv,t)=>`<ul>${fs.map(x=>{const ab=x.fs.length>0&&esta(x,nv);return`<li><s style="height:${x.v?Math.max(2,x.v/maior*GRAO).toFixed(1):1}px;background:${x.v?x.cor:'var(--borda)'}"></s>${caixa(x,t,ab)}${ab?ramo(x.fs,nv+1,t):''}</li>`}).join('')}</ul>`;
 return`<div class="empe"><div class="centro">${centro}</div><h2>Gastos</h2>${ramo(g.fs,1,g.v)}<h2>Receitas</h2>${r.fs.length?ramo(r.fs,1,r.v):'<p class="mut">Nenhuma receita aqui.</p>'}</div>`}

Pag.reg('mapa',{titulo:'Mapa do dinheiro',menu:'financeiro',usaFiltro:true,render(el){
 const f=App.f(),total=Fin.total({...f,tipo:'despesa'}),z=Fin.resumo(f),vazio=!total&&!z.receitas,tudo=completo||vazio,[g,r]=arvores(f,tudo);
 const esta=(x,nv)=>abertos.has(x.k)?abertos.get(x.k):vazio&&nv===1&&x.k[0]==='g';
 const ramos=soma(g.fs,x=>x.v),confere=ramos===total&&soma(r.fs,x=>x.v)===z.receitas,s=f.safra&&Cad.safra(f.safra);
 el.innerHTML=UI.cab('Mapa do dinheiro',esc(App.fTexto())+'. Do menor gasto até a venda.',s?`<a class="bt" href="#comercial-${esc(s.id)}">Custo e venda por saca</a>`:'')
 +(vazio?UI.vazio(Fin.todos().length?'Nenhum gasto nem receita neste filtro. Mude o período ou a safra, ou lance um gasto.':'Nenhum gasto lançado ainda. Abaixo está a estrutura onde cada gasto vai entrar. Lance o primeiro e o ramo dele ganha valor.','<button class="go" data-lanca>Lançar um gasto</button>')
  :UI.kpis([{rot:'Receitas',val:R(z.receitas)},{rot:'Gastos do dia a dia',val:R(z.despesas)},{rot:'Investimentos',val:R(z.investimentos),sub:'terra, máquina e obra'},{rot:'Resultado',val:R(z.resultado),sub:'receitas menos gastos do dia a dia',tom:z.resultado<0?'ruim':'bom'}]))
 +`<section><div class="modo">${vazio?'':`<div role="group" aria-label="O que mostrar"><button data-t="0" aria-pressed="${!completo}">Só com movimento</button><button data-t="1" aria-pressed="${completo}">Estrutura completa</button></div>`}<button class="lk" data-fecha>Fechar ramos</button></div>
 <p class="mut">Toque num ramo para abrir ou fechar. A seta abre a página dele.${vazio?'':' Quanto mais grosso o ramo, maior o valor.'}</p><div class="tela" tabindex="-1"></div>
 ${vazio?'':`<p class="mut">${confere?`Soma dos ramos de gasto: ${R(ramos)}, igual ao total do Financeiro.`:`<b class="neg">Atenção: os ramos somam ${R(ramos)} e o Financeiro tem ${R(total)}.</b>`} Empréstimos e transferências ficam fora, porque não são gasto nem venda.${DB.conf().metodoEstoque==='consumo'?' Aqui a compra de estoque aparece na data da compra.':''}</p>`}</section>`;
 const tela=$('.tela',el),centro=`<b>${esc(s?'Safra '+s.nome:'Fazenda')}</b>${vazio?'<small>sem movimento</small>':`<small>Gastos</small><strong>${R(total)}</strong><small>Receitas</small><strong class="pos">${R(z.receitas)}</strong>`}`;
 const desenha=k=>{largo=el.clientWidth>=760;const acha=()=>k&&$$('[data-k]',tela).find(b=>b.dataset.k===k),a=acha()?.getBoundingClientRect(),sx=tela.scrollLeft;
  tela.innerHTML=(largo?deitado:empe)(g,r,esta,centro);tela.classList.toggle('larga',largo);tela.scrollLeft=sx;
  const b=acha();if(b){let q=b.getBoundingClientRect();tela.scrollLeft+=q.left-a.left;scrollBy(0,q.top-a.top);
   // no computador, traz para a vista a coluna que acabou de abrir
   if(largo&&b.ariaExpanded==='true'){q=b.getBoundingClientRect();const t=tela.getBoundingClientRect(),p=LARG+VAO;if(k[0]==='g')tela.scrollLeft+=Math.max(0,q.left+LARG+p-t.right);else tela.scrollLeft-=Math.max(0,t.left-(q.left-p))}
   b.focus({preventScroll:true})}
  $$('[data-k]',tela).forEach(b=>b.onclick=()=>{abertos.set(b.dataset.k,b.ariaExpanded!=='true');desenha(b.dataset.k)})};
 desenha();
 $$('[data-t]',el).forEach(b=>b.onclick=()=>{completo=b.dataset.t==='1';App.pinta();$(`[data-t="${b.dataset.t}"]`)?.focus()});
 $('[data-fecha]',el).onclick=()=>{abertos.clear();if(vazio)g.fs.forEach(x=>abertos.set(x.k,false));desenha()};
 const l=$('[data-lanca]',el);if(l)l.onclick=()=>Lanc.abrir({});
}});
// Troca de desenho quando a tela passa de estreita para larga (celular virado, janela redimensionada).
addEventListener('resize',()=>{const e=$('.pag-mapa');if(e&&$('.tela',e)&&(e.clientWidth>=760)!==largo)App.pinta()});
}
