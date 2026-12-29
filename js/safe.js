/* ==========================================================
   safe.js - 안전하게 화면을 만들고, 들어온 데이터를 검사하는 도구
   ========================================================== */

// document.querySelector를 매번 쓰기 길어서 줄인 함수. $('#note') → id가 note인 태그
const $ = (selector) => document.querySelector(selector);

/**
 * HTML 태그를 하나 만들어요.
 * 예) el('p', { class: 'hello' }, '안녕') → <p class="hello">안녕</p>
 *
 * [보안] 글자는 무조건 "글자"로만 들어가요. (innerHTML을 쓰지 않아요)
 * 그래서 누가 이름 칸에 <script>를 써도 실행되지 않고 그대로 글자로 보여요.
 */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue; // 값이 없으면 건너뛰기
    if (key === 'onclick') node.addEventListener('click', value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  // append는 글자를 받으면 태그가 아니라 글자로 넣어줘요. null은 걸러내요.
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}

// 겹치지 않는 id 만들기
function newId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

/* ---------- 데이터 검사 ----------
   불러온 파일은 남이 만들었거나 망가졌을 수 있어요.
   그래서 "맞는 모양인 것만" 골라서 새 객체로 옮겨 담아요. 모르는 값은 버려져요. */

// 글자인지 확인하고, 너무 길면 잘라요
function cleanText(value, max, fallback = '') {
  return typeof value === 'string' ? value.slice(0, max) : fallback;
}

// 그림은 data:image/... 형식(파일 내용이 통째로 든 글자)만 허용해요. 외부 주소는 안 받아요.
const IMAGE_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
function cleanImage(value) {
  if (typeof value !== 'string' || value.length > 4000000) return '';
  return IMAGE_PATTERN.test(value) ? value : '';
}

// 배열인지 확인하고, 너무 많으면 앞에서부터 max개만 써요
function cleanList(value, max) {
  return Array.isArray(value) ? value.slice(0, max).filter((item) => item && typeof item === 'object') : [];
}

function cleanTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : '12:00';
}

// 색은 #4a5057처럼 # 뒤에 숫자와 a~f 6글자인 것만 받아요. 아니면 기본색.
const DEFAULT_COLOR = '#4a5057';
function cleanColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : DEFAULT_COLOR;
}

/** 계정 하나를 검사해요. castfile에서 저장한 SNS도 모양이 같아서 그대로 읽을 수 있어요. */
function cleanAccount(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const friends = cleanList(data.friends, 100).map((f) => ({
    id: cleanText(f.id, 40) || newId(),
    name: cleanText(f.name, 40),
    avatar: cleanImage(f.avatar),
  }));
  const known = new Set(['me', ...friends.map((f) => f.id)]); // 댓글을 달 수 있는 사람들
  const posts = cleanList(data.posts, 500).map((post) => ({
    id: cleanText(post.id, 40) || newId(),
    time: cleanTime(post.time),
    text: cleanText(post.text, 2000),
    image: cleanImage(post.image),
    // 목록에 없는 사람이 쓴 댓글은 버려요
    comments: cleanList(post.comments, 200).filter((c) => known.has(c.by)).map((c) => ({
      id: cleanText(c.id, 40) || newId(),
      by: c.by,
      text: cleanText(c.text, 500),
    })),
  }));
  return {
    id: cleanText(data.id, 40) || newId(),
    avatar: cleanImage(data.avatar),
    name: cleanText(data.name, 40),
    handle: cleanText(data.handle, 40),
    bio: cleanText(data.bio, 200),
    color: cleanColor(data.color),
    title: cleanText(data.title, 30, '오늘의 기록'),
    posts,
    friends,
  };
}

// 파일 이름에 못 쓰는 글자를 _로 바꿔요
function safeFileName(name) {
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '').trim().slice(0, 40) || 'account';
}
