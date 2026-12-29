/* ==========================================================
   profile.js - 계정 고르기와 프로필
   흐름: 입력칸에 글을 씀 → state(데이터)를 바꿈 → 미리보기를 다시 그림 → 자동 저장
   ========================================================== */

// 사진 미리보기 칸. 사진이 없으면 칸을 숨겨요. (posts.js에서도 써요)
function showPhoto(selector, src) {
  $(selector).hidden = !src;
  $(selector).replaceChildren(...(src ? [el('img', { src, alt: '첨부한 사진 미리보기' })] : []));
}

// 입력칸 id와 데이터 이름이 같아서 배열 하나로 처리해요
const PROFILE_FIELDS = ['name', 'handle', 'bio', 'title'];

function renderAccountSelect() {
  $('#account-select').replaceChildren(...state.accounts.map((a) => el('option', { value: a.id }, nameOf(a))));
  $('#account-select').value = current().id;
}

function renderProfile() {
  const account = current();
  PROFILE_FIELDS.forEach((key) => { $('#' + key).value = account[key]; });
  $('#avatar-text').textContent = account.avatar ? '사진 바꾸기' : '내 기기에서 사진 선택';
  $('#avatar-remove').hidden = !account.avatar;
  showPhoto('#avatar-view', account.avatar);
  $('#color').value = account.color;
  $('#color-reset').hidden = account.color === DEFAULT_COLOR;
  renderAccountSelect();
}

function setupProfile() {
  $('#account-select').addEventListener('change', (event) => {
    state.currentId = event.target.value;
    renderAll();
    scheduleSave();
  });
  $('#account-new').addEventListener('click', () => {
    const account = makeAccount();
    state.accounts.push(account);
    state.currentId = account.id;
    renderAll();
    scheduleSave();
    $('#name').focus();
  });
  $('#account-remove').addEventListener('click', async () => {
    const account = current();
    if (!(await ask(`${nameOf(account)}의 프로필, 글, 댓글을 모두 삭제할까요?\n되돌릴 수 없어요.`))) return;
    state.accounts = state.accounts.filter((a) => a.id !== account.id);
    if (state.accounts.length === 0) state.accounts.push(makeAccount());
    state.currentId = current().id;
    renderAll();
    scheduleSave();
  });

  PROFILE_FIELDS.forEach((key) => {
    $('#' + key).addEventListener('input', (event) => {
      current()[key] = event.target.value;
      if (key === 'name') { renderAccountSelect(); renderWriters(); } // 이름은 목록에도 나와서 같이 바꿔요
      renderPreview();
      scheduleSave();
    });
  });
  // 색을 고르는 동안에도 미리보기에 바로 보여요
  $('#color').addEventListener('input', (event) => {
    current().color = cleanColor(event.target.value);
    $('#color-reset').hidden = current().color === DEFAULT_COLOR;
    renderPreview();
    scheduleSave();
  });
  $('#color-reset').addEventListener('click', () => { current().color = DEFAULT_COLOR; changed(); });
  onFile('#avatar-input', async (file, account) => {
    account.avatar = await shrinkImage(file, 400);
    changed();
  });
  $('#avatar-remove').addEventListener('click', () => { current().avatar = ''; changed(); });
}
