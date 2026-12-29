/* ==========================================================
   comments.js - 다른 캐릭터가 단 것처럼 댓글 꾸미기
   댓글 다는 캐릭터(사진, 이름)는 account.friends에 모아둬요.
   그래서 한 번 만들면 다시 고르기만 하면 되고, 사진을 바꾸면 예전 댓글도 같이 바뀌어요.
   ========================================================== */

const NEW_FRIEND = 'new'; // '누가' 목록에서 '새 캐릭터'의 값

// 목록에 보여줄 짧은 글 설명. 예) 08:20 이제 자러 갑니다
function postLabel(post) {
  const text = post.text.trim().replace(/\s+/g, ' ');
  return `${post.time} ${text ? text.slice(0, 20) : '(그림)'}`;
}

// 지금 고른 댓글 캐릭터. 계정 주인이나 '새 캐릭터'면 undefined예요.
function selectedFriend() {
  const account = current();
  return account.friends.find((f) => f.id === account.reply.by);
}

// '누가' 목록
function renderWriters() {
  const account = current();
  $('#comment-by').replaceChildren(
    ...account.friends.map((f) => el('option', { value: f.id }, writerOf(account, f.id).name)),
    el('option', { value: NEW_FRIEND }, '+ 새 캐릭터'),
    el('option', { value: 'me' }, nameOf(account) + ' (계정 주인)'),
  );
  $('#comment-by').value = account.reply.by;
}

function renderCommentForm() {
  const account = current();
  const { reply } = account;
  const posts = sortedPosts(account);
  $('#comment-form').hidden = posts.length === 0;
  $('#comment-empty').hidden = posts.length > 0;

  // 고른 글이나 캐릭터가 지워졌으면 있는 것으로 바꿔요
  if (posts.length && !posts.some((p) => p.id === reply.postId)) reply.postId = posts[posts.length - 1].id;
  if (reply.by !== 'me' && !selectedFriend()) reply.by = account.friends.length ? account.friends[0].id : NEW_FRIEND;

  $('#comment-post').replaceChildren(...posts.map((p) => el('option', { value: p.id }, postLabel(p))));
  $('#comment-post').value = reply.postId;
  $('#comment-post').disabled = Boolean(reply.editingId); // 수정 중에는 다른 글로 못 옮겨요
  renderWriters();

  const friend = selectedFriend();
  $('#friend-box').hidden = reply.by === 'me';
  $('#friend-name').value = friend ? friend.name : '';
  $('#friend-photo-view').replaceChildren(friend && friend.avatar ? el('img', { src: friend.avatar, alt: '' }) : '사진');
  $('#friend-remove').hidden = !friend;

  const editing = Boolean(reply.editingId);
  $('#comment-title').textContent = editing ? '댓글 수정' : '댓글 달기';
  $('#comment-text').value = reply.text;
  $('#comment-save').textContent = editing ? '수정 완료' : '댓글 추가';
  $('#comment-cancel').hidden = !editing;
}

// '새 캐릭터'를 고른 상태에서 이름이나 사진을 넣으면 그때 진짜로 만들어요
function friendForEdit(account) {
  let friend = account.friends.find((f) => f.id === account.reply.by);
  if (!friend) {
    friend = { id: newId(), name: '', avatar: '' };
    account.friends.push(friend);
    account.reply.by = friend.id;
  }
  return friend;
}

/* ---------- 미리보기의 버튼들 ---------- */

function startComment(postId) {
  const { reply } = current();
  reply.postId = postId;
  if (reply.editingId) { reply.editingId = ''; reply.text = ''; }
  changed();
  $('#comment-text').focus();
}

async function editComment(postId, commentId) {
  const account = current();
  if (!account.reply.editingId && account.reply.text.trim() && !(await ask('쓰던 댓글이 있어요. 지우고 이 댓글을 수정할까요?'))) return;
  const comment = account.posts.find((p) => p.id === postId).comments.find((c) => c.id === commentId);
  account.reply = { postId, by: comment.by, text: comment.text, editingId: commentId };
  changed();
  $('#comment-text').focus();
}

async function removeComment(postId, commentId) {
  const account = current();
  if (!(await ask('이 댓글을 삭제할까요?'))) return;
  const post = account.posts.find((p) => p.id === postId);
  post.comments = post.comments.filter((c) => c.id !== commentId);
  if (account.reply.editingId === commentId) account.reply = { ...account.reply, text: '', editingId: '' };
  changed();
}

/* ---------- 왼쪽 입력칸 ---------- */

function saveComment() {
  const account = current();
  const { reply } = account;
  const post = account.posts.find((p) => p.id === reply.postId);
  const friend = selectedFriend();
  if (reply.by !== 'me' && !(friend && friend.name.trim())) { toast('댓글 다는 캐릭터의 이름을 적어주세요.'); $('#friend-name').focus(); return; }
  if (!reply.text.trim()) { toast('멘트를 적어주세요.'); $('#comment-text').focus(); return; }

  const old = post.comments.find((c) => c.id === reply.editingId);
  if (old) Object.assign(old, { by: reply.by, text: reply.text });
  else if (post.comments.length >= 200) { toast('댓글은 글 하나에 200개까지 달 수 있어요.'); return; }
  else post.comments.push({ id: newId(), by: reply.by, text: reply.text });
  // 같은 글에 이어서 달기 쉽게 글과 캐릭터는 그대로 두고 멘트만 비워요
  account.reply = { ...reply, text: '', editingId: '' };
  changed();
}

function setupComments() {
  $('#comment-post').addEventListener('change', (e) => { current().reply.postId = e.target.value; scheduleSave(); });
  $('#comment-by').addEventListener('change', (e) => {
    const account = current();
    account.reply.by = e.target.value;
    if (e.target.value === NEW_FRIEND) {
      if (account.friends.length >= 100) toast('댓글 캐릭터는 100명까지 만들 수 있어요.');
      else friendForEdit(account);
    }
    changed();
    if (e.target.value !== 'me') $('#friend-name').focus();
  });
  $('#friend-name').addEventListener('input', (e) => {
    friendForEdit(current()).name = e.target.value;
    renderWriters();
    $('#friend-remove').hidden = false;
    renderPreview();
    scheduleSave();
  });
  onFile('#friend-photo', async (file, account) => {
    const photo = await shrinkImage(file, 200);
    friendForEdit(account).avatar = photo;
    changed();
  });
  $('#friend-remove').addEventListener('click', async () => {
    const account = current();
    const friend = selectedFriend();
    if (!friend) return;
    const count = account.posts.reduce((sum, p) => sum + p.comments.filter((c) => c.by === friend.id).length, 0);
    if ((count || friend.name || friend.avatar)
      && !(await ask(`${writerOf(account, friend.id).name} 캐릭터를 삭제할까요?${count ? `\n이 캐릭터가 단 댓글 ${count}개도 같이 삭제돼요.` : ''}`))) return;
    account.friends = account.friends.filter((f) => f.id !== friend.id);
    account.posts.forEach((p) => { p.comments = p.comments.filter((c) => c.by !== friend.id); });
    account.reply = { ...account.reply, by: '', editingId: '' };
    changed();
  });
  $('#comment-text').addEventListener('input', (e) => { current().reply.text = e.target.value; scheduleSave(); });
  $('#comment-save').addEventListener('click', saveComment);
  $('#comment-cancel').addEventListener('click', () => { Object.assign(current().reply, { text: '', editingId: '' }); changed(); });
}
