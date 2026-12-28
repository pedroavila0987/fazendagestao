# Segurança

## O que o servidor já faz

| Proteção | Como |
|---|---|
| Senha | Guardada com scrypt e sal próprio; mínimo de 12 letras |
| Duas etapas | Código de aplicativo autenticador (TOTP), cada código vale uma vez |
| Tentativas | Trava por e-mail e por endereço de internet |
| Sessão | Cookie que o código da página não lê, só do mesmo site, com prazo |
| Permissão | Conferida no servidor em cada gravação, não só na tela |
| Pedido de outro site | Recusado pela origem |
| Código estranho | Política de conteúdo: só roda script do próprio site e do cdnjs |
| Arquivos | Só JPG, PNG, WEBP e PDF conferidos por dentro; abrem só com login |
| Histórico | Só acrescenta; o servidor grava o nome de quem fez |
| Backup | Diário, 30 dias |
| Chave da IA | Fica no `.env`, nunca vai para o navegador |

## Tipos de acesso

| | Consulta | Lança e altera | Apaga | Configurações, contas, safras, fazendas | Acessos |
|---|---|---|---|---|---|
| Dono | sim | sim | sim | sim | todos |
| Diretor | sim | sim | sim | sim | menos donos e diretores |
| Gerente | sim | sim | sim | sim | não |
| Operador | sim | sim | não | não | não |
| Contador e Só leitura | sim | não | não | não | não |

**Limites que você precisa conhecer**

- Quem tem acesso vê os dados de **todas** as fazendas. As fazendas marcadas na pessoa são informação, não bloqueio.
- O banco não é criptografado no disco. Use disco criptografado no servidor.
- Não há antivírus nos arquivos enviados.
- O histórico da tela não impede quem administra o servidor de mexer no banco.
- Não houve teste de invasão por empresa independente. Vale contratar antes de guardar dados de muita gente.

## O que depende de você

Manter o servidor e o Node atualizados, usar HTTPS, não dividir senha, bloquear na hora quem sair da equipe e guardar uma cópia do backup fora do servidor.

## Se algo der errado

Bloqueie o acesso em Diretores e equipe, troque as senhas, guarde a tabela `registro_servidor` e avalie com um advogado se a ANPD e as pessoas afetadas precisam ser avisadas.
