import { html, useState, useEffect, useAsync, Sticker, StickerPicker, PageHead, Tabs, Empty, toast, fail, go,
  today, ymd, parseYMD, addDays, addMonths, monthMatrix, fmtKDate, WEEK, pad, nextDate } from '../ui.js';
import { MOODS, stickerById } from '../stickers.js';
import { list, upsertBy, insert, update, remove } from '../db.js';

const ViewTabs = ({ cur, date }) => html`<${Tabs} value=${cur} onChange=${(k) => go(
  k === 'year' ? '#/diary/year/' + date.slice(0, 4) : k === 'month' ? '#/diary/month/' + date.slice(0, 7) : '#/diary/day/' + (date.length === 10 ? date : today()))}
  tabs=${[['year', '연간'], ['month', '월간'], ['day', '일간']]} />`;

// ===================== 연간 =====================
export function DiaryYear({ year }) {
  const t = today();
  const { data, reload } = useAsync(async () => {
    const [entries, note] = await Promise.all([
      list('diary_entries', { gte: { date: `${year}-01-01` }, lte: { date: `${year}-12-31` } }),
      list('year_notes', { eq: { year } }),
    ]);
    return { entries, note: note[0] || {} };
  }, [year]);
  const [form, setForm] = useState(null);
  useEffect(() => { if (data) setForm({ word: data.note.word || '', goals: data.note.goals || '', review: data.note.review || '' }); }, [data]);
  if (!data || !form) return null;
  const byDate = Object.fromEntries(data.entries.map((e) => [e.date, e]));
  const counts = MOODS.map((m) => [m, data.entries.filter((e) => e.mood === m.id).length]);
  const written = data.entries.filter((e) => e.content || e.title).length;
  const save = async () => { try { await upsertBy('year_notes', { year }, form); toast(`${year}년 목표를 저장했어요`, 'proud'); reload(); } catch (e) { fail(e); } };

  return html`
  <${PageHead} title=${`${year}년 다이어리`} sub="한 해를 한눈에, 기분 스티커로 채워 가요" sticker="calm">
    <div class="date-nav"><button class="icon-btn" onClick=${() => go('#/diary/year/' + (year - 1))}>‹</button>
      <button class="icon-btn" onClick=${() => go('#/diary/year/' + (year + 1))}>›</button></div>
    <${ViewTabs} cur="year" date=${`${year}-01-01`} />
  </${PageHead}>

  <div class="grid g2">
    <div class="card stack">
      <div class="card-title"><${Sticker} id="pass" size=${30} /><h3>${year}년의 다짐</h3></div>
      <label class="field"><span class="lbl">올해의 한 단어</span><input value=${form.word} placeholder="예: 리스킬링, 도약, 꾸준함" onInput=${(e) => setForm({ ...form, word: e.target.value })} /></label>
      <label class="field"><span class="lbl">연간 목표</span><textarea rows="5" value=${form.goals} placeholder="1. 정보처리기사 취득&#10;2. 토익 900&#10;3. 해외여행 2회" onInput=${(e) => setForm({ ...form, goals: e.target.value })} /></label>
      <label class="field"><span class="lbl">연말 회고</span><textarea rows="3" value=${form.review} onInput=${(e) => setForm({ ...form, review: e.target.value })} /></label>
      <div class="row"><span class="grow"></span><button class="btn" onClick=${save}>저장</button></div>
    </div>
    <div class="card">
      <div class="card-title"><${Sticker} id="happy" size=${30} /><h3>올해의 기분 통계</h3><span class="chip">일기 ${written}편</span></div>
      <div class="heat">${counts.map(([m, n]) => html`<div class="h"><${Sticker} id=${m.id} size=${44} /><b>${n}</b>${m.label}</div>`)}</div>
      <p class="muted mt">기록한 날 ${data.entries.filter((e) => e.mood).length}일 / ${year === Number(t.slice(0, 4)) ? '오늘까지 ' + (Math.round((parseYMD(t) - new Date(year, 0, 1)) / 86400000) + 1) + '일' : '365일'}</p>
    </div>
  </div>

  <div class="year-grid mt">
    ${Array.from({ length: 12 }, (_, i) => {
      const ymS = `${year}-${pad(i + 1)}`;
      const weeks = monthMatrix(ymS);
      return html`<div class="mini-month" onClick=${() => go('#/diary/month/' + ymS)}>
        <h4>${i + 1}월</h4>
        <div class="mini-cal">${WEEK.map((w) => html`<span style="font-weight:700;color:var(--muted)">${w}</span>`)}
          ${weeks.flat().map((c) => !c.inMonth ? html`<span class="o"></span>` :
            byDate[c.date]?.mood ? html`<span class=${c.date === t ? 't' : ''} title=${c.date}><${Sticker} id=${byDate[c.date].mood} size=${24} /></span>` :
            html`<span class=${c.date === t ? 't' : ''}>${c.day}</span>`)}
        </div></div>`;
    })}
  </div>`;
}

// ===================== 월간 =====================
export function DiaryMonth({ ym }) {
  const t = today();
  const start = ym + '-01', end = ym + '-31';
  const { data, reload } = useAsync(async () => {
    const [entries, todos, ddays, trips, note] = await Promise.all([
      list('diary_entries', { gte: { date: start }, lte: { date: end } }),
      list('todos', { gte: { due: start }, lte: { due: end } }),
      list('ddays'),
      list('trips'),
      list('month_notes', { eq: { ym } }),
    ]);
    return { entries, todos, ddays, trips, note: note[0] || {} };
  }, [ym]);
  const [form, setForm] = useState(null);
  useEffect(() => { if (data) setForm({ goals: data.note.goals || '', review: data.note.review || '' }); }, [data]);
  if (!data || !form) return null;

  const byDate = Object.fromEntries(data.entries.map((e) => [e.date, e]));
  const y = Number(ym.slice(0, 4));
  const ddMap = {};
  for (const d of data.ddays) {
    const dt = d.repeat_yearly ? `${y}-${d.date.slice(5)}` : d.date;
    (ddMap[dt] ||= []).push(d);
  }
  const tripOn = (date) => data.trips.filter((tr) => tr.start_date && tr.start_date <= date && (tr.end_date || tr.start_date) >= date);
  const [yy, mm] = ym.split('-').map(Number);
  const save = async () => { try { await upsertBy('month_notes', { ym }, form); toast('이번 달 목표를 저장했어요', 'proud'); reload(); } catch (e) { fail(e); } };

  return html`
  <${PageHead} title=${`${yy}년 ${mm}월`} sub="칸을 눌러 그날의 일기를 써요" sticker="calm">
    <div class="date-nav">
      <button class="icon-btn" onClick=${() => go('#/diary/month/' + addMonths(ym, -1))}>‹</button>
      <button class="btn ghost small" onClick=${() => go('#/diary/month/' + t.slice(0, 7))}>이번 달</button>
      <button class="icon-btn" onClick=${() => go('#/diary/month/' + addMonths(ym, 1))}>›</button>
    </div>
    <${ViewTabs} cur="month" date=${ym + '-01'} />
  </${PageHead}>

  <div class="card">
    <div class="cal">
      ${WEEK.map((w, i) => html`<div class="wd ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${w}</div>`)}
      ${monthMatrix(ym).flat().map((c) => {
        const e = byDate[c.date];
        const tds = data.todos.filter((x) => x.due === c.date);
        const left = tds.filter((x) => x.status !== 'done').length;
        return html`<div class="day ${c.inMonth ? '' : 'out'} ${c.date === t ? 'today' : ''} ${c.dow === 0 ? 'sun' : c.dow === 6 ? 'sat' : ''}"
            onClick=${() => go('#/diary/day/' + c.date)}>
          <span class="n">${c.day}</span>
          ${e?.mood ? html`<span class="mood"><${Sticker} id=${e.mood} size=${42} /></span>` : null}
          <div class="tags">
            ${(ddMap[c.date] || []).map((d) => html`<span class="tag dday">♥ ${d.title}</span>`)}
            ${tripOn(c.date).map((tr) => html`<span class="tag trip">✈ ${tr.title}</span>`)}
            ${tds.length ? html`<span class="tag todo">할 일 ${tds.length - left}/${tds.length}</span>` : null}
          </div>
          ${e?.stickers?.length ? html`<div class="mini-stk">${e.stickers.slice(0, 4).map((s) => html`<${Sticker} id=${s} size=${20} />`)}</div>` : null}
          ${e?.title ? html`<div class="ttl">${e.title}</div>` : null}
        </div>`;
      })}
    </div>
  </div>

  <div class="grid g2 mt">
    <div class="card stack">
      <div class="card-title"><${Sticker} id="study" size=${30} /><h3>${mm}월 목표</h3></div>
      <textarea rows="5" value=${form.goals} placeholder="이번 달에 꼭 해낼 것" onInput=${(e) => setForm({ ...form, goals: e.target.value })} />
    </div>
    <div class="card stack">
      <div class="card-title"><${Sticker} id="calm" size=${30} /><h3>${mm}월 회고</h3></div>
      <textarea rows="5" value=${form.review} placeholder="잘한 점, 아쉬운 점, 다음 달에 바꿀 점" onInput=${(e) => setForm({ ...form, review: e.target.value })} />
    </div>
  </div>
  <div class="save-bar"><button class="btn" onClick=${save}>월간 노트 저장</button></div>`;
}

// ===================== 일간 =====================
const WEATHER = ['☀️ 맑음', '⛅ 구름', '☁️ 흐림', '🌧️ 비', '❄️ 눈', '🌫️ 안개'];
const HOURS = Array.from({ length: 18 }, (_, i) => pad(i + 6));
const STATUS = { todo: '', doing: '…', done: '✓', delegated: '→', postponed: '»' };
const NEXT = { todo: 'doing', doing: 'done', done: 'todo', delegated: 'todo', postponed: 'todo' };

export function DiaryDay({ date }) {
  const { data, reload } = useAsync(async () => {
    const [e, todos, ddays] = await Promise.all([
      list('diary_entries', { eq: { date } }),
      list('todos', { eq: { due: date }, order: [['priority', true], ['rank', true]] }),
      list('ddays'),
    ]);
    return { e: e[0] || {}, todos, ddays };
  }, [date]);
  const [f, setF] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [newTodo, setNewTodo] = useState({ title: '', priority: 'A' });

  useEffect(() => {
    if (!data) return;
    const e = data.e;
    setF({ mood: e.mood || null, stickers: e.stickers || [], weather: e.weather || '', title: e.title || '', content: e.content || '',
      gratitude: [0, 1, 2].map((i) => (e.gratitude || [])[i] || ''), schedule: e.schedule || {} });
    setDirty(false);
  }, [data]);

  const save = async () => {
    try {
      await upsertBy('diary_entries', { date }, { ...f, gratitude: f.gratitude.filter(Boolean) });
      setDirty(false); toast('일기를 저장했어요', f.mood || 'happy');
    } catch (e) { fail(e); }
  };
  useEffect(() => {
    const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  useEffect(() => {
    const k = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', k);
    return () => window.removeEventListener('beforeunload', k);
  }, [dirty]);

  if (!data || !f) return null;
  const set = (k, v) => { setF((s) => ({ ...s, [k]: typeof v === 'function' ? v(s[k]) : v })); setDirty(true); };
  const move = (n) => { if (dirty && !confirm('저장하지 않은 내용이 있어요. 이동할까요?')) return; go('#/diary/day/' + addDays(date, n)); };
  const dds = data.ddays.filter((d) => (d.repeat_yearly ? d.date.slice(5) === date.slice(5) : d.date === date));

  const addTodo = async (ev) => {
    ev.preventDefault();
    if (!newTodo.title.trim()) return;
    const same = data.todos.filter((x) => x.priority === newTodo.priority);
    try {
      await insert('todos', { title: newTodo.title.trim(), priority: newTodo.priority, rank: same.length + 1, status: 'todo', due: date });
      setNewTodo({ ...newTodo, title: '' }); reload();
    } catch (e) { fail(e); }
  };
  const cycle = async (td) => {
    const s = NEXT[td.status] || 'todo';
    try { await update('todos', td.id, { status: s }); if (s === 'done') toast('완료! 멋져요', 'proud'); reload(); } catch (e) { fail(e); }
  };

  return html`
  <${PageHead} title=${fmtKDate(date)} sub=${date.slice(0, 4) + '년의 하루'} sticker=${f.mood || 'calm'}>
    <div class="date-nav">
      <button class="icon-btn" onClick=${() => move(-1)}>‹</button>
      <input type="date" value=${date} style="width:auto" onChange=${(e) => e.target.value && go('#/diary/day/' + e.target.value)} />
      <button class="icon-btn" onClick=${() => move(1)}>›</button>
    </div>
    <${ViewTabs} cur="day" date=${date} />
  </${PageHead}>

  ${dds.length ? html`<div class="row wrap" style="margin:-8px 0 14px">${dds.map((d) => html`<span class="chip pink"><${Sticker} id=${d.sticker || 'excited'} size=${20} /> 오늘은 ${d.title}</span>`)}</div>` : null}

  <div class="day-layout">
    <div class="stack" style="gap:18px">
      <div class="card">
        <div class="card-title"><h3>오늘의 기분</h3>
          <select value=${f.weather} style="width:auto" onChange=${(e) => set('weather', e.target.value)}>
            <option value="">날씨</option>${WEATHER.map((w) => html`<option>${w}</option>`)}</select></div>
        <${StickerPicker} only="mood" value=${f.mood} onChange=${(v) => set('mood', v)} size=${50} />
      </div>
      <div class="card stack">
        <input value=${f.title} placeholder="오늘의 제목" style="font-family:var(--hand);font-size:20px" onInput=${(e) => set('title', e.target.value)} />
        <textarea class="paper" rows="9" value=${f.content} placeholder="오늘 있었던 일, 배운 것, 느낀 것을 적어 보세요" onInput=${(e) => set('content', e.target.value)} />
        <div>
          <span class="lbl">스티커 붙이기 (여러 개)</span>
          <div class="mt" style="margin-top:6px"><${StickerPicker} multiple value=${f.stickers} onChange=${(v) => set('stickers', v)} size=${36} /></div>
        </div>
      </div>
      <div class="card stack">
        <div class="card-title"><${Sticker} id="date" size=${28} /><h3>감사한 일 3가지</h3></div>
        ${f.gratitude.map((g, i) => html`<input value=${g} placeholder=${`${i + 1}.`} onInput=${(e) => { const val = e.target.value; set('gratitude', (g) => { const a = [...g]; a[i] = val; return a; }); }} />`)}
      </div>
    </div>

    <div class="stack" style="gap:18px">
      <div class="card">
        <div class="card-title"><${Sticker} id="proud" size=${28} /><h3>우선순위 업무</h3><span class="chip">A 꼭 · B 해야 · C 하면 좋음</span></div>
        ${data.todos.length ? html`<div class="list pri-list">${data.todos.map((x) => html`<div class="li">
          <button class="status-btn ${x.status}" title="상태 바꾸기" onClick=${() => cycle(x)}>${STATUS[x.status]}</button>
          <span class="pri ${x.priority}">${x.priority}${x.rank}</span>
          <span class="t ${x.status === 'done' ? 'done-t' : ''}">${x.title}</span>
          <button class="icon-btn" title="내일로 미루기" onClick=${async () => { await update('todos', x.id, { due: addDays(date, 1) }); reload(); }}>»</button>
          <button class="icon-btn" title="삭제" onClick=${async () => { if (confirm('삭제할까요?')) { await remove('todos', x.id); reload(); } }}>✕</button>
        </div>`)}</div>` : html`<p class="muted">이 날의 할 일이 없어요.</p>`}
        <form class="inline-add" onSubmit=${addTodo}>
          <select value=${newTodo.priority} onChange=${(e) => setNewTodo({ ...newTodo, priority: e.target.value })}><option>A</option><option>B</option><option>C</option></select>
          <input value=${newTodo.title} placeholder="할 일 추가" onInput=${(e) => setNewTodo({ ...newTodo, title: e.target.value })} />
          <button class="btn small">추가</button>
        </form>
      </div>
      <div class="card">
        <div class="card-title"><${Sticker} id="overtime" size=${28} /><h3>시간 계획</h3></div>
        <div class="timeline">${HOURS.map((h) => html`<div class="slot"><span>${h}:00</span>
          <input value=${f.schedule[h] || ''} onInput=${(e) => { const val = e.target.value; set('schedule', (s) => ({ ...s, [h]: val })); }} /></div>`)}</div>
      </div>
    </div>
  </div>
  <div class="save-bar"><button class="btn big" style="width:auto" onClick=${save}>${dirty ? '💾 저장하기 (Ctrl+S)' : '저장됨'}</button></div>`;
}
