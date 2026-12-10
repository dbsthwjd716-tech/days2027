import { html, useState, useAsync, Sticker, PageHead, Progress, Empty, FormModal, Tabs, toast, fail, go, today, fmtDate, fmtKDate, daysBetween, ddayLabel, addDays, won } from '../ui.js';
import { list, insert, update, remove } from '../db.js';

const tripFields = [
  { key: 'title', label: '여행 이름', required: true, full: true, placeholder: '예: 오사카 미식 여행' },
  { key: 'destination', label: '여행지' },
  { key: 'budget', label: '예산(원)', type: 'number', default: 0 },
  { key: 'start_date', label: '출발일', type: 'date' },
  { key: 'end_date', label: '도착일', type: 'date' },
  { key: 'memo', label: '메모 (항공·숙소 정보 등)', type: 'textarea', rows: 3 },
  { key: 'sticker', label: '스티커', type: 'sticker', default: 'travel' },
];
const DEFAULT_CHECK = ['여권·신분증', '항공권·예약 확인서', '숙소 예약 확인', '환전·카드', '여행자 보험', '충전기·어댑터', '상비약', '옷·세면도구'];

export function Trips() {
  const [edit, setEdit] = useState(null);
  const { data } = useAsync(async () => {
    const [trips, tx] = await Promise.all([list('trips', { order: [['start_date', false]] }), list('transactions', { eq: { type: 'expense' } })]);
    return trips.map((tr) => ({ ...tr, spent: tx.filter((x) => x.trip_id === tr.id).reduce((s, x) => s + Number(x.amount), 0) }));
  }, []);
  if (!data) return null;
  const t = today();
  return html`
  <${PageHead} title="여행" sub="일정 · 준비물 · 경비를 한 곳에서" sticker="travel">
    <button class="btn" onClick=${() => setEdit({})}>+ 새 여행</button>
  </${PageHead}>
  ${data.length ? html`<div class="cards">${data.map((tr) => {
    const n = tr.start_date ? daysBetween(t, tr.start_date) : null;
    const nights = tr.start_date && tr.end_date ? daysBetween(tr.start_date, tr.end_date) : null;
    return html`<div class="card plan-card" onClick=${() => go('#/trips/' + tr.id)}>
      <div class="top"><${Sticker} id=${tr.sticker || 'travel'} size=${54} />
        <div class="grow"><h3>${tr.title}</h3><p class="muted">${tr.destination || ''}${nights !== null ? ` · ${nights}박 ${nights + 1}일` : ''}</p></div>
        ${n !== null ? html`<span class="dd ${n >= 0 && n <= 14 ? 'hot' : ''}">${n >= 0 ? ddayLabel(n) : '다녀옴'}</span>` : null}</div>
      ${tr.start_date ? html`<span class="chip gray">${fmtDate(tr.start_date)} ~ ${fmtDate(tr.end_date)}</span>` : null}
      ${Number(tr.budget) ? html`<div><div class="row" style="font-size:13px"><span class="muted">경비</span><span class="grow"></span><b>${won(tr.spent)} / ${won(tr.budget)}</b></div>
        <${Progress} value=${(tr.spent / tr.budget) * 100} small label=${false} /></div>` : null}
    </div>`;
  })}</div>` : html`<div class="card"><${Empty} text="떠나고 싶은 곳이 있나요? 여행 계획을 세워 봐요" sticker="travel" /></div>`}
  ${edit ? html`<${FormModal} title="새 여행" fields=${tripFields} initial=${edit} onClose=${() => setEdit(null)}
    onSave=${async (v) => {
      const tr = await insert('trips', v);
      for (const c of DEFAULT_CHECK) await insert('trip_checklist', { trip_id: tr.id, title: c, done: false });
      toast('여행을 만들었어요! 즐거운 계획 세우기', 'travel'); go('#/trips/' + tr.id);
    }} />` : null}`;
}

export function TripDetail({ id }) {
  const [tab, setTab] = useState('plan');
  const [edit, setEdit] = useState(false);
  const [itemEdit, setItemEdit] = useState(null);
  const [txEdit, setTxEdit] = useState(null);
  const [newCheck, setNewCheck] = useState('');
  const { data, reload } = useAsync(async () => {
    const [trip, items, checks, tx] = await Promise.all([
      list('trips', { eq: { id } }),
      list('trip_items', { eq: { trip_id: id }, order: [['day', true], ['time', true]] }),
      list('trip_checklist', { eq: { trip_id: id }, order: 'created_at' }),
      list('transactions', { eq: { trip_id: id }, order: [['date', true]] }),
    ]);
    return { trip: trip[0], items, checks, tx };
  }, [id]);
  if (!data) return null;
  if (!data.trip) return html`<div class="card"><${Empty} text="여행을 찾을 수 없어요" /></div>`;
  const { trip, items, checks, tx } = data;
  const spent = tx.filter((x) => x.type === 'expense').reduce((s, x) => s + Number(x.amount), 0);
  const days = [];
  if (trip.start_date) { const n = trip.end_date ? daysBetween(trip.start_date, trip.end_date) : 0; for (let i = 0; i <= Math.min(n, 60); i++) days.push(addDays(trip.start_date, i)); }
  const noDay = items.filter((x) => !x.day || !days.includes(x.day));

  const itemFields = [
    { key: 'day', label: '날짜', type: 'date', default: trip.start_date || '' },
    { key: 'time', label: '시간', type: 'time' },
    { key: 'title', label: '일정', required: true, full: true },
    { key: 'place', label: '장소', full: true },
    { key: 'memo', label: '메모', type: 'textarea', rows: 2 },
  ];
  const txFields = [
    { key: 'date', label: '날짜', type: 'date', default: today(), required: true },
    { key: 'amount', label: '금액(원)', type: 'number', required: true },
    { key: 'memo', label: '내용', full: true, placeholder: '예: 숙소, 라멘, 교통패스' },
    { key: 'method', label: '결제수단', type: 'select', options: ['카드', '현금', '계좌이체', '페이'] },
  ];
  const Item = (x) => html`<div class="li" style="cursor:pointer" onClick=${() => setItemEdit(x)}>
    <span class="chip gray" style="min-width:58px;justify-content:center">${x.time || '--:--'}</span>
    <div class="t" style="white-space:normal"><b>${x.title}</b>${x.place ? html`<div class="muted" style="font-size:13px">📍 ${x.place}</div>` : null}</div></div>`;

  return html`
  <${PageHead} title=${trip.title} sub=${[trip.destination, trip.start_date && `${fmtDate(trip.start_date)} ~ ${fmtDate(trip.end_date)}`].filter(Boolean).join(' · ')} sticker=${trip.sticker || 'travel'}>
    <button class="btn ghost" onClick=${() => go('#/trips')}>← 목록</button>
    <button class="btn ghost" onClick=${() => setEdit(true)}>수정</button>
  </${PageHead}>
  <${Tabs} value=${tab} onChange=${setTab} tabs=${[['plan', '일정'], ['check', `준비물 ${checks.filter((c) => c.done).length}/${checks.length}`], ['money', '경비']]} />

  ${tab === 'plan' ? html`<div class="stack mt">
    <div class="row"><span class="grow"></span><button class="btn" onClick=${() => setItemEdit({})}>+ 일정 추가</button></div>
    ${days.map((d, i) => html`<div class="card"><div class="card-title"><span class="chip">DAY ${i + 1}</span><h3>${fmtKDate(d)}</h3>
      <button class="btn ghost small" onClick=${() => setItemEdit({ day: d })}>+</button></div>
      ${items.filter((x) => x.day === d).length ? html`<div class="list">${items.filter((x) => x.day === d).map(Item)}</div>` : html`<p class="muted">아직 일정이 없어요</p>`}</div>`)}
    ${noDay.length ? html`<div class="card"><div class="card-title"><h3>날짜 미정</h3></div><div class="list">${noDay.map(Item)}</div></div>` : null}
    ${!days.length && !noDay.length ? html`<div class="card"><${Empty} text="출발일을 정하면 날짜별 일정표가 생겨요" sticker="travel" /></div>` : null}
  </div>` : null}

  ${tab === 'check' ? html`<div class="card mt">
    <${Progress} value=${checks.length ? (checks.filter((c) => c.done).length / checks.length) * 100 : 0} />
    <div class="list mt">${checks.map((c) => html`<div class="li">
      <button class="status-btn ${c.done ? 'done' : ''}" onClick=${async () => { await update('trip_checklist', c.id, { done: !c.done }); reload(); }}>${c.done ? '✓' : ''}</button>
      <span class="t ${c.done ? 'done-t' : ''}">${c.title}</span>
      <button class="icon-btn" onClick=${async () => { await remove('trip_checklist', c.id); reload(); }}>✕</button></div>`)}</div>
    <form class="inline-add" onSubmit=${async (e) => { e.preventDefault(); if (!newCheck.trim()) return; await insert('trip_checklist', { trip_id: id, title: newCheck.trim(), done: false }); setNewCheck(''); reload(); }}>
      <input value=${newCheck} placeholder="준비물 추가" onInput=${(e) => setNewCheck(e.target.value)} /><button class="btn small">추가</button></form>
  </div>` : null}

  ${tab === 'money' ? html`<div class="stack mt">
    <div class="card"><div class="grid g3">
      <div class="stat"><small>예산</small><b>${won(trip.budget)}</b></div>
      <div class="stat"><small>쓴 돈</small><b class="minus">${won(spent)}</b></div>
      <div class="stat"><small>남은 예산</small><b class=${trip.budget - spent >= 0 ? 'plus' : 'minus'}>${won(trip.budget - spent)}</b></div></div>
      <div class="mt"><${Progress} value=${trip.budget ? (spent / trip.budget) * 100 : 0} /></div></div>
    <div class="card">
      <div class="card-title"><h3>경비 내역</h3><button class="btn small" onClick=${() => setTxEdit({})}>+ 경비 추가</button></div>
      <p class="muted" style="font-size:13px;margin:-6px 0 8px">여기서 추가한 경비는 가계부에 "여행" 지출로 함께 기록돼요.</p>
      ${tx.length ? html`<div class="table-wrap"><table class="table"><tbody>${tx.map((x) => html`<tr class="click" onClick=${() => setTxEdit(x)}>
        <td>${fmtDate(x.date, false)}</td><td>${x.memo || x.category}</td><td>${x.method || ''}</td><td class="num minus">${won(x.amount)}</td></tr>`)}</tbody></table></div>`
        : html`<p class="muted">아직 기록된 경비가 없어요</p>`}
    </div></div>` : null}

  ${edit ? html`<${FormModal} title="여행 수정" fields=${tripFields} initial=${trip} onClose=${() => setEdit(false)}
    onDelete=${async () => { await remove('trips', id); go('#/trips'); }} onSave=${async (v) => { await update('trips', id, v); reload(); }} />` : null}
  ${itemEdit ? html`<${FormModal} title=${itemEdit.id ? '일정 수정' : '일정 추가'} fields=${itemFields} initial=${itemEdit} onClose=${() => setItemEdit(null)}
    onDelete=${itemEdit.id ? async () => { await remove('trip_items', itemEdit.id); reload(); } : null}
    onSave=${async (v) => { if (itemEdit.id) await update('trip_items', itemEdit.id, v); else await insert('trip_items', { ...v, trip_id: id }); reload(); }} />` : null}
  ${txEdit ? html`<${FormModal} title=${txEdit.id ? '경비 수정' : '경비 추가'} fields=${txFields} initial=${txEdit} onClose=${() => setTxEdit(null)}
    onDelete=${txEdit.id ? async () => { await remove('transactions', txEdit.id); reload(); } : null}
    onSave=${async (v) => { if (txEdit.id) await update('transactions', txEdit.id, v); else await insert('transactions', { ...v, type: 'expense', category: '여행', trip_id: id }); reload(); }} />` : null}`;
}
