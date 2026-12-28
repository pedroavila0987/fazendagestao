#!/bin/bash
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  echo "Falta instalar o Node.js. Baixe a versão LTS em https://nodejs.org e abra este arquivo de novo."
  command -v open >/dev/null && open https://nodejs.org/pt/download
  read -r -p "Enter para fechar"; exit 1
fi
[ -f .env ] || cp .env.example .env
(sleep 2; command -v open >/dev/null && open http://localhost:3000 || xdg-open http://localhost:3000 2>/dev/null) &
node servidor/iniciar.mjs
read -r -p "Enter para fechar"
