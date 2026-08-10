(function () {
  'use strict';

  const API_BASE = '';

  const stamps = [
    {
      id: 'heart',
      name: '心动',
      color: '#FFE4E1',
      icon: `<svg viewBox="0 0 64 64" class="w-10 h-10">
        <circle cx="32" cy="32" r="30" fill="#FFE4E1"/>
        <path d="M32 50 C32 50 14 36 14 24 C14 17 19 12 26 12 C29 12 31 14 32 16 C33 14 35 12 38 12 C45 12 50 17 50 24 C50 36 32 50 32 50Z" fill="#D9534F"/>
      </svg>`
    },
    {
      id: 'star',
      name: '星光',
      color: '#FFF8DC',
      icon: `<svg viewBox="0 0 64 64" class="w-10 h-10">
        <circle cx="32" cy="32" r="30" fill="#FFF8DC"/>
        <path d="M32 12 L37 26 L52 26 L40 35 L45 50 L32 41 L19 50 L24 35 L12 26 L27 26Z" fill="#F0AD4E"/>
      </svg>`
    },
    {
      id: 'flower',
      name: '花开',
      color: '#F0FFF0',
      icon: `<svg viewBox="0 0 64 64" class="w-10 h-10">
        <circle cx="32" cy="32" r="30" fill="#F0FFF0"/>
        <circle cx="32" cy="26" r="6" fill="#FFD700"/>
        <ellipse cx="32" cy="14" rx="5" ry="9" fill="#FF69B4" transform="rotate(0 32 26)"/>
        <ellipse cx="32" cy="14" rx="5" ry="9" fill="#FF69B4" transform="rotate(72 32 26)"/>
        <ellipse cx="32" cy="14" rx="5" ry="9" fill="#FF69B4" transform="rotate(144 32 26)"/>
        <ellipse cx="32" cy="14" rx="5" ry="9" fill="#FF69B4" transform="rotate(216 32 26)"/>
        <ellipse cx="32" cy="14" rx="5" ry="9" fill="#FF69B4" transform="rotate(288 32 26)"/>
      </svg>`
    },
    {
      id: 'moon',
      name: '月夜',
      color: '#E6E6FA',
      icon: `<svg viewBox="0 0 64 64" class="w-10 h-10">
        <circle cx="32" cy="32" r="30" fill="#E6E6FA"/>
        <path d="M30 14 C30 14 38 22 38 32 C38 42 30 50 30 50 C42 48 50 38 50 28 C50 18 40 12 30 14Z" fill="#6B5B95"/>
      </svg>`
    },
    {
      id: 'coffee',
      name: '暖意',
      color: '#FAF0E6',
      icon: `<svg viewBox="0 0 64 64" class="w-10 h-10">
        <circle cx="32" cy="32" r="30" fill="#FAF0E6"/>
        <path d="M18 22 H38 V40 C38 45 33 48 28 48 C23 48 18 45 18 40 Z" fill="#8B4513"/>
        <path d="M38 26 C44 26 44 36 38 36" fill="none" stroke="#8B4513" stroke-width="3"/>
        <path d="M24 16 Q28 12 32 16" fill="none" stroke="#A9A9A9" stroke-width="2"/>
      </svg>`
    },
    {
      id: 'music',
      name: '旋律',
      color: '#E0FFFF',
      icon: `<svg viewBox="0 0 64 64" class="w-10 h-10">
        <circle cx="32" cy="32" r="30" fill="#E0FFFF"/>
        <path d="M26 42 V22 L42 18 V38" fill="none" stroke="#20B2AA" stroke-width="3" stroke-linecap="round"/>
        <circle cx="24" cy="44" r="4" fill="#20B2AA"/>
        <circle cx="40" cy="40" r="4" fill="#20B2AA"/>
      </svg>`
    }
  ];

  const state = {
    step: 1,
    stamp: null,
    content: '',
    recipientName: '',
    senderName: '',
    recipientId: '',
    scheduleEnabled: false,
    scheduledAt: '',
    messageId: null,
    pollTimer: null,
    swRegistration: null,
    vapidPublicKey: null
  };

  // DOM refs
  const stampGrid = document.getElementById('stampGrid');
  const toStep2Btn = document.getElementById('toStep2');
  const toStep3Btn = document.getElementById('toStep3');
  const backToStep1Btn = document.getElementById('backToStep1');
  const backToStep2Btn = document.getElementById('backToStep2');
  const sendBtn = document.getElementById('sendBtn');
  const sendAgainBtn = document.getElementById('sendAgainBtn');

  const contentInput = document.getElementById('content');
  const recipientNameInput = document.getElementById('recipientName');
  const senderNameInput = document.getElementById('senderName');
  const recipientIdInput = document.getElementById('recipientId');
  const scheduleToggle = document.getElementById('scheduleToggle');
  const scheduleWrap = document.getElementById('scheduleWrap');
  const scheduledAtInput = document.getElementById('scheduledAt');

  const previewStamp = document.getElementById('previewStamp');
  const previewRecipient = document.getElementById('previewRecipient');
  const previewSender = document.getElementById('previewSender');
  const previewContent = document.getElementById('previewContent');
  const previewTime = document.getElementById('previewTime');

  const sendOverlay = document.getElementById('sendOverlay');
  const sendOverlayText = document.getElementById('sendOverlayText');
  const sendStatusPanel = document.getElementById('sendStatusPanel');
  const sendStatusText = document.getElementById('sendStatusText');

  const receiverBtn = document.getElementById('receiverBtn');
  const receiverModal = document.getElementById('receiverModal');
  const receiverBackdrop = document.getElementById('receiverBackdrop');
  const closeReceiverModal = document.getElementById('closeReceiverModal');
  const enableNotifyBtn = document.getElementById('enableNotifyBtn');
  const receiverError = document.getElementById('receiverError');
  const receiverStep0 = document.getElementById('receiverStep0');
  const receiverStep1 = document.getElementById('receiverStep1');
  const receiverIdBox = document.getElementById('receiverIdBox');
  const copyIdBtn = document.getElementById('copyIdBtn');
  const receiverShareUrl = document.getElementById('receiverShareUrl');

  const toast = document.getElementById('toast');

  // Helpers
  function showToast(message, duration = 2000) {
    toast.textContent = message;
    toast.classList.remove('opacity-0');
    setTimeout(() => toast.classList.add('opacity-0'), duration);
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
  }

  function formatDateTimeLocal(date) {
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function formatReadableTime(iso) {
    if (!iso) return '立即发送';
    const d = new Date(iso);
    return d.toLocaleString('zh-CN', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  // Stamp rendering
  function renderStamps() {
    stampGrid.innerHTML = stamps.map(s => `
      <button type="button" class="stamp-card" data-id="${s.id}" aria-label="${s.name}">
        ${s.icon}
        <span class="text-sm font-medium text-stone-600">${s.name}</span>
      </button>
    `).join('');

    stampGrid.querySelectorAll('.stamp-card').forEach(card => {
      card.addEventListener('click', () => {
        stampGrid.querySelectorAll('.stamp-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        state.stamp = card.dataset.id;
        toStep2Btn.disabled = false;
      });
    });
  }

  // Step navigation
  function updateStepIndicator() {
    document.querySelectorAll('.step-item').forEach(item => {
      const step = parseInt(item.dataset.step, 10);
      item.classList.remove('active', 'done');
      if (step === state.step) item.classList.add('active');
      else if (step < state.step) item.classList.add('done');
    });
  }

  function showPanel(step) {
    [1, 2, 3].forEach(n => {
      document.getElementById(`step${n}`).classList.toggle('hidden', n !== step);
    });
    state.step = step;
    updateStepIndicator();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Preview
  function updatePreview() {
    const stamp = stamps.find(s => s.id === state.stamp) || stamps[0];
    previewStamp.innerHTML = stamp.icon;
    previewStamp.querySelector('svg').classList.add('w-16', 'h-16');

    previewRecipient.textContent = state.recipientName || '神秘的 TA';
    previewSender.textContent = state.senderName || '寄件人';
    previewContent.textContent = state.content || '（还没有写内容哦）';
    previewTime.textContent = state.scheduleEnabled && state.scheduledAt
      ? formatReadableTime(state.scheduledAt)
      : '立即发送';
  }

  // Send flow
  async function startSend() {
    sendBtn.disabled = true;
    sendOverlay.classList.remove('hidden');
    sendOverlay.classList.add('flex');
    sendOverlayText.classList.remove('opacity-100');
    sendOverlayText.classList.add('opacity-0');
    sendStatusPanel.classList.remove('opacity-100');
    sendStatusPanel.classList.add('opacity-0');

    // Trigger CSS animation
    requestAnimationFrame(() => {
      sendOverlay.classList.add('active');
    });

    try {
      const payload = {
        recipientId: state.recipientId.trim(),
        recipientName: state.recipientName.trim(),
        senderName: state.senderName.trim(),
        content: state.content,
        stamp: state.stamp
      };

      if (state.scheduleEnabled && state.scheduledAt) {
        payload.scheduledAt = new Date(state.scheduledAt).toISOString();
      }

      const res = await fetch(`${API_BASE}/api/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '发送失败');

      state.messageId = data.messageId;

      // Show success text after animation
      setTimeout(() => {
        sendOverlayText.classList.remove('opacity-0');
        sendOverlayText.classList.add('opacity-100');
        spawnConfetti();
      }, 1800);

      setTimeout(() => {
        sendStatusPanel.classList.remove('opacity-0');
        sendStatusPanel.classList.add('opacity-100');
        updateStatusText(data.status, data.scheduledAt);
        startPolling();
      }, 2400);

    } catch (err) {
      sendOverlayText.textContent = '发送失败';
      sendOverlayText.classList.remove('opacity-0');
      sendOverlayText.classList.add('opacity-100');
      sendStatusPanel.classList.remove('opacity-0');
      sendStatusPanel.classList.add('opacity-100');
      sendStatusText.textContent = err.message;
      sendBtn.disabled = false;
    }
  }

  function updateStatusText(status, scheduledAt) {
    const map = {
      pending: `已预约 ${formatReadableTime(scheduledAt)}，等待寄出…`,
      sent: '纸条正在飞往对方手机…',
      delivered: '对方已收到你的纸条 💌',
      failed: '投递失败，请检查收件人 ID 或网络'
    };
    sendStatusText.textContent = map[status] || status;
  }

  function startPolling() {
    if (state.pollTimer) clearInterval(state.pollTimer);
    state.pollTimer = setInterval(async () => {
      if (!state.messageId) return;
      try {
        const res = await fetch(`${API_BASE}/api/status/${state.messageId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        updateStatusText(data.status, data.scheduledAt);
        if (data.status === 'delivered' || data.status === 'failed') {
          clearInterval(state.pollTimer);
          state.pollTimer = null;
        }
      } catch (err) {
        console.error('Status poll failed', err);
      }
    }, 2000);
  }

  function resetFlow() {
    state.stamp = null;
    state.content = '';
    state.recipientName = '';
    state.senderName = '';
    state.recipientId = '';
    state.scheduleEnabled = false;
    state.scheduledAt = '';
    state.messageId = null;
    if (state.pollTimer) clearInterval(state.pollTimer);
    state.pollTimer = null;

    contentInput.value = '';
    recipientNameInput.value = '';
    senderNameInput.value = '';
    recipientIdInput.value = '';
    scheduleToggle.checked = false;
    scheduleWrap.classList.add('hidden');
    scheduledAtInput.value = '';

    stampGrid.querySelectorAll('.stamp-card').forEach(c => c.classList.remove('selected'));
    toStep2Btn.disabled = true;

    sendOverlay.classList.remove('active');
    sendOverlay.classList.add('hidden');
    sendOverlay.classList.remove('flex');
    sendOverlayText.textContent = '纸条已塞入信封';
    sendBtn.disabled = false;

    showPanel(1);
  }

  function spawnConfetti() {
    const colors = ['#D9534F', '#F0AD4E', '#5BC0DE', '#62C462', '#FF69B4'];
    for (let i = 0; i < 24; i++) {
      const el = document.createElement('div');
      el.className = 'confetti';
      el.style.background = colors[Math.floor(Math.random() * colors.length)];
      el.style.left = '50%';
      el.style.top = '55%';
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 120;
      el.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      el.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      el.style.animationDelay = `${Math.random() * 0.2}s`;
      sendOverlay.appendChild(el);
      setTimeout(() => el.remove(), 1200);
    }
  }

  // Receiver modal
  async function openReceiverModal() {
    receiverModal.classList.remove('hidden');
    receiverStep0.classList.remove('hidden');
    receiverStep1.classList.add('hidden');
    receiverError.classList.add('hidden');
  }

  function closeReceiver() {
    receiverModal.classList.add('hidden');
  }

  async function enableNotifications() {
    receiverError.classList.add('hidden');

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      receiverError.textContent = '当前浏览器不支持 Web Push 通知。';
      receiverError.classList.remove('hidden');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      receiverError.textContent = '需要通知权限才能接收纸条。';
      receiverError.classList.remove('hidden');
      return;
    }

    try {
      if (!state.swRegistration) {
        state.swRegistration = await navigator.serviceWorker.register('/sw.js');
      }

      if (!state.vapidPublicKey) {
        const keyRes = await fetch(`${API_BASE}/api/vapid-public-key`);
        const keyData = await keyRes.json();
        state.vapidPublicKey = keyData.publicKey;
      }

      const subscription = await state.swRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(state.vapidPublicKey)
      });

      const res = await fetch(`${API_BASE}/api/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription, nickname: '' })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '订阅失败');

      receiverStep0.classList.add('hidden');
      receiverStep1.classList.remove('hidden');
      receiverIdBox.textContent = data.recipientId;
      const shareUrl = `${window.location.origin}/?to=${encodeURIComponent(data.recipientId)}`;
      receiverShareUrl.textContent = shareUrl;

    } catch (err) {
      console.error(err);
      receiverError.textContent = err.message || '订阅失败，请重试。';
      receiverError.classList.remove('hidden');
    }
  }

  function copyRecipientId() {
    const id = receiverIdBox.textContent;
    if (!id) return;
    navigator.clipboard.writeText(id).then(() => showToast('收件 ID 已复制'));
  }

  // Event listeners
  toStep2Btn.addEventListener('click', () => showPanel(2));
  backToStep1Btn.addEventListener('click', () => showPanel(1));

  toStep3Btn.addEventListener('click', () => {
    state.content = contentInput.value.trim();
    state.recipientName = recipientNameInput.value.trim();
    state.senderName = senderNameInput.value.trim();
    state.recipientId = recipientIdInput.value.trim();
    state.scheduleEnabled = scheduleToggle.checked;
    state.scheduledAt = scheduledAtInput.value;

    if (!state.content) {
      showToast('请先写点什么吧');
      contentInput.focus();
      return;
    }
    if (!state.recipientId) {
      showToast('请输入收件人 ID');
      recipientIdInput.focus();
      return;
    }
    if (state.scheduleEnabled && !state.scheduledAt) {
      showToast('请选择预约时间');
      scheduledAtInput.focus();
      return;
    }
    if (state.scheduleEnabled && new Date(state.scheduledAt).getTime() <= Date.now()) {
      showToast('预约时间需要在未来');
      scheduledAtInput.focus();
      return;
    }

    updatePreview();
    showPanel(3);
  });

  backToStep2Btn.addEventListener('click', () => showPanel(2));
  sendBtn.addEventListener('click', startSend);
  sendAgainBtn.addEventListener('click', resetFlow);

  scheduleToggle.addEventListener('change', () => {
    scheduleWrap.classList.toggle('hidden', !scheduleToggle.checked);
    if (scheduleToggle.checked && !scheduledAtInput.value) {
      const now = new Date(Date.now() + 5 * 60 * 1000);
      scheduledAtInput.value = formatDateTimeLocal(now);
    }
  });

  receiverBtn.addEventListener('click', openReceiverModal);
  receiverBackdrop.addEventListener('click', closeReceiver);
  closeReceiverModal.addEventListener('click', closeReceiver);
  enableNotifyBtn.addEventListener('click', enableNotifications);
  copyIdBtn.addEventListener('click', copyRecipientId);

  // Initialize
  renderStamps();

  // Prefill recipient ID from URL
  const params = new URLSearchParams(window.location.search);
  const toId = params.get('to');
  if (toId) {
    recipientIdInput.value = toId;
  }

  // Register service worker early for sender side too (not strictly needed, but harmless)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').then(reg => {
      state.swRegistration = reg;
    }).catch(err => {
      console.warn('SW registration failed:', err);
    });
  }
})();
