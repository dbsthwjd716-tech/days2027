import { html, useState, useAsync, Sticker, PageHead, Empty, FormModal, toast, today, fmtDate, daysBetween, ddayLabel, nextDate } from '../ui.js';
import { list, insert, update, remove } from '../db.js';

const CATS = ['시험·자격증', '기념일', '생일', '여행', '업무·마감', '목표', '기타'];

export function DDays() {
  const t = today();
  const [edit, setEdit] = useState(null);
  const { data, reload } = useAsync(() => list('ddays', { order: 'date' }), []);
  if (!data) return null;
  const rows = data.map((d) => { const nd = nextDate(d.date, d.repeat_yearly); return { ...d, nd, n: daysBetween(t, nd) }; });
  const coming = rows.filter((d) => d.n >= 0).sort((a, b) => a.n - b.n);
  const past = rows.filter((d) => d.n < 0).sort((a, b) => b.n - a.n);
  const fields = [
    { key: 'title', label: '이름', required: true, full: true, placeholder: '예: 정보처리기사 실기' },
    { key: 'date', label: '날짜', type: 'date', required: true, default: t },
    { key: 'category', label: '분류', type: 'select', options: CATS },
    { key: 'repeat_yearly', label: '매년 반복', type: 'checkbox', hint: '생일·기념일처럼 매년 반복' },
    { key: 'sticker', label: '스티커', type: 'sticker', default: 'excited' },
    { key: 'memo', label: '메모', type: 'textarea', rows: 2 },
  ];
  const Card = (d) => html`<div class="card dday-card ${d.n >= 0 && d.n <= 7 ? 'hot' : ''} ${d.n < 0 ? 'past' : ''}" onClick=${() => setEdit(d)}>
    <${Sticker} id=${d.sticker || 'excited'} size=${64} cls=${d.n >= 0 && d.n <= 7 ? 'bob' : ''} />
    <div class="big">${ddayLabel(d.n)}</div>
    <h3>${d.title}</h3>
    <div class="row wrap" style="justify-content:center">
      <span class="chip gray">${fmtDate(d.nd)}</span>
      ${d.category ? html`<span class="chip">${d.category}</span>` : null}
      ${d.repeat_yearly ? html`<span class="chip pink">매년</span>` : null}
    </div>
    ${d.memo ? html`<p class="muted" style="font-size:13px">${d.memo}</p>` : null}
  </div>`;

  return html`
  <${PageHead} title="D-Day" sub="시험, 기념일, 여행까지 남은 날을 세어요" sticker="excited">
    <button class="btn" onClick=${() => setEdit({})}>+ D-Day 추가</button>
  </${PageHead}>
  ${coming.length ? html`<div class="cards">${coming.map(Card)}</div>` : html`<div class="card"><${Empty} text="첫 D-Day를 등록해 보세요" sticker="excited" /></div>`}
  ${past.length ? html`<h2 class="mt" style="margin-bottom:12px">지나간 날</h2><div class="cards">${past.map(Card)}</div>` : null}
  ${edit ? html`<${FormModal} title=${edit.id ? 'D-Day 수정' : 'D-Day 추가'} fields=${fields} initial=${edit}
    onClose=${() => setEdit(null)}
    onDelete=${edit.id ? async () => { await remove('ddays', edit.id); reload(); } : null}
    onSave=${async (v) => { if (edit.id) await update('ddays', edit.id, v); else await insert('ddays', v); toast('D-Day를 저장했어요', v.sticker || 'excited'); reload(); }} />` : null}`;
}
