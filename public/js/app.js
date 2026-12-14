import { api, token } from './api.js';
import { icon, logo } from './icons.js';
const app = document.querySelector('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const today = () => new Date().toLocaleDateString('sv');
let data, tab = 'games';

function toast(msg) {
  const t = document.querySelector('#toast');
  t.textContent = msg; t.className = 'on';
  setTimeout(() => t.className = '', 2600);
}
async function run(route, body) {
  try {
    data = await api(route || 'me', body);
    if (route === 'match') tab = 'games';
    render();
  } catch (e) {
    if (e.status === 401) { token.set(null); login(); }
    toast(e.message);
  }
}
const field = (label, name, type = 'text', extra = '') => `<label>${label}<input name="${name}" type="${type}" ${extra} required></label>`;
const screens = {
  login: ['Entrar', 'current-password', 'Senha'],
  create: ['Criar conta', 'new-password', 'Senha (6 ou mais caracteres)'],
  recover: ['Redefinir senha', 'new-password', 'Nova senha']
};
function login(mode = 'login') {
  const [action, auto, label] = screens[mode];
  app.innerHTML = `<section class="login">${logo}<h1>FutResenha</h1>
  <p>${mode === 'recover' ? 'Use o código que você guardou ao criar a conta.' : 'Marcou, confirmou, bola rolando.'}</p>
  ${mode === 'recover' ? '' : `<div class="switch">${['login', 'create'].map(k => `<button class="${k === mode ? 'sel' : ''}" data-screen="${k}">${screens[k][0]}</button>`).join('')}</div>`}
  <form data-form="enter" data-kind="${mode}">${field('Apelido', 'nick', 'text', 'autocomplete="username" autocapitalize="none"')}
  ${mode === 'recover' ? field('Código de recuperação', 'code', 'text', 'autocapitalize="none"') : ''}
  ${field(label, 'password', 'password', `autocomplete="${auto}" minlength="6"`)}
  ${mode === 'login' ? '' : field('Repita a senha', 'confirm', 'password', 'autocomplete="new-password"')}
  <button type="button" class="link" data-show="1">Mostrar senha</button><button>${action}</button></form>
  <button class="link" data-screen="${mode === 'recover' ? 'login' : 'recover'}">${mode === 'recover' ? 'Voltar para Entrar' : 'Esqueci minha senha'}</button></section>`;
}
function saveCode(code) {
  app.innerHTML = `<section class="login">${logo}<h2>Guarde seu código</h2>
  <p>É o único jeito de recuperar a conta. Ele não será mostrado de novo.</p>
  <p class="code">${code}</p><button class="ghost" data-copy="${code}">Copiar código</button>
  <button data-act="continue">Já guardei, continuar</button></section>`;
}
const when = m => new Date(`${m.date}T${m.time}`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
function card(m) {
  const playing = m.players.slice(0, m.max), waiting = m.players.slice(m.max), mine = m.players.find(p => p.me);
  const list = (ps, queue) => ps.map(p => `<li class="${p.me ? 'me' : ''}">${esc(p.nick)}${p.gk ? ' <small>GOL</small>' : ''}${queue && m.owner ? ` <button class="mini" data-do="promote" data-id="${m.id}" data-nick="${esc(p.nick)}">Colocar no jogo</button>` : ''}</li>`).join('');
  const extra = m.max - { futsal: 10, society: 14, campo: 22 }[m.type];
  const share = `Pelada de ${m.type}: ${when(m)}, ${m.time}, ${m.place}. Confirme no FutResenha (grupo ${data.group.code}): ${location.origin}`;
  return `<article class="panel"><div class="row"><span class="tag">${m.type}</span><strong>${playing.length}/${m.max}</strong></div>
  <h2>${when(m)}, ${m.time}</h2><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.place)}" target="_blank" rel="noopener">${esc(m.place)}</a>
  <div class="bar"><i style="width:${playing.length / m.max * 100}%"></i></div>
  ${m.price ? `<p>Quadra ${brl(m.price)}. ${playing.length ? `Hoje dá <strong>${brl(m.price / playing.length)}</strong> por pessoa.` : ''}</p>` : ''}
  <div class="actions">${mine ? `<button class="ghost" data-do="out" data-id="${m.id}">Não vou mais</button>`
    : `<button data-do="go" data-id="${m.id}">Vou na linha</button><button class="ghost" data-do="go" data-gk="1" data-id="${m.id}">Vou no gol</button>`}</div>
  <ol>${list(playing) || '<p>Ninguém confirmou ainda.</p>'}</ol>${waiting.length ? `<h3>Lista de espera</h3><ol>${list(waiting, true)}</ol>` : ''}
  ${extra > 0 ? `<p>Vagas extras: ${extra}. ${m.owner ? `<button class="mini" data-do="shrink" data-id="${m.id}">Remover uma</button>` : ''}</p>` : ''}
  ${m.teams ? `<div class="teams">${m.teams.map((t, i) => `<div><h3>${i ? 'Sem colete' : 'Com colete'}</h3>${t.map(n => `<p>${esc(n)}</p>`).join('')}</div>`).join('')}</div>` : ''}
  <div class="actions"><a class="btn" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener">Chamar no WhatsApp</a>
  ${m.owner ? `<button class="ghost" data-do="draw" data-id="${m.id}">Sortear times</button><button class="link" data-do="delete" data-id="${m.id}">Cancelar jogo</button>` : ''}</div></article>`;
}
const games = () => data.group.matches.filter(m => m.date >= today()).map(card).join('')
  || '<section class="panel"><h2>Nenhum jogo marcado</h2><p>Toque em Marcar e chame a turma.</p></section>';
const create = () => `<section class="panel"><h2>Marcar jogo</h2><form data-form="match">
  <fieldset><legend>Tipo</legend>${[['futsal', 10], ['society', 14], ['campo', 22]].map(([t, n]) => `<label class="pick"><input type="radio" name="type" value="${t}" ${t === 'society' ? 'checked' : ''}><span>${t}<small>${n} vagas</small></span></label>`).join('')}</fieldset>
  ${field('Local', 'place', 'text', 'maxlength="60"')}${field('Dia', 'date', 'date', `min="${today()}"`)}${field('Horário', 'time', 'time')}
  <label>Valor da quadra (R$, opcional)<input name="price" type="number" min="0" step="any"></label><button>Marcar jogo</button></form></section>`;
const profile = () => `<section class="panel"><h2>${esc(data.me)}</h2><p>${data.group.size} no grupo. Código de convite: <strong>${data.group.code}</strong></p>
  <div class="actions"><button class="ghost" data-act="leave">Sair do grupo</button><button class="ghost" data-act="logout">Sair da conta</button></div></section>`;
function render() {
  if (!data.group) return app.innerHTML = `<section class="login">${logo}<h1>Sua pelada</h1>
    <form data-form="create">${field('Nome do novo grupo', 'name', 'text', 'maxlength="40"')}<button>Criar grupo</button></form>
    <form data-form="join">${field('Código de convite', 'code')}<button class="ghost">Entrar no grupo</button></form><button class="link" data-act="logout">Sair da conta</button></section>`;
  app.innerHTML = `<nav>${[['games', 'ball', 'Jogos'], ['new', 'plus', 'Marcar'], ['me', 'user', 'Eu']].map(([k, i, l]) => `<button class="${tab === k ? 'sel' : ''}" data-tab="${k}">${icon(i)}${l}</button>`).join('')}</nav>
  <header class="pitch"><small>FutResenha</small><h1>${esc(data.group.name)}</h1></header><div class="view">${{ games, new: create, me: profile }[tab]()}</div>`;
}
app.addEventListener('submit', async e => {
  e.preventDefault();
  const kind = e.target.dataset.form, body = Object.fromEntries(new FormData(e.target, e.submitter));
  if (kind !== 'enter') return run(kind, body);
  const mode = e.target.dataset.kind;
  if (mode !== 'login' && body.password !== body.confirm) return toast('As senhas não são iguais.');
  const button = e.submitter || e.target.querySelector('button:not([type])');
  button.disabled = true;
  try {
    const r = await api('enter', { ...body, mode });
    token.set(r.token);
    r.recovery ? saveCode(r.recovery) : run();
  } catch (err) { toast(err.message); button.disabled = false; }
});
app.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.screen) login(d.screen);
  if (d.show) {
    const show = b.textContent === 'Mostrar senha';
    app.querySelectorAll('[name=password],[name=confirm]').forEach(i => i.type = show ? 'text' : 'password');
    b.textContent = show ? 'Ocultar senha' : 'Mostrar senha';
  }
  if (d.copy) navigator.clipboard.writeText(d.copy).then(() => toast('Código copiado.'), () => toast('Anote o código.'));
  if (d.act === 'continue') run();
  if (d.tab) { tab = d.tab; run(); }
  if (d.do === 'delete' && !d.sure) { d.sure = 1; b.textContent = 'Toque de novo para cancelar'; }
  else if (d.do) run(d.do, { id: d.id, gk: !!d.gk, nick: d.nick });
  if (d.act === 'leave') run('leave', {});
  if (d.act === 'logout') api('logout', {}).catch(() => {}).finally(() => { token.set(null); tab = 'games'; login(); });
});
token.get() ? run() : login();
