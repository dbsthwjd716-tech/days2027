import { html, useState, useAsync, Sticker, PageHead, Empty, FormModal, Modal, Img, toast, fail, go, today, fmtDate } from '../ui.js';
import { list, insert, update, remove, uploadImage, removeImage } from '../db.js';

export function Gallery() {
  const [album, setAlbum] = useState('all');
  const [albumEdit, setAlbumEdit] = useState(null);
  const [view, setView] = useState(null);
  const [busy, setBusy] = useState(0);
  const [over, setOver] = useState(false);
  const { data, reload } = useAsync(async () => {
    const [albums, photos] = await Promise.all([list('albums', { order: [['date', false], ['created_at', false]] }), list('photos', { order: [['date', false], ['created_at', false]] })]);
    return { albums, photos };
  }, []);
  if (!data) return null;
  const { albums, photos } = data;
  const shown = photos.filter((p) => album === 'all' || (album === 'fav' ? p.favorite : p.album_id === album));
  const cur = albums.find((a) => a.id === album);

  const upload = async (files) => {
    const arr = [...files].filter((f) => f.type.startsWith('image/'));
    if (!arr.length) return;
    setBusy(arr.length);
    let ok = 0;
    for (const f of arr) {
      try {
        const path = await uploadImage(f);
        const d = f.lastModified ? new Date(f.lastModified) : new Date();
        const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        await insert('photos', { path, date, album_id: cur ? cur.id : null, favorite: album === 'fav', caption: '' });
        ok++;
      } catch (e) { fail(e); }
      setBusy((n) => n - 1);
    }
    if (ok) toast(`사진 ${ok}장을 올렸어요`, 'date');
    reload();
  };

  return html`
  <${PageHead} title="갤러리" sub="기념일, 여행, 꼭 기억하고 싶은 순간들" sticker="date">
    <button class="btn ghost" onClick=${() => setAlbumEdit({})}>+ 앨범</button>
    <label class="btn">${busy ? `올리는 중… ${busy}` : '+ 사진 올리기'}<input type="file" accept="image/*" multiple hidden onChange=${(e) => { upload(e.target.files); e.target.value = ''; }} /></label>
  </${PageHead}>

  <div class="row wrap" style="margin-bottom:16px">
    <button class="chip ${album === 'all' ? 'on' : ''}" onClick=${() => setAlbum('all')}>전체 ${photos.length}</button>
    <button class="chip ${album === 'fav' ? 'on' : ''}" onClick=${() => setAlbum('fav')}>⭐ 꼭 기억할 사진</button>
    ${albums.map((a) => html`<button class="chip ${album === a.id ? 'on' : ''}" onClick=${() => setAlbum(a.id)}>
      <${Sticker} id=${a.sticker || 'date'} size=${18} /> ${a.title} ${photos.filter((p) => p.album_id === a.id).length}</button>`)}
  </div>

  ${cur ? html`<div class="card" style="margin-bottom:16px"><div class="row"><${Sticker} id=${cur.sticker || 'date'} size=${44} />
    <div class="grow"><h3>${cur.title}</h3><p class="muted">${[cur.date && fmtDate(cur.date), cur.description].filter(Boolean).join(' · ')}</p></div>
    <button class="btn ghost small" onClick=${() => setAlbumEdit(cur)}>앨범 수정</button></div></div>` : null}

  <div class="drop ${over ? 'over' : ''}" style="margin-bottom:16px"
    onDragOver=${(e) => { e.preventDefault(); setOver(true); }} onDragLeave=${() => setOver(false)}
    onDrop=${(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}>
    사진을 여기로 끌어다 놓아도 돼요 ${cur ? `→ "${cur.title}" 앨범에 담겨요` : ''}
  </div>

  ${shown.length ? html`<div class="photo-grid">${shown.map((p) => html`<div class="photo" onClick=${() => setView(p)}>
    <${Img} path=${p.path} alt=${p.caption} />
    ${p.favorite ? html`<span class="fav">⭐</span>` : null}
    ${p.caption || p.date ? html`<div class="cap">${p.caption || ''} <span class="muted">${p.date ? fmtDate(p.date, false) : ''}</span></div>` : null}
  </div>`)}</div>` : html`<div class="card"><${Empty} text="소중한 사진을 올려 보세요" sticker="date" /></div>`}

  ${view ? html`<${PhotoModal} photo=${view} albums=${albums} onClose=${() => setView(null)} onChange=${reload} />` : null}
  ${albumEdit ? html`<${FormModal} title=${albumEdit.id ? '앨범 수정' : '새 앨범'} initial=${albumEdit} onClose=${() => setAlbumEdit(null)}
    fields=${[{ key: 'title', label: '앨범 이름', required: true, full: true, placeholder: '예: 2027 합격의 순간' }, { key: 'date', label: '날짜', type: 'date' },
      { key: 'description', label: '설명' }, { key: 'sticker', label: '스티커', type: 'sticker', default: 'date' }]}
    onDelete=${albumEdit.id ? async () => { await remove('albums', albumEdit.id); setAlbum('all'); reload(); } : null}
    onSave=${async (v) => { if (albumEdit.id) await update('albums', albumEdit.id, v); else { const a = await insert('albums', v); setAlbum(a.id); } reload(); }} />` : null}`;
}

function PhotoModal({ photo, albums, onClose, onChange }) {
  const [v, setV] = useState({ caption: photo.caption || '', date: photo.date || '', album_id: photo.album_id || '', favorite: !!photo.favorite });
  const save = async () => {
    try { await update('photos', photo.id, { ...v, album_id: v.album_id || null, date: v.date || null }); toast('저장했어요', 'date'); onChange(); onClose(); } catch (e) { fail(e); }
  };
  const del = async () => {
    if (!confirm('이 사진을 삭제할까요? 되돌릴 수 없어요.')) return;
    try { await removeImage(photo.path); await remove('photos', photo.id); onChange(); onClose(); } catch (e) { fail(e); }
  };
  return html`<${Modal} title="사진" wide onClose=${onClose}
    footer=${html`<button class="btn danger ghost" onClick=${del}>삭제</button>
      ${v.date ? html`<button class="btn ghost" onClick=${() => go('#/diary/day/' + v.date)}>그날 일기 보기</button>` : null}
      <span class="grow"></span><button class="btn" onClick=${save}>저장</button>`}>
    <div class="lightbox"><${Img} path=${photo.path} alt=${photo.caption} /></div>
    <div class="form mt">
      <label class="field full"><span class="lbl">한 줄 기록</span><input value=${v.caption} onInput=${(e) => setV({ ...v, caption: e.target.value })} /></label>
      <label class="field"><span class="lbl">날짜</span><input type="date" value=${v.date} onInput=${(e) => setV({ ...v, date: e.target.value })} /></label>
      <label class="field"><span class="lbl">앨범</span><select value=${v.album_id} onChange=${(e) => setV({ ...v, album_id: e.target.value })}>
        <option value="">앨범 없음</option>${albums.map((a) => html`<option value=${a.id}>${a.title}</option>`)}</select></label>
      <label class="check field full"><input type="checkbox" checked=${v.favorite} onChange=${(e) => setV({ ...v, favorite: e.target.checked })} /> ⭐ 꼭 기억할 사진</label>
    </div>
  </${Modal}>`;
}
