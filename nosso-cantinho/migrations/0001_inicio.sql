-- Tarefas da casa, sessões de acesso e um contador de versão usado na sincronização.
CREATE TABLE tarefas (
  id            TEXT PRIMARY KEY,
  titulo        TEXT NOT NULL,
  descricao     TEXT NOT NULL DEFAULT '',
  responsavel   TEXT NOT NULL CHECK (responsavel IN ('Roberto', 'Tamires')),
  vencimento    TEXT,                       -- AAAA-MM-DD ou NULL
  prioridade    TEXT NOT NULL CHECK (prioridade IN ('baixa', 'media', 'alta')),
  status        TEXT NOT NULL CHECK (status IN ('pendente', 'andamento', 'concluida')),
  criada_por    TEXT NOT NULL,
  criada_em     TEXT NOT NULL,              -- ISO 8601 (UTC)
  alterada_em   TEXT NOT NULL,
  alterada_por  TEXT NOT NULL,
  concluida_em  TEXT,
  concluida_por TEXT
);

CREATE TABLE sessoes (
  token_hash TEXT PRIMARY KEY,
  usuario    TEXT NOT NULL,
  expira_em  INTEGER NOT NULL               -- epoch em ms
);

CREATE TABLE tentativas_login (
  usuario TEXT NOT NULL,
  em      INTEGER NOT NULL
);
CREATE INDEX tentativas_login_usuario ON tentativas_login (usuario, em);

CREATE TABLE versao (
  id    INTEGER PRIMARY KEY CHECK (id = 1),
  valor INTEGER NOT NULL
);
INSERT INTO versao (id, valor) VALUES (1, 0);
