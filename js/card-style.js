/* ==========================================================
   card-style.js - SNS 카드의 디자인(CSS)
   CSS를 .css 파일이 아니라 글자로 적어둔 이유:
   "홈페이지용 파일로 저장"할 때 이 디자인을 HTML 안에 같이 넣어야 해서예요.
   여기만 고치면 미리보기와 저장한 HTML이 둘 다 바뀌어요.
   ※ PNG 이미지는 js/image.js가 따로 그리니까, 크게 고칠 땐 거기도 같이 봐주세요.
   이름이 전부 cc-로 시작하는 건 다른 홈페이지의 CSS와 안 겹치게 하려고예요.
   ========================================================== */

const CARD_CSS = `
.cc-card, .cc-card * { box-sizing: border-box; }
.cc-card { font: 15px/1.5 "IBM Plex Sans KR", sans-serif; color: #26292d; margin: 0 auto; overflow-wrap: anywhere; }
.cc-card button { font: inherit; color: inherit; cursor: pointer; }

.cc-small { font-size: 13px; color: #5b6167; }

/* ----- SNS: 시간순 기록지 ----- */
.cc-sns { max-width: 560px; background: #fff; border-radius: 10px; overflow: hidden; }
.cc-profile { background: #4a5057; color: #fff; padding: 26px 28px; display: flex; align-items: center; gap: 20px; }
.cc-avatar { width: 88px; height: 88px; flex: none; border-radius: 10px; background: #d5d8db; object-fit: cover; display: block; }
.cc-profile-name { font-size: 22px; font-weight: 700; }
.cc-profile a { color: #fff; display: inline-block; padding: 8px 0; }
.cc-posts { padding: 24px 28px 32px; }
.cc-posts-title { font-size: 17px; font-weight: 700; margin-bottom: 18px; }
.cc-post { display: grid; grid-template-columns: 58px minmax(0, 1fr); }
.cc-time { font-weight: 700; }
.cc-post-body { border-left: 2px solid #c3c7cb; padding: 0 0 26px 22px; }
.cc-post-text { white-space: pre-wrap; }
.cc-post-image { display: block; max-width: 100%; max-height: 420px; border-radius: 6px; margin-top: 10px; }
/* 댓글 */
.cc-comments { margin-top: 12px; padding: 12px 14px; background: #f6f7f7; border-radius: 8px; display: flex; flex-direction: column; gap: 12px; }
.cc-comment { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 10px; }
.cc-comment-photo { width: 32px; height: 32px; border-radius: 6px; background: #d5d8db; object-fit: cover; display: block; }
.cc-comment-name { font-size: 13px; font-weight: 700; }
.cc-comment-text { font-size: 14px; white-space: pre-wrap; }
.cc-tools { display: flex; gap: 4px; margin-top: 4px; }
.cc-card .cc-tools button { min-height: 44px; min-width: 44px; padding: 0 8px; border: 0; background: transparent; font-size: 13px; color: #5b6167; text-decoration: underline; }
@media (max-width: 480px) {
  .cc-profile, .cc-posts { padding-left: 18px; padding-right: 18px; }
}
`;

// 위의 글자를 진짜 CSS로 바꿔서 이 페이지에 적용해요
const cardSheet = new CSSStyleSheet();
cardSheet.replaceSync(CARD_CSS);
document.adoptedStyleSheets = [...document.adoptedStyleSheets, cardSheet];
