/* ==========================================================
   posts.js - 글 추가, 수정, 삭제
   쓰는 중인 글은 account.draft에 담아서 같이 자동 저장해요.
   ========================================================== */

function renderPostForm() {
  const { draft } = current();
  // editingId가 있으면 "새 글"이 아니라 "글 수정" 상태예요
  const editing = Boolean(draft.editingId);
  $('#post-title').textContent = editing ? '글 수정' : '새 글';
  $('#post-save').textContent = editing ? '수정 완료' : '글 추가';
  $('#post-cancel').hidden = !editing;
  $('#post-time').value = draft.time;
  $('#post-text').value = draft.text;
  $('#post-image-text').textContent = draft.image ? '그림 첨부됨 (바꾸기)' : '그림 첨부';
  $('#post-image-remove').hidden = !draft.image;
  showPhoto('#post-image-view', draft.image);
}

async function editPost(id) {
  const account = current();
  const { draft } = account;
  // 쓰던 새 글이 있으면 사라지니까 먼저 물어봐요
  if (!draft.editingId && (draft.text.trim() || draft.image) && !(await ask('쓰던 새 글이 있어요. 지우고 이 글을 수정할까요?'))) return;
  const post = account.posts.find((p) => p.id === id);
  account.draft = { time: post.time, text: post.text, image: post.image, editingId: id };
  changed();
  $('#post-text').focus();
}

async function removePost(id) {
  const account = current();
  if (!(await ask('이 글과 댓글을 삭제할까요?'))) return;
  account.posts = account.posts.filter((p) => p.id !== id); // 이 글만 빼고 남기기
  if (account.draft.editingId === id) account.draft = emptyDraft();
  if (account.reply.postId === id) account.reply = { ...emptyReply(), by: account.reply.by };
  changed();
}

function savePost() {
  const account = current();
  const { draft } = account;
  if (!draft.text.trim() && !draft.image) { toast('글이나 그림을 넣어주세요.'); return; }
  const data = { time: cleanTime(draft.time), text: draft.text, image: draft.image };
  const old = account.posts.find((p) => p.id === draft.editingId);
  if (old) {
    Object.assign(old, data); // 수정: 원래 글에 덮어쓰기 (댓글은 그대로)
  } else {
    if (account.posts.length >= 500) { toast('글은 500개까지 넣을 수 있어요.'); return; }
    const post = { id: newId(), ...data, comments: [] };
    account.posts.push(post);
    // 댓글을 쓰던 중이 아니면, 방금 쓴 글에 바로 댓글을 달 수 있게 골라둬요
    if (!account.reply.text.trim() && !account.reply.editingId) account.reply.postId = post.id;
  }
  account.draft = emptyDraft();
  changed();
}

function setupPosts() {
  $('#post-time').addEventListener('input', (e) => { current().draft.time = e.target.value; scheduleSave(); });
  $('#post-text').addEventListener('input', (e) => { current().draft.text = e.target.value; scheduleSave(); });
  onFile('#post-image', async (file, account) => { account.draft.image = await shrinkImage(file, 900); changed(); });
  $('#post-image-remove').addEventListener('click', () => { current().draft.image = ''; changed(); });
  $('#post-save').addEventListener('click', savePost);
  $('#post-cancel').addEventListener('click', () => { current().draft = emptyDraft(); changed(); });
}
