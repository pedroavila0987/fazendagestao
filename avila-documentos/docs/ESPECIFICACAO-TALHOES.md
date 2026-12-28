# GRUPO AVILA --- MÓDULO DE TALHÕES

## Resumo funcional para melhorar o aplicativo

**Objetivo:** organizar cada área da propriedade individualmente,
acompanhando operações, aplicações, adubação, custos, desenvolvimento e
produtividade. Cada talhão terá seu próprio histórico, integrado ao
financeiro central. O cadastro de talhões continuará opcional.

## 1. Lista geral de talhões

Em **Lavouras → Safras → Talhões**, criar: - Lista pesquisável por nome
ou código. - Filtros por propriedade, safra, cultura e situação. -
Alternância entre visualização em lista e mapa. - Cartões com
nome/código, área, cultura, safra, situação e custo acumulado. - Botão
para cadastrar novo talhão. - Acesso à página individual de cada talhão.

Não preencher áreas, culturas, variedades, produtividade ou localização
sem informação do usuário.

## 2. Cadastro do talhão

Campos principais: - Nome ou código. - Propriedade. - Área em
hectares. - Safra. - Cultura (soja como principal). -
Variedade/cultivar, se informada. - Situação: planejamento, preparo,
plantado, desenvolvimento, colhido ou encerrado. - Observações.

Campos opcionais: - Limites geográficos no mapa. - Data de plantio e
emergência. - População, espaçamento e meta de produtividade. - Tipo de
solo e análise de solo.

Talhão, máquina, safra e cultura não devem ser obrigatórios para todo
lançamento financeiro. Se o usuário não souber, o campo fica vazio.

## 3. Página individual

Ao abrir um talhão, mostrar abas ou seções: 1. Resumo 2. Operações 3.
Aplicações 4. Adubação 5. Custos 6. Desenvolvimento 7. Colheita e
produtividade 8. Documentos 9. Histórico

### Resumo

Exibir identificação, propriedade, safra, cultura, área conhecida,
situação, data de plantio quando cadastrada, custo acumulado, custo por
hectare (somente se a área for conhecida), últimas atividades e tarefas
futuras.

### Operações

Registrar preparo do solo, correção, calcário, dessecação, plantio,
adubação, pulverização, manejo, colheita e outras atividades
configuráveis. Cada operação pode conter data, descrição, área
trabalhada, máquina, horímetro, operador, insumo, quantidade,
observações e documento. Campos desconhecidos ficam vazios.

### Aplicações

Histórico com data, objetivo, produto, ingrediente ativo quando
informado, dose e unidade, volume de calda, área aplicada,
máquina/pulverizador, condições registradas, observações e
receita/recomendação anexada. Não recomendar automaticamente produtos,
doses ou misturas; o módulo registra e consulta informações fornecidas
pelo usuário ou responsável técnico.

### Adubação

Guardar data, produto, formulação, quantidade total, dose por hectare,
área aplicada, método, etapa da cultura e observações. Permitir
relacionar consumo ao estoque quando o controle estiver ativo.

### Custos

Mostrar custos por categoria: sementes, fertilizantes, adubação,
defensivos, herbicidas, fungicidas, inseticidas, plantio, pulverização,
operações, combustível, manutenção apropriada, colheita, frete, mão de
obra e outros.

Cada item deve mostrar data, descrição, categoria, valor, documento e
vínculo com a movimentação financeira original.

**Regra obrigatória:** os custos do talhão são visualizações ou rateios
de registros financeiros centrais. Nunca criar uma segunda despesa só
porque ela foi associada ao talhão.

Se uma despesa atender vários talhões, permitir rateio por valor ou
percentual. A soma dos rateios precisa ser igual ao valor original. Sem
rateio informado, manter o gasto sem distribuição por talhão ou
perguntar ao usuário.

### Desenvolvimento

Linha do tempo de observações: data, fase/estádio quando identificado,
condição visual, problemas observados, fotos, providências e
comentários. A IA pode organizar e resumir, mas não inventar diagnóstico
ou estádio.

### Colheita e produtividade

Registrar data de início/fim, área colhida, quantidade produzida,
unidade, umidade/descontos quando informados, perdas, observações e
destino/armazenagem se conhecido.

Calcular produtividade somente quando houver produção e área válidas. Se
produção estiver em sacas, mostrar o peso da saca utilizado; não assumir
conversões silenciosamente.

### Documentos

Anexar análises de solo, receitas, recomendações, notas fiscais,
comprovantes, relatórios de operação, fotos e outros documentos.

## 4. Mapa dos talhões

Criar mapa opcional da propriedade: - Mostrar somente limites e áreas
cadastrados pelo usuário. - Selecionar um talhão no mapa e abrir sua
página. - Diferenciar talhões por cores discretas conforme cultura ou
situação, quando esses dados existirem. - Mostrar nome/código e área
conhecida. - Alternar entre mapa e lista. - Não inventar coordenadas,
limites, área ou localização. - Se não houver mapa cadastrado, a lista
deve continuar funcionando normalmente.

A referência visual das imagens enviadas é um mapa de propriedade
dividido em áreas, com contornos visíveis e seleção individual dos
talhões.

## 5. IA aplicada aos talhões

Reconhecer comandos como: - "Lance R\$ 8.000 de fertilizantes no talhão
3, safra 2026/2027." - "Registre a aplicação de hoje no talhão 2." -
"Anote que o talhão 1 foi plantado com soja." - "Quanto já gastamos no
talhão 4?" - "Mostre todas as aplicações do talhão 3." - "Compare os
custos dos talhões da safra 2026/2027."

A IA deve identificar talhão, safra e cultura quando houver
correspondência clara; extrair data, valor, produto, quantidade e
descrição; consultar dados reais; apresentar prévia antes de salvar;
perguntar quando houver ambiguidade; nunca inventar área, dose, produto,
produtividade ou custo.

Se o usuário disser "paguei R\$ 10.000 em fertilizantes para soja", sem
informar talhão, registrar a despesa no Financeiro e na safra quando
identificada. O vínculo com talhão fica vazio até ser informado.

## 6. Integração com outros módulos

-   **Financeiro:** custos apontam para o registro financeiro original.
-   **Estoque:** consumo pode ser relacionado ao talhão, sem duplicar a
    compra.
-   **Máquinas:** operações podem registrar máquina e horímetro.
-   **Safras:** talhões pertencem a uma safra quando associados pelo
    usuário.
-   **Relatórios:** custos, custo/ha, operações, aplicações e
    produtividade.
-   **IA:** criar e consultar registros por linguagem natural, com
    confirmação quando necessário.

## 7. Relatórios

Oferecer relatórios de: - Custo total por talhão. - Custo por hectare. -
Custo por categoria. - Comparação entre talhões da mesma safra. -
Histórico de aplicações e operações. - Quantidade de insumos
utilizada. - Área plantada e colhida. - Produção e produtividade. -
Resultado por talhão, quando receitas e custos estiverem vinculados.

Mostrar período, safra, unidade e origem dos dados. Não comparar
unidades diferentes sem conversão explícita.

## 8. Organização visual

**Tela de lista:** título "Talhões", filtros de
propriedade/safra/cultura, botões "Lista" e "Mapa", tabela ou cartões
com código, área, cultura, safra, situação e custo, além do botão "Novo
talhão".

**Tela individual:** cabeçalho com nome/código e safra; resumo com área,
cultura, situação e custo; abas claras; histórico cronológico; botão
rápido para registrar atividade.

No celular, as abas podem virar navegação horizontal ou lista de seções.
No computador, usar abas ou navegação lateral.

## 9. Testes obrigatórios

1.  Cadastrar talhão com campos opcionais vazios.
2.  Pesquisar e filtrar a lista.
3.  Abrir o histórico individual.
4.  Registrar operação e aplicação.
5.  Associar custo financeiro existente sem criar outra despesa.
6.  Manter despesas sem talhão válidas no Financeiro.
7.  Validar rateios entre talhões.
8.  Calcular custo/ha somente com área conhecida.
9.  Calcular produtividade somente com produção e área válidas.
10. Não inventar limites ou coordenadas no mapa.
11. Fazer a IA perguntar quando o talhão for ambíguo.
12. Confirmar persistência dos dados após reiniciar o aplicativo.

## 10. Regra principal

**Cada talhão tem seu próprio histórico operacional e agronômico, mas o
financeiro permanece centralizado.** O usuário registra uma informação
uma vez; o sistema a relaciona à safra, talhão, máquina, estoque e
relatórios somente quando os vínculos forem conhecidos e confirmados.

O módulo deve ser completo para quem deseja controlar cada detalhe, mas
opcional e rápido para quem só precisa registrar um custo ou uma
operação.
