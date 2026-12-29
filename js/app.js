/* ==========================================================
   app.js - 전체를 묶고 시작하는 파일
   ========================================================== */

/* ---------- 여러 곳에서 같이 쓰는 도구 ---------- */

// 화면 아래에 잠깐 뜨는 알림
let toastTimer = 0;
function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  // popover는 묻는 창이 떠 있어도 그 위에 보여요. 닫았다 다시 열어야 맨 위로 올라와요.
  if (box.matches(':popover-open')) box.hidePopover();
  box.showPopover();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.hidePopover(), 4000);
}

// 묻는 창을 띄우고 답을 기다려요. 확인이면 true, 취소면 false. await ask('삭제할까요?')로 써요.
function ask(message) {
  const dialog = $('#ask');
  $('#ask-title').textContent = message;
  return new Promise((resolve) => {
    let ok = false;
    $('#ask-yes').onclick = () => { ok = true; dialog.close(); };
    $('#ask-no').onclick = () => dialog.close();
    dialog.onclose = () => resolve(ok); // Esc 키로 닫아도 취소로 처리돼요
    dialog.showModal();
  });
}

// 파일 고르는 칸에 할 일 연결. 고른 순간의 계정을 같이 넘겨서, 처리 중에 계정을 바꿔도 안 섞여요.
function onFile(selector, action) {
  const input = $(selector);
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    try { await action(file, current()); } catch (error) { toast(error.message); }
    input.value = ''; // 비워둬야 같은 파일을 또 고를 수 있어요
  });
}

// 저장 버튼에 할 일 연결. 만드는 동안은 버튼을 잠가서 두 번 눌리지 않게 해요.
function onSave(selector, action) {
  const button = $(selector);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try { await action(); } catch (error) { toast('저장하지 못했어요. ' + error.message); }
    button.disabled = false;
  });
}

/* ---------- 화면 그리기 ---------- */

function renderPreview() {
  $('#preview').replaceChildren(snsCard(current(), { startComment, editPost, removePost, editComment, removeComment }));
}

function renderAll() {
  renderProfile();
  renderPostForm();
  renderCommentForm();
  renderPreview();
}

// 데이터를 바꾼 다음에 부르는 함수. 화면을 새로 그리고 저장까지 해요.
function changed() {
  renderAll();
  scheduleSave();
}

/* ---------- 시작! ---------- */

setupProfile();
setupPosts();
setupComments();

onSave('#save-png', async () => {
  const account = current();
  download(await snsPng(account), 'castsns_' + safeFileName(nameOf(account)) + '.png');
});
onSave('#save-html', () => saveHomepage(current()));
onSave('#save-json', () => saveAccountFile(current()));
onSave('#save-backup', saveBackup);
onFile('#import-input', (file) => importFile(file));

// 파일을 엉뚱한 곳에 떨어뜨려도 브라우저가 그 파일을 열어버리지 않게 막아요
['dragover', 'drop'].forEach((type) => window.addEventListener(type, (event) => {
  if (!event.target.matches || !event.target.matches('input[type="file"]')) event.preventDefault();
}));

// 저장된 내용을 꺼내는 데 잠깐 걸려서, 다 꺼낸 다음에 화면을 그려요
loadState().then(renderAll);
