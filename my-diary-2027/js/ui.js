// 공통 UI 컴포넌트와 날짜/금액 유틸
import { html, useState, useEffect, useMemo, useRef, useCallback } from 'https://unpkg.com/htm@3.1.1/preact/standalone.module.js';
import { STICKERS, MOODS, stickerById, stickerSrc } from './stickers.js';
import { imageUrl } from './db.js';

export { html, useState, useEffect, useMemo, useRef, useCallback };

// ---------------- 날짜 ----------------
export const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const ym = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const today = () => ymd(new Date());
export const parseYMD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
export const addDays = (s, n) => { const d = parseYMD(s); d.setDate(d.getDate() + n); return ymd(d); };
export const addMonths = (s, n) => { const d = parseYMD(s + '-01'); d.setMonth(d.getMonth() + n); return ym(d); };
export const daysBetween = (a, b) => Math.round((parseYMD(b) - parseYMD(a)) / 86400000);
export const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export const fmtDate = (s, withWeek = true) => {
  if (!s) return '';
  const d = parseYMD(s);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}` + (withWeek ? ` (${WEEK[d.getDay()]})` : '');
};
export const fmtKDate = (s) => { const d = parseYMD(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일`; };
export const ddayLabel = (n) => (n > 0 ? `D-${n}` : n === 0 ? 'D-Day' : `D+${-n}`);

// 매년 반복이면 다가오는 날짜로 계산
export function nextDate(dateStr, yearly) {
  if (!yearly) return dateStr;
  const t = today();
  const [, m, d] = dateStr.split('-');
  let y = Number(t.slice(0, 4));
  let cand = `${y}-${m}-${d}`;
  if (cand < t) cand = `${y + 1}-${m}-${d}`;
  return cand;
}

export function monthMatrix(ymStr) {
  const first = parseYMD(ymStr + '-01');
  const start = new Date(first); start.setDate(1 - first.getDay());
  const weeks = [];
  for (let w = 0; w < 6; w++) {
    const row = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + w * 7 + i);
      row.push({ date: ymd(d), inMonth: d.getMonth() === first.getMonth(), day: d.getDate(), dow: d.getDay() });
    }
    if (w >= 4 && !row.some((c) => c.inMonth)) break;
    weeks.push(row);
  }
  return weeks;
}

// ---------------- 금액 ----------------
export const won = (n) => `${Math.round(Number(n) || 0).toLocaleString('ko-KR')}원`;

// ---------------- 비동기 데이터 훅 ----------------
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const tick = useRef(0);
  const run = useCallback(async () => {
    const my = ++tick.current;
    try {
      const data = await fn();
      if (my === tick.current) setState({ data, loading: false, error: null });
    } catch (error) {
      console.error(error);
      if (my === tick.current) setState((s) => ({ ...s, loading: false, error }));
    }
  }, deps);
  useEffect(() => { run(); }, [run]);
  return { ...state, reload: run };
}

// ---------------- 토스트 ----------------
export function toast(msg, sticker = 'happy') {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<img src="${stickerSrc(sticker)}" alt=""><span></span>`;
  el.querySelector('span').textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2400);
  setTimeout(() => el.remove(), 2900);
}
export const fail = (e) => toast(e?.message || String(e), 'sad');

// ---------------- 컴포넌트 ----------------
export function Sticker({ id, size = 40, cls = '' }) {
  if (!id) return null;
  const s = stickerById(id);
  return html`<img class="sticker ${cls}" src=${stickerSrc(id)} width=${size} height=${size} alt=${s?.label || ''} title=${s?.label || ''} draggable="false" />`;
}

export function StickerPicker({ value, onChange, only, multiple, size = 44 }) {
  const list = only === 'mood' ? MOODS : STICKERS;
  const vals = multiple ? value || [] : [value];
  const toggle = (id) => {
    if (!multiple) return onChange(value === id ? null : id);
    onChange(vals.includes(id) ? vals.filter((v) => v !== id) : [...vals, id]);
  };
  return html`<div class="sticker-picker">
    ${list.map((s) => html`<button type="button" class="sp-item ${vals.includes(s.id) ? 'on' : ''}" onClick=${() => toggle(s.id)}>
      <${Sticker} id=${s.id} size=${size} /><span>${s.label}</span></button>`)}
  </div>`;
}

export function Modal({ title, onClose, children, wide, footer }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return html`<div class="modal-back" onMouseDown=${(e) => e.target === e.currentTarget && onClose()}>
    <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-label=${title}>
      <div class="modal-head"><h3>${title}</h3><button class="icon-btn" onClick=${onClose} aria-label="닫기">✕</button></div>
      <div class="modal-body">${children}</div>
      ${footer ? html`<div class="modal-foot">${footer}</div>` : null}
    </div>
  </div>`;
}

// fields: [{key,label,type:'text'|'textarea'|'date'|'number'|'select'|'checkbox'|'sticker'|'mood', options, placeholder, required, full}]
export function FormModal({ title, fields, initial = {}, onSave, onClose, onDelete, wide }) {
  const [v, setV] = useState(() => {
    const o = {};
    for (const f of fields) o[f.key] = initial[f.key] ?? f.default ?? (f.type === 'checkbox' ? false : '');
    return o;
  });
  const [busy, setBusy] = useState(false);
  const set = (k, val) => setV((s) => ({ ...s, [k]: val }));
  const submit = async (e) => {
    e?.preventDefault();
    for (const f of fields) if (f.required && !String(v[f.key] ?? '').trim()) return toast(`${f.label}을(를) 입력해 주세요`, 'sad');
    const out = {};
    for (const f of fields) {
      let x = v[f.key];
      if (f.type === 'number') x = x === '' || x == null ? null : Number(x);
      else if ((f.type === 'date' || f.type === 'select') && x === '') x = null;
      out[f.key] = x;
    }
    setBusy(true);
    try { await onSave(out); onClose(); } catch (err) { fail(err); } finally { setBusy(false); }
  };
  const input = (f) => {
    const val = v[f.key] ?? '';
    switch (f.type) {
      case 'textarea': return html`<textarea rows=${f.rows || 4} value=${val} placeholder=${f.placeholder || ''} onInput=${(e) => set(f.key, e.target.value)} />`;
      case 'select': return html`<select value=${val} onChange=${(e) => set(f.key, e.target.value)}>
        ${f.allowEmpty !== false ? html`<option value="">선택 안 함</option>` : null}
        ${f.options.map((o) => (Array.isArray(o) ? html`<option value=${o[0]}>${o[1]}</option>` : html`<option value=${o}>${o}</option>`))}
      </select>`;
      case 'checkbox': return html`<label class="check"><input type="checkbox" checked=${!!val} onChange=${(e) => set(f.key, e.target.checked)} /> ${f.hint || '사용'}</label>`;
      case 'sticker': return html`<${StickerPicker} value=${val || null} onChange=${(x) => set(f.key, x)} size=${36} />`;
      case 'mood': return html`<${StickerPicker} only="mood" value=${val || null} onChange=${(x) => set(f.key, x)} size=${36} />`;
      default: return html`<input type=${f.type || 'text'} value=${val} placeholder=${f.placeholder || ''} step=${f.step}
        onInput=${(e) => set(f.key, e.target.value)} />`;
    }
  };
  return html`<${Modal} title=${title} onClose=${onClose} wide=${wide}
    footer=${html`${onDelete ? html`<button class="btn danger ghost" onClick=${async () => { if (confirm('정말 삭제할까요?')) { try { await onDelete(); onClose(); } catch (e) { fail(e); } } }}>삭제</button>` : null}
      <span class="grow"></span>
      <button class="btn ghost" onClick=${onClose}>취소</button>
      <button class="btn" disabled=${busy} onClick=${submit}>${busy ? '저장 중…' : '저장'}</button>`}>
    <form class="form" onSubmit=${submit}>
      ${fields.map((f) => html`<label class="field ${f.full || ['textarea', 'sticker', 'mood'].includes(f.type) ? 'full' : ''}">
        <span class="lbl">${f.label}${f.required ? ' *' : ''}</span>${input(f)}</label>`)}
      <button type="submit" hidden></button>
    </form>
  </${Modal}>`;
}

export function Progress({ value = 0, label, small }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return html`<div class="progress ${small ? 'small' : ''}" title=${v + '%'}>
    <div class="bar"><i style=${{ width: v + '%' }}></i></div>
    ${label !== false ? html`<b>${v}%</b>` : null}
  </div>`;
}

export function Empty({ text, sticker = 'calm', children }) {
  return html`<div class="empty"><${Sticker} id=${sticker} size=${72} /><p>${text}</p>${children}</div>`;
}

export function PageHead({ title, sub, sticker, children }) {
  return html`<header class="page-head">
    ${sticker ? html`<${Sticker} id=${sticker} size=${56} cls="bob" />` : null}
    <div><h1>${title}</h1>${sub ? html`<p>${sub}</p>` : null}</div>
    <div class="grow"></div>
    <div class="head-actions">${children}</div>
  </header>`;
}

export function Tabs({ tabs, value, onChange }) {
  return html`<div class="tabs">${tabs.map(([k, l]) => html`<button class=${value === k ? 'on' : ''} onClick=${() => onChange(k)}>${l}</button>`)}</div>`;
}

export function Img({ path, alt = '', cls = '', onClick }) {
  const [src, setSrc] = useState('');
  useEffect(() => { let ok = true; imageUrl(path).then((u) => ok && setSrc(u)); return () => { ok = false; }; }, [path]);
  return src ? html`<img class=${cls} src=${src} alt=${alt} loading="lazy" onClick=${onClick} />` : html`<div class="img-ph ${cls}" onClick=${onClick}></div>`;
}

export const go = (hash) => { location.hash = hash; };
