// 보라냥 스티커 목록 (이미지는 img/stickers/<id>.svg)
// 새 스티커를 추가하려면: img/stickers 에 SVG를 넣고 아래 목록에 한 줄 추가하세요.
// 기존 스타일로 새로 그리려면 tools/make-stickers.html 을 이용하세요.
export const STICKERS = [
  // 기분 (일기 기분 표시에 사용)
  { id: 'happy',    label: '행복',   group: 'mood' },
  { id: 'proud',    label: '뿌듯',   group: 'mood' },
  { id: 'excited',  label: '설렘',   group: 'mood' },
  { id: 'calm',     label: '평온',   group: 'mood' },
  { id: 'tired',    label: '피곤',   group: 'mood' },
  { id: 'sad',      label: '슬픔',   group: 'mood' },
  { id: 'angry',    label: '화남',   group: 'mood' },
  { id: 'sick',     label: '아픔',   group: 'mood' },
  // 활동
  { id: 'study',    label: '공부',   group: 'act' },
  { id: 'pass',     label: '합격',   group: 'act' },
  { id: 'workout',  label: '운동',   group: 'act' },
  { id: 'travel',   label: '여행',   group: 'act' },
  { id: 'save',     label: '저축',   group: 'act' },
  { id: 'date',     label: '데이트', group: 'act' },
  { id: 'overtime', label: '야근',   group: 'act' },
  { id: 'rest',     label: '휴식',   group: 'act' },
];

export const MOODS = STICKERS.filter((s) => s.group === 'mood');
export const stickerById = (id) => STICKERS.find((s) => s.id === id);
export const stickerSrc = (id) => `img/stickers/${stickerById(id) ? id : 'happy'}.svg`;

// 배경 이미지 경로 모음
export const BG = {
  pattern: 'img/bg/paw-pattern.svg',
  login: 'img/bg/login-bg.svg',
  hero: 'img/bg/hero-deco.svg',
  paper: 'img/bg/paper-lines.svg',
};
