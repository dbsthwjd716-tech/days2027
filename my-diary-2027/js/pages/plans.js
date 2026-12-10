import { html, useState, useAsync, Sticker, PageHead, Progress, Empty, FormModal, Tabs, toast, fail, go, today, fmtDate, daysBetween, ddayLabel } from '../ui.js';
import { list, insert, update, remove } from '../db.js';

export const AREAS = ['자격증', '학위·학업', '어학', '직무역량', '경력·이직', '건강', '재테크', '취미·기타'];
const AREA_STICKER = { 자격증: 'pass', '학위·학업': 'study', 어학: 'excited', 직무역량: 'overtime', '경력·이직': 'proud', 건강: 'workout', 재테크: 'save', '취미·기타': 'calm' };
const AREA_CAREER = { 자격증: 'cert', 어학: 'cert', '학위·학업': 'education', 직무역량: 'training', '경력·이직': 'career' };

export function planProgress(ms) {
  const total = ms.reduce((s, m) => s + (Number(m.weight) || 1), 0);
  if (!total) return 0;
  return (ms.filter((m) => m.done).reduce((s, m) => s + (Number(m.weight) || 1), 0) / total) * 100;
}

const planFields = [
  { key: 'title', label: '플랜 이름', required: true, full: true, placeholder: '예: 정보처리기사 취득' },
  { key: 'area', label: '분야', type: 'select', options: AREAS, allowEmpty: false, default: '자격증' },
  { key: 'status', label: '상태', type: 'select', allowEmpty: false, options: [['active', '진행 중'], ['done', '달성'], ['paused', '잠시 멈춤'], ['archived', '보관']], default: 'active' },
  { key: 'start_date', label: '시작일', type: 'date' },
  { key: 'end_date', label: '목표일', type: 'date' },
  { key: 'description', label: '왜 이 목표를? (동기·기대 효과)', type: 'textarea', rows: 3 },
  { key: 'sticker', label: '스티커', type: 'sticker' },
];

export function Plans() {
  const [area, setArea] = useState('all');
  const [edit, setEdit] = useState(null);
  const { data, reload } = useAsync(async () => {
    const [plans, ms] = await Promise.all([list('plans', { order: 'created_at' }), list('milestones')]);
    return plans.map((p) => { const m = ms.filter((x) => x.plan_id === p.id); return { ...p, pct: planProgress(m), cnt: m.length, doneCnt: m.filter((x) => x.done).length }; });
  }, []);
  if (!data) return null;
  const t = today();
  const shown = data.filter((p) => (area === 'all' ? p.status !== 'archived' : area === 'archived' ? p.status === 'archived' : p.area === area && p.status !== 'archived'));
  const avg = shown.length ? shown.reduce((s, p) => s + p.pct, 0) / shown.length : 0;

  return html`
  <${PageHead} title="2027 플랜" sub="업스킬링 · 리스킬링 목표를 마일스톤으로 쪼개 진행률을 확인해요" sticker="study">
    <button class="btn" onClick=${() => setEdit({})}>+ 새 플랜</button>
  </${PageHead}>
  <div class="row wrap" style="margin-bottom:16px">
    <button class="chip ${area === 'all' ? 'on' : ''}" onClick=${() => setArea('all')}>전체</button>
    ${AREAS.map((a) => html`<button class="chip ${area === a ? 'on' : ''}" onClick=${() => setArea(a)}>${a}</button>`)}
    <button class="chip ${area === 'archived' ? 'on' : ''}" onClick=${() => setArea('archived')}>보관함</button>
  </div>
  ${shown.length ? html`<div class="card" style="margin-bottom:16px"><div class="row"><b>평균 달성률</b><div class="grow"><${Progress} value=${avg} /></div></div></div>` : null}
  ${shown.length ? html`<div class="cards">${shown.map((p) => {
    const left = p.end_date ? daysBetween(t, p.end_date) : null;
    return html`<div class="card plan-card" onClick=${() => go('#/plans/' + p.id)}>
      <div class="top"><${Sticker} id=${p.sticker || AREA_STICKER[p.area] || 'study'} size=${50} />
        <div class="grow"><span class="chip">${p.area}</span><h3 style="margin-top:6px">${p.title}</h3></div>
        ${p.status === 'done' ? html`<span class="chip mint">달성</span>` : left !== null ? html`<span class="dd ${left <= 14 && left >= 0 ? 'hot' : ''}">${ddayLabel(left)}</span>` : null}</div>
      <${Progress} value=${p.pct} />
      <div class="row muted" style="font-size:13px"><span>마일스톤 ${p.doneCnt}/${p.cnt}</span><span class="grow"></span>
        ${p.start_date || p.end_date ? html`<span>${fmtDate(p.start_date, false)} ~ ${fmtDate(p.end_date, false)}</span>` : null}</div>
    </div>`;
  })}</div>` : html`<div class="card"><${Empty} text="자격증, 학위, 어학… 2027년에 나를 업그레이드할 플랜을 만들어요" sticker="study" /></div>`}
  ${edit ? html`<${FormModal} title="새 플랜" fields=${planFields} initial=${edit} onClose=${() => setEdit(null)}
    onSave=${async (v) => { const p = await insert('plans', v); toast('플랜을 만들었어요! 마일스톤을 추가해 보세요', 'study'); go('#/plans/' + p.id); }} />` : null}`;
}

export function PlanDetail({ id }) {
  const [edit, setEdit] = useState(false);
  const [msEdit, setMsEdit] = useState(null);
  const [newMs, setNewMs] = useState('');
  const { data, reload } = useAsync(async () => {
    const [plan, ms, todos] = await Promise.all([
      list('plans', { eq: { id } }),
      list('milestones', { eq: { plan_id: id }, order: [['rank', true], ['created_at', true]] }),
      list('todos', { eq: { plan_id: id }, order: 'due' }),
    ]);
    return { plan: plan[0], ms, todos };
  }, [id]);
  if (!data) return null;
  if (!data.plan) return html`<div class="card"><${Empty} text="플랜을 찾을 수 없어요" /></div>`;
  const { plan, ms, todos } = data;
  const pct = planProgress(ms);

  const maybeCareer = async (newMsList) => {
    if (planProgress(newMsList) < 100 || plan.career_added) return;
    toast('플랜 달성! 축하해요', 'pass');
    await update('plans', plan.id, { status: 'done' });
    if (confirm(`"${plan.title}" 달성을 커리어 이력에 추가할까요?\n이력서와 자기소개서에서 바로 쓸 수 있어요.`)) {
      await insert('career_items', { type: AREA_CAREER[plan.area] || 'activity', title: plan.title, start_date: plan.start_date, end_date: today(), description: plan.description || '' });
      await update('plans', plan.id, { career_added: true });
      toast('커리어 이력에 추가했어요', 'proud');
    }
  };
  const toggle = async (m) => {
    try {
      await update('milestones', m.id, { done: !m.done });
      const next = ms.map((x) => (x.id === m.id ? { ...x, done: !m.done } : x));
      if (!m.done) toast('마일스톤 완료!', 'proud');
      await maybeCareer(next);
      reload();
    } catch (e) { fail(e); }
  };
  const addMs = async (e) => {
    e.preventDefault();
    if (!newMs.trim()) return;
    try { await insert('milestones', { plan_id: id, title: newMs.trim(), rank: ms.length + 1, weight: 1, done: false }); setNewMs(''); reload(); } catch (er) { fail(er); }
  };

  return html`
  <${PageHead} title=${plan.title} sub=${plan.area + (plan.end_date ? ` · 목표일 ${fmtDate(plan.end_date)}` : '')} sticker=${plan.sticker || AREA_STICKER[plan.area] || 'study'}>
    <button class="btn ghost" onClick=${() => go('#/plans')}>← 목록</button>
    <button class="btn ghost" onClick=${() => setEdit(true)}>수정</button>
  </${PageHead}>
  <div class="card"><div class="row"><b>진행률</b><div class="grow"><${Progress} value=${pct} /></div>
    ${plan.career_added ? html`<span class="chip mint">커리어에 반영됨</span>` : null}</div>
    ${plan.description ? html`<p class="note mt" style="white-space:pre-wrap">${plan.description}</p>` : null}</div>

  <div class="grid g2 mt">
    <div class="card">
      <div class="card-title"><${Sticker} id="proud" size=${28} /><h3>마일스톤</h3><span class="chip gray">${ms.filter((m) => m.done).length}/${ms.length}</span></div>
      ${ms.length ? ms.map((m) => html`<div class="ms">
        <button class="status-btn ${m.done ? 'done' : ''}" onClick=${() => toggle(m)}>${m.done ? '✓' : ''}</button>
        <span class="grow ${m.done ? 'done-t' : ''}" style="cursor:pointer" onClick=${() => setMsEdit(m)}>${m.title}</span>
        ${Number(m.weight) > 1 ? html`<span class="chip yellow">×${m.weight}</span>` : null}
        ${m.due ? html`<span class="chip gray">${fmtDate(m.due, false).slice(5)}</span>` : null}
      </div>`) : html`<p class="muted">예: 필기 접수 → 기출 3회독 → 필기 합격 → 실기 준비 → 최종 합격</p>`}
      <form class="inline-add" onSubmit=${addMs}><input value=${newMs} placeholder="마일스톤 추가" onInput=${(e) => setNewMs(e.target.value)} /><button class="btn small">추가</button></form>
    </div>
    <div class="card">
      <div class="card-title"><${Sticker} id="study" size=${28} /><h3>연결된 할 일</h3><a href="#/todos">할 일로</a></div>
      ${todos.length ? html`<div class="list">${todos.map((x) => html`<div class="li"><span class="pri ${x.priority}">${x.priority}${x.rank}</span>
        <span class="t ${x.status === 'done' ? 'done-t' : ''}">${x.title}</span>${x.due ? html`<span class="chip gray">${x.due.slice(5)}</span>` : null}</div>`)}</div>`
        : html`<p class="muted">할 일을 추가할 때 "연결할 플랜"에서 이 플랜을 고르면 여기에 모여요.</p>`}
    </div>
  </div>

  ${edit ? html`<${FormModal} title="플랜 수정" fields=${planFields} initial=${plan} onClose=${() => setEdit(false)}
    onDelete=${async () => { await remove('plans', id); go('#/plans'); }}
    onSave=${async (v) => { await update('plans', id, v); reload(); }} />` : null}
  ${msEdit ? html`<${FormModal} title="마일스톤 수정" initial=${msEdit} onClose=${() => setMsEdit(null)}
    fields=${[{ key: 'title', label: '내용', required: true, full: true }, { key: 'due', label: '기한', type: 'date' },
      { key: 'weight', label: '비중 (진행률 가중치)', type: 'number', default: 1 }, { key: 'rank', label: '순서', type: 'number' }, { key: 'done', label: '완료', type: 'checkbox', hint: '완료됨' }]}
    onDelete=${async () => { await remove('milestones', msEdit.id); reload(); }}
    onSave=${async (v) => { await update('milestones', msEdit.id, { ...v, weight: v.weight || 1 }); reload(); }} />` : null}`;
}
