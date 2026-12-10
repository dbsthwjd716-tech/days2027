// [개발용 도구] 보라냥 스티커 SVG 생성기 — 앱 실행에는 필요 없습니다.
// tools/make-stickers.html 에서 불러와 img/stickers/*.svg 파일을 다시 만들 때 사용합니다.
// 표정(eyes)·입(mouth)·소품(extra)·몸 색(body)을 조합해 새 스티커를 만들 수 있어요.
const INK = '#3D2A6B';
const PINK = '#FFB3CF';

export const STICKERS = [
  // 기분
  { id: 'happy',    label: '행복',  group: 'mood', body: '#C4A8FF', eyes: 'happy', mouth: 'open', extra: 'sparkle' },
  { id: 'proud',    label: '뿌듯',  group: 'mood', body: '#B08CFF', eyes: 'closed-up', mouth: 'w', extra: 'medal' },
  { id: 'excited',  label: '설렘',  group: 'mood', body: '#D2B9FF', eyes: 'heart', mouth: 'open', extra: 'hearts' },
  { id: 'calm',     label: '평온',  group: 'mood', body: '#CDBDF5', eyes: 'closed-up', mouth: 'w', extra: 'flower' },
  { id: 'tired',    label: '피곤',  group: 'mood', body: '#B9A9DD', eyes: 'closed', mouth: 'flat', extra: 'sweat' },
  { id: 'sad',      label: '슬픔',  group: 'mood', body: '#A99BE0', eyes: 'sad', mouth: 'frown', extra: 'tear' },
  { id: 'angry',    label: '화남',  group: 'mood', body: '#9B7BEA', eyes: 'angry', mouth: 'frown', extra: 'anger' },
  { id: 'sick',     label: '아픔',  group: 'mood', body: '#BFB2E6', eyes: 'closed', mouth: 'o', extra: 'bandage' },
  // 활동
  { id: 'study',    label: '공부',  group: 'act', body: '#B49AFF', eyes: 'round', mouth: 'w', extra: 'book' },
  { id: 'pass',     label: '합격',  group: 'act', body: '#9F7AEA', eyes: 'star', mouth: 'open', extra: 'cap' },
  { id: 'workout',  label: '운동',  group: 'act', body: '#A886F5', eyes: 'angry-soft', mouth: 'open', extra: 'band' },
  { id: 'travel',   label: '여행',  group: 'act', body: '#C2A6FF', eyes: 'shades', mouth: 'w', extra: 'plane' },
  { id: 'save',     label: '저축',  group: 'act', body: '#B79CFF', eyes: 'wink', mouth: 'w', extra: 'coin' },
  { id: 'date',     label: '데이트', group: 'act', body: '#D7C2FF', eyes: 'happy', mouth: 'w', extra: 'bigheart' },
  { id: 'overtime', label: '야근',  group: 'act', body: '#8E6FD8', eyes: 'dot', mouth: 'flat', extra: 'coffee' },
  { id: 'rest',     label: '휴식',  group: 'act', body: '#C9B6FF', eyes: 'closed', mouth: 'w', extra: 'zz' },
];

export const MOODS = STICKERS.filter((s) => s.group === 'mood');
export const stickerById = (id) => STICKERS.find((s) => s.id === id);

const heart = (cx, cy, s, fill) =>
  `<path d="M${cx} ${cy + s}C${cx - 2.2 * s} ${cy - 0.3 * s} ${cx - 1.1 * s} ${cy - 1.8 * s} ${cx} ${cy - 0.6 * s}C${cx + 1.1 * s} ${cy - 1.8 * s} ${cx + 2.2 * s} ${cy - 0.3 * s} ${cx} ${cy + s}Z" fill="${fill}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;

const star = (cx, cy, r, fill) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${fill}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
};

function eyes(type) {
  const L = 37, R = 63, Y = 54;
  const round = (x) => `<circle cx="${x}" cy="${Y}" r="4.6" fill="${INK}"/><circle cx="${x + 1.6}" cy="${Y - 1.7}" r="1.6" fill="#fff"/>`;
  const arcUp = (x) => `<path d="M${x - 5} ${Y + 1}Q${x} ${Y - 6} ${x + 5} ${Y + 1}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
  const arcDown = (x) => `<path d="M${x - 5} ${Y - 1}Q${x} ${Y + 4} ${x + 5} ${Y - 1}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
  switch (type) {
    case 'happy': case 'closed-up': return arcUp(L) + arcUp(R);
    case 'closed': return arcDown(L) + arcDown(R);
    case 'heart': return heart(L, Y, 4.2, '#FF6F9F') + heart(R, Y, 4.2, '#FF6F9F');
    case 'star': return star(L, Y, 6, '#FFD84D') + star(R, Y, 6, '#FFD84D');
    case 'wink': return round(L) + arcUp(R);
    case 'dot': return `<circle cx="${L}" cy="${Y}" r="2.2" fill="${INK}"/><circle cx="${R}" cy="${Y}" r="2.2" fill="${INK}"/><path d="M${L - 5} ${Y + 5}h9M${R - 4} ${Y + 5}h9" stroke="#8C7BB8" stroke-width="1.5"/>`;
    case 'sad': return round(L) + round(R) + `<path d="M31 46L41 43M59 43L69 46" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
    case 'angry': return round(L) + round(R) + `<path d="M31 43L42 48M58 48L69 43" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'angry-soft': return arcUp(L) + arcUp(R) + `<path d="M31 44L41 47M59 47L69 44" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
    case 'shades': return `<rect x="28" y="48" width="18" height="11" rx="5" fill="${INK}"/><rect x="54" y="48" width="18" height="11" rx="5" fill="${INK}"/><path d="M46 52h8" stroke="${INK}" stroke-width="2.4"/><path d="M31 51l4 -1" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`;
    default: return round(L) + round(R);
  }
}

function mouth(type) {
  const s = `fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"`;
  switch (type) {
    case 'open': return `<path d="M44 62.5Q50 74 56 62.5Z" fill="#FF8FB1" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
    case 'frown': return `<path d="M45 68Q50 62.5 55 68" ${s}/>`;
    case 'flat': return `<path d="M46 65.5h8" ${s}/>`;
    case 'o': return `<ellipse cx="50" cy="65.5" rx="2.6" ry="3.2" fill="#FF8FB1" stroke="${INK}" stroke-width="2"/>`;
    default: return `<path d="M43.5 62.5Q46.7 67 50 62.5Q53.3 67 56.5 62.5" ${s}/>`;
  }
}

function extra(type) {
  switch (type) {
    case 'sparkle': return star(86, 18, 7, '#FFE27A') + star(12, 26, 4.5, '#FFE27A');
    case 'medal': return `<path d="M44 84l-4 12M56 84l4 12" stroke="#7C5CFF" stroke-width="3"/><circle cx="50" cy="88" r="7" fill="#FFD84D" stroke="${INK}" stroke-width="1.8"/>` + star(50, 88, 3.6, '#FFF3B0') + star(86, 16, 6, '#FFE27A');
    case 'hearts': return heart(86, 20, 4.5, '#FF8FB1') + heart(12, 24, 3.4, '#FFB3CF');
    case 'flower': return `<g transform="translate(78 16)">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="3.6" ry="5.4" transform="rotate(${a}) translate(0 -5)" fill="#FFD6E8" stroke="${INK}" stroke-width="1.2"/>`).join('')}<circle r="3" fill="#FFE27A" stroke="${INK}" stroke-width="1.2"/></g>`;
    case 'sweat': return `<path d="M83 34q-5 8 0 11q5 -3 0 -11Z" fill="#9EDCFF" stroke="${INK}" stroke-width="1.6"/>`;
    case 'tear': return `<path d="M33 60q-4 7 0 10q4 -3 0 -10Z" fill="#9EDCFF" stroke="${INK}" stroke-width="1.5"/>`;
    case 'anger': return `<g stroke="#FF4F6D" stroke-width="3" stroke-linecap="round" fill="none"><path d="M78 16q4 4 0 8M88 16q-4 4 0 8M79 15q4 -4 8 0M79 25q4 4 8 0"/></g>`;
    case 'bandage': return `<g transform="rotate(-25 66 34)"><rect x="56" y="30" width="22" height="9" rx="4" fill="#FFE1C2" stroke="${INK}" stroke-width="1.6"/><circle cx="64" cy="34.5" r=".9" fill="${INK}"/><circle cx="70" cy="34.5" r=".9" fill="${INK}"/></g>`;
    case 'book': return `<path d="M30 80q10 -5 20 0q10 -5 20 0v14q-10 -5 -20 0q-10 -5 -20 0Z" fill="#FFF" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M50 80v14" stroke="${INK}" stroke-width="1.6"/><path d="M35 85h10M55 85h10" stroke="#B9A9DD" stroke-width="1.4"/>`;
    case 'cap': return `<path d="M26 22L50 12L74 22L50 32Z" fill="${INK}"/><path d="M38 27v8q12 6 24 0v-8" fill="${INK}"/><path d="M72 22v12" stroke="#FFD84D" stroke-width="2"/><circle cx="72" cy="35" r="2.6" fill="#FFD84D"/>`;
    case 'band': return `<path d="M17 44Q50 30 83 44" fill="none" stroke="#FF6F9F" stroke-width="6" stroke-linecap="round"/><path d="M83 44l8 -2M83 44l7 5" stroke="#FF6F9F" stroke-width="3.5" stroke-linecap="round"/>`;
    case 'plane': return `<g transform="translate(84 18) rotate(-20)"><path d="M-10 0h18q4 0 4 2t-4 2h-18z" fill="#fff" stroke="${INK}" stroke-width="1.4"/><path d="M-1 1l-6 -8h4l8 8M-1 3l-6 8h4l8 -8" fill="#9EDCFF" stroke="${INK}" stroke-width="1.2"/></g>`;
    case 'coin': return `<circle cx="80" cy="82" r="11" fill="#FFD84D" stroke="${INK}" stroke-width="2"/><text x="80" y="86.5" text-anchor="middle" font-size="12" font-weight="800" fill="${INK}" font-family="sans-serif">₩</text>`;
    case 'bigheart': return heart(82, 80, 8, '#FF6F9F') + heart(14, 22, 3.5, '#FFB3CF');
    case 'coffee': return `<rect x="70" y="74" width="17" height="18" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M87 78q6 0 6 5t-6 5" fill="none" stroke="${INK}" stroke-width="2"/><path d="M74 70q2 -3 0 -6M80 70q2 -3 0 -6" stroke="#B9A9DD" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    case 'zz': return `<text x="74" y="26" font-size="16" font-weight="800" fill="#7C5CFF" font-family="sans-serif">Z</text><text x="86" y="14" font-size="11" font-weight="800" fill="#B08CFF" font-family="sans-serif">z</text>`;
    default: return '';
  }
}

export function catSVG(id, size = 48) {
  const s = stickerById(id) || STICKERS[0];
  const b = s.body;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${s.label}">
<path d="M17 44L21 9L45 29Z" fill="${b}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M83 44L79 9L55 29Z" fill="${b}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M24 35L25 18L38 30Z" fill="${PINK}"/><path d="M76 35L75 18L62 30Z" fill="${PINK}"/>
<ellipse cx="50" cy="57" rx="37" ry="31" fill="${b}" stroke="${INK}" stroke-width="2.6"/>
<ellipse cx="50" cy="66" rx="16" ry="10" fill="#fff" opacity=".35"/>
<ellipse cx="28" cy="64" rx="5.5" ry="3.4" fill="${PINK}" opacity=".85"/><ellipse cx="72" cy="64" rx="5.5" ry="3.4" fill="${PINK}" opacity=".85"/>
<path d="M12 58l11 2M12 65l11 -1M88 58l-11 2M88 65l-11 -1" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>
<path d="M48 59.5h4l-2 2.2Z" fill="${INK}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
${eyes(s.eyes)}${mouth(s.mouth)}${extra(s.extra)}
</svg>`;
}

export const catDataURL = (id) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(catSVG(id, 96));
