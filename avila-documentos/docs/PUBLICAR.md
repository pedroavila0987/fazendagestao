# Publicar o site

## Antes de abrir para outras pessoas

- [ ] Preencher **Dados do responsável** em Configurações, Termos de uso.
- [ ] Um advogado revisou os termos e a política de privacidade. Os textos são um modelo.
- [ ] O dono e os diretores ligaram a verificação em duas etapas.
- [ ] Os diretores estão cadastrados, cada um com o próprio acesso.
- [ ] Você testou restaurar um backup.
- [ ] O endereço abre com `https://`.

## Dois jeitos de publicar

- **Só o site** (Netlify, Vercel, Hostinger e parecidos): suba o conteúdo da pasta `publico`, com o `index.html` na raiz. Abre em qualquer lugar, mas cada aparelho tem os seus próprios dados, sem login e sem juntar informações.
- **Com servidor** (o resto deste guia): login por pessoa e os mesmos dados para todos.

## O que você precisa contratar

Um domínio e um servidor pequeno com Linux e Docker. 1 GB de memória basta para uma equipe pequena. O banco fica no disco do servidor, então serviços que apagam o disco a cada publicação **não servem** sem um volume permanente.

## Passos

1. No painel do domínio, aponte um registro A (ex.: `fazenda.seudominio.com.br`) para o IP do servidor.
2. Libere só as portas 80 e 443, além do acesso de administração.
3. Copie esta pasta para o servidor, sem a pasta `dados`.
4. Crie o `.env` a partir do `.env.example` e acrescente `DOMINIO=fazenda.seudominio.com.br`.
5. Rode `docker compose up -d --build`.
6. Veja o código de instalação: `docker compose logs site`.
7. Abra `https://fazenda.seudominio.com.br` e crie a conta do dono logo em seguida.

## Atualizar

Troque os arquivos, menos `.env` e os dados, e rode `docker compose up -d --build`. Os dados ficam no volume.

## Backup

O servidor faz uma cópia do banco por dia em `dados/backups` e guarda 30 dias. Isso protege contra erro, não contra perder o servidor. Copie também para outro lugar toda semana:

```
docker compose cp site:/app/dados ./copia-$(date +%F)
```

A cópia leva o banco e os arquivos (notas e fotos). Guarde em lugar protegido.

Para voltar um backup: pare o site, troque `dados/avila.db` pela cópia desejada, apague `avila.db-wal` e `avila.db-shm`, e ligue de novo.

## Dono perdeu a senha

Não há recuperação por e-mail. Quem tem acesso ao servidor pode voltar o banco para um backup anterior à troca de senha. Por isso, vale ter **dois donos**: o primeiro pode mudar o acesso de outra pessoa para Dono em Diretores e equipe.
