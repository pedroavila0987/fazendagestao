# Banco de dados

Cada registro é um documento JSON dentro de uma coleção. No servidor próprio, fica na tabela `documentos` (coleção, id, dado). A visão `lancamentos` mostra o dinheiro em reais para consulta com SQL.

Dinheiro é inteiro em centavos. Data é AAAA-MM-DD. Todo registro tem criadoEm e atualizadoEm.

## Regra central

Um gasto é gravado uma vez em `financial_transactions`. Todas as telas leem o mesmo registro. Compra e conta a pagar são o mesmo registro; o pagamento só acrescenta um item em `parcelas[].pags`.

```
FINANCEIRO 
 financial_transactions (o registro ÚNICO):
 {id, tipo:'despesa'|'receita'|'entrada'|'saida'|'transferencia', valor(centavos), data, desc, descNorm, cat, dep, cultura, safra, talhao, maquina, lote, propriedade,
  pessoa (para quem foi / de quem veio, opcional), qtd, un, forma, obs, docs:[idDocumento], origem:'manual'|'ia'|'importacao', textoOriginal,
  contaDest (só transferência), item (id do estoque), rateio:[{valor,cat,dep,safra,talhao,maquina,lote}] (soma valor),
  parcelas:[{id,n,venc,valor,pags:[{id,data,valor,conta,forma,fit,doc,conciliado}]}] (soma valor)}
 'entrada'/'saida' dinheiro que passa pelo banco mas não é receita nem despesa (empréstimo, amortização, aplicação).
 Compra e obrigação são o mesmo registro (parcelas em aberto conta a pagar). Pagamento só acrescenta um item em pags: NUNCA cria outra despesa.
```

## Estoque

```
ESTOQUE 
 inventory_items {id,nome,cat,un,min,local}  |  inventory_movements {id,item,tipo:'entrada'|'saida'|'ajuste'|'perda'|'devolucao',qtd,data,custoUn(centavos),tx,safra,talhao,maquina,lote,op,obs}
 'ajuste' usa qtd com sinal (inventário). Movimento de estoque nunca cria despesa.
```

## Coleções

- harvests: nome '2026/2027', cultura, situacao 'planejamento'|'em andamento'|'concluída'|'arquivada', areaTotal, areaPlantada (ha), inicio, fim, metaSacasHa, producaoSacas (só se informada à mão; senão some das colheitas), obs. Cad.safras() pode trazer uma safra virtual (virtual:true): ao editar, grave com o mesmo id.
- crops: nome (culturas extras habilitadas; Soja é sempre a principal)
- properties: nome, area, municipio, obs
- fields (talhões): nome, area, propriedade, solo, obs, safras:{<safraId>:{cultura,variedade,plantio,populacao,espacamento}}, desenho:[[x,y]...] (0 a 100, croqui feito pela pessoa)
- field_operations: tipo 'analise'|'preparo'|'calcario'|'tratamento'|'inoculante'|'adubacao'|'dessecacao'|'plantio'|'pulverizacao'|'manejo'|'colheita'|'frete'|'outra', situacao 'planejada'|'feita', data, safra, talhao, area, maquina, produtos:[{item(estoque, opcional),nome,dose,un,qtd}], clima, responsavel, tx, obs; só colheita: sacas, umidade, impureza, destino. Baixa de estoque de operação feita: Est.mover com op:<id da operação>.
- sale_contracts: comprador, data, entrega, sacas, precoSaca(centavos), safra, situacao 'aberto'|'entregue'|'cancelado', entregas:[{data,sacas,ticket}], tx:[ids de receitas], obs
- rain_records: data, mm, local(propriedade ou talhão, opcional), obs
- livestock_lots: nome, categoria, sexo, cabecas (quantidade no cadastro), data, pasto, origem, situacao 'ativo'|'encerrado', brincos, obs
- livestock_events: lote, data, tipo 'pesagem'|'entrada'|'saida'|'compra'|'venda'|'nascimento'|'morte'|'transferencia'|'vacina'|'medicamento'|'vermifugo'|'suplementacao'|'manejo'|'ocorrencia', cabecas, pesoMedio(kg), loteDest, produto, dose, proxima (data de reforço), carencia(dias), escore, item, tx, obs. Cabeças atuais = cabecas do lote + entradas - saídas (função Reb.cabecas(loteId) em pecuaria.js).
- pastures: nome, area, capim, propriedade, lote(atual), entradaLote, desenho, obs
- machines: nome, tipo 'Trator'|'Colheitadeira'|'Plantadeira'|'Pulverizador'|'Implemento'|'Caminhão'|'Veículo'|'Outro', marca, modelo, ano, serie, horimetro, situacao, obs
- maintenance_records: maquina, tipo 'preventiva'|'corretiva'|'abastecimento', data, horimetro, descricao, litros, itens:[{item,nome,qtd}], proximaData, proximoHorimetro, tx, situacao 'feita'|'agendada', obs
- accounts: nome, tipo 'banco'|'caixa'|'cartao', saldoInicial(centavos), saldoData, obs (sem agência, conta nem senha)
- documents: nome, tipo 'nota'|'boleto'|'comprovante'|'extrato'|'contrato'|'car'|'licenca'|'analise'|'outro', data, venc, arquivo (id do asset; URL "/_blob/"+id), mime, tamanho, tx, extraido:{}, obs
- classification_rules: pal (texto), cat, ativa, usos, origem
- import_batches: nome, em, formato, conta, linhas:[{data,desc,valor,entra,fit,acao:'novo'|'conciliado'|'ignorado',tx}]
- tasks: titulo, data, hora, feita, feitaEm, prioridade, repete ''|'semanal'|'mensal'|'anual', maquina, talhao, lote, safra, obs
- budgets: safra ou ano, linhas:{<grupoId>:centavos}
- assets_farm: nome, tipo 'terra'|'maquina'|'veiculo'|'construcao'|'benfeitoria'|'outro', data, valorCompra, valorAtual, area, maquina, situacao, obs, tx:[ids]
- settings/geral: ver DB.conf()
- field_notes: talhao, safra, data, fase, condicao, problemas, providencias, comentario, fotos
- properties (fazendas), campos novos: uf, posse, responsavel, areaLavoura, areaPasto, areaReserva, car, matricula, ccir
- propriedade (id da fazenda) também existe em livestock_lots, machines, inventory_items, documents, assets_farm e financial_transactions
- studio_charts: titulo, fonte, dim, grao, serie, med, agg, tipo, ordem, top, acum, tend, f:{per,de,ate,safra,propriedade,dep,so}, onde:[páginas], largo
- studio_tables: nome, cols:[{id,nome,tipo,ops,fx,fmt,total}], linhas:[{_,<coluna>:valor}]
- team_members: nome, papel, email, telefone, cargo, desde, fazendas, ativo, obs
- terms_acceptances: nome, em, versao
- settings/empresa: razao, cnpj, email, endereco, encarregado, foro
- audit_log/<dia>: ev:{<id>:{em,acao,col,reg,nome,valor,dif,motivo,copia,por}}
