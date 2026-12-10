import { html, useState, useAsync, Sticker, PageHead, Progress, Empty, FormModal, Tabs, Modal, toast, fail, today, fmtDate, addMonths, won } from '../ui.js';
import { list, insert, update, remove, upsertBy } from '../db.js';

export const EXPENSE_CATS = ['식비', '카페·간식', '교통', '주거·관리비', '통신', '쇼핑', '의료·건강', '문화·여가', '여행', '경조사', '자기계발·교육', '자격증·시험', '도서', '저축·투자', '기타'];
export const INCOME_CATS = ['급여', '상여', '부수입', '용돈', '이자·배당', '기타'];
const INVEST = ['자기계발·교육', '자격증·시험', '도서'];

export function Money() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [edit, setEdit] = useState(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const sixAgo = addMonths(month, -5);
  const { data, reload } = useAsync(async () => {
    const [tx, budgets] = await Promise.all([
      list('transactions', { gte: { date: sixAgo + '-01' }, lte: { date: month + '-31' }, order: [['date', false], ['created_at', false]] }),
      list('budgets', { eq: { ym: month } }),
    ]);
    return { tx, budgets };
  }, [month]);
  if (!data) return null;

  const cur = data.tx.filter((x) => x.date.startsWith(month));
  const sum = (arr) => arr.reduce((s, x) => s + Number(x.amount), 0);
  const inc = sum(cur.filter((x) => x.type === 'income'));
  const exp = sum(cur.filter((x) => x.type === 'expense'));
  const invest = sum(cur.filter((x) => x.type === 'expense' && INVEST.includes(x.category)));
  const saving = sum(cur.filter((x) => x.type === 'expense' && x.category === '저축·투자'));
  const byCat = EXPENSE_CATS.map((c) => [c, sum(cur.filter((x) => x.type === 'expense' && (x.category || '기타') === c)), Number(data.budgets.find((b) => b.category === c)?.amount || 0)])
    .filter(([, v, b]) => v || b).sort((a, b) => b[1] - a[1]);
  const maxCat = Math.max(1, ...byCat.map(([, v, b]) => Math.max(v, b)));
  const months = Array.from({ length: 6 }, (_, i) => addMonths(sixAgo, i));
  const trend = months.map((m) => { const r = data.tx.filter((x) => x.date.startsWith(m)); return [m, sum(r.filter((x) => x.type === 'income')), sum(r.filter((x) => x.type === 'expense'))]; });
  const maxT = Math.max(1, ...trend.flatMap(([, a, b]) => [a, b]));
  const totalBudget = data.budgets.reduce((s, b) => s + Number(b.amount), 0);
  const rows = cur.filter((x) => filter === 'all' || x.type === filter);
  const [y, mm] = month.split('-');

  const fieldsFor = (type) => [
    { key: 'type', label: '구분', type: 'select', allowEmpty: false, options: [['expense', '지출'], ['income', '수입']], default: type },
    { key: 'date', label: '날짜', type: 'date', required: true, default: today().startsWith(month) ? today() : month + '-01' },
    { key: 'amount', label: '금액(원)', type: 'number', required: true },
    { key: 'category', label: '카테고리', type: 'select', options: [...new Set([...EXPENSE_CATS, ...INCOME_CATS])] },
    { key: 'memo', label: '내용', full: true },
    { key: 'method', label: '결제수단', type: 'select', options: ['카드', '현금', '계좌이체', '페이', '자동이체'] },
  ];

  return html`
  <${PageHead} title="가계부" sub="수입·지출과 자기계발 투자를 한눈에" sticker="save">
    <div class="date-nav"><button class="icon-btn" onClick=${() => setMonth(addMonths(month, -1))}>‹</button>
      <b style="min-width:92px;text-align:center">${y}년 ${Number(mm)}월</b>
      <button class="icon-btn" onClick=${() => setMonth(addMonths(month, 1))}>›</button></div>
    <button class="btn ghost" onClick=${() => setBudgetOpen(true)}>예산 설정</button>
    <button class="btn ghost" onClick=${() => setEdit({ type: 'income' })}>+ 수입</button>
    <button class="btn" onClick=${() => setEdit({ type: 'expense' })}>+ 지출</button>
  </${PageHead}>

  <div class="grid g4">
    <div class="card stat"><small>수입</small><b class="plus">${won(inc)}</b></div>
    <div class="card stat"><small>지출</small><b class="minus">${won(exp)}</b>${totalBudget ? html`<${Progress} value=${(exp / totalBudget) * 100} small /><small>예산 ${won(totalBudget)}</small>` : null}</div>
    <div class="card stat"><small>남은 돈</small><b class=${inc - exp >= 0 ? 'plus' : 'minus'}>${won(inc - exp)}</b><small>저축·투자 ${won(saving)}</small></div>
    <div class="card stat"><small><${Sticker} id="study" size=${18} /> 자기계발 투자</small><b>${won(invest)}</b><small>지출의 ${exp ? Math.round((invest / exp) * 100) : 0}%</small></div>
  </div>

  <div class="grid g2 mt">
    <div class="card">
      <div class="card-title"><h3>카테고리별 지출</h3>${totalBudget ? html`<span class="chip">연보라 = 예산</span>` : null}</div>
      ${byCat.length ? html`<div class="bars">${byCat.map(([c, v, b]) => html`<div class="b"><span>${c}</span>
        <div class="track" style=${b ? `background:linear-gradient(90deg,#E9E1FF ${(b / maxCat) * 100}%,var(--p-ll) 0)` : ''}><i class=${b && v > b ? 'over' : ''} style=${{ width: (v / maxCat) * 100 + '%' }}></i></div>
        <span class=${b && v > b ? 'minus' : ''}>${won(v)}</span></div>`)}</div>` : html`<${Empty} text="이번 달 지출이 없어요" sticker="save" />`}
    </div>
    <div class="card">
      <div class="card-title"><h3>최근 6개월</h3><span class="chip mint">수입</span><span class="chip">지출</span></div>
      <div class="trend">${trend.map(([m, a, b]) => html`<div class="col" title=${`${m} 수입 ${won(a)} / 지출 ${won(b)}`}>
        <div class="pair"><i class="in" style=${{ height: (a / maxT) * 100 + '%' }}></i><i class="ex" style=${{ height: (b / maxT) * 100 + '%' }}></i></div>
        <span style=${m === month ? 'color:var(--p-d);font-weight:800' : ''}>${Number(m.slice(5))}월</span></div>`)}</div>
    </div>
  </div>

  <div class="card mt">
    <div class="card-title"><h3>내역</h3>
      <${Tabs} value=${filter} onChange=${setFilter} tabs=${[['all', '전체'], ['expense', '지출'], ['income', '수입']]} /></div>
    ${rows.length ? html`<div class="table-wrap"><table class="table">
      <thead><tr><th>날짜</th><th>카테고리</th><th>내용</th><th>수단</th><th class="num">금액</th></tr></thead>
      <tbody>${rows.map((x) => html`<tr class="click" onClick=${() => setEdit(x)}>
        <td>${fmtDate(x.date).slice(5)}</td><td><span class="chip ${x.type === 'income' ? 'mint' : ''}">${x.category || '기타'}</span></td>
        <td>${x.memo || ''}${x.trip_id ? html` <span class="chip mint">✈</span>` : null}</td><td class="muted">${x.method || ''}</td>
        <td class="num ${x.type === 'income' ? 'plus' : 'minus'}">${x.type === 'income' ? '+' : '−'}${won(x.amount)}</td></tr>`)}</tbody></table></div>`
      : html`<${Empty} text="기록이 없어요. 오늘 쓴 돈부터 적어 볼까요?" sticker="save" />`}
  </div>

  ${edit ? html`<${FormModal} title=${edit.id ? '내역 수정' : edit.type === 'income' ? '수입 추가' : '지출 추가'} fields=${fieldsFor(edit.type)} initial=${edit}
    onClose=${() => setEdit(null)} onDelete=${edit.id ? async () => { await remove('transactions', edit.id); reload(); } : null}
    onSave=${async (v) => { if (edit.id) await update('transactions', edit.id, v); else await insert('transactions', v); toast('기록했어요', v.type === 'income' ? 'save' : 'calm'); reload(); }} />` : null}
  ${budgetOpen ? html`<${BudgetModal} month=${month} budgets=${data.budgets} onClose=${() => { setBudgetOpen(false); reload(); }} />` : null}`;
}

function BudgetModal({ month, budgets, onClose }) {
  const [v, setV] = useState(() => Object.fromEntries(EXPENSE_CATS.map((c) => [c, budgets.find((b) => b.category === c)?.amount ?? ''])));
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      for (const c of EXPENSE_CATS) {
        const had = budgets.find((b) => b.category === c);
        if (v[c] === '' || v[c] == null) { if (had) await remove('budgets', had.id); continue; }
        await upsertBy('budgets', { ym: month, category: c }, { amount: Number(v[c]) });
      }
      toast('예산을 저장했어요', 'save'); onClose();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const copyPrev = async () => {
    const prev = await list('budgets', { eq: { ym: addMonths(month, -1) } });
    if (!prev.length) return toast('지난달 예산이 없어요', 'sad');
    setV(Object.fromEntries(EXPENSE_CATS.map((c) => [c, prev.find((b) => b.category === c)?.amount ?? ''])));
  };
  return html`<${Modal} title=${`${month} 예산`} onClose=${onClose}
    footer=${html`<button class="btn ghost" onClick=${copyPrev}>지난달 예산 불러오기</button><span class="grow"></span><button class="btn" disabled=${busy} onClick=${save}>저장</button>`}>
    <div class="form">${EXPENSE_CATS.map((c) => html`<label class="field"><span class="lbl">${c}</span>
      <input type="number" value=${v[c]} placeholder="0" onInput=${(e) => setV({ ...v, [c]: e.target.value })} /></label>`)}</div>
  </${Modal}>`;
}
