// LinkScout background service worker
const CONTACTS_KEY = "contacts";
const NOTION_SETTINGS_KEY = "notion_sync_settings";
const NOTION_LOGS_KEY = "notion_sync_logs";
const NOTION_STATE_KEY = "notion_sync_state";
const NOTION_API_BASE = "https://api.notion.com/v1";
const NOTION_VERSION = "2022-06-28";
const SYNC_ALARM_NAME = "linkscout-notion-auto-sync";
const MAX_SYNC_RETRIES = 5;

const defaultSettings = {
  enabled: false,
  token: "",
  databaseId: "",
  syncOnSave: true,
  autoSync: true,
  syncIntervalMinutes: 15,
  propertySchema: {}
};

function nowIso() {
  return new Date().toISOString();
}

function asString(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function asObject(value) {
  return value && typeof value === "object" ? value : {};
}

function truncate(value, max = 1800) {
  return asString(value).slice(0, max);
}

function normalizeDateYmd(value) {
  const raw = asString(value).trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

function safeDate(value) {
  const ymd = normalizeDateYmd(value);
  if (!ymd) return null;
  return { date: { start: ymd } };
}

function safeSelect(name, fallback = "Unknown") {
  const value = asString(name).trim();
  return { select: { name: value || fallback } };
}

function safeRichText(value, max = 1800) {
  const text = truncate(value, max);
  return text ? [{ text: { content: text } }] : [];
}

async function getStorageValue(key, fallback) {
  const result = await chrome.storage.local.get([key]);
  return typeof result[key] === "undefined" ? fallback : result[key];
}

async function setStorageValue(key, value) {
  await chrome.storage.local.set({ [key]: value });
}

async function appendSyncLog(step, message, meta = {}, level = "info") {
  const logs = asArray(await getStorageValue(NOTION_LOGS_KEY, []));
  const entry = {
    id: `sync_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    at: nowIso(),
    level,
    step,
    message: `[NotionSync] ${message}`,
    meta
  };
  const next = [entry, ...logs].slice(0, 400);
  await setStorageValue(NOTION_LOGS_KEY, next);
}

function notionHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    "Notion-Version": NOTION_VERSION,
    "Content-Type": "application/json"
  };
}

async function notionRequest(path, method, token, payload) {
  const response = await fetch(`${NOTION_API_BASE}${path}`, {
    method,
    headers: notionHeaders(token),
    body: payload ? JSON.stringify(payload) : undefined
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errorMessage = asString(data?.message) || `Notion API error ${response.status}`;
    throw new Error(errorMessage);
  }

  return data;
}

async function getSyncSettings() {
  const saved = await getStorageValue(NOTION_SETTINGS_KEY, {});
  return {
    ...defaultSettings,
    ...saved,
    propertySchema: asObject(saved?.propertySchema),
    syncIntervalMinutes: Math.max(1, Number(saved?.syncIntervalMinutes || defaultSettings.syncIntervalMinutes))
  };
}

async function saveSyncSettings(settings) {
  const merged = {
    ...defaultSettings,
    ...settings,
    propertySchema: asObject(settings?.propertySchema),
    syncIntervalMinutes: Math.max(1, Number(settings?.syncIntervalMinutes || 15))
  };
  await setStorageValue(NOTION_SETTINGS_KEY, merged);
  return merged;
}

function normalizeContactForSync(raw) {
  const contact = asObject(raw);
  return {
    ...contact,
    id: asString(contact.id),
    name: asString(contact.name, "Unnamed"),
    profile_url: asString(contact.profile_url),
    note: asString(contact.note),
    why_saved: asString(contact.why_saved),
    company: asString(contact.company),
    experience_role: asString(contact.experience_role),
    company_stage: asString(contact.company_stage, "Scouting"),
    location: asString(contact.location),
    headline: asString(contact.headline),
    earning_potential: asString(contact.earning_potential, "Unknown"),
    next_follow_up_at: normalizeDateYmd(contact.next_follow_up_at),
    updated_at: asString(contact.updated_at),
    saved_at: asString(contact.saved_at),
    tags: asArray(contact.tags),
    notion_page_id: asString(contact.notion_page_id),
    sync_status: asString(contact.sync_status, "pending"),
    sync_error: asString(contact.sync_error),
    synced_to_notion_at: asString(contact.synced_to_notion_at),
    sync_retry_count: Number(contact.sync_retry_count || 0)
  };
}

async function getAllContacts() {
  const contacts = asArray(await getStorageValue(CONTACTS_KEY, []));
  return contacts.map(normalizeContactForSync);
}

async function saveAllContacts(contacts) {
  await setStorageValue(CONTACTS_KEY, contacts);
}

async function updateContactsById(states) {
  const updates = new Map((asArray(states)).map((item) => [asString(item.id), item]));
  const contacts = await getAllContacts();
  const next = contacts.map((contact) => {
    const state = updates.get(contact.id);
    if (!state) return contact;
    return {
      ...contact,
      sync_status: asString(state.sync_status, contact.sync_status),
      sync_error: asString(state.sync_error, ""),
      synced_to_notion_at: asString(state.synced_to_notion_at, contact.synced_to_notion_at),
      notion_page_id: asString(state.notion_page_id, contact.notion_page_id),
      sync_retry_count: Number(state.sync_retry_count ?? contact.sync_retry_count ?? 0),
      updated_at: nowIso()
    };
  });
  await saveAllContacts(next);
}

function isRetryableContact(contact) {
  if (contact.sync_status === "pending") return true;
  if (contact.sync_status === "error" && Number(contact.sync_retry_count || 0) < MAX_SYNC_RETRIES) return true;
  return false;
}

function getQueuedContacts(contacts) {
  return contacts
    .filter(isRetryableContact)
    .sort((a, b) => {
      const left = new Date(a.updated_at || a.saved_at || 0).getTime();
      const right = new Date(b.updated_at || b.saved_at || 0).getTime();
      if (left !== right) return left - right;
      return asString(a.id).localeCompare(asString(b.id));
    });
}

function extractPropertySchema(databaseResponse) {
  const properties = asObject(databaseResponse?.properties);
  const entries = Object.entries(properties).map(([name, info]) => [name, asString(info?.type)]);
  return Object.fromEntries(entries.filter(([, type]) => type));
}

function findPropertyName(propertySchema, preferredNames) {
  const names = Object.keys(propertySchema);
  for (const preferred of preferredNames) {
    const exact = names.find((name) => name === preferred);
    if (exact) return exact;
    const insensitive = names.find((name) => name.toLowerCase() === preferred.toLowerCase());
    if (insensitive) return insensitive;
  }
  return "";
}

function chooseProperty(propertySchema, preferredNames, acceptedTypes) {
  const name = findPropertyName(propertySchema, preferredNames);
  if (!name) return null;
  const type = propertySchema[name];
  if (!acceptedTypes.includes(type)) return null;
  return { name, type };
}

function buildMapping(propertySchema) {
  return {
    name: chooseProperty(propertySchema, ["Name", "Full Name"], ["title"]),
    profileUrl: chooseProperty(propertySchema, ["Profile URL", "URL", "LinkedIn URL"], ["url"]),
    company: chooseProperty(propertySchema, ["Company"], ["rich_text"]),
    role: chooseProperty(propertySchema, ["Role", "Recent Role"], ["rich_text"]),
    stage: chooseProperty(propertySchema, ["Stage"], ["select"]),
    priority: chooseProperty(propertySchema, ["Priority"], ["select"]),
    notes: chooseProperty(propertySchema, ["Notes", "Note"], ["rich_text"]),
    tags: chooseProperty(propertySchema, ["Tags"], ["multi_select"]),
    location: chooseProperty(propertySchema, ["Location"], ["rich_text"]),
    headline: chooseProperty(propertySchema, ["Headline"], ["rich_text"]),
    followUpDate: chooseProperty(propertySchema, ["Follow-up Date", "Follow Up Date"], ["date"]),
    lastUpdated: chooseProperty(propertySchema, ["Last Updated", "Updated At"], ["date"])
  };
}

async function ensurePropertySchema(settings) {
  const cached = asObject(settings.propertySchema);
  if (Object.keys(cached).length) return { settings, propertySchema: cached };

  const response = await notionRequest(`/databases/${settings.databaseId}`, "GET", settings.token);
  const propertySchema = extractPropertySchema(response);
  const saved = await saveSyncSettings({ ...settings, propertySchema });
  await appendSyncLog("schema:cached", "Cached database property schema.", {
    propertyCount: Object.keys(propertySchema).length
  });
  return { settings: saved, propertySchema };
}

function toNotionProperties(contact, mapping) {
  const properties = {};
  const tags = asArray(contact.tags).map((tag) => ({ name: asString(tag).trim() })).filter((tag) => tag.name);
  const notes = [truncate(contact.note, 800), truncate(contact.why_saved, 500)].filter(Boolean).join("\n\n");
  const priorityName = contact.earning_potential === "High" ? "High" : (contact.earning_potential === "Medium" ? "Medium" : "Low");

  if (mapping.name) {
    properties[mapping.name.name] = {
      title: [{ text: { content: truncate(contact.name || "Unnamed", 180) } }]
    };
  }
  if (mapping.profileUrl) {
    properties[mapping.profileUrl.name] = { url: contact.profile_url || null };
  }
  if (mapping.company) {
    properties[mapping.company.name] = { rich_text: safeRichText(contact.company, 180) };
  }
  if (mapping.role) {
    properties[mapping.role.name] = { rich_text: safeRichText(contact.experience_role, 180) };
  }
  if (mapping.stage) {
    properties[mapping.stage.name] = safeSelect(contact.company_stage, "Scouting");
  }
  if (mapping.priority) {
    properties[mapping.priority.name] = safeSelect(priorityName, "Low");
  }
  if (mapping.notes) {
    properties[mapping.notes.name] = { rich_text: safeRichText(notes, 1800) };
  }
  if (mapping.tags) {
    properties[mapping.tags.name] = { multi_select: tags.slice(0, 20) };
  }
  if (mapping.location) {
    properties[mapping.location.name] = { rich_text: safeRichText(contact.location, 180) };
  }
  if (mapping.headline) {
    properties[mapping.headline.name] = { rich_text: safeRichText(contact.headline, 240) };
  }
  if (mapping.followUpDate) {
    const followUp = safeDate(contact.next_follow_up_at);
    if (followUp) properties[mapping.followUpDate.name] = followUp;
  }
  if (mapping.lastUpdated) {
    const updated = safeDate(contact.updated_at || contact.saved_at);
    if (updated) properties[mapping.lastUpdated.name] = updated;
  }

  return properties;
}

async function findExistingPage(contact, settings, mapping) {
  if (contact.notion_page_id) {
    try {
      const page = await notionRequest(`/pages/${contact.notion_page_id}`, "GET", settings.token);
      return page;
    } catch {
      // fall back to URL match
    }
  }

  if (!mapping.profileUrl || !contact.profile_url) {
    return null;
  }

  const payload = {
    filter: {
      property: mapping.profileUrl.name,
      url: { equals: contact.profile_url }
    },
    page_size: 1
  };

  const result = await notionRequest(`/databases/${settings.databaseId}/query`, "POST", settings.token, payload);
  return asArray(result?.results)[0] || null;
}

async function syncContact(contact, settings, mapping, source) {
  await appendSyncLog("contact:start", `Sync started for ${contact.name || "Unnamed"}.`, {
    source,
    contactId: contact.id,
    syncStatus: contact.sync_status
  });

  if (!mapping.name) {
    throw new Error("Notion database is missing a title property mapped to Name.");
  }

  const properties = toNotionProperties(contact, mapping);
  if (!Object.keys(properties).length) {
    throw new Error("No compatible Notion properties were found for this database.");
  }

  const existing = await findExistingPage(contact, settings, mapping);
  if (existing?.id) {
    const updated = await notionRequest(`/pages/${existing.id}`, "PATCH", settings.token, { properties });
    await appendSyncLog("contact:updated", "Updated existing Notion page.", {
      source,
      contactId: contact.id,
      pageId: updated?.id || existing.id
    });
    return { status: "updated", pageId: updated?.id || existing.id };
  }

  const created = await notionRequest("/pages", "POST", settings.token, {
    parent: { database_id: settings.databaseId },
    properties
  });

  await appendSyncLog("contact:created", "Created new Notion page.", {
    source,
    contactId: contact.id,
    pageId: created?.id || ""
  });
  return { status: "created", pageId: created?.id || "" };
}

async function syncQueue(source = "manual") {
  let settings = await getSyncSettings();
  if (!settings.enabled) {
    await appendSyncLog("sync:skipped", "Sync skipped because Notion sync is disabled.", { source }, "warn");
    return { success: false, reason: "disabled" };
  }
  if (!settings.token || !settings.databaseId) {
    await appendSyncLog("sync:skipped", "Sync skipped because Notion token/database is missing.", { source }, "warn");
    return { success: false, reason: "missing_settings" };
  }

  const schemaResult = await ensurePropertySchema(settings);
  settings = schemaResult.settings;
  const mapping = buildMapping(schemaResult.propertySchema);

  const contacts = await getAllContacts();
  const queue = getQueuedContacts(contacts);
  await appendSyncLog("sync:batch-start", `Queue sync started (${queue.length} queued of ${contacts.length}).`, {
    source,
    queued: queue.length,
    total: contacts.length
  });

  let created = 0;
  let updated = 0;
  let failed = 0;
  const updates = [];

  for (const contact of queue) {
    try {
      const result = await syncContact(contact, settings, mapping, source);
      if (result.status === "created") created += 1;
      if (result.status === "updated") updated += 1;

      updates.push({
        id: contact.id,
        sync_status: "synced",
        sync_error: "",
        synced_to_notion_at: nowIso(),
        notion_page_id: result.pageId,
        sync_retry_count: 0
      });
    } catch (error) {
      failed += 1;
      const nextRetry = Number(contact.sync_retry_count || 0) + 1;
      updates.push({
        id: contact.id,
        sync_status: "error",
        sync_error: asString(error?.message, "Sync failed."),
        synced_to_notion_at: contact.synced_to_notion_at || "",
        notion_page_id: contact.notion_page_id || "",
        sync_retry_count: nextRetry
      });

      await appendSyncLog("contact:error", asString(error?.message, "Failed to sync contact."), {
        source,
        contactId: contact.id,
        retryCount: nextRetry
      }, "error");
    }
  }

  if (updates.length) {
    await updateContactsById(updates);
  }

  const remaining = getQueuedContacts(await getAllContacts()).length;
  const summary = {
    created,
    updated,
    failed,
    queued: queue.length,
    remaining,
    at: nowIso(),
    source
  };

  await setStorageValue(NOTION_STATE_KEY, summary);
  await appendSyncLog("sync:batch-complete", `Queue sync done. Created ${created}, updated ${updated}, failed ${failed}, remaining ${remaining}.`, summary);
  return { success: true, summary };
}

async function syncSingleContact(contactInput, source = "save") {
  let settings = await getSyncSettings();
  if (!settings.enabled) {
    await appendSyncLog("sync:single-skip", "Single-contact sync skipped (disabled).", { source }, "warn");
    return { success: false, reason: "disabled" };
  }
  if (!settings.token || !settings.databaseId) {
    await appendSyncLog("sync:single-skip", "Single-contact sync skipped (missing token/database).", { source }, "warn");
    return { success: false, reason: "missing_settings" };
  }

  const contactId = asString(contactInput?.id);
  const contacts = await getAllContacts();
  const contact = contacts.find((item) => item.id === contactId) || normalizeContactForSync(contactInput);
  if (!contact.id) {
    return { success: false, reason: "missing_contact_id" };
  }

  await updateContactsById([{ id: contact.id, sync_status: "pending", sync_error: "" }]);

  const schemaResult = await ensurePropertySchema(settings);
  settings = schemaResult.settings;
  const mapping = buildMapping(schemaResult.propertySchema);

  try {
    const result = await syncContact(contact, settings, mapping, source);
    await updateContactsById([{
      id: contact.id,
      sync_status: "synced",
      sync_error: "",
      synced_to_notion_at: nowIso(),
      notion_page_id: result.pageId,
      sync_retry_count: 0
    }]);

    await setStorageValue(NOTION_STATE_KEY, {
      at: nowIso(),
      source,
      lastContactId: contact.id,
      status: result.status
    });
    return { success: true, result };
  } catch (error) {
    const retryCount = Number(contact.sync_retry_count || 0) + 1;
    await updateContactsById([{
      id: contact.id,
      sync_status: "error",
      sync_error: asString(error?.message, "Single-contact sync failed."),
      sync_retry_count: retryCount
    }]);

    await appendSyncLog("sync:single-error", asString(error?.message, "Single-contact sync failed."), {
      source,
      contactId: contact.id,
      retryCount
    }, "error");
    return { success: false, reason: asString(error?.message, "sync_failed") };
  }
}

async function getSyncHealth() {
  const contacts = await getAllContacts();
  const synced = contacts.filter((c) => c.sync_status === "synced").length;
  const pending = contacts.filter((c) => c.sync_status === "pending").length;
  const error = contacts.filter((c) => c.sync_status === "error").length;
  const lastState = asObject(await getStorageValue(NOTION_STATE_KEY, {}));
  const logs = asArray(await getStorageValue(NOTION_LOGS_KEY, []));
  const lastError = logs.find((entry) => entry.level === "error");

  return {
    synced,
    pending,
    error,
    total: contacts.length,
    lastRun: lastState,
    lastError: lastError ? { at: lastError.at, message: lastError.message } : null
  };
}

async function scheduleAutoSync(settings) {
  await chrome.alarms.clear(SYNC_ALARM_NAME);
  if (!settings.enabled || !settings.autoSync) return;

  const periodInMinutes = Math.max(1, Number(settings.syncIntervalMinutes || 15));
  await chrome.alarms.create(SYNC_ALARM_NAME, { periodInMinutes });
  await appendSyncLog("sync:schedule", `Auto-sync scheduled every ${periodInMinutes} minute(s).`, {
    periodInMinutes
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  console.log("[Service Worker] LinkScout extension installed.");
  await scheduleAutoSync(await getSyncSettings());
});

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error("[Service Worker] side panel setup error", error));

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm?.name !== SYNC_ALARM_NAME) return;
  await appendSyncLog("sync:alarm", "Alarm fired. Running automatic queue sync.", {});
  await syncQueue("alarm");
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  (async () => {
    const type = asString(request?.type);

    if (type === "NOTION_GET_SETTINGS") {
      const settings = await getSyncSettings();
      sendResponse({ success: true, settings });
      return;
    }

    if (type === "NOTION_SAVE_SETTINGS") {
      const previous = await getSyncSettings();
      const incoming = asObject(request?.settings);
      const next = {
        ...previous,
        ...incoming,
        token: asString(incoming?.token || previous.token),
        databaseId: asString(incoming?.databaseId || previous.databaseId),
        syncIntervalMinutes: Math.max(1, Number(incoming?.syncIntervalMinutes || previous.syncIntervalMinutes || 15))
      };

      if (next.enabled && (!next.token || !next.databaseId)) {
        sendResponse({ success: false, error: "Token and Database ID are required before enabling sync." });
        return;
      }

      const saved = await saveSyncSettings(next);
      await appendSyncLog("settings:saved", "Notion sync settings updated.", {
        enabled: saved.enabled,
        autoSync: saved.autoSync,
        syncOnSave: saved.syncOnSave,
        syncIntervalMinutes: saved.syncIntervalMinutes
      });
      await scheduleAutoSync(saved);
      sendResponse({ success: true, settings: saved });
      return;
    }

    if (type === "NOTION_TEST_CONNECTION") {
      try {
        const settings = await getSyncSettings();
        if (!settings.token || !settings.databaseId) {
          sendResponse({ success: false, error: "Token and Database ID are required." });
          return;
        }

        const db = await notionRequest(`/databases/${settings.databaseId}`, "GET", settings.token);
        const propertySchema = extractPropertySchema(db);
        const saved = await saveSyncSettings({ ...settings, propertySchema });

        await appendSyncLog("settings:test", "Notion connection test succeeded.", {
          databaseId: settings.databaseId,
          propertyCount: Object.keys(propertySchema).length
        });
        sendResponse({ success: true, title: db?.title?.[0]?.plain_text || "Database connected", settings: saved });
      } catch (error) {
        await appendSyncLog("settings:test-error", asString(error?.message, "Connection test failed."), {}, "error");
        sendResponse({ success: false, error: asString(error?.message, "Connection test failed.") });
      }
      return;
    }

    if (type === "NOTION_SYNC_CONTACT") {
      const result = await syncSingleContact(request?.contact || {}, asString(request?.source, "save"));
      sendResponse(result);
      return;
    }

    if (type === "NOTION_SYNC_ALL") {
      const result = await syncQueue(asString(request?.source, "manual"));
      sendResponse(result);
      return;
    }

    if (type === "NOTION_GET_LOGS") {
      const logs = asArray(await getStorageValue(NOTION_LOGS_KEY, []));
      sendResponse({ success: true, logs });
      return;
    }

    if (type === "NOTION_CLEAR_LOGS") {
      await setStorageValue(NOTION_LOGS_KEY, []);
      sendResponse({ success: true });
      return;
    }

    if (type === "NOTION_GET_HEALTH") {
      const health = await getSyncHealth();
      sendResponse({ success: true, health });
      return;
    }

    sendResponse({ success: false, error: "Unsupported message type." });
  })().catch((error) => {
    sendResponse({ success: false, error: asString(error?.message, "Unknown background error") });
  });

  return true;
});