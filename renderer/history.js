// Update history stats and list
function updateHistoryPanel() {
  const history = state.history || [];
  const now = new Date();

  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = now.getDay();
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

  let todayCount = 0, weekCount = 0;

  history.forEach(r => {
    const d = new Date(r.date);
    if (d >= startOfDay) todayCount++;
    if (d >= startOfWeek) weekCount++;
  });

  document.getElementById('stat-today').textContent = todayCount;
  document.getElementById('stat-week').textContent = weekCount;
  document.getElementById('stat-total').textContent = history.length;

  const $list = document.getElementById('history-list');
  if (history.length === 0) {
    $list.innerHTML = '<div class="empty-hint">暂无记录</div>';
    return;
  }

  const recent = history.slice().reverse().slice(0, 50);
  $list.innerHTML = recent.map(r => {
    const d = new Date(r.date);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const minutes = Math.floor(r.duration / 60);
    return `<div class="history-item">
      <span class="type">专注 ${minutes} 分钟</span>
      <span class="time">${timeStr}</span>
      <span class="date">${dateStr}</span>
    </div>`;
  }).join('');
}
