// 데이터 계층: Supabase 또는 로컬(localStorage) 두 가지 백엔드를 같은 API로 다룹니다.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const isLocal = !SUPABASE_URL || !SUPABASE_ANON_KEY;
let sb = null;
let currentUser = null;

export async function initDB() {
  if (isLocal) return;
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
}

// ---------------- 인증 ----------------
const LOCAL_SESSION = 'md_local_session';
export const auth = {
  async session() {
    if (isLocal) {
      const s = JSON.parse(localStorage.getItem(LOCAL_SESSION) || 'null');
      currentUser = s?.user || null;
      return s;
    }
    const { data } = await sb.auth.getSession();
    currentUser = data.session?.user || null;
    return data.session;
  },
  onChange(cb) {
    if (isLocal) return;
    sb.auth.onAuthStateChange((_e, s) => { currentUser = s?.user || null; cb(s); });
  },
  async signIn(email, password) {
    if (isLocal) {
      const s = { user: { id: 'local', email: email || '체험 모드' } };
      localStorage.setItem(LOCAL_SESSION, JSON.stringify(s));
      currentUser = s.user;
      return s;
    }
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    currentUser = data.user;
    return data.session;
  },
  async signUp(email, password) {
    const { data, error } = await sb.auth.signUp({
      email, password, options: { emailRedirectTo: location.origin + location.pathname },
    });
    if (error) throw error;
    return data;
  },
  async resetPassword(email) {
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    if (error) throw error;
  },
  async signOut() {
    if (isLocal) { localStorage.removeItem(LOCAL_SESSION); currentUser = null; return; }
    await sb.auth.signOut();
    currentUser = null;
  },
  user: () => currentUser,
};

// ---------------- 테이블 CRUD ----------------
const KEY = (t) => 'md_t_' + t;
const loadL = (t) => JSON.parse(localStorage.getItem(KEY(t)) || '[]');
const saveL = (t, rows) => {
  try { localStorage.setItem(KEY(t), JSON.stringify(rows)); }
  catch (e) { throw new Error('브라우저 저장 공간이 가득 찼어요. (체험 모드는 약 5MB까지 저장됩니다)'); }
};
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + Math.random().toString(16).slice(2));

function matches(row, q) {
  for (const [k, v] of Object.entries(q.eq || {})) if ((row[k] ?? null) !== v) return false;
  for (const [k, v] of Object.entries(q.gte || {})) if (row[k] == null || row[k] < v) return false;
  for (const [k, v] of Object.entries(q.lte || {})) if (row[k] == null || row[k] > v) return false;
  return true;
}
function orderList(q) {
  if (!q.order) return [];
  return Array.isArray(q.order) ? q.order : [[q.order, q.asc !== false]];
}

export async function list(table, q = {}) {
  if (isLocal) {
    const rows = loadL(table).filter((r) => matches(r, q));
    const ord = orderList(q);
    rows.sort((a, b) => {
      for (const [col, asc] of ord) {
        const x = a[col] ?? '', y = b[col] ?? '';
        if (x < y) return asc ? -1 : 1;
        if (x > y) return asc ? 1 : -1;
      }
      return 0;
    });
    return rows;
  }
  let x = sb.from(table).select('*');
  for (const [k, v] of Object.entries(q.eq || {})) x = v === null ? x.is(k, null) : x.eq(k, v);
  for (const [k, v] of Object.entries(q.gte || {})) x = x.gte(k, v);
  for (const [k, v] of Object.entries(q.lte || {})) x = x.lte(k, v);
  for (const [col, asc] of orderList(q)) x = x.order(col, { ascending: asc, nullsFirst: false });
  const { data, error } = await x;
  if (error) throw error;
  return data;
}

export async function insert(table, obj) {
  if (isLocal) {
    const row = { id: uuid(), created_at: new Date().toISOString(), ...obj };
    const rows = loadL(table); rows.push(row); saveL(table, rows);
    return row;
  }
  const { data, error } = await sb.from(table).insert(obj).select().single();
  if (error) throw error;
  return data;
}

export async function update(table, id, patch) {
  if (isLocal) {
    const rows = loadL(table);
    const i = rows.findIndex((r) => r.id === id);
    if (i < 0) throw new Error('not found');
    rows[i] = { ...rows[i], ...patch }; saveL(table, rows);
    return rows[i];
  }
  const { data, error } = await sb.from(table).update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

// 한 사람당 한 행만 있는 데이터(일기, 월/연 노트 등): 조건으로 찾고 없으면 만들기
export async function upsertBy(table, where, patch) {
  const found = (await list(table, { eq: where }))[0];
  return found ? update(table, found.id, patch) : insert(table, { ...where, ...patch });
}

// 로컬 모드에서 부모를 지우면 자식도 지우기 (Supabase에서는 FK cascade가 처리)
const CASCADE = {
  plans: [['milestones', 'plan_id']],
  trips: [['trip_items', 'trip_id'], ['trip_checklist', 'trip_id']],
  cover_letters: [['cover_letter_answers', 'letter_id']],
  boards: [['board_posts', 'board_id']],
};
export async function remove(table, id) {
  if (isLocal) {
    saveL(table, loadL(table).filter((r) => r.id !== id));
    for (const [child, fk] of CASCADE[table] || []) saveL(child, loadL(child).filter((r) => r[fk] !== id));
    return;
  }
  const { error } = await sb.from(table).delete().eq('id', id);
  if (error) throw error;
}

export const TABLES = ['profile', 'diary_entries', 'month_notes', 'year_notes', 'plans', 'milestones', 'todos', 'ddays',
  'trips', 'trip_items', 'trip_checklist', 'transactions', 'budgets', 'albums', 'photos', 'career_items',
  'cover_letters', 'cover_letter_answers', 'boards', 'board_posts'];

export async function exportAll() {
  const out = { exported_at: new Date().toISOString(), mode: isLocal ? 'local' : 'supabase' };
  for (const t of TABLES) out[t] = await list(t);
  return out;
}

export function importLocal(json) {
  for (const t of TABLES) if (Array.isArray(json[t])) saveL(t, json[t]);
}

// ---------------- 이미지 ----------------
function resize(file, max, quality) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('이미지 변환 실패'))), 'image/jpeg', quality);
    };
    img.onerror = () => reject(new Error('이미지를 읽을 수 없어요'));
    img.src = url;
  });
}
const blobToDataURL = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });

export async function uploadImage(file) {
  if (isLocal) return blobToDataURL(await resize(file, 900, 0.72));
  const blob = await resize(file, 1800, 0.86);
  const path = `${currentUser.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}

const urlCache = new Map();
export async function imageUrl(path) {
  if (!path) return '';
  if (path.startsWith('data:') || path.startsWith('http')) return path;
  const hit = urlCache.get(path);
  if (hit && hit.exp > Date.now()) return hit.url;
  const { data, error } = await sb.storage.from('photos').createSignedUrl(path, 3600);
  if (error) return '';
  urlCache.set(path, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}

export async function removeImage(path) {
  if (!path || isLocal || path.startsWith('data:')) return;
  await sb.storage.from('photos').remove([path]);
}
