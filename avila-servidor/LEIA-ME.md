# Grupo Avila Rural

Sistema de gestão das fazendas: financeiro, safra e lavoura, pecuária, máquinas, estoque, documentos, gráficos, tabelas e relatórios.

## Abrir no seu computador

1. Descompacte o ZIP. Não abra de dentro dele.
2. Dê dois cliques em **Iniciar no Windows.bat** ou **Iniciar no Mac.command**.
3. Se faltar o Node.js, a página de download abre. Instale a versão LTS e repita o passo 2.
4. O navegador abre em http://localhost:3000. Crie a conta do dono com o **código de instalação** que aparece na janela preta.
5. Deixe a janela preta aberta enquanto usa. Fechar a janela desliga o site; os dados ficam guardados.

No Mac, na primeira vez, clique com o botão direito no arquivo e escolha Abrir. No Linux, rode `npm start`.

Se abrir o `publico/index.html` direto, o site funciona no **modo neste aparelho**: salva só naquele navegador, sem login e sem IA. Para várias pessoas, use o servidor.

## Trazer os dados que já estão no site do Claude

1. No site do Claude: Configurações, Backup e dados, baixar tudo em JSON.
2. Aqui: a mesma tela, restaurar, escolher o arquivo.
3. Fotos e PDFs não vão no backup. Baixe e envie de novo os que precisar.

Depois disso, use só um dos dois. Eles não conversam entre si.

## Raiz do projeto

```
grupo-avila-rural/
├── LEIA-ME.md            comece por aqui
├── Iniciar no Windows.bat / Iniciar no Mac.command
├── package.json          nome, versão e comandos
├── .env.example          modelo de configuração (copie para .env)
├── Dockerfile            imagem para hospedagem
├── docker-compose.yml    site + HTTPS automático
├── Caddyfile             configuração do HTTPS
├── servidor/
│   ├── iniciar.mjs       confere a versão do Node e liga
│   └── servidor.mjs      login, permissões, banco, arquivos, IA e backup
├── banco/
│   └── esquema.sql       tabelas do banco (SQLite)
├── publico/              o site
│   ├── index.html
│   ├── cena.jpg          imagem da capa
│   ├── css/base.css      cores, letras e peças comuns
│   ├── css/paginas.css   estilo de cada página
│   ├── js/               núcleo: banco, dinheiro, frases, gráficos, agente
│   └── paginas/          uma página por arquivo
├── dados/                criada em uso: banco, arquivos e backups (nunca publique)
├── docs/                 publicação, segurança, banco, páginas e especificações
└── testes/               testes automáticos
```

## Documentos

- `docs/PUBLICAR.md`: colocar na internet com domínio e HTTPS.
- `docs/SEGURANCA.md`: o que protege o site e o que depende de você.
- `docs/BANCO.md`: todas as coleções e campos.
- `docs/PAGINAS.md`: lista das telas e onde ficam no código.
