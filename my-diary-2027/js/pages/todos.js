import { html, useState, useAsync, Sticker, PageHead, Tabs, Empty, FormModal, toast, fail, today, fmtDate, addDays } from '../ui.js';
import { list, insert, update, remove } from '../db.js';

export const TODO_CATS = ['업무', '공부', '자격증', '건강', '생활', '재테크', '여행', '기타'];
const STATUS = [['todo', '할 일'], ['doing', '진행 중'], ['done', '완료'], ['delegated', '위임'], ['postponed', '미룸']];
const MARK = { todo: '', doing: '…', done: '✓', delegated: '→', postponed: '»' };

export function Todos() {
  const t = today();
  const [tab, setTab] = useState('today');
  const [edit, setEdit] = useState(null);
  const { data, reload } = useAsync(async () => {
    const [todos, plans] = await Promise.all([
      list('todos', { order: [['priority', true], ['rank', true], ['created_at', true]] }),
      list('plans', { order: 'created_at' }),
    ]);
    return { todos, plans };
  }, []);
  if (!data) return null;
  const { todos, plans } = data;
  const planName = Object.fromEntries(plans.map((p) => [p.id, p.title]));

  const filtered = todos.filter((x) => {
    if (tab === 'today') return x.status !== 'done' && (!x.due || x.due <= t) || (x.status === 'done' && x.due === t);
    if (tab === 'week') return x.due && x.due >= t && x.due <= addDays(t, 6);
    if (tab === 'open') return x.status !== 'done';
    if (tab === 'done') return x.status === 'done';
    return true;
  });
  const groups = ['A', 'B', 'C'].map((p) => [p, filtered.filter((x) => x.priority === p)]);

  const fields = [
    { key: 'title', label: '할 일', required: true, full: true },
    { key: 'priority', label: '우선순위', type: 'select', allowEmpty: false, options: [['A', 'A · 꼭 해야 함'], ['B', 'B · 해야 함'], ['C', 'C · 하면 좋음']], default: 'A' },
    { key: 'rank', label: '순번', type: 'number', default: 1 },
    { key: 'due', label: '날짜', type: 'date', default: t },
    { key: 'status', label: '상태', type: 'select', allowEmpty: false, options: STATUS, default: 'todo' },
    { key: 'category', label: '분류', type: 'select', options: TODO_CATS },
    { key: 'plan_id', label: '연결할 플랜', type: 'select', options: plans.map((p) => [p.id, p.title]) },
    { key: 'memo', label: '메모', type: 'textarea', rows: 2 },
  ];
  const quick = async (x, status) => {
    try { await update('todos', x.id, { status }); if (status === 'done') toast('완료! 한 걸음 더 성장', 'proud'); reload(); } catch (e) { fail(e); }
  };

  return html`
  <${PageHead} title="할 일" sub="프랭클린식 A·B·C 우선순위로 정리해요" sticker="proud">
    <button class="btn" onClick=${() => setEdit({})}>+ 할 일 추가</button>
  </${PageHead}>
  <${Tabs} value=${tab} onChange=${setTab} tabs=${[['today', '오늘'], ['week', '이번 주'], ['open', '남은 일'], ['done', '완료'], ['all', '전체']]} />

  <div class="grid g3 mt">
    ${groups.map(([p, items]) => html`<div class="card">
      <div class="card-title"><span class="pri ${p}">${p}</span><h3>${p === 'A' ? '꼭 해야 함' : p === 'B' ? '해야 함' : '하면 좋음'}</h3><span class="chip gray">${items.length}</span></div>
      ${items.length ? html`<div class="list">${items.map((x) => html`<div class="li">
        <button class="status-btn ${x.status}" title="완료 표시" onClick=${() => quick(x, x.status === 'done' ? 'todo' : 'done')}>${MARK[x.status]}</button>
        <div class="t" style="cursor:pointer;white-space:normal" onClick=${() => setEdit(x)}>
          <div class=${x.status === 'done' ? 'done-t' : ''}><b class="muted">${p}${x.rank}</b> ${x.title}</div>
          <div class="row wrap" style="gap:4px;margin-top:2px">
            ${x.due ? html`<span class="chip ${x.due < t && x.status !== 'done' ? 'pink' : 'gray'}">${fmtDate(x.due, false).slice(5)}</span>` : null}
            ${x.category ? html`<span class="chip">${x.category}</span>` : null}
            ${x.plan_id && planName[x.plan_id] ? html`<span class="chip mint">🎯 ${planName[x.plan_id]}</span>` : null}
            ${x.status === 'doing' || x.status === 'delegated' || x.status === 'postponed' ? html`<span class="chip yellow">${STATUS.find((s) => s[0] === x.status)[1]}</span>` : null}
          </div>
        </div></div>`)}</div>` : html`<${Empty} text="비어 있어요" sticker=${p === 'A' ? 'calm' : 'rest'} />`}
    </div>`)}
  </div>

  ${edit ? html`<${FormModal} title=${edit.id ? '할 일 수정' : '할 일 추가'} fields=${fields} initial=${edit}
    onClose=${() => setEdit(null)}
    onDelete=${edit.id ? async () => { await remove('todos', edit.id); reload(); } : null}
    onSave=${async (v) => { if (edit.id) await update('todos', edit.id, v); else await insert('todos', v); toast('저장했어요', 'happy'); reload(); }} />` : null}`;
}
