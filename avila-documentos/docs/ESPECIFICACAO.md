# GRUPO AVILA --- ESPECIFICAÇÃO MESTRA DO APLICATIVO

**Versão:** 2.0\
**Data de consolidação:** 27/12/2026\
**Finalidade:** documento de referência para projetar, desenvolver,
testar e evoluir o sistema de gestão agrícola, pecuária e financeira do
Grupo Avila.

------------------------------------------------------------------------

## 1. Visão do projeto

O Grupo Avila será um sistema de gestão rural e financeira, responsivo
para computador, tablet e celular, em português brasileiro. Deve ser
completo nos recursos, mas simples de operar no dia a dia. A pessoa
responsável pela fazenda precisa registrar uma informação uma única vez
e encontrá-la automaticamente nos módulos, categorias, safras e
relatórios aos quais ela pertence.

O centro do sistema é um **banco de dados único e organizado**, que
relaciona os registros. Os módulos não devem criar cópias independentes
de uma mesma despesa. Financeiro, Lavouras, Pecuária, Máquinas, Estoque
e Relatórios consultam o mesmo registro e exibem visões diferentes dele.

### Objetivo principal

Transformar anotações, lançamentos digitados e documentos em informações
organizadas para responder: - Quanto foi gasto? - Em que categoria? - Em
qual departamento? - Em qual safra? - Qual o custo acumulado da soja? -
Quanto foi gasto com filtros, óleos, combustível, fertilizantes ou
defensivos? - Quais contas estão pendentes? - Qual o resultado
financeiro e operacional? - O que entrou e saiu do estoque? - Quais
despesas pertencem à lavoura, à pecuária, às máquinas ou à
administração?

### Princípios obrigatórios

1.  Registrar uma movimentação uma única vez.
2.  Distribuir a informação por vínculos, sem duplicar valores.
3.  Não inventar valores, datas, produtos, máquinas, safras, talhões,
    lotes ou categorias.
4.  Se a IA não tiver certeza, perguntar antes de confirmar.
5.  Manter lavoura e pecuária separadas, com visão consolidada opcional.
6.  Manter histórico consultável de cada categoria.
7.  Permitir campos opcionais quando a informação não estiver
    disponível.
8.  Não exigir cadastro de fornecedores.
9.  Não incluir fluxos de milho nem silagem.
10. Não executar pagamentos, transferências ou movimentações bancárias.
11. Não misturar exemplos demonstrativos com dados reais.
12. Priorizar utilidade, rapidez e clareza em vez de telas cheias de
    enfeites.

------------------------------------------------------------------------

## 2. Identidade visual e experiência

### Direção visual

A identidade deve transmitir gestão rural profissional, confiança,
organização e ligação com o campo.

-   Paleta principal: verde-floresta, verde-escuro, verde folha e tons
    naturais.
-   Cores de apoio: branco, cinza suave e tons discretos para estados e
    alertas.
-   Aparência: limpa, robusta, profissional e prática.
-   Evitar excesso de efeitos, gradientes, sombras fortes e cartões
    apertados.
-   Usar ícones intuitivos para lavoura, pecuária, dinheiro, máquinas,
    estoque e relatórios.
-   Valores financeiros devem ter boa legibilidade e alinhamento.
-   No celular, priorizar leitura rápida e botões acessíveis.
-   No computador, usar menu lateral e área de trabalho ampla.

### Navegação principal

1.  Painel geral
2.  Lavouras
3.  Pecuária
4.  Financeiro
5.  Máquinas e frota
6.  Estoque
7.  Relatórios
8.  Assistente IA
9.  Configurações

Cada departamento deve abrir uma área própria, com submenus. Não colocar
todos os dados em uma única tela.

### Preferências de usabilidade já definidas

-   Lançamentos rápidos e simples.
-   Não obrigar o preenchimento de talhão, máquina, lote ou safra quando
    desconhecidos.
-   Campos opcionais devem permanecer vazios até serem informados.
-   Pesquisas e filtros por período, categoria, safra e departamento.
-   Toda categoria importante deve abrir seu histórico individual.
-   O sistema deve funcionar bem em celular e computador.
-   Não usar dados fictícios como se fossem dados da fazenda.

------------------------------------------------------------------------

## 3. O que as imagens de referência mostram e como aproveitar

As imagens enviadas são referências visuais e funcionais. Elas não devem
ser copiadas literalmente nem usadas como fonte de números reais. Os
valores, nomes e indicadores que aparecem nelas são exemplos visuais,
não dados confirmados do Grupo Avila.

### 3.1. Referência de aplicativo rural com imagens aéreas e mapas de campos

Uma das imagens mostra três telas de celular sobre uma fotografia aérea
de uma propriedade agrícola. A primeira tela apresenta um painel de
observação da fazenda com indicadores ambientais e de condição do campo.
A segunda destaca uma área/cultura com acompanhamento de crescimento. A
terceira mostra divisões de áreas em um mapa, com limites desenhados e
alternância entre mapa e lista.

**O que aproveitar:** - Visual de campo e imagens aéreas como elemento
de contexto. - Mapa com áreas delimitadas. - Alternância entre mapa e
lista. - Cartões pequenos de indicadores. - Navegação móvel com ícones
na parte inferior.

**Adaptação para o Grupo Avila:** - Criar uma área de mapas e talhões,
mas deixar talhões opcionais. - Permitir associar área, cultura, safra e
operações quando o usuário tiver essas informações. - Não inventar
mapas, limites, área ou localização. - Indicadores de solo, clima, água
ou saúde da planta só podem aparecer quando houver integração ou dados
inseridos; não simular medições reais.

### 3.2. Referência de painel financeiro em celular

Outra imagem mostra um celular com um painel financeiro, um gráfico
circular de composição, cartões de receitas, custos, resultado
operacional e resultado líquido, além de blocos para saúde financeira,
insumos, diesel e máquinas. Há também um cartão de potencial geral de
vendas.

**O que aproveitar:** - Resumo financeiro de leitura rápida. - Receitas,
despesas, resultado e indicadores separados. - Gráfico por categoria. -
Cartões clicáveis para abrir o detalhamento. - Resumo de custos por
safra.

**Adaptação para o Grupo Avila:** - Mostrar receitas, despesas,
saldo/resultado e contas pendentes. - Não exibir "potencial de vendas"
ou estimativas sem dados e método definidos. - Não preencher indicadores
com números fictícios. - Ao tocar em "Fertilizantes", "Diesel" ou
"Máquinas", abrir o histórico real daquela categoria.

### 3.3. Referência de dashboard agrícola em computador

A imagem de desktop mostra uma plataforma de gestão agrícola com menu
lateral, painel principal, cartões de indicadores, clima, saúde de
campo, resumo de solo, tarefas, alertas e distribuição de culturas.

**O que aproveitar:** - Menu lateral fixo. - Dashboard em blocos bem
organizados. - Indicadores no topo. - Área de tarefas e vencimentos. -
Alertas e atividades recentes. - Gráficos que resumem informações sem
substituir os detalhes.

**Adaptação para o Grupo Avila:** - Menu: Painel, Lavouras, Pecuária,
Financeiro, Máquinas, Estoque, Relatórios, IA e Configurações. - Painel
principal com dados financeiros e operacionais reais. - Alertas de
contas, estoque baixo, tarefas e registros pendentes de classificação. -
Clima e dados agronômicos somente se houver fonte ou lançamento real. -
Não adotar módulos de milho, silagem ou culturas que não foram
solicitadas.

### 3.4. Referência de gestão rural em dois celulares

Uma imagem apresenta dois celulares com uma tela inicial de fazenda e
uma tela financeira. A tela inicial tem atalhos para Lavoura, Pecuária,
Financeiro, Máquinas, Estoque, Patrimônio, Mapas e Relatórios, além de
resumo da fazenda e andamento de atividades. A tela financeira mostra
safra selecionada, gráfico por categoria e listas de despesas.

**O que aproveitar:** - Atalhos diretos aos departamentos. - Seleção de
propriedade e safra. - Resumo geral com receitas, despesas, resultado e
custo por hectare. - Categorias clicáveis. - Navegação inferior no
celular. - Separação clara entre áreas operacionais e financeiras.

**Adaptação para o Grupo Avila:** - Nome e identidade Grupo Avila, sem
Fazenda Martinuzzi. - Propriedades podem ser configuradas pelo usuário;
não preencher nomes de propriedades sem confirmação. - O módulo de
Patrimônio pode ser considerado dentro de Máquinas e Frota/Ativos, sem
criar um cadastro obrigatório complexo. - Custo por hectare só deve ser
calculado quando a área estiver informada. - O andamento de atividades
deve ser baseado em registros reais.

### 3.5. Referência de dashboard web claro

Uma imagem mostra uma página web com barra lateral verde, cabeçalho com
filtros, cartões de receitas, despesas, saldo da safra e contas a pagar.
Abaixo há um gráfico de fluxo financeiro, resumo por atividade, tarefas
e vencimentos e atividades recentes.

**O que aproveitar:** - Hierarquia clara de informações. - Filtros
superiores por propriedade e safra. - Indicadores financeiros no topo. -
Gráfico de fluxo financeiro. - Resumo por atividade. - Lista de
vencimentos e ações rápidas.

**Adaptação para o Grupo Avila:** - Painel com valores reais e filtros
globais. - Gráfico de receitas, despesas e saldo por período. - Lista de
tarefas e contas a vencer. - Resumo separado de Lavoura, Pecuária e
Máquinas. - Botão "Novo lançamento" e acesso rápido ao Assistente IA.

### 3.6. Referência de aplicativo móvel de safra e talhões

Uma imagem composta por várias telas mostra fluxo de uso em celular:
abertura do aplicativo, tela inicial, lista de safras, detalhe da safra,
lista de talhões, mapa, detalhe de talhão, operações, custos,
financeiro, pecuária e relatórios.

**O que aproveitar:** - Fluxo de navegação em etapas. - Safras com
estado (em andamento/concluída). - Detalhe da safra com área e
operações. - Talhões em lista e mapa. - Linha do tempo de operações. -
Custos detalhados por categoria. - Relatórios de produtividade e
rentabilidade. - Tela de pecuária com rebanho, lotação, divisões e
manejo.

**Adaptação para o Grupo Avila:** - Soja como cultura principal. - Não
incluir milho nem silagem. - Permitir pastagens e outras culturas
somente se configuradas pelo usuário. - Talhões não são obrigatórios. -
Pecuária independente da lavoura. - O financeiro central alimenta as
telas de custo, evitando lançamentos repetidos.

### 3.7. Referência do aplicativo Agroger Pro 2

A imagem mostra o ícone/nome de um aplicativo chamado Agroger Pro 2. É
uma referência de produto do setor, não uma especificação detalhada de
funções.

**O que aproveitar:** - Considerar a expectativa de um aplicativo de
gestão rural dedicado, com acesso rápido e linguagem do campo. - Não
copiar marca, nome, logotipo, telas ou identidade visual de terceiros.

### 3.8. Referência de software agrícola em desktop e celular

Uma imagem apresenta uma plataforma agrícola em computador e celulares,
com menu lateral, cartões, listas e visualização em diferentes tamanhos
de tela.

**O que aproveitar:** - Mesma conta e mesmos dados em telas diferentes
quando houver sincronização. - Interface adaptável. - Dashboard amplo no
computador e telas simplificadas no celular. - Ações importantes
acessíveis sem navegar por muitos menus.

**Adaptação:** - A versão local inicial pode funcionar em um computador
e ser acessada no navegador desse computador. - Sincronização entre
dispositivos só deve ser considerada quando houver servidor e
infraestrutura configurados.

### 3.9. Referência de mapa de pecuária e lotes

Uma imagem mostra um celular com mapa de piquetes coloridos,
identificação de lotes, quantidade de animais, projeção de peso, escore
de condição e gráfico de peso.

**O que aproveitar:** - Mapa de piquetes e áreas de pastagem. -
Identificação de lotes. - Quantidade de cabeças por lote. - Pesagens e
evolução de peso. - Indicadores de condição corporal, quando
registrados. - Tarefas de manejo.

**Adaptação:** - Cadastro de lotes, animais/categorias, pesagens,
pastagens e movimentações. - Lotação e UA/ha calculadas apenas com peso,
área e critérios informados. - Não estimar peso ou condição corporal sem
dados. - Mapa de piquetes é opcional e depende de áreas cadastradas.

### 3.10. Referência de dashboard de planilha

A imagem final mostra um dashboard de vendas no Excel, com indicadores
no topo, gráfico de tendência, gráfico por categoria, ranking, tabela de
registros e insights.

**O que aproveitar:** - Indicadores sintéticos. - Tendência temporal. -
Distribuição por categoria. - Tabelas com registros detalhados. -
Relatórios exportáveis. - Filtros por período.

**Adaptação:** - Aplicar essa lógica aos custos rurais, receitas,
categorias, máquinas, estoque, safra e pecuária. - Não usar ranking de
produtos ou clientes como se fosse um sistema comercial. - Exportar
relatórios em PDF e CSV/Excel quando implementado.

### 3.11. Síntese visual das referências

O Grupo Avila deve combinar: - A identidade rural verde-escura e imagens
de campo como inspiração. - A clareza financeira dos painéis com cartões
e gráficos. - O fluxo móvel de safra, talhões, operações e custos. - A
gestão de pecuária com lotes, pesagens e pastagens. - A robustez de um
dashboard de computador. - A simplicidade de uma planilha bem
organizada, mas com banco de dados relacional e IA.

**Não copiar os números exibidos nas imagens.** São elementos
ilustrativos das referências.

------------------------------------------------------------------------

## 4. Estrutura principal do sistema

### 4.1. Painel geral

O painel é a página inicial e deve mostrar: - Total de receitas no
período. - Total de despesas no período. - Resultado financeiro. - Saldo
bancário, quando houver conciliação ou saldo informado. - Contas a
pagar. - Contas a receber. - Safra selecionada. - Resumo de lavoura. -
Resumo de pecuária. - Gastos com máquinas e manutenção. - Alertas de
estoque. - Lançamentos recentes. - Itens aguardando
classificação/confirmação. - Tarefas e vencimentos. - Atalhos para novo
lançamento, importação e Assistente IA.

Todos os indicadores devem ser calculados a partir dos registros
existentes. Se não houver dados, mostrar zero ou "sem dados
cadastrados", nunca números demonstrativos disfarçados.

### 4.2. Lavouras

Área independente para planejamento e acompanhamento das lavouras.

#### Safras

-   Cadastro de safras, por exemplo 2026/2027.
-   Situação: planejamento, em andamento, concluída ou arquivada.
-   Cultura principal: soja.
-   Outras culturas podem ser habilitadas/configuradas quando
    necessário.
-   Área total, área plantada e produtividade quando informadas.
-   Custos e receitas relacionados à safra.
-   Comparação entre safras.

#### Planejamento e operações

-   Análise de solo e consultoria.
-   Preparo e correção do solo.
-   Calcário e corretivos.
-   Sementes e tratamento.
-   Inoculante.
-   Fertilizantes e adubação.
-   Dessecação.
-   Plantio.
-   Manejo e aplicações.
-   Pulverizações.
-   Colheita.
-   Frete e armazenagem, quando aplicável.
-   Custos operacionais.

#### Categorias de custos da lavoura

-   Sementes.
-   Fertilizantes.
-   Defensivos.
-   Herbicidas.
-   Fungicidas.
-   Inseticidas.
-   Adubação.
-   Plantio.
-   Pulverização.
-   Colheita.
-   Operações.
-   Combustíveis.
-   Manutenção vinculada à operação, quando aplicável.
-   Arrendamento.
-   Análises e consultorias.
-   Mão de obra.
-   Frete.
-   Outros.

#### Talhões

Talhões são opcionais. Quando cadastrados, podem conter: -
Nome/identificação. - Área em hectares. - Cultura e variedade. - Data de
plantio. - População e espaçamento, se informados. - Adubação e
aplicações. - Operações realizadas. - Custos vinculados. - Produtividade
e colheita.

Não obrigar o usuário a cadastrar talhões para lançar custos de uma
safra.

### 4.3. Pecuária

Módulo independente da lavoura.

#### Cadastros e controles

-   Rebanhos e categorias animais.
-   Lotes.
-   Compras e vendas.
-   Entradas e saídas.
-   Pesagens.
-   Ganho médio diário.
-   Pastagens e piquetes.
-   Lotação.
-   Alimentação e suplementação.
-   Medicamentos e vacinas.
-   Manejos.
-   Fretes.
-   Mão de obra.
-   Custos e receitas.
-   Mortalidade e ocorrências, quando registradas.

#### Categorias financeiras da pecuária

-   Compra e venda de animais.
-   Pastagens.
-   Alimentação.
-   Suplementos.
-   Medicamentos.
-   Vacinas.
-   Manejo.
-   Fretes.
-   Mão de obra.
-   Outros.

Lavoura e pecuária devem ter relatórios próprios. O painel consolidado
pode somar os dois, sem perder a separação.

### 4.4. Financeiro

O financeiro é o centro de registros de receitas e despesas.

#### Recursos

-   Receitas.
-   Despesas.
-   Contas a pagar.
-   Contas a receber.
-   Contas bancárias.
-   Saldo inicial e conciliação.
-   Fluxo de caixa.
-   Crédito rural.
-   Financiamentos.
-   Juros.
-   Seguros.
-   Impostos e taxas.
-   Planejamento financeiro.
-   Histórico completo.
-   Anexos de comprovantes e documentos.

#### Categorias e subcategorias

**Lavoura** - Sementes. - Fertilizantes. - Defensivos. - Herbicidas. -
Fungicidas. - Inseticidas. - Adubação. - Plantio. - Pulverização. -
Colheita. - Operações. - Arrendamento. - Consultoria/análises. -
Combustível. - Frete.

**Máquinas e manutenção** - Tratores. - Colheitadeiras. -
Plantadeiras. - Pulverizadores. - Implementos. - Filtros. - Óleos e
lubrificantes. - Graxas. - Peças. - Pneus. - Combustível. - Oficina. -
Manutenção preventiva. - Manutenção corretiva.

**Administrativo** - Financiamentos. - Juros. - Crédito rural. - Bancos
e tarifas. - Seguros. - Impostos. - Funcionários e salários. -
Contabilidade. - Documentação. - Despesas administrativas.

**Pecuária** - Compra/venda de animais. - Pastagens. - Alimentação. -
Suplementação. - Medicamentos. - Vacinas. - Manejo. - Frete. - Mão de
obra.

#### Histórico individual por categoria

Cada categoria deve abrir uma página própria, por exemplo "Filtros",
mostrando: - Total acumulado. - Total no período selecionado. - Lista de
movimentações. - Data. - Descrição. - Valor. - Departamento. - Máquina,
se vinculada. - Safra, se vinculada. - Documento associado. - Filtros
por período, safra e departamento. - Exportação do histórico.

O mesmo vale para fertilizantes, combustível, óleos, peças, sementes,
defensivos e todas as demais categorias.

### 4.5. Máquinas e frota

Cadastro e histórico de: - Tratores. - Colheitadeiras. - Plantadeiras. -
Pulverizadores. - Implementos. - Outros equipamentos.

Cada máquina poderá ter: - Nome/identificação. - Marca e modelo, se
informados. - Ano e número de série, opcionais. - Horímetro. -
Abastecimentos. - Manutenções. - Filtros utilizados. - Óleos e
lubrificantes. - Graxas. - Peças. - Pneus. - Custos acumulados. -
Histórico preventivo e corretivo.

Máquina é vínculo opcional em um lançamento financeiro. Se o usuário
escrever apenas "paguei R\$ 2.400 em filtros", a IA classifica em
Filtros e pergunta qual máquina somente se isso for necessário para o
usuário.

### 4.6. Estoque

Categorias de estoque: - Sementes. - Fertilizantes. - Defensivos. -
Combustíveis. - Peças. - Filtros. - Óleos e lubrificantes. - Outros
insumos cadastrados.

Funções: - Entradas. - Saídas/consumo. - Saldo atual. - Unidade de
medida. - Quantidade mínima. - Alertas de estoque baixo. - Inventário. -
Histórico de movimentações. - Vínculo com safra, operação ou máquina
quando informado.

**Regra essencial:** compra, pagamento e consumo são eventos diferentes.
Eles devem ser relacionados, mas não somados como três despesas. O
sistema deve distinguir: - Compra/recebimento de mercadoria. - Registro
da obrigação financeira. - Pagamento da obrigação. - Entrada física no
estoque. - Consumo/baixa do estoque.

### 4.7. Relatórios

Relatórios filtráveis por período, safra, departamento, categoria,
máquina, lote e talhão, quando houver vínculo: - Custos por categoria. -
Custo por safra. - Custo por hectare, se a área estiver cadastrada. -
Rentabilidade da lavoura. - Produtividade. - Histórico de aplicações. -
Desempenho do gado. - Compras e vendas de animais. - Fluxo de caixa. -
Gastos por máquina. - Manutenção por máquina. - Estoque e consumo. -
Contas a pagar e receber. - Resumo consolidado da fazenda.

Exportações desejadas: PDF e CSV/Excel.

------------------------------------------------------------------------

## 5. Assistente IA --- prioridade máxima

A IA deve ser um assistente de operação e consulta, não apenas uma caixa
de conversa decorativa.

### 5.1. Lançamento por linguagem natural

O usuário poderá digitar frases comuns, sem preencher formulários
longos.

Exemplos: - "Paguei R\$ 10.000 em fertilizantes para soja da safra
2026/2027." - "Paguei R\$ 2.400 em filtros." - "Saiu R\$ 3.000 de diesel
para o trator." - "Recebi R\$ 50.000 da venda de soja." - "Comprei 20
sacos de semente." - "Gastei R\$ 1.500 com medicamentos do gado."

A IA deverá extrair, quando disponíveis: - Tipo: receita, despesa,
compra, pagamento, recebimento ou movimentação de estoque. - Valor. -
Data. - Descrição. - Categoria. - Departamento. - Cultura. - Safra. -
Máquina. - Talhão. - Lote. - Quantidade e unidade, se for estoque. -
Situação do pagamento. - Documento associado.

### 5.2. Distribuição automática pelo banco de dados

Exemplo: o usuário informa "Paguei R\$ 10.000 em fertilizantes para soja
da safra 2026/2027".

O sistema cria **um único registro financeiro** com ID único e
vínculos: - Financeiro → Despesas. - Categoria → Fertilizantes. -
Departamento → Lavoura. - Cultura → Soja. - Safra → 2026/2027.

Esse mesmo registro deve aparecer: - No histórico de Fertilizantes. - No
custo da safra 2026/2027. - No resumo da Lavoura. - Nos relatórios
financeiros. - No painel geral.

Não são cinco despesas. É uma despesa e cinco formas de visualizá-la.

### 5.3. Exemplos de classificação

  -----------------------------------------------------------------------
  Texto informado                     Classificação esperada
  ----------------------------------- -----------------------------------
  Paguei R\$ 2.400 em filtros         Despesa → Filtros; máquina opcional

  Gastei R\$ 3.000 em diesel          Despesa → Combustível; máquina
                                      opcional

  Paguei R\$ 5.000 em defensivos      Despesa → Defensivos; Lavoura se
                                      contexto indicar

  Paguei R\$ 10.000 em fertilizantes  Despesa → Fertilizantes → Lavoura →
  para soja 2026/2027                 Soja → Safra 2026/2027

  Recebi R\$ 50.000 da venda de soja  Receita → Venda de produção →
                                      Lavoura; safra se identificada

  Gastei R\$ 1.500 em medicamentos do Despesa → Medicamentos → Pecuária
  gado                                
  -----------------------------------------------------------------------

A classificação deve ser baseada em palavras-chave editáveis e contexto.
Se houver mais de uma interpretação plausível, perguntar.

### 5.4. Confirmação antes de gravar

Quando a informação estiver clara, apresentar uma prévia curta: -
Valor. - Tipo. - Categoria. - Departamento. - Safra ou máquina, se
identificadas.

O usuário confirma ou corrige. Se houver ambiguidade, não gravar
silenciosamente.

### 5.5. Consulta aos dados reais

Exemplos de perguntas: - "Quanto gastei com fertilizantes nesta
safra?" - "Mostre todas as despesas com filtros." - "Qual o custo da
soja em 2026/2027?" - "Quanto gastei com diesel este mês?" - "Quais
contas vencem nos próximos 15 dias?" - "Quanto a pecuária custou no
período?" - "Qual máquina teve mais gastos de manutenção?"

A IA deve consultar o banco de dados e apresentar números rastreáveis.
Não pode responder com estimativas inventadas.

### 5.6. Aprendizado de correções

Quando o usuário corrigir uma classificação, oferecer salvar a regra: -
Exemplo: sempre que aparecer determinada expressão, sugerir uma
categoria. - A regra só deve ser salva com autorização. - Manter
histórico das regras e permitir edição.

### 5.7. Limites e segurança da IA

-   Não efetuar pagamentos ou transferências.
-   Não alterar ou excluir lançamentos confirmados sem autorização.
-   Não inventar dados ausentes.
-   Não afirmar que importou documentos sem realmente fazê-lo.
-   Não considerar uma mensagem como comprovante de pagamento sem
    contexto suficiente.
-   Distinguir "comprei", "paguei", "recebi", "consumi" e "devo".
-   Mostrar origem e vínculos dos valores usados em respostas.

### 5.8. IA local e IA generativa

A primeira versão local pode usar regras de classificação por
palavras-chave, sem custo de API, para automatizar lançamentos básicos.
Isso não deve ser apresentado como IA generativa.

Uma IA generativa capaz de interpretar documentos complexos e conversar
com maior flexibilidade exige um modelo de IA executável localmente ou
um serviço externo. A arquitetura deve permitir essa evolução sem
refazer o banco de dados.

------------------------------------------------------------------------

## 6. Importação de extratos, notas fiscais, boletos e comprovantes

O usuário pretende separar e organizar os extratos antes de importar. O
aplicativo deve oferecer um fluxo seguro e controlado.

### Fluxo de importação

1.  Selecionar o arquivo.
2.  Identificar tipo e formato.
3.  Extrair os dados disponíveis.
4.  Normalizar datas, valores e descrições.
5.  Sugerir categoria e departamento.
6.  Procurar possíveis duplicidades.
7.  Mostrar prévia para revisão.
8.  Permitir corrigir classificação.
9.  Confirmar importação.
10. Gravar e registrar histórico da importação.

### Regras

-   Não importar silenciosamente.
-   Não duplicar lançamentos já existentes.
-   Mostrar possíveis duplicidades com motivo.
-   Manter referência ao documento original.
-   Distinguir pagamento bancário de despesa gerencial.
-   Uma compra parcelada deve permitir relacionar parcelas à obrigação
    original.
-   Uma nota e seu pagamento não devem ser contabilizados como duas
    despesas.
-   Permitir importar arquivos CSV/OFX e, conforme a capacidade técnica
    implementada, PDF e imagens.
-   OCR e leitura de documentos devem ser testados com arquivos reais
    antes de serem considerados confiáveis.

### Privacidade

-   Documentos financeiros são confidenciais.
-   Não enviar documentos para terceiros sem consentimento.
-   Proteger arquivos armazenados.
-   Não guardar senhas bancárias.
-   Não solicitar credenciais bancárias para ler extratos exportados.
-   Permitir exportar e apagar dados sob autorização.

------------------------------------------------------------------------

## 7. Modelo de dados e regra central de não duplicação

A arquitetura deve usar um banco de dados relacional.

### Entidades principais

-   `financial_transactions`: registro central de receitas e despesas.
-   `categories`: categorias e subcategorias.
-   `departments`: lavoura, pecuária, máquinas e administrativo.
-   `harvests`: safras.
-   `crops`: culturas.
-   `fields`: talhões opcionais.
-   `machines`: máquinas e equipamentos.
-   `livestock_lots`: lotes de animais.
-   `inventory_items`: itens de estoque.
-   `inventory_movements`: entradas, saídas e ajustes de estoque.
-   `documents`: notas, boletos, comprovantes e extratos.
-   `payables_receivables`: obrigações e recebíveis.
-   `accounts`: contas bancárias e caixas.
-   `maintenance_records`: manutenções.
-   `field_operations`: operações da lavoura.
-   `livestock_events`: eventos da pecuária.
-   `classification_rules`: regras de classificação da IA.
-   `import_batches`: lotes de importação.
-   `audit_log`: trilha de auditoria.

### Registro financeiro central

Cada movimentação deve possuir: - ID único. - Tipo. - Valor. - Data da
ocorrência. - Data de vencimento, se aplicável. - Data de
pagamento/recebimento, se aplicável. - Descrição original. - Descrição
normalizada. - Categoria. - Departamento. - Safra opcional. - Cultura
opcional. - Talhão opcional. - Máquina opcional. - Lote opcional. -
Documento opcional. - Conta financeira opcional. - Status. - Origem do
registro: manual, IA ou importação. - Criado em/atualizado em. -
Histórico de alterações.

### Regra de exibição

Financeiro, Lavoura, Pecuária, Máquinas e Relatórios devem consultar o
mesmo registro central. Não replicar a despesa em tabelas independentes
de custos.

### Rateios

Se uma despesa pertencer a mais de um departamento ou safra: - Permitir
rateio por valor ou percentual. - Exigir que a soma dos rateios
corresponda ao valor original. - Manter o registro original único. -
Exibir os rateios sem somar o total novamente.

### Compra, pagamento e estoque

O sistema precisa modelar eventos relacionados: - Compra gera
obrigação/conta a pagar e, quando aplicável, entrada no estoque. -
Pagamento liquida a obrigação; não cria nova despesa gerencial. -
Consumo reduz estoque e pode ser apropriado ao custo da safra ou
operação, sem duplicar o custo de compra. - O método de apropriação deve
ser configurável e transparente.

------------------------------------------------------------------------

## 8. Exemplos de funcionamento ponta a ponta

### Exemplo A --- fertilizantes da soja

Entrada: "Paguei R\$ 10.000 em fertilizantes para soja da safra
2026/2027."

Resultado: - Uma despesa de R\$ 10.000. - Categoria Fertilizantes. -
Departamento Lavoura. - Cultura Soja. - Safra 2026/2027. - Aparece no
financeiro, no histórico da categoria, no custo da safra e nos
relatórios. - O valor é contado uma única vez.

### Exemplo B --- filtros sem máquina informada

Entrada: "Paguei R\$ 2.400 em filtros."

Resultado: - Despesa de R\$ 2.400. - Categoria Filtros. - Máquina
permanece vazia. - Histórico de Filtros é atualizado. - O sistema não
inventa a máquina. - Pode perguntar depois se o usuário quiser detalhar
o vínculo.

### Exemplo C --- diesel para trator

Entrada: "Saiu R\$ 3.000 de diesel para o trator."

Resultado: - Despesa de combustível. - Departamento Máquinas ou operação
agrícola conforme contexto. - Máquina fica pendente se não houver
identificação. - Não inventar trator específico.

### Exemplo D --- venda de soja

Entrada: "Recebi R\$ 50.000 da venda de soja."

Resultado: - Receita de R\$ 50.000. - Categoria de venda da produção. -
Departamento Lavoura. - Safra vinculada se identificada ou confirmada. -
Atualiza receitas e resultado da safra.

### Exemplo E --- extrato bancário

O usuário importa um extrato. O sistema identifica lançamentos
bancários, compara com registros existentes e mostra possíveis
correspondências. Um pagamento já registrado deve ser conciliado, não
lançado novamente como uma nova despesa.

------------------------------------------------------------------------

## 9. Configurações

-   Propriedades/unidades rurais, se aplicável.
-   Safras.
-   Culturas habilitadas.
-   Categorias e subcategorias.
-   Regras de classificação.
-   Máquinas.
-   Contas financeiras.
-   Unidades de medida.
-   Preferências de relatório.
-   Usuários e permissões, quando autenticação for implementada.
-   Exportação e backup.

Não criar diretório obrigatório de fornecedores.

------------------------------------------------------------------------

## 10. Segurança, auditoria e continuidade

-   Login e controle de acesso quando houver múltiplos usuários.
-   Validação no servidor.
-   Proteção de documentos.
-   Segredos e chaves fora do código público.
-   Backups automáticos quando houver servidor.
-   Exportação completa dos dados.
-   Registro de alterações.
-   Confirmação antes de excluir ou alterar dados importantes.
-   Recuperação de registros por backup.
-   Proteção contra importações duplicadas.
-   Dados demonstrativos claramente identificados.

Na versão local, o banco deve ficar em arquivo local protegido e deve
haver instruções para backup. O acesso local não equivale a uma solução
multiusuário ou sincronizada.

------------------------------------------------------------------------

## 11. Arquitetura técnica sugerida

A implementação pode evoluir em etapas, sem depender de uma plataforma
visual paga.

### Primeira versão local

-   Aplicação web executada no computador.
-   Interface responsiva no navegador.
-   Backend local.
-   Banco de dados SQLite para uso individual inicial.
-   Regras de classificação locais.
-   Exportação e backup manual.
-   Sem integração bancária direta.

### Evolução futura

-   Banco PostgreSQL para uso multiusuário.
-   Autenticação e permissões.
-   Armazenamento seguro de documentos.
-   IA local ou serviço de IA configurado pelo usuário.
-   OCR para documentos.
-   Sincronização entre dispositivos.
-   Hospedagem e domínio quando houver decisão de publicar.

A tecnologia final deve ser escolhida com foco em manutenção, segurança,
simplicidade e baixo custo. Não expor chaves de API no navegador.

------------------------------------------------------------------------

## 12. Etapas de desenvolvimento

### Etapa 1 --- Base confiável

-   Navegação e identidade visual.
-   Banco de dados central.
-   Cadastro de receitas e despesas.
-   Categorias e histórico.
-   Filtros.
-   Safra e departamento.
-   Cálculos sem duplicidade.

### Etapa 2 --- IA de lançamentos

-   Campo de texto natural.
-   Extração de valor, data e categoria.
-   Classificação por palavras-chave.
-   Confirmação e correção.
-   Distribuição automática por vínculos.
-   Consulta ao banco de dados.

### Etapa 3 --- Lavoura e pecuária

-   Safras.
-   Operações de soja.
-   Custos e produtividade.
-   Rebanhos, lotes, pesagens, pastagens e manejos.

### Etapa 4 --- Máquinas e estoque

-   Cadastro de máquinas.
-   Manutenções.
-   Abastecimentos.
-   Estoque, entradas e saídas.
-   Relação entre compra, pagamento e consumo.

### Etapa 5 --- Documentos e relatórios

-   Importação de extratos.
-   Leitura de notas, boletos e comprovantes.
-   Prévia e detecção de duplicidades.
-   Relatórios e exportações.

### Etapa 6 --- Segurança e publicação

-   Usuários e permissões.
-   Backups.
-   Auditoria.
-   Testes completos.
-   Preparação para hospedagem, caso autorizada.

------------------------------------------------------------------------

## 13. Critérios de aceitação e testes obrigatórios

O sistema só deve ser considerado funcional quando passar por testes
como:

1.  Lançar R\$ 10.000 em fertilizantes e conferir o mesmo registro no
    Financeiro, na safra e no relatório, sem somar três vezes.
2.  Lançar R\$ 2.400 em filtros sem máquina e verificar que o sistema
    não inventa vínculo.
3.  Lançar combustível e conferir a categoria.
4.  Registrar receita de venda de soja e conferir o resultado.
5.  Corrigir uma classificação e verificar se o sistema só salva uma
    regra com autorização.
6.  Importar um extrato com um pagamento já registrado e verificar
    detecção de possível duplicidade.
7.  Relacionar compra, pagamento e entrada no estoque sem triplicar a
    despesa.
8.  Filtrar o histórico de uma categoria por período.
9.  Conferir custo por hectare somente quando a área estiver informada.
10. Separar resultados de lavoura e pecuária.
11. Conferir totais consolidados.
12. Exportar relatório e comparar com os dados do banco.
13. Reiniciar a aplicação e confirmar que os dados persistem.
14. Fazer backup e restaurar uma cópia.
15. Testar a interface em celular e computador.

------------------------------------------------------------------------

## 14. Fora do escopo ou não autorizado

-   Milho.
-   Silagem.
-   Pagamentos e transferências bancárias automáticas.
-   Cadastro obrigatório de fornecedores.
-   Dados fictícios apresentados como reais.
-   Estimativas sem origem e método explícitos.
-   Integração bancária que exija compartilhar senha.
-   Sincronização online sem infraestrutura e autorização.
-   Uso de serviços pagos sem consentimento.
-   Cópia de marca, logotipo ou interface proprietária das referências.

------------------------------------------------------------------------

## 15. Definição final do produto

O Grupo Avila deve ser um sistema rural e financeiro que economiza tempo
e evita retrabalho. Seu diferencial é a combinação de:

1.  Banco de dados central e confiável.
2.  Lançamento simples por texto.
3.  Classificação automática com confirmação quando necessário.
4.  Histórico completo de cada categoria.
5.  Custos e resultados separados por lavoura, pecuária, máquinas e
    administração.
6.  Safras organizadas, começando pela 2026/2027.
7.  Importação documental com revisão e proteção contra duplicidades.
8.  Relatórios que refletem os registros reais.
9.  Interface profissional, rural, clara e utilizável no celular e
    computador.

**Regra de ouro do Grupo Avila:** o usuário informa uma vez; o sistema
organiza, relaciona e apresenta a informação em todos os lugares
necessários, sem criar despesas duplicadas e sem inventar dados.
