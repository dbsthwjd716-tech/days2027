import { render } from 'https://unpkg.com/htm@3.1.1/preact/standalone.module.js';
import { html, useState, useEffect, Sticker, toast, fail, today } from './ui.js';
import { initDB, auth, isLocal, list } from './db.js';
import { Dashboard } from './pages/dashboard.js';
import { DiaryYear, DiaryMonth, DiaryDay } from './pages/diary.js';
import { Todos } from './pages/todos.js';
import { DDays } from './pages/ddays.js';
import { Plans, PlanDetail } from './pages/plans.js';
import { Trips, TripDetail } from './pages/trips.js';
import { Money } from './pages/money.js';
import { Gallery } from './pages/gallery.js';
import { Career } from './pages/career.js';
import { Boards, BoardView } from './pages/boards.js';
import { Settings } from './pages/settings.js';

const NAV = [
  ['#/', '대시보드', 'happy'],
  ['#/diary', '다이어리', 'calm'],
  ['#/todos', '할 일', 'proud'],
  ['#/ddays', 'D-Day', 'excited'],
  ['#/plans', '2027 플랜', 'study'],
  ['#/trips', '여행', 'travel'],
  ['#/money', '가계부', 'save'],
  ['#/gallery', '갤러리', 'date'],
  ['#/career', '커리어', 'pass'],
  ['#/boards', '나만의 게시판', 'rest'],
];

function useHash() {
  const [h, setH] = useState(location.hash || '#/');
  useEffect(() => {
    const f = () => { setH(location.hash || '#/'); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return h;
}

function route(hash) {
  const p = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [a, b, c] = p;
  switch (a) {
    case undefined: return html`<${Dashboard} />`;
    case 'diary':
      if (b === 'year') return html`<${DiaryYear} year=${Number(c) || new Date().getFullYear()} />`;
      if (b === 'month') return html`<${DiaryMonth} ym=${c || today().slice(0, 7)} />`;
      return html`<${DiaryDay} key=${c || today()} date=${(b === 'day' && c) || today()} />`;
    case 'todos': return html`<${Todos} />`;
    case 'ddays': return html`<${DDays} />`;
    case 'plans': return b ? html`<${PlanDetail} id=${b} key=${b} />` : html`<${Plans} />`;
    case 'trips': return b ? html`<${TripDetail} id=${b} key=${b} />` : html`<${Trips} />`;
    case 'money': return html`<${Money} />`;
    case 'gallery': return html`<${Gallery} />`;
    case 'career': return html`<${Career} tab=${b} />`;
    case 'boards': return b ? html`<${BoardView} id=${b} key=${b} />` : html`<${Boards} />`;
    case 'settings': return html`<${Settings} />`;
    default: return html`<div class="card"><p>페이지를 찾을 수 없어요.</p></div>`;
  }
}

function Layout({ user, onSignOut }) {
  const hash = useHash();
  const [boards, setBoards] = useState([]);
  const [open, setOpen] = useState(false);
  const loadBoards = () => list('boards', { order: [['rank', true], ['created_at', true]] }).then(setBoards).catch(() => {});
  useEffect(() => {
    loadBoards();
    window.addEventListener('boards-changed', loadBoards);
    return () => window.removeEventListener('boards-changed', loadBoards);
  }, []);
  useEffect(() => setOpen(false), [hash]);
  const active = (href) => (href === '#/' ? hash === '#/' || hash === '' : hash.startsWith(href));

  return html`<div class="app ${open ? 'nav-open' : ''}">
    <aside class="side">
      <a class="brand" href="#/"><${Sticker} id="happy" size=${46} /><div><b>보라냥 다이어리</b><small>2027 성장 기록</small></div></a>
      <nav>
        ${NAV.map(([href, label, st]) => html`<a href=${href} class=${active(href) ? 'on' : ''}><${Sticker} id=${st} size=${26} />${label}</a>`)}
        ${boards.length ? html`<div class="nav-sub">${boards.map((b) => html`<a href=${'#/boards/' + b.id} class=${hash === '#/boards/' + b.id ? 'on' : ''}>
          <${Sticker} id=${b.sticker || 'calm'} size=${20} />${b.title}</a>`)}</div>` : null}
      </nav>
      <div class="side-foot">
        <a href="#/settings" class=${active('#/settings') ? 'on' : ''}><${Sticker} id="overtime" size=${22} />설정</a>
        <div class="who">${isLocal ? '로컬 체험 모드' : user?.email}</div>
        <button class="btn ghost small" onClick=${onSignOut}>로그아웃</button>
      </div>
    </aside>
    <div class="topbar">
      <button class="icon-btn" onClick=${() => setOpen(!open)} aria-label="메뉴">☰</button>
      <a class="brand mini" href="#/"><${Sticker} id="happy" size=${32} /><b>보라냥 다이어리</b></a>
    </div>
    <div class="scrim" onClick=${() => setOpen(false)}></div>
    <main class="main">${isLocal ? html`<div class="local-banner">🧪 로컬 체험 모드예요. 데이터는 이 브라우저에만 저장됩니다. Supabase를 연결하면 어디서든 로그인해 쓸 수 있어요.</div>` : null}
      ${route(hash)}</main>
  </div>`;
}

function Login({ onIn }) {
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      if (isLocal) { onIn(await auth.signIn('', '')); return; }
      if (mode === 'in') onIn(await auth.signIn(email, pw));
      else if (mode === 'up') {
        const r = await auth.signUp(email, pw);
        if (r.session) onIn(r.session);
        else setMsg('가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.');
      } else { await auth.resetPassword(email); setMsg('비밀번호 재설정 메일을 보냈어요.'); }
    } catch (err) {
      setMsg(/Invalid login/i.test(err.message) ? '이메일 또는 비밀번호가 맞지 않아요.' : err.message);
    } finally { setBusy(false); }
  };

  return html`<div class="login">
    <div class="login-card">
      <div class="login-cats">${['happy', 'excited', 'study', 'travel', 'save'].map((s, i) => html`<${Sticker} id=${s} size=${i === 2 ? 84 : 58} cls="bob" />`)}</div>
      <h1>보라냥 다이어리</h1>
      <p class="muted">2027, 나를 업스케일링하는 한 해의 기록</p>
      <form onSubmit=${submit} class="form one">
        ${isLocal ? html`<p class="note">아직 Supabase가 연결되지 않아 <b>로컬 체험 모드</b>로 시작해요. 이 브라우저에만 저장됩니다.</p>` : html`
          <label class="field full"><span class="lbl">이메일</span><input type="email" required autocomplete="email" value=${email} onInput=${(e) => setEmail(e.target.value)} /></label>
          ${mode !== 'reset' ? html`<label class="field full"><span class="lbl">비밀번호</span><input type="password" required minlength="8" autocomplete=${mode === 'up' ? 'new-password' : 'current-password'} value=${pw} onInput=${(e) => setPw(e.target.value)} /></label>` : null}`}
        <button class="btn big" disabled=${busy}>${isLocal ? '체험 시작하기' : mode === 'in' ? '로그인' : mode === 'up' ? '내 계정 만들기' : '재설정 메일 보내기'}</button>
        ${msg ? html`<p class="note">${msg}</p>` : null}
      </form>
      ${!isLocal ? html`<div class="login-links">
        ${mode !== 'in' ? html`<a onClick=${() => setMode('in')}>로그인</a>` : null}
        ${mode !== 'up' ? html`<a onClick=${() => setMode('up')}>처음이에요 (최초 1회 가입)</a>` : null}
        ${mode !== 'reset' ? html`<a onClick=${() => setMode('reset')}>비밀번호를 잊었어요</a>` : null}
      </div>` : null}
    </div>
  </div>`;
}

function App() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    auth.session().then(setSession).catch((e) => { fail(e); setSession(null); });
    auth.onChange(setSession);
  }, []);
  if (session === undefined) return html`<div class="boot"><${Sticker} id="rest" size=${90} cls="bob" /><p>보라냥이 다이어리를 펼치는 중…</p></div>`;
  if (!session) return html`<${Login} onIn=${(s) => { setSession(s); toast('어서 와요! 오늘도 한 뼘 성장해요', 'happy'); }} />`;
  return html`<${Layout} user=${session.user} onSignOut=${async () => { await auth.signOut(); setSession(null); }} />`;
}

initDB()
  .then(() => render(html`<${App} />`, document.getElementById('app')))
  .catch((e) => { document.getElementById('app').textContent = '시작 오류: ' + e.message; });
