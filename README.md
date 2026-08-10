# 纸条寄送（Love Note）

一个带有仪式感的三步纸条寄送网页：选邮票 → 写纸条 → 发送，支持定时寄出与真实跨设备 Web Push 推送通知。

## 功能
- 三步流程：选择邮票、填写纸条、发送预览
- 正文无字数限制
- 设置收件人昵称与寄件人昵称
- 定时寄出（预约未来时间）
- "纸条已塞入信封" 发送成功动画
- 收件人开启通知后获得专属 ID，纸条到达时手机/浏览器收到系统推送
- 发送方实时看到 "对方已收到你的纸条" 状态反馈

## 本地运行（自己电脑测试）

```bash
cd love-note
npm install
```

### 1. 生成 VAPID 密钥

```bash
npx web-push generate-vapid-keys
```

将生成的公钥和私钥填入 `.env`：

```env
VAPID_PUBLIC_KEY=你的公钥
VAPID_PRIVATE_KEY=你的私钥
VAPID_SUBJECT=mailto:你的邮箱@example.com
PORT=3000
```

### 2. 启动服务

```bash
npm start
```

访问 `http://localhost:3000`。

## 部署到公网（让所有人都能用）

Web Push 必须运行在 **HTTPS** 上，所以 `localhost` 只能自己测试。要让别人也能用，需要部署到云服务器。

### 推荐：Render（免费，最简单）

1. 把代码上传到一个 GitHub 仓库。
2. 登录 [Render](https://render.com)，新建 **Web Service**，连接该仓库。
3. 在 Render 的环境变量里填入：
   - `VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT`（例如 `mailto:your@email.com`）
4. Render 会自动运行 `npm install && npm start`，给你一个 `https://xxx.onrender.com` 网址。

> 免费套餐 15 分钟无访问会休眠，可能导致定时纸条延迟。可以用 [UptimeRobot](https://uptimerobot.com) 每 5 分钟访问一次 `/api/cron`，既能保活又能兜底检查到期纸条。

### 其它平台

- **Railway / Fly.io / Heroku**：同样上传代码并设置上述环境变量即可。
- **自己的 VPS / 云服务器**：用 Nginx/Caddy 做反向代理并配置 HTTPS，然后 `npm start` 运行。

## 使用演示

1. **收件人**：在手机上打开公网页面 → 点击右上角「我是收件人」→ 允许通知 → 复制收件 ID。
2. **发送方**：填写纸条内容、粘贴收件人 ID、选择邮票与发送时间 → 点击「塞入信封」。
3. **动画**：页面播放信封闭合动画，并显示发送状态。
4. **送达**：到达预约时间后，收件人手机收到系统通知；发送方页面状态变为「对方已收到你的纸条 💌」。

## 文件结构

```
love-note/
├── server.js          # Express + web-push 后端
├── package.json
├── render.yaml        # Render 一键部署配置
├── .env               # VAPID 密钥（不提交）
├── .env.example
├── .gitignore
├── README.md
├── data/              # JSON 文件持久化（部署时请换数据库）
└── public/
    ├── index.html     # 三步流程页面
    ├── main.js        # 前端交互
    ├── styles.css     # 信封动画与样式
    ├── sw.js          # Service Worker 接收推送
    ├── manifest.json
    └── icons/
        └── envelope.svg
```

## 注意事项
- Web Push 必须运行在 **HTTPS** 环境（或 `localhost` 测试）。
- **iPhone / iPad**：iOS 16.4+ 支持 Web Push，但需要先把网页「添加到主屏幕」作为 PWA 才能收到通知。
- **Android / 桌面 Chrome/Edge/Safari**：直接在浏览器里允许通知即可。
- 当前用本地 JSON 文件做持久化，适合小范围使用。如果要服务很多人，建议换成 MongoDB / PostgreSQL / Redis。

## 技术栈
- Node.js + Express
- web-push（VAPID）
- node-cron（定时任务兜底）
- 原生 HTML / CSS / JavaScript
- Service Worker + Push API
- Tailwind CSS CDN
