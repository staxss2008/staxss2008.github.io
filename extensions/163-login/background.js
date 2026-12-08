/* 163 邮箱一键登录 — 后台逻辑
   点击工具栏图标：
   1. 没有账号密码 -> 打开设置页
   2. 已有邮箱标签页 -> 切过去并刷新登录页
   3. 没有 -> 新开一个 mail.163.com
   然后把 loginAt 时间戳写进存储，登录框里的 frame.js 看到就会自动填表提交。 */

const MAIL_PATTERNS = ['https://mail.163.com/*', 'https://mail.126.com/*', 'https://mail.yeah.net/*'];
const HOME = 'https://mail.163.com/';
const FLAG_TTL = 120000; // 登录指令 2 分钟内有效

async function startLogin() {
  const cfg = await chrome.storage.local.get({ email: '', pwd: '' });
  if (!cfg.email || !cfg.pwd) {
    chrome.runtime.openOptionsPage();
    return { ok: false, reason: 'no-credentials' };
  }

  await chrome.storage.local.set({ loginAt: Date.now() });
  setBadge('…', '#4d8dff');

  const tabs = await chrome.tabs.query({ url: MAIL_PATTERNS });
  if (tabs.length) {
    // 优先选还停在登录页的标签
    const loginTab = tabs.find(t => /^https:\/\/mail\.(163|126)\.com\/?(\?.*)?$/.test(t.url || '') ||
      /^https:\/\/mail\.yeah\.net\/?(\?.*)?$/.test(t.url || ''));
    const target = loginTab || tabs[0];
    await chrome.tabs.update(target.id, { active: true });
    try { await chrome.windows.update(target.windowId, { focused: true }); } catch (e) {}
    if (loginTab) await chrome.tabs.reload(target.id);
    if (!loginTab) setBadge('', '#000000'); // 已登录状态，只是切过去
    return { ok: true, mode: loginTab ? 'reload' : 'focus' };
  }

  await chrome.tabs.create({ url: HOME });
  return { ok: true, mode: 'new-tab' };
}

function setBadge(text, color) {
  try {
    chrome.action.setBadgeBackgroundColor({ color });
    chrome.action.setBadgeText({ text });
  } catch (e) {}
}

chrome.action.onClicked.addListener(() => { startLogin(); });

chrome.runtime.onInstalled.addListener(d => {
  if (d.reason === 'install') chrome.runtime.openOptionsPage();
});

// 登录框回报结果，用角标给个反馈
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'result') {
    if (msg.ok) {
      setBadge('✓', '#2fbf71');
    } else {
      setBadge('!', '#f0a531');
      try { chrome.action.setTitle({ title: '163 邮箱一键登录 — ' + (msg.msg || '登录未完成') }); } catch (e) {}
    }
    setTimeout(() => setBadge('', '#000000'), 8000);
  } else if (msg && msg.type === 'login') {
    startLogin().then(sendResponse);
    return true;
  }
});

// 供调试/测试调用
globalThis.startLogin = startLogin;
globalThis.FLAG_TTL = FLAG_TTL;