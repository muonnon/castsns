/* ==========================================================
   store.js - 데이터 보관과 자동 저장

   castfile은 localStorage를 쓰지만 여기는 IndexedDB를 써요.
   localStorage는 5MB 정도인데, 주소 앞부분(아이디.github.io)이 같은 사이트끼리
   그 공간을 나눠 써요. 둘 다 거기에 넣으면 castfile 저장까지 막힐 수 있거든요.
   IndexedDB는 훨씬 커서 사진을 많이 넣어도 괜찮아요.
   ========================================================== */

/* 전체 데이터의 모양
   state = {
     currentId: 지금 꾸미는 계정의 id
     accounts : [{ id, avatar, name, handle, bio, color, title, friends, posts, draft, reply }]
   }
   friends = 댓글 다는 캐릭터들 [{ id, name, avatar }]
   posts   = 글 [{ id, time, text, image, comments: [{ id, by, text }] }]
             by는 댓글 쓴 사람. 'me'면 계정 주인, 아니면 friends의 id
   draft   = 쓰다 만 글, reply = 쓰다 만 댓글 */
let state = { currentId: '', accounts: [] };

function emptyDraft() {
  const now = new Date();
  // padStart(2, '0'): 9 → '09'처럼 두 자리로 맞추기
  const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  return { time, text: '', image: '', editingId: '' };
}

function emptyReply() {
  return { postId: '', by: '', text: '', editingId: '' };
}

function makeAccount(raw = {}) {
  return { ...cleanAccount(raw), id: newId(), draft: emptyDraft(), reply: emptyReply() };
}

// 지금 꾸미는 계정
function current() {
  return state.accounts.find((a) => a.id === state.currentId) || state.accounts[0];
}

// 저장돼 있던 데이터도 믿지 않고 한 번 검사해서 써요
function cleanState(raw) {
  const accounts = cleanList(raw && raw.accounts, 300).map((a) => {
    const draft = a.draft && typeof a.draft === 'object' ? a.draft : {};
    const reply = a.reply && typeof a.reply === 'object' ? a.reply : {};
    return {
      ...cleanAccount(a),
      draft: {
        time: cleanTime(draft.time), text: cleanText(draft.text, 2000),
        image: cleanImage(draft.image), editingId: cleanText(draft.editingId, 40),
      },
      reply: {
        postId: cleanText(reply.postId, 40), by: cleanText(reply.by, 40),
        text: cleanText(reply.text, 500), editingId: cleanText(reply.editingId, 40),
      },
    };
  });
  return { currentId: cleanText(raw && raw.currentId, 40), accounts };
}

/* ---------- IndexedDB ----------
   브라우저 안의 작은 데이터베이스예요. 'data'라는 표에 'state'라는 이름으로 통째로 넣어요.
   결과가 나중에 오는 방식이라 Promise로 감싸서 await로 기다릴 수 있게 했어요. */
let database = null;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('castsns', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('data'); // 처음 열 때 표 만들기
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readDatabase(key) {
  return new Promise((resolve, reject) => {
    const request = database.transaction('data').objectStore('data').get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function writeDatabase(key, value) {
  return new Promise((resolve, reject) => {
    const work = database.transaction('data', 'readwrite');
    work.objectStore('data').put(value, key);
    work.oncomplete = () => resolve();
    work.onerror = () => reject(work.error);
    work.onabort = () => reject(work.error);
  });
}

// 페이지를 열 때 저장된 내용을 꺼내요
async function loadState() {
  let failed = false;
  try {
    database = await openDatabase();
    state = cleanState(await readDatabase('state'));
  } catch (error) {
    failed = true; // 시크릿 모드 등에서 저장 공간이 막힌 경우
  }
  if (state.accounts.length === 0) state.accounts.push(makeAccount()); // 최소 하나는 있게
  state.currentId = current().id;
  $('#save-status').textContent = failed ? '자동 저장 안 됨' : '자동 저장 켜짐';
}

/* ---------- 자동 저장 ----------
   글자를 칠 때마다 저장하면 너무 잦으니까, 입력이 0.4초 멈추면 한 번 저장해요. */
let saveTimer = 0;
let dirty = false; // 아직 저장 안 된 변경이 있는지

function scheduleSave() {
  dirty = true;
  $('#save-status').textContent = '저장 중…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 400);
}

async function saveNow() {
  clearTimeout(saveTimer);
  if (!dirty) return;
  dirty = false;
  try {
    await writeDatabase('state', state);
    if (!dirty) $('#save-status').textContent = '자동 저장됨';
  } catch (error) {
    dirty = true;
    $('#save-status').textContent = '자동 저장 안 됨';
    toast('브라우저에 저장하지 못했어요. 전체 백업을 받아두세요.');
  }
}

// 다른 앱으로 넘어가거나 창을 닫을 때, 기다리지 않고 바로 저장해요
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
window.addEventListener('pagehide', saveNow);
