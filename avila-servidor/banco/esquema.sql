-- Banco do servidor próprio (SQLite). Criado sozinho na primeira vez.
PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=5000;
-- Registros da fazenda: uma linha por registro; "dado" é JSON. As coleções e campos estão em docs/BANCO.md.
CREATE TABLE IF NOT EXISTS documentos(colecao TEXT NOT NULL,id TEXT NOT NULL,dado TEXT NOT NULL CHECK(json_valid(dado)),versao INTEGER NOT NULL DEFAULT 1,mudou_em TEXT NOT NULL,mudou_por TEXT,PRIMARY KEY(colecao,id)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS usuarios(id TEXT PRIMARY KEY,nome TEXT NOT NULL,email TEXT NOT NULL UNIQUE,papel TEXT NOT NULL CHECK(papel IN('dono','diretor','gerente','operador','contador','leitura')),senha TEXT NOT NULL,ativo INTEGER NOT NULL DEFAULT 1,trocar INTEGER NOT NULL DEFAULT 1,chave2fa TEXT,liga2fa INTEGER NOT NULL DEFAULT 0,passo2fa INTEGER NOT NULL DEFAULT 0,criado TEXT NOT NULL,ultimo_acesso TEXT);
CREATE TABLE IF NOT EXISTS sessoes(hash TEXT PRIMARY KEY,usuario TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,criada TEXT NOT NULL,vence TEXT NOT NULL,ip TEXT);
CREATE INDEX IF NOT EXISTS sessoes_usuario ON sessoes(usuario);
CREATE TABLE IF NOT EXISTS arquivos(id TEXT PRIMARY KEY,tipo TEXT NOT NULL,tamanho INTEGER NOT NULL,criado TEXT NOT NULL,usuario TEXT);
CREATE TABLE IF NOT EXISTS registro_servidor(n INTEGER PRIMARY KEY AUTOINCREMENT,em TEXT NOT NULL,usuario TEXT,acao TEXT NOT NULL,alvo TEXT,ip TEXT);
-- Visão para consultar o dinheiro direto no banco (valores em reais).
CREATE VIEW IF NOT EXISTS lancamentos AS SELECT id,json_extract(dado,'$.data') data,json_extract(dado,'$.tipo') tipo,json_extract(dado,'$.desc') descricao,json_extract(dado,'$.valor')/100.0 valor,json_extract(dado,'$.cat') categoria,json_extract(dado,'$.dep') area,json_extract(dado,'$.safra') safra,json_extract(dado,'$.propriedade') fazenda FROM documentos WHERE colecao='financial_transactions';
