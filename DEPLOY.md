# 部署到公网：完整步骤

> 目标：让任何人都能通过 `https://xxx.com` 访问纸条寄送网页，并收到真正的手机推送通知。

## 部署前必读

1. **Web Push 必须运行在 HTTPS 上**。`localhost` 只能自己测试。
2. **iPhone/iPad 用户**必须先把网页「添加到主屏幕」（作为 PWA），才能收到推送。
3. 免费云平台通常会在无访问时休眠，导致定时纸条延迟。方案见下方「保活」。

---

## 方案一：Render（推荐，有免费档）

Render 的免费 Web Service 会给你免费的 HTTPS 域名，部署最简单。

### 第 1 步：把代码传到 GitHub

1. 登录 [github.com](https://github.com)，新建一个仓库，名字叫 `love-note`（不初始化 README）。
2. 复制仓库地址，例如 `https://github.com/你的用户名/love-note.git`。
3. 在终端里执行：

```bash
cd /Users/xunbojiang/love-note
git remote add origin https://github.com/你的用户名/love-note.git
git branch -M main
git push -u origin main
```

> 第一次推送会要求你登录 GitHub，按提示操作即可。

### 第 2 步：生成新的 VAPID 密钥

上线前建议重新生成一对新的密钥，不要把本地测试用的公开出去。

```bash
npx web-push generate-vapid-keys
```

记下 **Public Key** 和 **Private Key**。

### 第 3 步：在 Render 上部署

1. 登录 [render.com](https://render.com)。
2. 点击 **New +** → **Web Service**。
3. 选择 **Build and deploy from a Git repository**，连接你的 `love-note` 仓库。
4. 填写配置：
   - **Name**：`love-note`
   - **Region**：选择离你近的，例如 `Singapore`
   - **Branch**：`main`
   - **Build Command**：`npm install`
   - **Start Command**：`npm start`
   - **Instance Type**：Free
5. 点击 **Advanced**，添加环境变量：

| 变量名 | 值 |
|--------|-----|
| `VAPID_PUBLIC_KEY` | 你刚生成的 Public Key |
| `VAPID_PRIVATE_KEY` | 你刚生成的 Private Key |
| `VAPID_SUBJECT` | `mailto:你的邮箱@example.com` |
| `PORT` | `10000` |

6. 点击 **Create Web Service**。

Render 会自动构建并启动，完成后会给你类似：

```text
https://love-note-xxx.onrender.com
```

把这个链接发给朋友即可。

### 第 4 步：保活（防止定时纸条延迟）

免费 Render 会在 15 分钟无访问后休眠，唤醒后才会检查定时纸条。

推荐免费保活方案：

1. 注册 [UptimeRobot](https://uptimerobot.com)。
2. 添加一个 HTTP(s) Monitor：
   - URL：`https://love-note-xxx.onrender.com/api/cron`
   - 监控频率：`5 minutes`
3. 保存。

这样每 5 分钟有一次访问，服务不会休眠，同时还能兜底检查到期的纸条。

---

## 方案二：自己的服务器 / VPS（最稳定）

如果你有自己的云服务器：

1. 把代码上传到服务器。
2. 安装 Node.js 和 npm。
3. 设置 `.env` 里的 VAPID 密钥。
4. `npm install && npm start`。
5. 用 **Caddy** 做反向代理并自动 HTTPS：

```bash
# 安装 Caddy
sudo apt install caddy

# Caddyfile
cat <<EOF | sudo tee /etc/caddy/Caddyfile
love-note.你的域名.com {
    reverse_proxy localhost:3000
}
EOF

sudo systemctl reload caddy
```

---

## 方案三：临时公网隧道（演示用）

如果你只想临时让朋友体验一下，可以用 `ngrok` 或 `cloudflared` 把本地 Mac 暴露出去。

> 缺点：你的 Mac 必须一直开机，隧道断了链接就失效。

```bash
# ngrok（需要注册账号获取 authtoken）
npx ngrok http 3000

# 或者 cloudflared（需要注册 Cloudflare 账号）
npx cloudflared tunnel --url http://localhost:3000
```

运行后会显示一个 `https://xxx.ngrok.io` 或 `https://xxx.trycloudflare.com` 链接，发给别人即可。

---

## 推送通知兼容性

| 平台 | 是否需要特殊操作 |
|------|-----------------|
| Android Chrome/Edge | 直接允许通知即可 |
| 桌面 Chrome/Edge | 直接允许通知即可 |
| 桌面 Safari (macOS Ventura+) | 直接允许通知即可 |
| iPhone/iPad Safari | 必须先「添加到主屏幕」作为 PWA，再允许通知 |

---

## 升级到数据库（可选）

当前用本地 JSON 文件保存订阅和纸条。如果用户很多，建议换成 MongoDB / PostgreSQL / Redis，并把 `data/db.json` 迁移过去。
