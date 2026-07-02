// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.panel').forEach(p => {
      p.classList.toggle('active', p.id === `panel-${target}`);
    });
    if (target === 'history') updateHistoryPanel();
    if (target === 'settings') loadSettingsForm();
  });
});

// --- Settings form ---
function loadSettingsForm() {
  document.getElementById('set-work').value = state.settings.work;
  document.getElementById('set-short').value = state.settings.shortBreak;
  document.getElementById('set-long').value = state.settings.longBreak;
  document.getElementById('set-interval').value = state.settings.longBreakInterval;
  document.getElementById('set-sound').checked = state.settings.soundEnabled;
  document.getElementById('set-notify').checked = state.settings.notificationEnabled;
}

async function saveSettings() {
  const settings = {
    work: parseInt(document.getElementById('set-work').value) || 25,
    shortBreak: parseInt(document.getElementById('set-short').value) || 5,
    longBreak: parseInt(document.getElementById('set-long').value) || 15,
    longBreakInterval: parseInt(document.getElementById('set-interval').value) || 4,
    soundEnabled: document.getElementById('set-sound').checked,
    notificationEnabled: document.getElementById('set-notify').checked
  };

  await window.electronAPI.saveSettings(settings);
  applySettings(settings);
}

document.getElementById('btn-save-settings').addEventListener('click', saveSettings);
