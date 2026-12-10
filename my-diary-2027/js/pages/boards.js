import { html, useState, useAsync, Sticker, StickerPicker, PageHead, Empty, FormModal, Modal, Img, toast, fail, go, fmtDate } from '../ui.js';
import { list, insert, update, remove, uploadImage, removeImage } from '../db.js';

const LAYOUTS = [['list', '리스트형'], ['card', '카드형'], ['gallery', '갤러리형']];
const FTYPES = [['text', '텍스트'], ['date', '날짜'], ['number', '숫자'], ['select', '선택지'], ['rating', '별점'], ['link', '링크']];
const TEMPLATES = [
  { title: '독서 기록', layout: 'card', sticker: 'study', fields: [{ key: 'author', label: '저자', type: 'text' }, { key: 'read', label: '완독일', type: 'date' }, { key: 'rate', label: '별점', type: 'rating' }, { key: 'state', label: '상태', type: 'select', options: '읽는 중,완독,보류' }] },
  { title: '강의 노트', layout: 'list', sticker: 'study', fields: [{ key: 'course', label: '강의명', type: 'text' }, { key: 'date', label: '수강일', type: 'date' }, { key: 'url', label: '링크', type: 'link' }] },
  { title: '맛집·카페', layout: 'gallery', sticker: 'date', fields: [{ key: 'place', label: '위치', type: 'text' }, { key: 'rate', label: '별점', type: 'rating' }] },
  { title: '아이디어 메모', layout: 'card', sticker: 'excited', fields: [{ key: 'tag', label: '분류', type: 'select', options: '업무,부업,콘텐츠,기타' }] },
];

export function Boards() {
  const [edit, setEdit] = useState(null);
  const { data, reload } = useAsync(async () => {
    const [boards, posts] = await Promise.all([list('boards', { order: [['rank', true], ['created_at', true]] }), list('board_posts')]);
    return boards.map((b) => ({ ...b, count: posts.filter((p) => p.board_id === b.id).length }));
  }, []);
  if (!data) return null;
  const done = () => { reload(); window.dispatchEvent(new Event('boards-changed')); };
  return html`
  <${PageHead} title="나만의 게시판" sub="게시판 모양과 입력 칸을 직접 정해서 무엇이든 기록해요" sticker="rest">
    <button class="btn" onClick=${() => setEdit({})}>+ 새 게시판</button>
  </${PageHead}>
  ${data.length ? html`<div class="cards">${data.map((b) => html`<div class="card board-card" onClick=${() => go('#/boards/' + b.id)}>
    <div class="row"><${Sticker} id=${b.sticker || 'calm'} size=${50} /><div class="grow"><h3>${b.title}</h3>
      <p class="muted">${LAYOUTS.find((l) => l[0] === b.layout)?.[1]} · 글 ${b.count}개</p></div></div></div>`)}</div>`
    : html`<div class="card"><${Empty} text="자주 쓰는 템플릿으로 시작해 보세요" sticker="rest">
      <div class="row wrap" style="justify-content:center">${TEMPLATES.map((t) => html`<button class="btn ghost small" onClick=${async () => { try { await insert('boards', t); toast(`"${t.title}" 게시판을 만들었어요`, t.sticker); done(); } catch (e) { fail(e); } }}>+ ${t.title}</button>`)}</div></${Empty}></div>`}
  ${edit ? html`<${BoardEditor} board=${edit} onClose=${() => setEdit(null)} onSaved=${(b) => { done(); if (b) go('#/boards/' + b.id); }} />` : null}`;
}

function BoardEditor({ board, onClose, onSaved }) {
  const [v, setV] = useState({ title: board.title || '', layout: board.layout || 'list', sticker: board.sticker || 'rest', fields: (board.fields || []).map((f) => ({ ...f })), rank: board.rank || 0 });
  const setField = (i, patch) => setV({ ...v, fields: v.fields.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
  const save = async () => {
    if (!v.title.trim()) return toast('게시판 이름을 입력해 주세요', 'sad');
    const fields = v.fields.filter((f) => f.label.trim()).map((f, i) => ({ ...f, key: f.key || 'f' + Date.now().toString(36) + i }));
    try {
      const b = board.id ? await update('boards', board.id, { ...v, fields }) : await insert('boards', { ...v, fields });
      toast('게시판을 저장했어요', v.sticker); onSaved(board.id ? null : b); onClose();
    } catch (e) { fail(e); }
  };
  return html`<${Modal} title=${board.id ? '게시판 설정' : '새 게시판'} wide onClose=${onClose}
    footer=${html`${board.id ? html`<button class="btn danger ghost" onClick=${async () => { if (confirm('게시판과 모든 글을 삭제할까요?')) { await remove('boards', board.id); window.dispatchEvent(new Event('boards-changed')); go('#/boards'); onClose(); } }}>삭제</button>` : null}
      <span class="grow"></span><button class="btn ghost" onClick=${onClose}>취소</button><button class="btn" onClick=${save}>저장</button>`}>
    <div class="form">
      <label class="field"><span class="lbl">게시판 이름 *</span><input value=${v.title} onInput=${(e) => setV({ ...v, title: e.target.value })} /></label>
      <label class="field"><span class="lbl">보기 형태</span><select value=${v.layout} onChange=${(e) => setV({ ...v, layout: e.target.value })}>${LAYOUTS.map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select></label>
      <div class="field full"><span class="lbl">추가 입력 칸 (제목·본문·사진은 기본으로 있어요)</span>
        ${v.fields.map((f, i) => html`<div class="field-row">
          <input value=${f.label} placeholder="칸 이름" onInput=${(e) => setField(i, { label: e.target.value })} />
          <select value=${f.type} onChange=${(e) => setField(i, { type: e.target.value })}>${FTYPES.map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>
          <input value=${f.options || ''} disabled=${f.type !== 'select'} placeholder=${f.type === 'select' ? '선택지 (쉼표로 구분)' : ''} onInput=${(e) => setField(i, { options: e.target.value })} />
          <button class="icon-btn" onClick=${() => setV({ ...v, fields: v.fields.filter((_, j) => j !== i) })}>✕</button></div>`)}
        <button class="btn ghost small" style="align-self:flex-start" onClick=${() => setV({ ...v, fields: [...v.fields, { label: '', type: 'text' }] })}>+ 칸 추가</button>
      </div>
      <div class="field full"><span class="lbl">대표 스티커</span><${StickerPicker} value=${v.sticker} onChange=${(s) => setV({ ...v, sticker: s })} size=${34} /></div>
    </div>
  </${Modal}>`;
}

const Stars = ({ n }) => html`<span class="stars">${'★'.repeat(Number(n) || 0)}${'☆'.repeat(5 - (Number(n) || 0))}</span>`;
function fieldValue(f, val) {
  if (val == null || val === '') return null;
  if (f.type === 'rating') return html`<${Stars} n=${val} />`;
  if (f.type === 'link') return html`<a href=${val} target="_blank" rel="noopener" onClick=${(e) => e.stopPropagation()}>링크 ↗</a>`;
  if (f.type === 'date') return fmtDate(val, false);
  return String(val);
}

export function BoardView({ id }) {
  const [edit, setEdit] = useState(null);
  const [setting, setSetting] = useState(false);
  const [q, setQ] = useState('');
  const { data, reload } = useAsync(async () => {
    const [b, posts] = await Promise.all([list('boards', { eq: { id } }), list('board_posts', { eq: { board_id: id }, order: [['created_at', false]] })]);
    return { board: b[0], posts };
  }, [id]);
  if (!data) return null;
  if (!data.board) return html`<div class="card"><${Empty} text="게시판을 찾을 수 없어요" /></div>`;
  const { board, posts } = data;
  const fields = board.fields || [];
  const shown = posts.filter((p) => !q || (p.title + ' ' + (p.content || '') + ' ' + JSON.stringify(p.data || {})).toLowerCase().includes(q.toLowerCase()));
  const Meta = (p) => html`<div class="row wrap" style="gap:4px">${fields.map((f) => { const x = fieldValue(f, p.data?.[f.key]); return x ? html`<span class="chip gray">${f.label}: ${x}</span>` : null; })}</div>`;

  return html`
  <${PageHead} title=${board.title} sub=${`${LAYOUTS.find((l) => l[0] === board.layout)?.[1]} · 글 ${posts.length}개`} sticker=${board.sticker || 'rest'}>
    <input placeholder="검색" value=${q} style="width:160px" onInput=${(e) => setQ(e.target.value)} />
    <button class="btn ghost" onClick=${() => setSetting(true)}>게시판 설정</button>
    <button class="btn" onClick=${() => setEdit({})}>+ 글쓰기</button>
  </${PageHead}>
  ${!shown.length ? html`<div class="card"><${Empty} text=${q ? '검색 결과가 없어요' : '첫 글을 남겨 보세요'} sticker=${board.sticker || 'rest'} /></div>`
  : board.layout === 'list' ? html`<div class="card"><div class="table-wrap"><table class="table">
      <thead><tr><th>제목</th>${fields.map((f) => html`<th>${f.label}</th>`)}<th>작성일</th></tr></thead>
      <tbody>${shown.map((p) => html`<tr class="click" onClick=${() => setEdit(p)}><td><b>${p.title}</b>${p.image_path ? ' 🖼' : ''}</td>
        ${fields.map((f) => html`<td>${fieldValue(f, p.data?.[f.key])}</td>`)}<td class="muted">${fmtDate(p.created_at.slice(0, 10), false)}</td></tr>`)}</tbody></table></div></div>`
  : board.layout === 'gallery' ? html`<div class="post-grid">${shown.map((p) => html`<div class="card post-card" onClick=${() => setEdit(p)}>
      ${p.image_path ? html`<${Img} path=${p.image_path} />` : html`<div style="aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;background:var(--p-ll)"><${Sticker} id=${board.sticker || 'rest'} size=${64} /></div>`}
      <div class="body"><b>${p.title}</b>${Meta(p)}</div></div>`)}</div>`
  : html`<div class="cards">${shown.map((p) => html`<div class="card post-card" onClick=${() => setEdit(p)}>
      ${p.image_path ? html`<${Img} path=${p.image_path} />` : null}
      <div class="body"><h3>${p.title}</h3>${Meta(p)}${p.content ? html`<div class="excerpt">${p.content}</div>` : null}
        <span class="muted" style="font-size:12px">${fmtDate(p.created_at.slice(0, 10), false)}</span></div></div>`)}</div>`}
  ${edit ? html`<${PostEditor} board=${board} post=${edit} onClose=${() => setEdit(null)} onSaved=${reload} />` : null}
  ${setting ? html`<${BoardEditor} board=${board} onClose=${() => setSetting(false)} onSaved=${() => { reload(); window.dispatchEvent(new Event('boards-changed')); }} />` : null}`;
}

function PostEditor({ board, post, onClose, onSaved }) {
  const [v, setV] = useState({ title: post.title || '', content: post.content || '', data: { ...(post.data || {}) }, image_path: post.image_path || '' });
  const [busy, setBusy] = useState(false);
  const setD = (k, x) => setV((s) => ({ ...s, data: { ...s.data, [k]: x } }));
  const setK = (k, x) => setV((s) => ({ ...s, [k]: x }));
  const input = (f) => {
    const val = v.data[f.key] ?? '';
    if (f.type === 'rating') return html`<div class="star-input">${[1, 2, 3, 4, 5].map((n) => html`<button type="button" class=${n <= val ? 'on' : ''} onClick=${() => setD(f.key, val === n ? 0 : n)}>★</button>`)}</div>`;
    if (f.type === 'select') return html`<select value=${val} onChange=${(e) => setD(f.key, e.target.value)}><option value="">선택</option>${(f.options || '').split(',').map((o) => o.trim()).filter(Boolean).map((o) => html`<option>${o}</option>`)}</select>`;
    return html`<input type=${f.type === 'link' ? 'url' : f.type} value=${val} onInput=${(e) => setD(f.key, e.target.value)} />`;
  };
  const save = async () => {
    if (!v.title.trim()) return toast('제목을 입력해 주세요', 'sad');
    setBusy(true);
    try {
      const row = { ...v, image_path: v.image_path || null };
      if (post.id) await update('board_posts', post.id, row); else await insert('board_posts', { ...row, board_id: board.id });
      toast('저장했어요', board.sticker || 'happy'); onSaved(); onClose();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  return html`<${Modal} title=${post.id ? '글 수정' : '새 글'} wide onClose=${onClose}
    footer=${html`${post.id ? html`<button class="btn danger ghost" onClick=${async () => { if (confirm('삭제할까요?')) { await removeImage(post.image_path); await remove('board_posts', post.id); onSaved(); onClose(); } }}>삭제</button>` : null}
      <span class="grow"></span><button class="btn ghost" onClick=${onClose}>취소</button><button class="btn" disabled=${busy} onClick=${save}>저장</button>`}>
    <div class="form">
      <label class="field full"><span class="lbl">제목 *</span><input value=${v.title} onInput=${(e) => setK('title', e.target.value)} /></label>
      ${(board.fields || []).map((f) => html`<label class="field"><span class="lbl">${f.label}</span>${input(f)}</label>`)}
      <label class="field full"><span class="lbl">본문</span><textarea rows="7" value=${v.content} onInput=${(e) => setK('content', e.target.value)} /></label>
      <div class="field full"><span class="lbl">사진</span>
        <div class="row">${v.image_path ? html`<div style="width:120px"><${Img} path=${v.image_path} /></div>` : null}
          <label class="btn ghost small">${v.image_path ? '바꾸기' : '사진 넣기'}<input type="file" accept="image/*" hidden onChange=${async (e) => {
            const f = e.target.files[0]; if (!f) return;
            try { setBusy(true); const path = await uploadImage(f); setK('image_path', path); } catch (er) { fail(er); } finally { setBusy(false); }
          }} /></label>
          ${v.image_path ? html`<button class="btn ghost small" onClick=${() => setV({ ...v, image_path: '' })}>빼기</button>` : null}</div></div>
    </div>
  </${Modal}>`;
}
