import { html, useState, useEffect, useAsync, Sticker, PageHead, Empty, FormModal, Modal, Tabs, Img, toast, fail, go, fmtDate } from '../ui.js';
import { list, insert, update, remove, upsertBy, uploadImage } from '../db.js';

export const CAREER_TYPES = [
  ['education', '학력', 'study'], ['career', '경력', 'overtime'], ['cert', '자격증·어학', 'pass'],
  ['training', '교육·연수', 'study'], ['project', '프로젝트', 'proud'], ['award', '수상', 'happy'], ['activity', '대외활동·기타', 'calm'],
];
const typeLabel = (t) => CAREER_TYPES.find((x) => x[0] === t)?.[1] || t;
const period = (a, b, single) => {
  const f = (s) => (s ? s.slice(0, 7).replace('-', '.') : '');
  if (single || !a) return f(b || a);
  return `${f(a)} ~ ${b ? f(b) : '현재'}`;
};
const SINGLE = ['cert', 'award'];

const DEFAULT_Q = [
  ['성장 과정 및 가치관', 800], ['지원 동기', 800], ['직무 역량 및 경험', 1000], ['입사 후 포부', 600],
];

export function Career({ tab = 'items' }) {
  const setTab = (k) => go('#/career/' + k);
  return html`
  <${PageHead} title="커리어" sub="쌓아 온 이력이 이력서와 자기소개서로 자라요" sticker="pass">
    <${Tabs} value=${tab} onChange=${setTab} tabs=${[['items', '이력 관리'], ['profile', '기본 정보'], ['resume', '이력서'], ['letters', '자기소개서']]} />
  </${PageHead}>
  ${tab === 'profile' ? html`<${ProfileForm} />` : tab === 'resume' ? html`<${Resume} />` : tab === 'letters' ? html`<${Letters} />` : html`<${Items} />`}`;
}

// ---------------- 이력 관리 ----------------
function Items() {
  const [edit, setEdit] = useState(null);
  const { data, reload } = useAsync(() => list('career_items', { order: [['start_date', false], ['end_date', false]] }), []);
  if (!data) return null;
  const fields = (type) => [
    { key: 'type', label: '구분', type: 'select', allowEmpty: false, options: CAREER_TYPES.map(([k, l]) => [k, l]), default: type || 'career' },
    { key: 'title', label: SINGLE.includes(type) ? '이름 (자격증·시험·상)' : '이름 (학교·직무·과정명)', required: true },
    { key: 'org', label: '기관 (학교·회사·발급처)' },
    { key: 'score', label: '직급·전공·점수·등급' },
    { key: 'start_date', label: SINGLE.includes(type) ? '(선택) 시작일' : '시작일', type: 'date' },
    { key: 'end_date', label: SINGLE.includes(type) ? '취득·수상일' : '종료일 (비우면 현재)', type: 'date' },
    { key: 'description', label: '주요 내용·성과 (숫자로 쓰면 좋아요)', type: 'textarea', rows: 4 },
  ];
  return html`
  <div class="row" style="margin-bottom:14px"><p class="muted grow">플랜을 달성하면 여기에 자동으로 추가할 수 있어요.</p>
    <button class="btn" onClick=${() => setEdit({})}>+ 이력 추가</button></div>
  ${CAREER_TYPES.map(([k, label, st]) => {
    const items = data.filter((x) => x.type === k);
    return html`<div class="card career-sec">
      <h3><${Sticker} id=${st} size=${28} />${label}<span class="chip gray">${items.length}</span><span class="grow"></span>
        <button class="btn ghost small" onClick=${() => setEdit({ type: k })}>+</button></h3>
      ${items.length ? items.map((x) => html`<div class="ci" onClick=${() => setEdit(x)}>
        <span class="when">${period(x.start_date, x.end_date, SINGLE.includes(k))}</span>
        <div class="grow"><b>${x.title}</b> ${x.org ? html`<span class="muted">· ${x.org}</span>` : null} ${x.score ? html`<span class="chip">${x.score}</span>` : null}
          ${x.description ? html`<div class="muted" style="white-space:pre-wrap;font-size:13.5px;margin-top:2px">${x.description}</div>` : null}</div></div>`)
        : html`<p class="muted" style="font-size:13.5px">아직 없어요</p>`}
    </div>`;
  })}
  ${edit ? html`<${FormModal} title=${edit.id ? '이력 수정' : '이력 추가'} fields=${fields(edit.type)} initial=${edit} onClose=${() => setEdit(null)}
    onDelete=${edit.id ? async () => { await remove('career_items', edit.id); reload(); } : null}
    onSave=${async (v) => { if (edit.id) await update('career_items', edit.id, v); else await insert('career_items', v); toast('이력을 저장했어요', 'proud'); reload(); }} />` : null}`;
}

// ---------------- 기본 정보 ----------------
function ProfileForm() {
  const { data, reload } = useAsync(async () => (await list('profile'))[0] || {}, []);
  const [v, setV] = useState(null);
  useEffect(() => { if (data) setV({ name: '', name_en: '', email: '', phone: '', birth: '', address: '', headline: '', summary: '', links: '', photo_path: '', ...data }); }, [data]);
  if (!v) return null;
  const F = (k, label, type = 'text', full) => html`<label class="field ${full ? 'full' : ''}"><span class="lbl">${label}</span>
    ${type === 'textarea' ? html`<textarea rows="5" value=${v[k] || ''} onInput=${(e) => setV({ ...v, [k]: e.target.value })} />`
      : html`<input type=${type} value=${v[k] || ''} onInput=${(e) => setV({ ...v, [k]: e.target.value })} />`}</label>`;
  const save = async () => {
    try {
      const { id, user_id, created_at, settings, ...rest } = v;
      for (const k of Object.keys(rest)) if (rest[k] === '') rest[k] = null;
      if (data.id) await update('profile', data.id, rest); else await insert('profile', rest);
      toast('기본 정보를 저장했어요', 'happy'); reload();
    } catch (e) { fail(e); }
  };
  return html`<div class="card">
    <div class="row" style="gap:18px;align-items:flex-start;flex-wrap:wrap">
      <div style="width:120px;text-align:center">
        ${v.photo_path ? html`<${Img} path=${v.photo_path} cls="id-photo" />` : html`<${Sticker} id="happy" size=${110} />`}
        <label class="btn ghost small" style="margin-top:8px">증명사진<input type="file" accept="image/*" hidden onChange=${async (e) => {
          const f = e.target.files[0]; if (!f) return;
          try { setV({ ...v, photo_path: await uploadImage(f) }); } catch (er) { fail(er); }
        }} /></label>
      </div>
      <div class="form grow">
        ${F('name', '이름')}${F('name_en', '영문 이름')}${F('email', '이메일', 'email')}${F('phone', '연락처', 'tel')}
        ${F('birth', '생년월일', 'date')}${F('address', '주소')}
        ${F('headline', '한 줄 소개 (예: 데이터로 성과를 만드는 마케터)', 'text', true)}
        ${F('summary', '핵심 역량 요약', 'textarea', true)}
        ${F('links', '포트폴리오·블로그·링크드인 (줄바꿈으로 구분)', 'textarea', true)}
      </div>
    </div>
    <div class="row mt"><span class="grow"></span><button class="btn" onClick=${save}>저장</button></div>
  </div>
  <style>.id-photo{width:110px;height:140px;object-fit:cover;border-radius:12px;border:2px solid var(--line)}</style>`;
}

// ---------------- 이력서 ----------------
function Resume() {
  const [tpl, setTpl] = useState('purple');
  const [pick, setPick] = useState(null);
  const { data } = useAsync(async () => {
    const [p, items] = await Promise.all([list('profile'), list('career_items', { order: [['end_date', false], ['start_date', false]] })]);
    return { p: p[0] || {}, items };
  }, []);
  useEffect(() => { if (data && !pick) setPick(Object.fromEntries(data.items.map((x) => [x.id, true]))); }, [data]);
  if (!data || !pick) return null;
  const { p } = data;
  const items = data.items.filter((x) => pick[x.id]);
  const order = ['career', 'education', 'cert', 'project', 'training', 'award', 'activity'];

  return html`
  <div class="row wrap no-print" style="margin-bottom:14px">
    <${Tabs} value=${tpl} onChange=${setTpl} tabs=${[['purple', '모던 퍼플'], ['classic', '클래식'], ['simple', '심플'], ['kr', '표 양식']]} />
    <span class="grow"></span>
    <button class="btn ghost" onClick=${() => go('#/career/profile')}>기본 정보 수정</button>
    <button class="btn" onClick=${() => window.print()}>PDF로 저장 / 인쇄</button>
  </div>
  <details class="card no-print" style="margin-bottom:14px"><summary style="cursor:pointer;font-weight:700">이력서에 넣을 항목 고르기 (${items.length}/${data.items.length})</summary>
    <div class="stack mt">${data.items.map((x) => html`<label class="check"><input type="checkbox" checked=${!!pick[x.id]} onChange=${(e) => setPick({ ...pick, [x.id]: e.target.checked })} />
      <span class="chip">${typeLabel(x.type)}</span> ${x.title}</label>`)}</div></details>
  ${!p.name ? html`<div class="note no-print" style="margin-bottom:14px">기본 정보 탭에서 이름과 연락처를 먼저 입력하면 이력서가 완성돼요.</div>` : null}

  <div class="print-area">
  ${tpl === 'kr' ? html`<div class="resume simple">
    <h1 style="text-align:center;margin-bottom:16px">이 력 서</h1>
    <table class="kr"><tbody>
      <tr>${p.photo_path ? html`<td rowspan="4" style="width:110px"><${Img} path=${p.photo_path} cls="id-photo" /></td>` : null}<th>성명</th><td>${p.name || ''} ${p.name_en ? `(${p.name_en})` : ''}</td></tr>
      <tr><th>생년월일</th><td>${p.birth ? fmtDate(p.birth, false) : ''}</td></tr>
      <tr><th>연락처</th><td>${[p.phone, p.email].filter(Boolean).join(' / ')}</td></tr>
      <tr><th>주소</th><td>${p.address || ''}</td></tr>
    </tbody></table>
    ${order.map((k) => { const xs = items.filter((x) => x.type === k); return xs.length ? html`<h2>${typeLabel(k)}</h2>
      <table class="kr"><tbody>${xs.map((x) => html`<tr><td style="width:170px">${period(x.start_date, x.end_date, SINGLE.includes(k))}</td>
        <td><b>${x.title}</b>${x.org ? ` · ${x.org}` : ''}${x.score ? ` · ${x.score}` : ''}${x.description ? html`<div class="r-desc">${x.description}</div>` : null}</td></tr>`)}</tbody></table>` : null; })}
    </div>`
  : html`<div class="resume ${tpl}">
    <div class="r-head row" style="align-items:flex-start;gap:20px">
      <div class="grow"><h1>${p.name || '이름'}</h1>${p.headline ? html`<div style="font-size:16px;margin-top:2px">${p.headline}</div>` : null}
        <div class="r-contact">${[p.phone, p.email, p.address].filter(Boolean).map((s) => html`<span>${s}</span>`)}</div>
        ${p.links ? html`<div class="r-contact">${p.links.split('\n').filter(Boolean).map((s) => html`<span>${s}</span>`)}</div>` : null}</div>
      ${p.photo_path ? html`<${Img} path=${p.photo_path} cls="id-photo" />` : null}
    </div>
    ${p.summary ? html`<h2>핵심 역량</h2><div class="r-summary" style="margin-top:0">${p.summary}</div>` : null}
    ${order.map((k) => { const xs = items.filter((x) => x.type === k); return xs.length ? html`<h2>${typeLabel(k)}</h2>
      ${xs.map((x) => html`<div class="r-item"><span class="r-when">${period(x.start_date, x.end_date, SINGLE.includes(k))}</span>
        <div><b>${x.title}</b>${x.org ? html` <span style="color:#666">· ${x.org}</span>` : null}${x.score ? html` <span style="color:#666">· ${x.score}</span>` : null}
        ${x.description ? html`<div class="r-desc">${x.description}</div>` : null}</div></div>`)}` : null; })}
    ${!items.length ? html`<p class="no-print" style="color:#999;margin-top:20px">이력 관리 탭에서 경력·학력·자격증을 추가해 주세요.</p>` : null}
  </div>`}
  </div>
  <style>.id-photo{width:100px;height:128px;object-fit:cover;border-radius:6px;display:block}</style>`;
}

// ---------------- 자기소개서 ----------------
function Letters() {
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null);
  const { data, reload } = useAsync(() => list('cover_letters', { order: [['created_at', false]] }), []);
  if (!data) return null;
  if (open) return html`<${LetterEditor} letter=${open} onBack=${() => { setOpen(null); reload(); }} />`;
  const STATUS = [['draft', '작성 중'], ['done', '완성'], ['submitted', '제출함'], ['pass', '합격']];
  return html`
  <div class="row" style="margin-bottom:14px"><p class="muted grow">회사·직무별로 버전을 나눠 관리해요. 복제해서 새 지원서를 빠르게 만들 수 있어요.</p>
    <button class="btn" onClick=${() => setEdit({})}>+ 새 자기소개서</button></div>
  ${data.length ? html`<div class="cards">${data.map((l) => html`<div class="card plan-card" onClick=${() => setOpen(l)}>
    <div class="top"><${Sticker} id=${l.status === 'pass' ? 'pass' : l.status === 'submitted' ? 'excited' : 'study'} size=${48} />
      <div class="grow"><h3>${l.title}</h3><p class="muted">${[l.company, l.position].filter(Boolean).join(' · ')}</p></div></div>
    <div class="row"><span class="chip ${l.status === 'pass' ? 'mint' : l.status === 'submitted' ? 'pink' : ''}">${STATUS.find((s) => s[0] === l.status)?.[1] || '작성 중'}</span>
      <span class="grow"></span><span class="muted" style="font-size:12.5px">${fmtDate(l.created_at.slice(0, 10), false)}</span></div>
  </div>`)}</div>` : html`<div class="card"><${Empty} text="첫 자기소개서를 만들어 볼까요? 기본 4문항이 준비돼요" sticker="study" /></div>`}
  ${edit ? html`<${FormModal} title="새 자기소개서" initial=${edit} onClose=${() => setEdit(null)}
    fields=${[{ key: 'title', label: '제목', required: true, full: true, placeholder: '예: 2027 상반기 OO기업 마케팅' }, { key: 'company', label: '회사' }, { key: 'position', label: '직무' },
      { key: 'status', label: '상태', type: 'select', allowEmpty: false, options: STATUS, default: 'draft' }]}
    onSave=${async (v) => {
      const l = await insert('cover_letters', v);
      for (let i = 0; i < DEFAULT_Q.length; i++) await insert('cover_letter_answers', { letter_id: l.id, question: DEFAULT_Q[i][0], char_limit: DEFAULT_Q[i][1], answer: '', rank: i });
      setOpen(l);
    }} />` : null}`;
}

function LetterEditor({ letter, onBack }) {
  const [meta, setMeta] = useState(letter);
  const [qs, setQs] = useState(null);
  const [hints, setHints] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [metaEdit, setMetaEdit] = useState(false);
  useEffect(() => {
    list('cover_letter_answers', { eq: { letter_id: letter.id }, order: 'rank' }).then(setQs).catch(fail);
    Promise.all([list('career_items', { order: [['end_date', false]] }), list('plans'), list('profile')])
      .then(([items, plans, p]) => setHints({ items, plans: plans.filter((x) => x.status === 'done'), p: p[0] || {} })).catch(() => {});
  }, [letter.id]);
  if (!qs) return null;
  const setQ = (i, patch) => { setQs((list) => list.map((q, j) => (j === i ? { ...q, ...(typeof patch === 'function' ? patch(q) : patch) } : q))); setDirty(true); };
  const saveAll = async () => {
    try {
      for (const q of qs) await update('cover_letter_answers', q.id, { question: q.question, answer: q.answer, char_limit: q.char_limit ? Number(q.char_limit) : null, rank: q.rank });
      setDirty(false); toast('자기소개서를 저장했어요', 'proud');
    } catch (e) { fail(e); }
  };
  const addQ = async () => {
    const q = await insert('cover_letter_answers', { letter_id: letter.id, question: '새 문항', answer: '', char_limit: 500, rank: qs.length });
    setQs([...qs, q]);
  };
  const duplicate = async () => {
    const l = await insert('cover_letters', { title: meta.title + ' (복사본)', company: meta.company, position: meta.position, status: 'draft' });
    for (const q of qs) await insert('cover_letter_answers', { letter_id: l.id, question: q.question, answer: q.answer, char_limit: q.char_limit, rank: q.rank });
    toast('복사본을 만들었어요', 'happy'); onBack();
  };
  const insertHint = (i, text) => setQ(i, (q) => ({ answer: (q.answer ? q.answer + '\n' : '') + text }));
  const hintText = (x) => `[${typeLabel(x.type)}] ${x.title}${x.org ? ` (${x.org})` : ''}${x.score ? ` · ${x.score}` : ''}${x.description ? ` – ${x.description.split('\n')[0]}` : ''}`;
  const [hintFor, setHintFor] = useState(null);

  return html`
  <div class="row wrap no-print" style="margin-bottom:14px">
    <button class="btn ghost" onClick=${() => { if (!dirty || confirm('저장하지 않은 내용이 있어요. 나갈까요?')) onBack(); }}>← 목록</button>
    <div class="grow"><h2>${meta.title}</h2><p class="muted">${[meta.company, meta.position].filter(Boolean).join(' · ')}</p></div>
    <button class="btn ghost" onClick=${() => setMetaEdit(true)}>정보 수정</button>
    <button class="btn ghost" onClick=${duplicate}>복제</button>
    <button class="btn ghost" onClick=${() => window.print()}>PDF / 인쇄</button>
    <button class="btn" onClick=${saveAll}>${dirty ? '저장' : '저장됨'}</button>
  </div>
  <div class="print-area">
    <div class="resume simple" style="display:none" id="cl-print"></div>
    ${qs.map((q, i) => {
      const len = (q.answer || '').length, noSp = (q.answer || '').replace(/\s/g, '').length;
      const over = q.char_limit && len > q.char_limit;
      return html`<div class="cl-q">
        <div class="row" style="margin-bottom:8px"><b class="chip">${i + 1}</b>
          <input value=${q.question} style="font-weight:700" onInput=${(e) => setQ(i, { question: e.target.value })} />
          <input type="number" value=${q.char_limit || ''} placeholder="글자 수" style="width:96px" class="no-print" onInput=${(e) => setQ(i, { char_limit: e.target.value })} />
          <button class="icon-btn no-print" title="이력에서 소재 불러오기" onClick=${() => setHintFor(i)}>💡</button>
          <button class="icon-btn no-print" title="문항 삭제" onClick=${async () => { if (confirm('이 문항을 삭제할까요?')) { await remove('cover_letter_answers', q.id); setQs(qs.filter((x) => x.id !== q.id)); } }}>✕</button>
        </div>
        <textarea rows="9" value=${q.answer || ''} onInput=${(e) => setQ(i, { answer: e.target.value })}
          placeholder="두괄식으로: 결론 → 근거가 되는 경험(상황·행동·결과, 숫자로) → 지원 회사에서의 활용" />
        <div class="count ${over ? 'over' : ''}">공백 포함 ${len}${q.char_limit ? ` / ${q.char_limit}` : ''}자 · 공백 제외 ${noSp}자</div>
      </div>`;
    })}
  </div>
  <button class="btn ghost no-print" onClick=${addQ}>+ 문항 추가</button>

  ${hintFor !== null && hints ? html`<${Modal} title="이력에서 소재 불러오기" onClose=${() => setHintFor(null)}>
    <p class="muted" style="margin-bottom:10px">누르면 ${hintFor + 1}번 답변 끝에 메모로 붙어요. 문장으로 다듬어 주세요.</p>
    ${hints.p.summary ? html`<button class="btn ghost small" style="margin-bottom:10px" onClick=${() => { insertHint(hintFor, hints.p.summary); setHintFor(null); }}>핵심 역량 요약 넣기</button>` : null}
    <div class="list">${hints.items.map((x) => html`<div class="li" style="cursor:pointer" onClick=${() => { insertHint(hintFor, hintText(x)); setHintFor(null); }}>
      <span class="chip">${typeLabel(x.type)}</span><span class="t">${x.title}</span></div>`)}
      ${hints.plans.map((x) => html`<div class="li" style="cursor:pointer" onClick=${() => { insertHint(hintFor, `[달성한 목표] ${x.title}${x.description ? ' – ' + x.description : ''}`); setHintFor(null); }}>
      <span class="chip mint">달성 플랜</span><span class="t">${x.title}</span></div>`)}</div>
    ${!hints.items.length && !hints.plans.length ? html`<${Empty} text="이력 관리에 항목을 추가하면 여기서 골라 쓸 수 있어요" sticker="study" />` : null}
  </${Modal}>` : null}
  ${metaEdit ? html`<${FormModal} title="자기소개서 정보" initial=${meta} onClose=${() => setMetaEdit(false)}
    fields=${[{ key: 'title', label: '제목', required: true, full: true }, { key: 'company', label: '회사' }, { key: 'position', label: '직무' },
      { key: 'status', label: '상태', type: 'select', allowEmpty: false, options: [['draft', '작성 중'], ['done', '완성'], ['submitted', '제출함'], ['pass', '합격']] }]}
    onDelete=${async () => { await remove('cover_letters', letter.id); onBack(); }}
    onSave=${async (v) => { setMeta(await update('cover_letters', letter.id, v)); }} />` : null}`;
}
