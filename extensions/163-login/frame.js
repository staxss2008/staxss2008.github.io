/* 163 邮箱一键登录 — 登录框内容脚本
   运行在 dl.reg.163.com 的跨域 iframe 里（真正的登录表单在这里）。
   只有后台写入新鲜的 loginAt 时才动作，避免每次打开邮箱都自动提交。 */

(async function () {
  'use strict';

  const productOK = /[?&]product=(mail|mail126|mail163|yeah)/i.test(location.search);
  if (!productOK) return;
  if (window.__mail163FrameRan) return;
  window.__mail163FrameRan = true;

  const store = chrome.storage.local;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function waitFor(fn, timeout, step) {
    timeout = timeout || 15000;
    step = step || 200;
    return new Promise(resolve => {
      const t0 = Date.now();
      (function loop() {
        let v = null;
        try { v = fn(); } catch (e) { v = null; }
        if (v) return resolve(v);
        if (Date.now() - t0 > timeout) return resolve(null);
        setTimeout(loop, step);
      })();
    });
  }

  // 原生 setter + 手动事件，站点的校验逻辑才会认
  function setValue(el, val) {
    try { el.focus(); } catch (e) {}
    const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    desc.set.call(el, val);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'a' }));
  }

  function toast(msg, warn) {
    let el = document.getElementById('m163-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'm163-toast';
      el.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:2147483000;' +
        'padding:7px 14px;border-radius:8px;font:12px/1.4 -apple-system,"Microsoft YaHei",sans-serif;' +
        'background:rgba(16,22,34,.94);color:#fff;border:1px solid rgba(120,170,255,.35);' +
        'box-shadow:0 6px 20px rgba(0,0,0,.4);max-width:92%;text-align:center;';
      (document.body || document.documentElement).appendChild(el);
    }
    el.textContent = msg;
    el.style.borderColor = warn ? 'rgba(255,184,77,.6)' : 'rgba(120,170,255,.35)';
    el.style.display = 'block';
    clearTimeout(el.__t);
    el.__t = setTimeout(() => { el.style.display = 'none'; }, 4500);
  }

  function report(ok, msg) {
    toast(msg, !ok);
    try { chrome.runtime.sendMessage({ type: 'result', ok, msg }); } catch (e) {}
  }

  // ---------- 是否本次点击触发 ----------
  let st;
  try {
    st = await store.get({ loginAt: 0, email: '', pwd: '', keep: true });
  } catch (e) {
    return;
  }
  if (!st.loginAt || Date.now() - st.loginAt > 120000) return; // 不是刚点过图标
  if (!st.email || !st.pwd) return;
  await store.set({ loginAt: 0 }); // 一次性消费，避免刷新页面又登录一遍

  // ---------- 填表提交 ----------
  const form = await waitFor(() => document.querySelector('#login-form'), 20000);
  if (!form) return; // 找不到登录表单，可能已登录

  const emailEl = form.querySelector('input[name="email"]');
  const pwdEl = form.querySelector('input[name="password"]');
  if (!emailEl || !pwdEl) { report(false, '登录框结构变了，没找到输入框'); return; }

  setValue(emailEl, st.email);
  await sleep(120);
  setValue(pwdEl, st.pwd);

  const pwdText = document.querySelector('#pwdtext');
  if (pwdText) pwdText.value = st.pwd;

  const keepBox = document.querySelector('#un-login');
  if (keepBox) {
    keepBox.checked = !!st.keep;
    keepBox.dispatchEvent(new Event('change', { bubbles: true }));
  }

  await sleep(250);
  const btn = document.querySelector('#dologin');
  if (!btn) { report(false, '没找到登录按钮'); return; }
  await waitFor(() => !btn.classList.contains('btndisabled'), 2500, 100);

  btn.click();
  toast('已提交登录，等待结果…');

  // ---------- 结果观察 ----------
  const bad = await waitFor(() => {
    const err = document.querySelector('#nerror');
    if (err && !err.classList.contains('f-dn')) {
      const t = (err.innerText || '').trim();
      if (t) return { msg: t };
    }
    const ck = document.querySelector('.ckbox');
    if (ck && !ck.classList.contains('f-dn') && (ck.offsetWidth || ck.offsetHeight)) {
      return { msg: '需要输入图形验证码，请手动填完' };
    }
    const sl = document.querySelector('.m-slide, #slidecap, [class*=slide-verify]');
    if (sl && !sl.classList.contains('f-dn') && (sl.offsetWidth || sl.offsetHeight)) {
      return { msg: '出现滑块验证，请手动拖动完成' };
    }
    return null;
  }, 12000, 400);

  if (bad) report(false, bad.msg);
  else {
    try { chrome.runtime.sendMessage({ type: 'result', ok: true, msg: '登录请求已提交' }); } catch (e) {}
  }
})();