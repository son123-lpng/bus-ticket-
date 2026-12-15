function toggleChat() {
  const box = document.getElementById('chatbot-box');
  if (box.style.display === 'none' || box.style.display === '') {
    box.style.display = 'flex';
  } else {
    box.style.display = 'none';
  }
}

async function sendChat() {
  const input = document.getElementById('chat-input');
  const msg = input.value.trim();
  if (!msg) return;

  const box = document.getElementById('chat-messages');
  box.innerHTML += '<div style="text-align:right;margin-bottom:8px;"><span style="background:#0d6efd;color:white;padding:6px 12px;border-radius:8px;display:inline-block;">' + msg + '</span></div>';
  input.value = '';
  box.scrollTop = box.scrollHeight;

  try {
    const res = await fetch('/chatbot/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg })
    });
    const data = await res.json();
    box.innerHTML += '<div style="background:#f1f3f5;padding:8px 12px;border-radius:8px;margin-bottom:8px;">' + data.answer + '</div>';
    box.scrollTop = box.scrollHeight;
  } catch (e) {
    box.innerHTML += '<div style="background:#f1f3f5;padding:8px 12px;border-radius:8px;">Lỗi kết nối</div>';
  }
}
