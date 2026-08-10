require('dotenv').config();

const express = require('express');
const webPush = require('web-push');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs').promises;
const cron = require('node-cron');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'data', 'db.json');

// Validate VAPID configuration
if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY || !process.env.VAPID_SUBJECT) {
  console.error('Missing VAPID keys. Run: npx web-push generate-vapid-keys');
  process.exit(1);
}

webPush.setVapidDetails(
  process.env.VAPID_SUBJECT,
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// In-memory DB (persisted to JSON file)
let db = { recipients: {}, messages: {} };
const timers = new Map(); // messageId -> setTimeout handle

async function loadDb() {
  try {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    const raw = await fs.readFile(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    db = {
      recipients: parsed.recipients || {},
      messages: parsed.messages || {}
    };
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('Failed to load DB:', err.message);
    }
    db = { recipients: {}, messages: {} };
  }
}

async function saveDb() {
  try {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save DB:', err.message);
  }
}

function generateRecipientId() {
  let id;
  do {
    id = Math.floor(100000 + Math.random() * 900000).toString();
  } while (db.recipients[id]);
  return id;
}

function generateMessageId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
  const rawData = Buffer.from(base64, 'base64');
  return new Uint8Array(rawData).buffer;
}

async function deliverPush(message) {
  // Guard against duplicate delivery
  if (message.status !== 'pending') return;

  const recipient = db.recipients[message.recipientId];
  if (!recipient) {
    message.status = 'failed';
    message.error = 'Recipient not found';
    await saveDb();
    return;
  }

  const title = `${message.senderName || '有人'} 寄来了一张纸条`;
  const body = message.content
    ? (message.content.length > 60 ? message.content.slice(0, 60) + '…' : message.content)
    : '点击查看完整内容';

  const payload = JSON.stringify({
    title,
    body,
    icon: '/icons/envelope.svg',
    badge: '/icons/envelope.svg',
    tag: message.id,
    data: {
      messageId: message.id,
      recipientId: message.recipientId,
      senderName: message.senderName,
      url: '/'
    }
  });

  try {
    message.status = 'sent';
    await saveDb();
    await webPush.sendNotification(recipient.subscription, payload);
    message.status = 'delivered';
    message.deliveredAt = new Date().toISOString();
  } catch (err) {
    console.error('Web Push failed:', err.message);
    message.status = 'failed';
    message.error = err.message;
  }

  await saveDb();
}

async function scheduleMessage(message) {
  if (timers.has(message.id)) {
    clearTimeout(timers.get(message.id));
  }

  const now = Date.now();
  const sendAt = message.scheduledAt ? new Date(message.scheduledAt).getTime() : now;
  const delay = Math.max(sendAt - now, 0);

  const handle = setTimeout(async () => {
    timers.delete(message.id);
    await deliverPush(message);
  }, delay);

  timers.set(message.id, handle);
}

async function processDueMessages() {
  const now = Date.now();
  const due = Object.values(db.messages).filter(
    m => m.status === 'pending' && m.scheduledAt && new Date(m.scheduledAt).getTime() <= now
  );

  for (const message of due) {
    // Skip if already scheduled to fire very soon (within 5s)
    const sendAt = new Date(message.scheduledAt).getTime();
    if (timers.has(message.id) && sendAt - Date.now() > 5000) continue;
    await deliverPush(message);
  }

  return due.length;
}

async function schedulePendingMessages() {
  const pending = Object.values(db.messages).filter(m => m.status === 'pending' && m.scheduledAt);
  for (const message of pending) {
    await scheduleMessage(message);
  }
}

// Public VAPID key for the browser subscription
app.get('/api/vapid-public-key', (req, res) => {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
});

// Recipient registers for push notifications
app.post('/api/subscribe', async (req, res) => {
  const { subscription, nickname } = req.body;
  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: 'Invalid push subscription' });
  }

  const id = generateRecipientId();
  db.recipients[id] = {
    id,
    subscription,
    nickname: nickname || '匿名收件人',
    createdAt: new Date().toISOString()
  };
  await saveDb();

  res.json({ recipientId: id, nickname: db.recipients[id].nickname });
});

// Sender schedules or immediately sends a note
app.post('/api/send', async (req, res) => {
  const { recipientId, recipientName, senderName, content, stamp, scheduledAt } = req.body;

  if (!recipientId || !db.recipients[recipientId]) {
    return res.status(404).json({ error: 'Recipient not found' });
  }

  const message = {
    id: generateMessageId(),
    recipientId,
    recipientName: recipientName || '收件人',
    senderName: senderName || '寄件人',
    content: content || '',
    stamp: stamp || 'heart',
    scheduledAt: scheduledAt || null,
    status: 'pending',
    createdAt: new Date().toISOString(),
    deliveredAt: null,
    error: null
  };

  db.messages[message.id] = message;
  await saveDb();

  const now = Date.now();
  const sendAt = scheduledAt ? new Date(scheduledAt).getTime() : now;

  if (sendAt <= now) {
    await deliverPush(message);
  } else {
    await scheduleMessage(message);
  }

  res.json({
    messageId: message.id,
    status: message.status,
    scheduledAt: message.scheduledAt
  });
});

// Sender polls for delivery status
app.get('/api/status/:messageId', (req, res) => {
  const message = db.messages[req.params.messageId];
  if (!message) {
    return res.status(404).json({ error: 'Message not found' });
  }

  res.json({
    messageId: message.id,
    status: message.status,
    scheduledAt: message.scheduledAt,
    deliveredAt: message.deliveredAt,
    error: message.error
  });
});

// Keep-alive / cron endpoint (call every few minutes via UptimeRobot etc.)
app.get('/api/cron', async (req, res) => {
  const count = await processDueMessages();
  res.json({ processed: count, timestamp: new Date().toISOString() });
});

// Admin/debug endpoints (optional, useful for testing)
app.get('/api/recipients/count', (req, res) => {
  res.json({ count: Object.keys(db.recipients).length });
});

async function start() {
  await loadDb();
  await schedulePendingMessages();

  // Process any messages that became due while the server was offline
  await processDueMessages();

  // Periodic safety net for scheduled messages
  cron.schedule('* * * * *', async () => {
    await processDueMessages();
  });

  app.listen(PORT, () => {
    console.log(`Love Note server running at http://localhost:${PORT}`);
    console.log(`VAPID public key: ${process.env.VAPID_PUBLIC_KEY}`);
  });
}

start();
