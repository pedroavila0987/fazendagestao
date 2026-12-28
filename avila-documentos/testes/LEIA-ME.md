# Testes

Precisam de Python 3 com Playwright (`pip install playwright` e `playwright install chromium`).

- `python3 testes/servidor.py .` testa login, permissões, arquivos e backup num banco temporário.
- `python3 testes/ver.py painel financas --cel` abre telas com dados fictícios (`seed.js`), lista erros e tira fotos.
- `python3 testes/ver.py painel --js "$(cat testes/novo.js)"` testa fazendas, gráficos, tabelas, safra e agente. O mesmo vale para `integra.js` (dinheiro) e `tal12.js` (talhões).

Os dados de `seed.js` são inventados. Nunca copie para `dados/`.
- `python3 testes/local.py "$PWD/publico"` testa o site sozinho, sem servidor.
