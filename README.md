# FutResenha
Rodar: `npm install`, `npm start` e abrir http://localhost:3000 (Node 18+, dependência: pg).

Vercel: importe o repositório, defina a variável DATABASE_URL (PostgreSQL) e faça Redeploy. A tabela é criada sozinha.
Outro servidor Node: `npm install` e `npm start`, com DATABASE_URL e HTTPS.
Sem DATABASE_URL, os dados ficam em `DATA_DIR/futresenha.json` (só para testar no computador).

Estrutura: `api/` (entrada da Vercel), `server/store.js` (dados), `auth.js` (contas), `group.js` (jogos), `index.js` (rotas); `public/` (interface).

