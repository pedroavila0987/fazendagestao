// MODO NESTE APARELHO: sem Claude e sem servidor, guarda tudo no próprio navegador (IndexedDB), com o mesmo contrato de window.claude.
// Os dados não saem do aparelho e não aparecem em outro. Não há login. Sem IA.
const ligaLocal=async()=>{
 const pede=r=>new Promise((ok,x)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>x(r.error)});let B;
 try{const a=indexedDB.open('grupo-avila-rural',1);a.onupgradeneeded=()=>{a.result.createObjectStore('docs');a.result.createObjectStore('arquivos')};B=await pede(a)}catch{return}
 const loja=(n,m)=>B.transaction(n,m).objectStore(n),M={};{const s=loja('docs','readonly'),[ks,vs]=await Promise.all([pede(s.getAllKeys()),pede(s.getAll())]);ks.forEach((k,i)=>{const p=k.indexOf('/');(M[k.slice(0,p)]??={})[k.slice(p+1)]=vs[i]})}
 const L={},copia=o=>JSON.parse(JSON.stringify(o)),snap=(id,d)=>({id,exists:d!==undefined,data:()=>d===undefined?undefined:copia(d),metadata:{fromCache:false,hasPendingWrites:false}}),q=c=>{const docs=Object.entries(M[c]||{}).map(([i,d])=>snap(i,d));return{docs,size:docs.length,empty:!docs.length,docChanges:()=>[],metadata:{fromCache:false}}},avisa=c=>(L[c]||[]).forEach(f=>f(q(c)));
 const canal='BroadcastChannel'in window?new BroadcastChannel('avila'):null;if(canal)canal.onmessage=e=>{const{c,id,d}=e.data;M[c]??={};if(d===undefined)delete M[c][id];else M[c][id]=d;avisa(c)};
 const junta=(a,b)=>{const r={...a};for(const k in b){const x=b[k],y=r[k];r[k]=x&&typeof x==='object'&&!Array.isArray(x)&&y&&typeof y==='object'&&!Array.isArray(y)?junta(y,x):x}return r};
 const grava=(c,id,d)=>new Promise((ok,x)=>{const t=B.transaction('docs','readwrite'),s=t.objectStore('docs');d===undefined?s.delete(c+'/'+id):s.put(d,c+'/'+id);t.oncomplete=()=>{M[c]??={};if(d===undefined)delete M[c][id];else M[c][id]=d;canal?.postMessage({c,id,d});avisa(c);ok()};t.onerror=t.onabort=()=>x({code:t.error?.name==='QuotaExceededError'?'quota_exceeded':'unavailable',message:String(t.error)})});
 const doc=p=>{const i=p.lastIndexOf('/'),c=p.slice(0,i),id=p.slice(i+1);return{id,path:p,get:async()=>snap(id,M[c]?.[id]),set:d=>grava(c,id,copia(d)),update:async d=>{if(!M[c]?.[id])throw{code:'invalid_argument'};await grava(c,id,junta(M[c][id],copia(d)))},delete:()=>grava(c,id)}};
 const col=c=>({path:c,doc:i=>doc(c+'/'+i),get:async()=>q(c),onSnapshot:f=>{(L[c]??=[]).push(f);setTimeout(()=>f(q(c)),0);return()=>L[c]=L[c].filter(x=>x!==f)}});
 // Arquivos: o site aponta para /_blob/<id>; aqui trocamos pelo arquivo guardado no navegador
 const U=new Map,url=async id=>{if(!U.has(id)){const b=await pede(loja('arquivos','readonly').get(id));if(!b)return'';U.set(id,URL.createObjectURL(b))}return U.get(id)};
 const troca=e=>{for(const a of['src','href']){const v=e.getAttribute?.(a);if(v?.startsWith('/_blob/'))url(decodeURIComponent(v.slice(7))).then(u=>{if(u&&e.getAttribute(a)===v)e.setAttribute(a,u)})}},varre=n=>{if(n.nodeType===1){troca(n);n.querySelectorAll('[src^="/_blob/"],[href^="/_blob/"]').forEach(troca)}};
 new MutationObserver(l=>{for(const m of l)m.type==='attributes'?troca(m.target):m.addedNodes.forEach(varre)}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href']});
 // a foto falha uma vez antes da troca; esse aviso não pode chegar à página
 addEventListener('error',e=>{const v=e.target?.getAttribute?.('src');if(v?.startsWith('/_blob/')){e.stopImmediatePropagation();troca(e.target)}},true);
 const arq=f=>new Promise((ok,x)=>{const t=B.transaction('arquivos','readwrite');f(t.objectStore('arquivos'));t.oncomplete=ok;t.onerror=t.onabort=()=>x({code:'quota_exceeded',message:'Sem espaço neste aparelho.'})});
 const caps={db:{doc,collection:col},assets:{upload:async b=>{const id=crypto.getRandomValues(new Uint32Array(4)).join('');await arq(s=>s.put(b,id));return{id,url:await url(id),sizeBytes:b.size,contentType:b.type}},delete:id=>{U.delete(id);return arq(s=>s.delete(id))},list:async()=>({assets:(await pede(loja('arquivos','readonly').getAllKeys())).map(id=>({id})),usage:{}})},
  downloads:{save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}}};
 navigator.storage?.persist?.().catch(()=>{});window.AVILA_LOCAL=true;window.claude={use:async n=>caps[n]??null}};
