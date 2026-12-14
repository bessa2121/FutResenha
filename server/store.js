// Camada de dados: PostgreSQL (DATABASE_URL). Sem ela, usa um arquivo local para desenvolvimento.
import fs from 'node:fs';
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const dir = process.env.DATA_DIR || './data', file = dir + '/futresenha.json';
const empty = () => ({ users: {}, sessions: {}, groups: {} });
export let db;
let pool, ready;

async function connect() {
  const { default: pg } = await import('pg');
  pool ||= new pg.Pool({ connectionString: url, max: 3 });
  await pool.query('CREATE TABLE IF NOT EXISTS app_state (id int PRIMARY KEY, data text NOT NULL)');
  await pool.query('INSERT INTO app_state VALUES (1, $1) ON CONFLICT (id) DO NOTHING', [JSON.stringify(empty())]);
}

export async function transaction(work) {
  if (!url) {
    if (process.env.VERCEL) throw new Error('Defina DATABASE_URL');
    db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : empty();
    const result = work();
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(db));
    return result;
  }
  await (ready ||= connect().catch(e => { ready = null; throw e; }));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // a linha fica travada até o fim, para duas confirmações não se sobrescreverem
    const { rows } = await client.query('SELECT data FROM app_state WHERE id = 1 FOR UPDATE');
    db = JSON.parse(rows[0].data);
    const result = work();
    await client.query('UPDATE app_state SET data = $1 WHERE id = 1', [JSON.stringify(db)]);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
