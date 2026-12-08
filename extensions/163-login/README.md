# 邮箱快捷登录（163/126）

Edge / Chrome 扩展，源码在本目录。点一下工具栏图标，自动打开网易邮箱登录页、填好账号密码并提交，省掉每次手动输入。

个人开发的第三方工具，与网易公司没有任何隶属或合作关系，「163」「126」仅用于说明适用的邮箱服务。

## 下载

- 安装包：[mail-quick-login-1.0.0.zip](https://staxss2008.github.io/extensions/mail-quick-login-1.0.0.zip)
- 独立仓库（含完整说明与版本历史）：[staxss2008/edge-mail-quick-login](https://github.com/staxss2008/edge-mail-quick-login)

## 安装（开发者模式）

1. 下载上面的 zip 并解压
2. 打开 `edge://extensions/`（Chrome 为 `chrome://extensions/`）
3. 打开右下角「开发人员模式」
4. 点「加载解压缩的扩展」，选择解压后含 `manifest.json` 的目录
5. 扩展会自动打开设置页，填入邮箱账号与密码，点「保存」
6. 把图标固定到工具栏，之后点一下即可

商店版本已提交审核，通过后会在主页项目卡片上更新状态。

## 功能

- 点图标即登录：打开或刷新邮箱登录页，自动填表并提交
- 结果反馈：图标角标 `…` 进行中、`✓` 成功、`!` 失败
- 已登录时只切回标签页，不重复提交
- 账号密码只保存在本机扩展存储，不联网、不上传、不同步

## 支持邮箱

`mail.163.com`、`mail.126.com`、`mail.yeah.net`。

## 工作原理

网易邮箱的登录表单不在主页面，而在跨域 iframe `https://dl.reg.163.com/` 内，主页面本身没有输入框。所以：

- `background.js`：点击图标时写入一次性登录时间戳（120 秒内有效），并打开 / 刷新 / 激活邮箱标签页
- `frame.js`：content script 注入 `dl.reg.163.com` 的 iframe，读到时间戳后填写账号密码、勾选「30 天内免登录」、点击登录，观察错误提示与验证码状态并回报结果
- `options.html` / `options.js`：设置页

填值用原生 setter 并派发 `input` / `change` / `keyup` 事件，否则站点校验不认账。

## 权限

| 权限 | 用途 |
| --- | --- |
| `storage` | 本机保存账号、密码与设置 |
| `https://mail.163.com/*` `https://mail.126.com/*` `https://mail.yeah.net/*` | 邮箱登录页与界面 |
| `https://dl.reg.163.com/*` | 三家共用的跨域登录表单 iframe |

无 `tabs`、无 `scripting`、无 `webRequest`、无远程代码。

## 隐私

账号密码保存在本机 `chrome.storage.local`，**明文**存储，不加密、不同步，开发者没有服务器，无从读取。

- 隐私政策：https://staxss2008.github.io/privacy/163-login.html
- 公用或他人电脑请勿启用，用完点「清空」，卸载扩展即删除数据

## 已知限制

陌生设备或异地登录时，网易可能要求滑块或短信验证，扩展会停下并提示手动完成一次，不会绕过平台安全校验。

## 文件

```
manifest.json   MV3 清单
background.js   图标点击、登录触发、角标
frame.js        登录 iframe 内自动填表
options.html    设置页
options.js      设置页逻辑
icons/          16 / 32 / 48 / 128
```