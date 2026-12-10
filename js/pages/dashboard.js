import { html, useAsync, Sticker, Progress, Empty, today, fmtKDate, daysBetween, ddayLabel, nextDate, won, toast, fail, go } from '../ui.js';
import { MOODS } from '../stickers.js';
import { list, upsertBy, update } from '../db.js';
import { planProgress } from './plans.js';

const GREET = ['오늘도 한 뼘 성장하는 날!', '작은 기록이 큰 경력이 돼요.', '천천히, 그래도 꾸준히.', '오늘의 나를 칭찬해요.', '20년 커리어의 오늘 한 페이지.'];

export function Dashboard() {
  const t = today();
  const { data, reload } = useAsync(async () => {
    const [diary, ddays, todos, plans, ms, tx, profile] = await Promise.all([
      list('diary_entries', { eq: { date: t } }),
      list('ddays'),
      list('todos', { order: [['priority', true], ['rank', true]] }),
      list('plans', { order: 'created_at' }),
      list('milestones'),
      list('transactions', { gte: { date: t.slice(0, 8) + '01' }, lte: { date: t.slice(0, 8) + '31' } }),
      list('profile'),
    ]);
    return { diary: diary[0], ddays, todos, plans, ms, tx, profile: profile[0] };
  }, [t]);

  if (!data) return html`<div class="boot"><${Sticker} id="rest" size=${70} cls="bob" /></div>`;
  const { diary, ddays, todos, plans, ms, tx, profile } = data;

  const setMood = async (m) => {
    try { await upsertBy('diary_entries', { date: t }, { mood: m }); toast('오늘의 기분을 붙였어요!', m); reload(); } catch (e) { fail(e); }
  };
  const upcoming = ddays.map((d) => ({ ...d, n: daysBetween(t, nextDate(d.date, d.repeat_yearly)) }))
    .filter((d) => d.n >= 0).sort((a, b) => a.n - b.n).slice(0, 4);
  const todayTodos = todos.filter((x) => x.status !== 'done' && (!x.due || x.due <= t)).slice(0, 7);
  const doneToday = todos.filter((x) => x.status === 'done' && x.due === t).length;
  const activePlans = plans.filter((p) => p.status !== 'archived').map((p) => ({ ...p, pct: planProgress(ms.filter((m) => m.plan_id === p.id)) }));
  const avg = activePlans.length ? activePlans.reduce((s, p) => s + p.pct, 0) / activePlans.length : 0;
  const inc = tx.filter((x) => x.type === 'income').reduce((s, x) => s + Number(x.amount), 0);
  const exp = tx.filter((x) => x.type === 'expense').reduce((s, x) => s + Number(x.amount), 0);
  const invest = tx.filter((x) => x.type === 'expense' && ['자기계발·교육', '자격증·시험', '도서'].includes(x.category)).reduce((s, x) => s + Number(x.amount), 0);
  const name = profile?.name || '나';
  const yearPct = (() => { const s = new Date(new Date().getFullYear(), 0, 1); const e = new Date(new Date().getFullYear() + 1, 0, 1); return ((Date.now() - s) / (e - s)) * 100; })();

  const toggle = async (td) => { try { await update('todos', td.id, { status: 'done', due: td.due || t }); toast('완료! 잘했어요', 'proud'); reload(); } catch (e) { fail(e); } };

  return html`
  <div class="card hero">
    <${Sticker} id=${diary?.mood || 'happy'} size=${96} cls="bob" />
    <div class="grow">
      <p>${fmtKDate(t)}</p>
      <h1>${profile?.name ? `${name}님, ` : ''}${GREET[new Date().getDate() % GREET.length]}</h1>
      <div class="mood-quick" aria-label="오늘의 기분">
        ${MOODS.map((m) => html`<button class=${diary?.mood === m.id ? 'on' : ''} title=${m.label} onClick=${() => setMood(m.id)}><${Sticker} id=${m.id} size=${38} /></button>`)}
      </div>
    </div>
    <button class="btn ghost" onClick=${() => go('#/diary/day/' + t)}>오늘 일기 쓰기</button>
  </div>

  <div class="grid g4 mt">
    <div class="card stat"><small>${new Date().getFullYear()}년 진행</small><b>${Math.floor(yearPct)}%</b><${Progress} value=${yearPct} small label=${false} /></div>
    <div class="card stat"><small>플랜 평균 달성률</small><b>${Math.round(avg)}%</b><${Progress} value=${avg} small label=${false} /></div>
    <div class="card stat"><small>이번 달 수입 − 지출</small><b class=${inc - exp >= 0 ? 'plus' : 'minus'}>${won(inc - exp)}</b><small>수입 ${won(inc)} · 지출 ${won(exp)}</small></div>
    <div class="card stat"><small>이번 달 자기계발 투자</small><b>${won(invest)}</b><small>교육·자격증·도서</small></div>
  </div>

  <div class="grid g3 mt">
    <div class="card">
      <div class="card-title"><${Sticker} id="proud" size=${30} /><h3>오늘 할 일</h3><a href="#/todos">전체</a></div>
      ${todayTodos.length ? html`<div class="list pri-list">${todayTodos.map((x) => html`<div class="li">
        <button class="status-btn" title="완료" onClick=${() => toggle(x)}></button>
        <span class="pri ${x.priority}">${x.priority}${x.rank}</span><span class="t">${x.title}</span>
        ${x.due && x.due < t ? html`<span class="chip pink">밀림</span>` : null}</div>`)}</div>`
        : html`<${Empty} text=${doneToday ? `오늘 ${doneToday}개 완료! 푹 쉬어요` : '오늘 할 일이 비어 있어요'} sticker=${doneToday ? 'proud' : 'calm'} />`}
    </div>
    <div class="card">
      <div class="card-title"><${Sticker} id="excited" size=${30} /><h3>다가오는 D-Day</h3><a href="#/ddays">전체</a></div>
      ${upcoming.length ? html`<div class="list">${upcoming.map((d) => html`<div class="li">
        <${Sticker} id=${d.sticker || 'excited'} size=${30} /><span class="t">${d.title}</span><span class="dd ${d.n <= 7 ? 'hot' : ''}">${ddayLabel(d.n)}</span></div>`)}</div>`
        : html`<${Empty} text="시험일, 기념일을 등록해 보세요" sticker="excited" />`}
    </div>
    <div class="card">
      <div class="card-title"><${Sticker} id="study" size=${30} /><h3>2027 플랜</h3><a href="#/plans">전체</a></div>
      ${activePlans.length ? html`<div class="stack">${activePlans.slice(0, 5).map((p) => html`<a href=${'#/plans/' + p.id} style="color:inherit">
        <div class="row"><${Sticker} id=${p.sticker || 'study'} size=${24} /><span class="t grow">${p.title}</span></div>
        <${Progress} value=${p.pct} small /></a>`)}</div>`
        : html`<${Empty} text="업스킬링 플랜을 세워 볼까요?" sticker="study" />`}
    </div>
  </div>`;
}
