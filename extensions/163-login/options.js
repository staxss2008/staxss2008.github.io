const $ = id => document.getElementById(id);
const statusEl = $('status');

function say(msg, warn) {
  statusEl.textContent = msg || '';
  statusEl.className = warn ? 'warn' : '';
}

async function load() {
  const cfg = await chrome.storage.local.get({ email: '', pwd: '', keep: true });
  $('email').value = cfg.email;
  $('pwd').value = cfg.pwd;
  $('keep').checked = !!cfg.keep;
}

$('save').addEventListener('click', async () => {
  const email = $('email').value.trim();
  const pwd = $('pwd').value;
  if (!email || !pwd) { say('账号和密码都要填', true); return; }
  if (email.indexOf('@') < 0) { say('账号要写完整邮箱地址，例如 example@163.com', true); return; }
  await chrome.storage.local.set({ email, pwd, keep: $('keep').checked });
  say('已保存');
});

$('test').addEventListener('click', async () => {
  const email = $('email').value.trim();
  const pwd = $('pwd').value;
  if (!email || !pwd) { say('先把账号密码填上', true); return; }
  await chrome.storage.local.set({ email, pwd, keep: $('keep').checked });
  say('已保存，正在打开邮箱…');
  try {
    const res = await chrome.runtime.sendMessage({ type: 'login' });
    if (res && res.ok === false && res.reason === 'no-credentials') say('账号密码没保存成功', true);
  } catch (e) {
    say('调用后台失败：' + e.message, true);
  }
});

$('clear').addEventListener('click', async () => {
  await chrome.storage.local.remove(['email', 'pwd', 'loginAt']);
  $('email').value = '';
  $('pwd').value = '';
  say('已清空本机保存的账号密码');
});

load();