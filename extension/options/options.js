function safeString(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function setStatus(message, isError = false) {
  const status = document.getElementById("status");
  status.textContent = message;
  status.style.color = isError ? "#dc2626" : "#16a34a";
}

function sendWithRetry(payload) {
  const retryablePatterns = [
    /receiving end does not exist/i,
    /could not establish connection/i,
    /extension context invalidated/i
  ];

  return new Promise((resolve) => {
    let attempts = 0;
    const maxAttempts = 3;

    const dispatch = () => {
      attempts += 1;
      chrome.runtime.sendMessage(payload, (response) => {
        if (!chrome.runtime.lastError) {
          resolve(response || { success: false, error: "No response from background." });
          return;
        }

        const message = safeString(chrome.runtime.lastError.message, "Unknown runtime error");
        const retryable = retryablePatterns.some((pattern) => pattern.test(message));
        if (retryable && attempts < maxAttempts) {
          setTimeout(dispatch, 200 * attempts);
          return;
        }

        resolve({ success: false, error: message });
      });
    };

    dispatch();
  });
}

function getFormSettings() {
  return {
    token: safeString(document.getElementById("token").value).trim(),
    databaseId: safeString(document.getElementById("databaseId").value).trim(),
    enabled: Boolean(document.getElementById("enabled").checked),
    autoSync: Boolean(document.getElementById("autoSync").checked),
    syncOnSave: Boolean(document.getElementById("syncOnSave").checked),
    syncIntervalMinutes: Math.max(1, Number(document.getElementById("interval").value || 15))
  };
}

function applySettings(settings) {
  document.getElementById("token").value = safeString(settings?.token);
  document.getElementById("databaseId").value = safeString(settings?.databaseId);
  document.getElementById("enabled").checked = Boolean(settings?.enabled);
  document.getElementById("autoSync").checked = Boolean(settings?.autoSync);
  document.getElementById("syncOnSave").checked = Boolean(settings?.syncOnSave);
  document.getElementById("interval").value = String(Number(settings?.syncIntervalMinutes || 15));
}

async function loadSettings() {
  const result = await sendWithRetry({ type: "NOTION_GET_SETTINGS" });
  if (!result?.success) {
    setStatus(`Could not load settings: ${safeString(result?.error)}`, true);
    return;
  }

  applySettings(result.settings || {});
}

async function onSave() {
  const settings = getFormSettings();
  if (settings.enabled && (!settings.token || !settings.databaseId)) {
    setStatus("Token and Database ID are required before enabling sync.", true);
    return;
  }

  setStatus("Saving settings...");
  const result = await sendWithRetry({ type: "NOTION_SAVE_SETTINGS", settings });
  if (!result?.success) {
    setStatus(`Save failed: ${safeString(result?.error)}`, true);
    return;
  }

  applySettings(result.settings || settings);
  setStatus("Settings saved.");
}

async function onTest() {
  setStatus("Testing connection...");
  const result = await sendWithRetry({ type: "NOTION_TEST_CONNECTION" });
  if (!result?.success) {
    setStatus(`Connection failed: ${safeString(result?.error)}`, true);
    return;
  }

  if (result?.settings) {
    applySettings(result.settings);
  }
  setStatus(`Connected: ${safeString(result?.title, "Database reachable")}`);
}

async function onHealth() {
  setStatus("Reading sync health...");
  const result = await sendWithRetry({ type: "NOTION_GET_HEALTH" });
  if (!result?.success) {
    setStatus(`Health read failed: ${safeString(result?.error)}`, true);
    return;
  }

  const health = result.health || {};
  setStatus(`Health: synced ${health.synced || 0}, pending ${health.pending || 0}, error ${health.error || 0}.`);
}

document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("save").addEventListener("click", onSave);
  document.getElementById("test").addEventListener("click", onTest);
  document.getElementById("health").addEventListener("click", onHealth);
  await loadSettings();
});
