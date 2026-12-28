const R0=[],ok=(n,c,x='')=>R0.push((c?'ok ':'FALHOU ')+n+(c?'':' '+JSON.stringify(x)));const w=ms=>new Promise(r=>setTimeout(r,ms));
const T=()=>Fin.total({tipo:'despesa'}),bt=(re,e=document.querySelector('#dlg'))=>[...e.querySelectorAll('button')].find(b=>re.test(b.textContent)&&!b.disabled&&b.offsetParent);
const fr=['Paguei R$ 10.000 em fertilizantes para soja da safra 2026/2027','Paguei R$ 2.400 em filtros','Saiu R$ 3.000 de diesel para o trator','Recebi R$ 50.000 da venda de soja','Gastei R$ 1.500 com medicamentos do gado'];
for(const f of fr){const n=Fin.todos().length,a=T();Lanc.abrir({texto:f});await w(250);let d=document.querySelector('#dlg');
 for(let i=0;i<5&&Fin.todos().length===n;i++){const b=bt(/É outro|lançar mesmo|Confirmar|^Lançar|Gravar|Salvar/i);if(!b)break;b.click();await w(250)}
 ok(f+' +1',Fin.todos().length===n+1,{txt:d.innerText.slice(0,500),bs:[...d.querySelectorAll('button')].map(b=>b.textContent)});
 const t=Fin.todos().at(-1);R0.push([t.tipo,t.valor,t.cat,t.dep,t.safra,t.maquina,t.origem].join('|'));if(d.open)d.close()}
ok('sem maquina inventada',!Fin.todos().slice(-5).some(t=>t.maquina));
// formulario
Lanc.form({tipo:'despesa',valor:930000,cat:'lavoura-calcario',desc:'Calcario',pago:false,nParcelas:3,vencimento:hoje()},{aoSalvar:t=>window.__s=t});await w(200);const n=Fin.todos().length;
for(let i=0;i<4&&Fin.todos().length===n;i++){bt(/Gravar|Salvar|outro|mesmo/i)?.click();await w(300)}
const t=Fin.todos().at(-1);ok('form 3 parcelas',Fin.todos().length===n+1&&t.parcelas.length===3,document.querySelector('#dlg').innerText.slice(0,400));ok('aoSalvar',!!window.__s);
const a=T();Lanc.pagar(t.id,t.parcelas[0].id);await w(200);bt(/Registrar|Salvar|Confirmar/i)?.click();await w(300);ok('pagar',Fin.pago(Fin.pega(t.id))===310000,document.querySelector('#dlg').innerText.slice(0,300));ok('pagar sem nova despesa',T()===a);
document.querySelector('#dlg').close?.();
for(const q of ['Quanto gastei com fertilizantes nesta safra?','Mostre todas as despesas com filtros.','Qual o custo da soja em 2026/2027?','Quanto gastei com diesel este mês?','Quais contas vencem nos próximos 15 dias?','Quanto a pecuária custou no período?','Qual máquina teve mais gastos de manutenção?','qual o saldo das contas'])R0.push(q+' => '+(Consulta.responder(q)?.texto||'NULL').slice(0,230));
ok('soma cats',soma(Cad.cats(),c=>Fin.total({tipo:'despesa',cat:c.id}))+Fin.total({tipo:'despesa',cat:'x'})===T());
return R0
