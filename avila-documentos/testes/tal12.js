const R0=[],ok=(n,c,x='')=>R0.push((c?'ok ':'FALHOU ')+n+(c?'':' '+JSON.stringify(x).slice(0,600))),w=ms=>new Promise(r=>setTimeout(r,ms)),dl=()=>document.querySelector('#dlg'),bt=(re,e=dl())=>[...e.querySelectorAll('button')].find(b=>re.test(b.textContent)&&!b.disabled&&b.offsetParent);
const D0=()=>Fin.total({tipo:'despesa'});
Tal.formTalhao();await w(150);dl().querySelector('[name=nome]').value='3';bt(/Salvar|Cadastrar/).click();await w(300);const t3=DB.lista('fields').find(f=>f.nome==='3');ok('1 so nome',!!t3&&!t3.area,t3);
if(dl().open)dl().close();const n3=Tal.nums(t3,'2026-2027');ok('8 sem area sem custo/ha',n3.ha===null);ok('9 sem producao',n3.prod===null);
App.ir('talhoes-'+t3.id+'-historico');await w(300);ok('3 historico',/Histórico/.test(document.querySelector('#view').innerText));
// 4 e IA
let n=Fin.todos().length,a=D0();Lanc.abrir({texto:'Lance R$ 8.000 de fertilizantes no talhão 3, safra 2026/2027'});await w(300);const pv=dl().innerText.slice(0,300);for(let i=0;i<4&&Fin.todos().length===n;i++){const b=bt(/É outro|mesmo|Confirmar|^Lançar|Gravar/i);if(!b)break;b.click();await w(300)}
const g=Fin.todos().at(-1);ok('IA gasto talhao 3',Fin.todos().length===n+1&&g.talhao===t3.id&&g.valor===800000&&g.safra==='2026-2027',[g,pv]);if(dl().open)dl().close();
ok('custo no talhao',Tal.custo(t3.id,'2026-2027').total===800000);ok('soma 1x',D0()===a+800000);
n=Fin.todos().length;Lanc.abrir({texto:'Registre a aplicação de hoje no talhão 3'});await w(400);ok('IA aplicacao abre form',/opera|aplica/i.test(dl().innerText)&&Fin.todos().length===n,dl().innerText.slice(0,300));if(dl().open)dl().close();
Lanc.abrir({texto:'paguei R$ 10.000 em fertilizantes para soja'});await w(300);for(let i=0;i<4&&Fin.todos().length===n;i++){const b=bt(/É outro|mesmo|Confirmar|^Lançar|Gravar/i);if(!b)break;b.click();await w(300)}ok('6 sem talhao',Fin.todos().length===n+1&&!Fin.todos().at(-1).talhao,Fin.todos().at(-1));if(dl().open)dl().close();
// 7 rateio errado barrado
ok('7 rateio errado',!(await Fin.lancar({tipo:'despesa',valor:1000,cat:'lavoura-calcario',desc:'x',rateio:[{valor:400,talhao:'f1'},{valor:500,talhao:'f2'}]})));
// 11 ambiguo
await DB.salva('fields',{nome:'Baixada 1'});await DB.salva('fields',{nome:'Baixada 2'});const f2=Cad.talhao('f2');await DB.salva('fields',{id:'f2',nome:'Várzea'});n=Fin.todos().length;Lanc.abrir({texto:'paguei 500 de calcário no talhão baixada'});await w(300);ok('11 ambiguo pergunta',/Baixada 1/.test(dl().innerText)&&/Baixada 2/.test(dl().innerText),dl().innerText.slice(0,400));if(dl().open)dl().close();
for(const q of['Quanto já gastamos no talhão 3?','Mostre todas as aplicações do talhão 3','Compare os custos dos talhões da safra 2026/2027','quanto gastei no talhão 9?'])R0.push(q+' => '+(Consulta.responder(q)?.texto||'NULL').slice(0,250));
ok('10 sem limites',!Tal.tem(t3));return R0
