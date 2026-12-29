/* ==========================================================
   card.js - 데이터를 받아서 SNS 카드를 만드는 곳
   미리보기와 홈페이지용 HTML이 똑같은 함수를 써요.
   ========================================================== */

// '@@id', ' id ' 처럼 써도 '@id' 모양으로 맞춰요. 비어 있으면 빈 글자.
function handleOf(account) {
  const id = account.handle.trim().replace(/^@+/, '');
  return id ? '@' + id : '';
}

function nameOf(account) {
  return account.name.trim() || '이름 없는 계정';
}

// 글을 시간순으로 정렬한 새 배열. [...배열]로 복사해서 원본 순서는 안 건드려요.
function sortedPosts(account) {
  return [...account.posts].sort((a, b) => a.time.localeCompare(b.time));
}

// 댓글 쓴 사람의 이름과 사진. 'me'면 계정 주인이에요.
function writerOf(account, by) {
  if (by === 'me') return { name: nameOf(account), avatar: account.avatar };
  const friend = account.friends.find((f) => f.id === by);
  return { name: (friend && friend.name.trim()) || '이름 없는 캐릭터', avatar: friend ? friend.avatar : '' };
}

// 사진이 있으면 <img>, 없으면 회색 빈칸
function photoBox(src, className, alt) {
  return src ? el('img', { class: className, src, alt }) : el('div', { class: className });
}

/**
 * SNS 카드
 * tools = 편집 화면에서만 쓰는 버튼들의 동작. 안 주면 버튼이 안 생겨요. (저장한 HTML)
 */
function snsCard(account, tools = null) {
  const button = (name, action) => el('button', { type: 'button', onclick: action }, name);

  const commentRow = (post, comment) => {
    const writer = writerOf(account, comment.by);
    return el('div', { class: 'cc-comment' },
      photoBox(writer.avatar, 'cc-comment-photo', ''),
      el('div', {},
        el('div', { class: 'cc-comment-name' }, writer.name),
        el('div', { class: 'cc-comment-text' }, comment.text),
        tools ? el('div', { class: 'cc-tools' },
          button('수정', () => tools.editComment(post.id, comment.id)),
          button('삭제', () => tools.removeComment(post.id, comment.id))) : null));
  };

  const postRow = (post) => el('div', { class: 'cc-post' },
    el('div', { class: 'cc-time' }, post.time),
    el('div', { class: 'cc-post-body' },
      el('div', { class: 'cc-post-text' }, post.text),
      post.image ? el('img', { class: 'cc-post-image', src: post.image, alt: '첨부한 그림' }) : null,
      post.comments.length ? el('div', { class: 'cc-comments' }, ...post.comments.map((c) => commentRow(post, c))) : null,
      tools ? el('div', { class: 'cc-tools' },
        button('댓글 달기', () => tools.startComment(post.id)),
        button('수정', () => tools.editPost(post.id)),
        button('삭제', () => tools.removePost(post.id))) : null));

  const handle = handleOf(account);
  const posts = sortedPosts(account).map(postRow);
  return el('article', { class: 'cc-card cc-sns' },
    el('div', { class: 'cc-profile' },
      photoBox(account.avatar, 'cc-avatar', '프로필 사진'),
      el('div', {},
        el('div', { class: 'cc-profile-name' }, nameOf(account)),
        handle ? el('div', {}, handle) : null,
        account.bio ? el('div', {}, account.bio) : null)),
    el('div', { class: 'cc-posts' },
      el('div', { class: 'cc-posts-title' }, account.title),
      ...posts,
      posts.length === 0 ? el('div', { class: 'cc-small' }, '아직 글이 없어요.') : null));
}
