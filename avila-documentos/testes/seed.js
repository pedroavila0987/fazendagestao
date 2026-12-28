// Dados FICTÍCIOS só para teste local. Nunca publicar.
window.__SEED=(()=>{const c=x=>x,H=new Date(),iso=n=>{const d=new Date(H.getFullYear(),H.getMonth(),H.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};let k=0;
const T={};const tx=(tipo,valor,dia,desc,cat,dep,x={},pg='pago')=>{const id='t'+(++k),n=x.np||1,v=Math.floor(valor/n);T[id]={tipo,valor,data:iso(dia),desc,descNorm:desc.toLowerCase(),cat,dep,origem:'manual',criadoEm:new Date(+H+dia*864e5).toISOString(),atualizadoEm:H.toISOString(),...x,parcelas:Array.from({length:n},(_,i)=>({id:id+'p'+i,n:i+1,venc:x.venc!==undefined?iso(x.venc+i*30):iso(dia),valor:i===n-1?valor-v*(n-1):v,pags:pg==='pago'||(pg==='parcial'&&i===0)?[{id:id+'g'+i,data:iso(dia),valor:pg==='parcial'?Math.floor(v/2):(i===n-1?valor-v*(n-1):v),conta:x.cta||'cc1',forma:'Pix',fit:'',conciliado:false}]:[]}))};delete T[id].np;delete T[id].cta;if(typeof T[id].venc==='number')delete T[id].venc;return id};
const S='2026-2027',A='2025-2026';
tx('despesa',1000000,-60,'Paguei R$ 10.000 em fertilizantes para soja da safra 2026/2027','lavoura-fertilizantes','lavoura',{safra:S,cultura:'Soja',item:'i1',qtd:4,un:'t',pessoa:'Cooperativa Teste'});
tx('despesa',240000,-40,'Filtros','maquinas-filtros','maquinas');
tx('despesa',300000,-30,'Diesel para o trator','maquinas-diesel','maquinas',{safra:S,maquina:'m1',qtd:500,un:'L',item:'i2'});
tx('despesa',2700000,-50,'Defensivos em 3 vezes','lavoura-herbicidas','lavoura',{safra:S,np:3,venc:-10,pessoa:'Agro Exemplo'},'parcial');
tx('despesa',150000,-12,'Medicamentos do gado','pecuaria-medicamentos','pecuaria',{lote:'l1'});
tx('despesa',480000,-5,'Sementes de soja','lavoura-sementes-de-soja','lavoura',{safra:S,venc:12,talhao:'f1'},'aberto');
tx('despesa',89000,-3,'Conta de luz','administrativo-energia','administrativo',{venc:4},'aberto');
tx('despesa',620000,-20,'Revisão trator e plantadeira','maquinas-revisao','maquinas',{rateio:[{valor:400000,cat:'maquinas-revisao',dep:'maquinas',maquina:'m1',safra:S},{valor:220000,cat:'maquinas-revisao',dep:'maquinas',maquina:'m2',safra:S}]});
tx('despesa',12000000,-90,'Entrada de implemento','patrimonio-compra-de-implementos','patrimonio',{});
tx('despesa',5400000,-300,'Fertilizantes safra anterior','lavoura-fertilizantes','lavoura',{safra:A});
tx('receita',18500000,-200,'Venda de soja safra anterior','receita-venda-de-soja','lavoura',{safra:A,qtd:1400,un:'saca'});
tx('receita',5000000,-15,'Recebi R$ 50.000 da venda de soja','receita-venda-de-soja','lavoura',{safra:S});
tx('receita',3200000,-25,'Venda de 8 novilhas','receita-venda-de-animais','pecuaria',{lote:'l1',venc:20},'aberto');
tx('entrada',10000000,-100,'Custeio liberado','banco-emprestimo-recebido','administrativo');
tx('transferencia',500000,-8,'Transferência para poupança','banco-transferencia-entre-contas','administrativo',{contaDest:'cc2'});
return{financial_transactions:T,harvests:{[S]:{nome:'2026/2027',cultura:'Soja',situacao:'em andamento',areaTotal:120,areaPlantada:110,inicio:iso(-120)},[A]:{nome:'2025/2026',cultura:'Soja',situacao:'concluída',areaTotal:120,areaPlantada:105,producaoSacas:6300}},
properties:{p1:{nome:'Propriedade Teste',area:150}},accounts:{cc1:{nome:'Conta corrente teste',tipo:'banco',saldoInicial:2000000,saldoData:iso(-400)},cc2:{nome:'Poupança teste',tipo:'banco',saldoInicial:0,saldoData:iso(-400)}},
fields:{f1:{nome:'1',area:45,propriedade:'p1'},f2:{nome:'Baixada',area:65,propriedade:'p1'}},machines:{m1:{nome:'Trator Teste 110',tipo:'Trator',marca:'Marca X',modelo:'110',ano:2015,horimetro:4200},m2:{nome:'Plantadeira Teste',tipo:'Plantadeira'}},
livestock_lots:{l1:{nome:'Novilhas',categoria:'Novilha',cabecas:32,data:iso(-150)},l2:{nome:'Bois engorda',categoria:'Boi',cabecas:20,data:iso(-80)}},pastures:{a1:{nome:'Piquete 1',area:8,lote:'l1'}},
inventory_items:{i1:{nome:'Adubo NPK',cat:'lavoura-fertilizantes',un:'t',min:1},i2:{nome:'Diesel',cat:'maquinas-diesel',un:'L',min:400}},inventory_movements:{v1:{item:'i1',tipo:'entrada',qtd:4,data:iso(-60),custoUn:250000,tx:'t1'},v2:{item:'i1',tipo:'saida',qtd:2,data:iso(-45),custoUn:250000,safra:S,talhao:'f1'},v3:{item:'i2',tipo:'entrada',qtd:500,data:iso(-30),custoUn:600,tx:'t3'},v4:{item:'i2',tipo:'saida',qtd:180,data:iso(-22),custoUn:600,maquina:'m1',safra:S}},
settings:{geral:{safraAtiva:S,autoSafra:{lavoura:true,maquinas:true},metodoEstoque:'compra'}}}})();
