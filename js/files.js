/* ==========================================================
   files.js - 파일로 저장하기 / 파일 불러오기
   ========================================================== */

// 파일을 내려받게 해요. 보이지 않는 다운로드 링크를 만들어서 대신 눌러주는 방식이에요.
function download(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = el('a', { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function saveJson(data, fileName) {
  download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), fileName + '.json');
}

// 계정 하나. castfile의 SNS 파일과 같은 모양이라 castfile에서도 열려요. (댓글은 castfile이 몰라서 빠져요)
function saveAccountFile(account) {
  // cleanAccount를 거치면 쓰다 만 글(draft, reply)은 빠지고 필요한 것만 남아요
  saveJson({ app: 'castfile', version: 1, type: 'sns', sns: cleanAccount(account) }, 'castsns_' + safeFileName(nameOf(account)));
}

// 계정 전부
function saveBackup() {
  const day = new Date().toLocaleDateString('sv-SE'); // 스웨덴 표기가 2026-12-29 모양이라서 써요
  saveJson({ app: 'castsns', version: 1, type: 'backup', accounts: state.accounts.map(cleanAccount) }, 'castsns_backup_' + day);
}

// castfile의 캐릭터 → 계정. 이름과 아이디가 차트 쪽에 있을 수 있어서 거기서 채워요.
function fromCastfileCharacter(character) {
  const sns = character.sns && typeof character.sns === 'object' ? character.sns : {};
  const chart = character.chart && typeof character.chart === 'object' ? character.chart : {};
  const firstRow = cleanList(chart.rows, 1)[0] || {};
  return { ...sns, name: cleanText(sns.name, 40) || cleanText(firstRow.value, 40), handle: cleanText(chart.snsId, 40) };
}

/**
 * 파일 불러오기. 지금 있는 계정을 덮어쓰지 않고 새 계정으로 추가해요.
 * [보안] 파일 내용은 그대로 쓰지 않고, makeAccount 안의 cleanAccount로 검사해서 써요.
 */
async function importFile(file) {
  if (file.size > 50 * 1024 * 1024) throw new Error('파일이 너무 커요. 50MB까지 불러올 수 있어요.');
  let data = null;
  try { data = JSON.parse(await file.text()); } catch (error) { /* 아래에서 처리 */ }

  let list = null;
  if (data && ['castfile', 'charchart'].includes(data.app)) {
    if (data.type === 'sns') list = [data.sns];
    else if (data.type === 'character') list = [fromCastfileCharacter(data)];
    else if (data.type === 'backup' || data.type === 'page') list = cleanList(data.characters, 300).map(fromCastfileCharacter);
  } else if (data && data.app === 'castsns' && data.type === 'backup') {
    list = cleanList(data.accounts, 300);
  }
  if (!list || list.length === 0) throw new Error('castsns나 castfile에서 저장한 작업 파일(.json)이 아니에요.');

  const added = list.map((raw) => makeAccount(raw));
  state.accounts.push(...added);
  state.currentId = added[0].id;
  renderAll();
  scheduleSave();
  toast(added.length === 1 ? `${nameOf(added[0])} 계정을 불러왔어요.` : `계정 ${added.length}개를 불러왔어요.`);
}

/* ---------- 홈페이지용 파일 (HTML) ----------
   사진, 디자인까지 전부 한 파일에 들어가요. 이 파일만 올리면 돼요. */
function saveHomepage(account) {
  // 화면에 안 보이는 새 HTML 문서를 하나 만들어요. 제목도 글자로 안전하게 들어가요.
  const doc = document.implementation.createHTMLDocument('');
  doc.documentElement.lang = 'ko';
  doc.title = nameOf(account);
  doc.head.append(
    el('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }),
    el('meta', { 'http-equiv': 'Content-Security-Policy', content: "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:" }),
    el('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;700&display=swap' }),
  );
  doc.head.prepend(el('meta', { charset: 'utf-8' })); // 문서 맨 앞에 있어야 한글이 안 깨져요
  doc.body.append(snsCard(account)); // tools를 안 줘서 수정/삭제 버튼은 안 들어가요

  // 디자인은 우리가 쓴 고정된 글자라서 마지막에 끼워 넣어요
  const css = CARD_CSS + '\nbody { margin: 0; padding: 40px 12px; background: #e3e5e7; }\n';
  const html = '<!doctype html>\n' + doc.documentElement.outerHTML.replace('</head>', () => `<style>${css}</style></head>`);
  download(new Blob([html], { type: 'text/html' }), 'castsns_' + safeFileName(doc.title) + '.html');
}
