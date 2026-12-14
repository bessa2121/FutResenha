import crypto from 'node:crypto';
import { db } from './store.js';
import { fail } from './auth.js';
export const TYPES = { campo: 22, society: 14, futsal: 10 };
const nick = key => key.slice(2);

export function view(key) {
  const u = db.users[key], g = db.groups[u.group];
  if (!g) return { me: nick(key), group: null };
  const matches = (g.matches || []).map(m => ({ ...m, by: undefined, owner: m.by === key,
    players: m.players.map(p => ({ nick: nick(p.key), gk: p.gk, me: p.key === key })),
    teams: m.teams && m.teams.map(t => t.map(nick)) }))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return { me: nick(key), group: { code: u.group, name: g.name, size: Object.values(db.users).filter(x => x.group === u.group).length, matches } };
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function act(key, action, b) {
  const u = db.users[key], g = db.groups[u.group];
  const text = (v, n = 40) => String(v || '').trim().slice(0, n);
  if (action === 'create') {
    const code = crypto.randomBytes(4).toString('hex');
    db.groups[code] = { name: text(b.name) || 'Minha pelada', matches: [] };
    u.group = code;
    return;
  }
  if (action === 'join') {
    const code = text(b.code).toLowerCase();
    if (!Object.hasOwn(db.groups, code)) fail('Código não encontrado.');
    u.group = code;
    return;
  }
  if (!g) fail('Entre em um grupo primeiro.');
  g.matches ||= [];
  if (action === 'leave') {
    g.matches.forEach(m => { m.players = m.players.filter(p => p.key !== key); m.teams = null; });
    u.group = null;
  } else if (action === 'match') {
    const price = Number(b.price || 0);
    if (!Object.hasOwn(TYPES, b.type)) fail('Escolha o tipo de jogo.');
    if (!text(b.place)) fail('Informe o local.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !/^\d{2}:\d{2}$/.test(b.time)) fail('Informe dia e horário.');
    if (!(price >= 0 && price <= 100000)) fail('Valor inválido.');
    g.matches.push({ id: crypto.randomUUID(), type: b.type, max: TYPES[b.type], place: text(b.place, 60), date: b.date, time: b.time, price, by: key, players: [], teams: null });
    g.matches = g.matches.slice(-30);
  } else {
    const m = g.matches.find(m => m.id === b.id) || fail('Jogo não encontrado.');
    if (action === 'go') {
      m.players = m.players.filter(p => p.key !== key);
      m.players.push({ key, gk: !!b.gk });
      m.teams = null;
    } else if (action === 'out') {
      m.players = m.players.filter(p => p.key !== key);
      m.teams = null;
    } else if (m.by !== key) fail('Só quem marcou o jogo pode fazer isso.', 403);
    else if (action === 'promote') {
      const i = m.players.findIndex(p => nick(p.key) === b.nick);
      if (i < m.max) fail('Esse jogador não está mais na espera.');
      m.players.splice(m.max, 0, ...m.players.splice(i, 1));
      m.max++;
      m.teams = null;
    } else if (action === 'shrink') {
      if (m.max <= TYPES[m.type]) fail('Não há vaga extra.');
      m.max--;
      m.teams = null;
    }
    else if (action === 'delete') g.matches = g.matches.filter(x => x !== m);
    else if (action === 'draw') {
      const playing = m.players.slice(0, m.max);
      if (playing.length < 2) fail('Precisa de pelo menos 2 confirmados.');
      // goleiros primeiro, para se dividirem entre os dois times
      const order = [...shuffle(playing.filter(p => p.gk)), ...shuffle(playing.filter(p => !p.gk))];
      m.teams = [0, 1].map(t => order.filter((_, i) => i % 2 === t).map(p => p.key));
    } else fail('Ação desconhecida.', 404);
  }
}
