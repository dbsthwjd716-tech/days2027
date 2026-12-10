import { html, useState, Sticker, PageHead, toast, fail, go } from '../ui.js';
import { STICKERS } from '../stickers.js';
import { isLocal, exportAll, importLocal, auth } from '../db.js';

export function Settings() {
  const [busy, setBusy] = useState(false);
  const backup = async () => {
    setBusy(true);
    try {
      const data = await exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `bora-diary-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); URL.revokeObjectURL(a.href);
      toast('백업 파일을 내려받았어요', 'save');
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const restore = async (file) => {
    if (!file) return;
    if (!confirm('지금 브라우저에 있는 체험 데이터를 백업 파일 내용으로 바꿀까요?')) return;
    try { importLocal(JSON.parse(await file.text())); toast('복원했어요', 'happy'); go('#/'); location.reload(); } catch (e) { fail(e); }
  };

  return html`
  <${PageHead} title="설정" sub="백업과 연결 상태를 관리해요" sticker="overtime" />
  <div class="grid g2">
    <div class="card stack">
      <div class="card-title"><${Sticker} id="study" size=${30} /><h3>연결 상태</h3></div>
      ${isLocal ? html`<p class="note"><b>로컬 체험 모드</b>예요. 데이터는 이 브라우저에만 저장되고, 사진은 작게 줄여 저장돼요(약 5MB 한도).<br />
        Supabase를 연결하려면 <code>js/config.js</code>에 프로젝트 URL과 anon 키를 넣어 주세요. 자세한 방법은 README.md에 있어요.</p>`
        : html`<p class="note"><b>Supabase에 연결됨</b> · ${auth.user()?.email}<br />데이터는 내 계정만 읽고 쓸 수 있도록(RLS) 보호되고, 사진은 비공개 저장소에 있어요.</p>`}
    </div>
    <div class="card stack">
      <div class="card-title"><${Sticker} id="save" size=${30} /><h3>백업</h3></div>
      <p class="muted">모든 기록을 JSON 파일 하나로 내려받아요. 한 달에 한 번 정도 백업해 두면 안심이에요.</p>
      <div class="row wrap"><button class="btn" disabled=${busy} onClick=${backup}>전체 백업 내려받기</button>
        ${isLocal ? html`<label class="btn ghost">백업 파일로 복원<input type="file" accept="application/json" hidden onChange=${(e) => restore(e.target.files[0])} /></label>` : null}</div>
    </div>
  </div>
  <div class="card mt">
    <div class="card-title"><${Sticker} id="happy" size=${30} /><h3>보라냥 스티커 모음</h3><span class="chip">${STICKERS.length}종</span></div>
    <div class="sticker-picker">${STICKERS.map((s) => html`<div class="sp-item"><${Sticker} id=${s.id} size=${56} /><span>${s.label}</span></div>`)}</div>
  </div>`;
}
