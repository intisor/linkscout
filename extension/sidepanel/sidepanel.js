// State
let currentProfile = null;
let allContacts = [];
let lastCapturePayload = null;
let importAudits = [];
let notionSettings = null;

document.addEventListener("DOMContentLoaded", async () => {
  console.log("LinkScout Side Panel loaded.");

  const capturePanel = document.getElementById("capture-panel");
  const saveBtn = document.getElementById("save-btn");
  const saveStatus = document.getElementById("save-status");
  const searchInput = document.getElementById("search-input");
  const filterTag = document.getElementById("filter-tag");
  const sortBy = document.getElementById("sort-by");
  const exportBtn = document.getElementById("export-btn");
  const importBtn = document.getElementById("import-btn");
  const importConnectionsBtn = document.getElementById("import-connections-btn");
  const importInput = document.getElementById("import-input");
  const importMode = document.getElementById("import-mode");
  const refreshCaptureBtn = document.getElementById("refresh-capture-btn");
  const inspectPayloadBtn = document.getElementById("inspect-payload-btn");
  const copyPayloadBtn = document.getElementById("copy-payload-btn");
  const payloadDebug = document.getElementById("payload-debug");
  const captureStatus = document.getElementById("capture-status");
  const importStatus = document.getElementById("import-status");
  const importAuditList = document.getElementById("import-audit-list");
  const previewName = document.getElementById("preview-name");
  const previewHeadline = document.getElementById("preview-headline");
  const previewRole = document.getElementById("preview-role");
  const previewCompany = document.getElementById("preview-company");
  const previewCompanyLink = document.getElementById("preview-company-link");
  const previewStage = document.getElementById("preview-stage");
  const previewNote = document.getElementById("preview-note");
  const previewWhySaved = document.getElementById("preview-why-saved");
  const previewFollowUp = document.getElementById("preview-follow-up");
  const previewPlaybook = document.getElementById("preview-playbook");
  const previewIntroStatus = document.getElementById("preview-intro-status");
  const previewIntroTarget = document.getElementById("preview-intro-target");
  const previewEarning = document.getElementById("preview-earning");
  const previewCredibility = document.getElementById("preview-credibility");
  const previewPostedAlert = document.getElementById("preview-posted-alert");
  const previewRadar = document.getElementById("preview-radar");
  const previewWur = document.getElementById("preview-wur");
  const previewDmBucket = document.getElementById("preview-dm-bucket");
  const previewDmStatus = document.getElementById("preview-dm-status");
  const previewDmDraft = document.getElementById("preview-dm-draft");
  const rotateDmBtn = document.getElementById("rotate-dm-btn");
  const copyDmBtn = document.getElementById("copy-dm-btn");
  const markDmSentBtn = document.getElementById("mark-dm-sent-btn");
  const dmActionStatus = document.getElementById("dm-action-status");
  const filterBucket = document.getElementById("filter-bucket");
  const filterDmStatus = document.getElementById("filter-dm-status");
  const statDmToday = document.getElementById("stat-dm-today");
  const statDmHour = document.getElementById("stat-dm-hour");
  const statPace = document.getElementById("stat-pace");
  const integrityList = document.getElementById("integrity-list");
  const memoryLaneList = document.getElementById("memory-lane-list");
  const followupRadarList = document.getElementById("followup-radar-list");
  const priorityQueueList = document.getElementById("priority-queue-list");
  const companyTimelineList = document.getElementById("company-timeline-list");
  const weeklyWinsList = document.getElementById("weekly-wins-list");
  const notionToken = document.getElementById("notion-token");
  const notionDatabaseId = document.getElementById("notion-database-id");
  const notionEnabled = document.getElementById("notion-enabled");
  const notionAutoSync = document.getElementById("notion-auto-sync");
  const notionSyncOnSave = document.getElementById("notion-sync-on-save");
  const notionInterval = document.getElementById("notion-interval");
  const notionSaveSettingsBtn = document.getElementById("notion-save-settings");
  const notionTestConnectionBtn = document.getElementById("notion-test-connection");
  const notionSyncNowBtn = document.getElementById("notion-sync-now");
  const notionClearLogsBtn = document.getElementById("notion-clear-logs");
  const notionSyncStatus = document.getElementById("notion-sync-status");
  const notionLogList = document.getElementById("notion-log-list");

  let activeDmVariant = 0;

  const DM_BUCKET_LABELS = {
    A_RECRUITER: "A · Recruiter",
    B_FOUNDER: "B · Founder",
    C_PEER: "C · Peer Dev",
    D_REFERRAL: "D · Referral",
    UNASSIGNED: "Unassigned"
  };

  const DM_STATUS_LABELS = {
    NOT_SENT: "Not Sent",
    SENT: "Sent",
    FOLLOWUP_1: "Follow-Up 1",
    FOLLOWUP_2: "Follow-Up 2",
    REPLIED: "Replied",
    BOOKED: "Booked",
    CLOSED: "Closed"
  };

  await refreshDashboard();
  await refreshImportAudits();
  await loadNotionSettings();
  await refreshNotionLogs();
  await checkActiveTab();

  function safeString(value, fallback = "") {
    return typeof value === "string" ? value : fallback;
  }

  function setNotionStatus(message, isError = false) {
    if (!notionSyncStatus) return;
    notionSyncStatus.innerText = message;
    notionSyncStatus.style.color = isError ? "#dc2626" : "#16a34a";
  }

  function sendBackgroundMessage(payload) {
    const maxAttempts = 3;
    const retryablePatterns = [
      /receiving end does not exist/i,
      /could not establish connection/i,
      /extension context invalidated/i
    ];

    return new Promise((resolve) => {
      let attempts = 0;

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

  function renderNotionSettings(settings) {
    notionSettings = settings || notionSettings;
    const current = notionSettings || {};
    notionToken.value = safeString(current.token);
    notionDatabaseId.value = safeString(current.databaseId);
    notionEnabled.checked = Boolean(current.enabled);
    notionAutoSync.checked = Boolean(current.autoSync);
    notionSyncOnSave.checked = Boolean(current.syncOnSave);
    notionInterval.value = String(Number(current.syncIntervalMinutes || 15));
  }

  async function loadNotionSettings() {
    const result = await sendBackgroundMessage({ type: "NOTION_GET_SETTINGS" });
    if (!result?.success) {
      setNotionStatus(`Failed to load Notion settings: ${safeString(result?.error) || "Unknown error"}`, true);
      return;
    }
    renderNotionSettings(result.settings || {});
  }

  function renderNotionLogs(logs) {
    if (!notionLogList) return;
    notionLogList.innerHTML = "";

    const list = Array.isArray(logs) ? logs : [];
    if (!list.length) {
      notionLogList.innerHTML = "<p class='empty-hint'>No sync logs yet.</p>";
      return;
    }

    list.slice(0, 50).forEach((entry) => {
      const row = document.createElement("div");
      row.className = "sync-log-item";
      const when = new Date(entry.at).toLocaleTimeString();
      const level = safeString(entry.level || "info").toUpperCase();
      const step = safeString(entry.step || "sync");
      const msg = safeString(entry.message || "");
      row.textContent = `[${when}] ${level} ${step} - ${msg}`;
      notionLogList.appendChild(row);
    });
  }

  async function refreshNotionLogs() {
    const result = await sendBackgroundMessage({ type: "NOTION_GET_LOGS" });
    if (result?.success) {
      renderNotionLogs(result.logs || []);
    }
  }

  function safeDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function dateToInputValue(value) {
    const date = safeDate(value);
    if (!date) return "";
    return date.toISOString().slice(0, 10);
  }

  function sanitizeCompany(value) {
    const normalized = safeString(value).replace(/\s+/g, " ").trim();
    if (!normalized) return "—";
    const firstChunk = normalized.split(/[·•|]/)[0].trim();
    if (!firstChunk) return "—";
    if (/^(?:…|\.\.\.)\s*more$|^more$|^show all$|^show job$/i.test(firstChunk)) return "—";
    return firstChunk.replace(/[\-–—|]+$/g, "").trim() || "—";
  }

  function sanitizeCompanyUrl(value) {
    const normalized = safeString(value).trim();
    if (!normalized) return "";
    try {
      const url = new URL(normalized);
      const clean = `${url.origin}${url.pathname}`;
      if (/^https:\/\/(www\.)?linkedin\.com\/(company|school)\//i.test(clean)) {
        return clean;
      }
      return "";
    } catch {
      return "";
    }
  }

  function sanitizeHeadline(value) {
    const normalized = safeString(value).replace(/\s+/g, " ").trim();
    if (!normalized) return "—";
    return normalized
      .replace(/\s*[-–—]?\s*[·•]\s*[-–—]?\s*/g, " | ")
      .replace(/\s*\|\s*/g, " | ")
      .replace(/(\s\|\s)+/g, " | ")
      .replace(/^[\|\-–—\s]+|[\|\-–—\s]+$/g, "")
      .trim() || "—";
  }

  function sanitizeLocation(value) {
    const normalized = safeString(value).replace(/\s+/g, " ").trim();
    if (!normalized) return "—";
    return normalized
      .replace(/\bcontact info\b/i, "")
      .replace(/[\-–—|]+$/g, "")
      .trim() || "—";
  }

  function toCredibilityArray(textOrList) {
    if (Array.isArray(textOrList)) {
      return textOrList.map((entry) => safeString(entry).trim()).filter(Boolean).slice(0, 20);
    }
    return safeString(textOrList)
      .split("\n")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .slice(0, 20);
  }

  function inferDomain(contact) {
    if (safeString(contact.domain).trim()) return safeString(contact.domain).trim();
    const company = safeString(contact.company).trim();
    if (!company || company === "—") return "general";
    return company.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "general";
  }

  function firstNameOf(fullName) {
    const clean = safeString(fullName).trim();
    if (!clean || clean === "—") return "there";
    return clean.split(/\s+/)[0];
  }

  function isFollowUpDue(contact) {
    if (contact.dm_status !== "SENT" && contact.dm_status !== "FOLLOWUP_1") return false;
    const refIso = contact.dm_status === "FOLLOWUP_1"
      ? (contact.dm_last_followup_at || contact.dm_sent_at)
      : contact.dm_sent_at;
    if (!refIso) return false;
    const daysSince = (Date.now() - new Date(refIso).getTime()) / (1000 * 60 * 60 * 24);
    return daysSince >= 3;
  }

  function buildPersonalizedDm(contact, bucket, variant = 0, status = "NOT_SENT") {
    const first = firstNameOf(contact?.name);
    const company = contact?.company && contact.company !== "—" ? contact.company : "";
    const atCompany = company ? ` at ${company}` : "";
    const v = Math.abs(Number(variant || 0)) % 2;

    if (status === "SENT" || isFollowUpDue(contact)) {
      return v === 0
        ? `Hey ${first}, just checking you saw my last note. No rush at all — if nothing fits right now, appreciate you keeping me in mind.`
        : `Hi ${first}, quick follow-up on my earlier message. Happy to send my 1-page CV (intitech.dev/cv/) if anything relevant comes across your desk.`;
    }

    if (status === "FOLLOWUP_1") {
      return `Last nudge from me, ${first} — appreciate your time either way. Here is my systems portfolio if it's ever useful: https://intitech.dev/work/`;
    }

    switch (bucket) {
      case "A_RECRUITER":
        return v === 0
          ? `Hey ${first}, thanks for connecting. I'm a .NET & Blazor developer in Nigeria (WAT, UTC+1 — full EU/UK overlap, US mornings) building offline-first systems. Two products are live (zikfash.com, viidii.app). Open to remote junior/entry .NET roles — happy to share my CV (intitech.dev/cv/) if anything fits.`
          : `Hi ${first}, good connecting! I saw your recruiting focus${atCompany}. I build C# / .NET 10 & SQLite offline-first systems (intitech.dev/work/) with full EU/UK overlap (UTC+1). If you have remote junior .NET or full-stack roles open, I'd love to send my 1-page CV: intitech.dev/cv/`;
      case "B_FOUNDER":
        return v === 0
          ? `Hey ${first}, good connecting — love what you're building${atCompany}. I'm a software engineer in Akure (UTC+1) working in C# / .NET 10, SQLite, and offline-first systems (intitech.dev/work/). Looking for a remote junior .NET/backend role right now — would appreciate staying on your radar.`
          : `Hi ${first}, thanks for connecting! I build offline-first C# / .NET systems for businesses dealing with messy networks and paper records (intitech.dev/work/). Currently open to remote junior backend roles (UTC+1) — happy to stay in touch if your team or network ever needs an extra pair of hands.`;
      case "C_PEER":
        return v === 0
          ? `Hey ${first}, thanks for connecting! I'm a .NET / Blazor developer based in Nigeria (intitech.dev/work/). Currently hunting for a remote junior .NET or backend role (UTC+1). If your team${atCompany} ever has an entry-level opening, I'd love a pointer.`
          : `Hi ${first}, good to connect with another engineer! I build C# / .NET offline-first apps (zikfash.com, viidii.app) and I'm looking for a remote junior backend/full-stack role (UTC+1). Always happy to swap notes on architecture or hear about openings${atCompany}.`;
      case "D_REFERRAL":
      default:
        return v === 0
          ? `Hey ${first}, good to connect! I'm a software engineer in Akure (intitech.dev). I'm looking for a remote junior .NET/backend role (intitech.dev/cv/) and also helping businesses replace paper attendance/record books with offline software (intitech.dev/paperless.html). If you spot anyone hiring or tired of paper logs, send them my way.`
          : `Hi ${first}, thanks for connecting! Quick intro: I build offline-first .NET software (intitech.dev/work/) and help Nigerian businesses go paperless (intitech.dev/paperless.html). Open to remote junior dev roles right now if you ever hear of anything.`;
    }
  }

  async function refreshPaceBanner() {
    if (!statDmToday || !statDmHour || !statPace) return;
    const stats = await StorageManager.getDmPaceStats();
    statDmToday.innerText = stats.today;
    statDmHour.innerText = stats.lastHour;
    statPace.classList.remove("pace-warn", "pace-limit");
    if (stats.today >= stats.dayCap || stats.lastHour >= stats.hourCap) {
      statPace.classList.add("pace-limit");
    } else if (stats.today >= 35 || stats.lastHour >= 11) {
      statPace.classList.add("pace-warn");
    }
  }

  function normalizeContact(contact) {
    return {
      ...contact,
      name: safeString(contact.name) || "—",
      headline: sanitizeHeadline(contact.headline) || "—",
      experience_role: sanitizeHeadline(contact.experience_role) || "—",
      company: sanitizeCompany(contact.company) || "—",
      company_url: sanitizeCompanyUrl(contact.company_url),
      location: sanitizeLocation(contact.location) || "—",
      profile_url: safeString(contact.profile_url),
      company_stage: safeString(contact.company_stage) || "Scouting",
      dm_bucket: safeString(contact.dm_bucket) || inferDmBucket(contact.headline, contact.experience_role),
      dm_status: safeString(contact.dm_status) || "NOT_SENT",
      dm_sent_at: safeString(contact.dm_sent_at),
      dm_last_followup_at: safeString(contact.dm_last_followup_at),
      dm_variant: Number(contact.dm_variant || 0),
      note: safeString(contact.note).slice(0, 500),
      why_saved: safeString(contact.why_saved).slice(0, 280),
      next_follow_up_at: safeString(contact.next_follow_up_at),
      outreach_playbook: safeString(contact.outreach_playbook) || "Warm Intro",
      intro_status: safeString(contact.intro_status) || "Not Requested",
      intro_target: safeString(contact.intro_target).slice(0, 120),
      earning_potential: safeString(contact.earning_potential) || "Unknown",
      credibility_log: toCredibilityArray(contact.credibility_log),
      posted_signal_at: safeString(contact.posted_signal_at),
      radar_region: safeString(contact.radar_region) || "GLOBAL",
      wur_track: safeString(contact.wur_track) || "None",
      domain: inferDomain(contact),
      timeline_events: Array.isArray(contact.timeline_events) ? contact.timeline_events : [],
      tags: Array.isArray(contact.tags) ? contact.tags : [],
      saved_at: safeString(contact.saved_at),
      updated_at: safeString(contact.updated_at),
      last_visited: safeString(contact.last_visited)
    };
  }

  function parseImportPayload(payload) {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.contacts)) return payload.contacts;
    if (Array.isArray(payload?.items)) return payload.items;
    return [];
  }

  function setImportStatus(message) {
    if (importStatus) importStatus.innerText = message;
  }

  function formatImportMode(mode) {
    if (mode === "skip") return "Skip Existing";
    if (mode === "replace") return "Replace Existing";
    return "Merge Existing";
  }

  function isLinkedInProfileUrl(url) {
    return /^https?:\/\/(www\.)?linkedin\.com\/in\//i.test(safeString(url));
  }

  function hasProfileSignal(profile) {
    const name = safeString(profile?.name).trim();
    const hasSecondary = [profile?.headline, profile?.company, profile?.location, profile?.about]
      .map((v) => safeString(v).trim())
      .some((v) => v && v !== "—");
    return name && name !== "—" && hasSecondary;
  }

  function setCaptureBusy(isBusy, text = "") {
    refreshCaptureBtn.disabled = isBusy;
    saveBtn.disabled = isBusy;
    if (text) captureStatus.innerText = text;
  }

  function extractChecklistIssues(contact) {
    const issues = [];
    if (!contact.tags.length) issues.push("missing tags");
    if (!contact.note.trim()) issues.push("missing note");
    if (!contact.why_saved.trim()) issues.push("missing why saved");
    if (!contact.next_follow_up_at) issues.push("missing follow-up date");
    return issues;
  }

  function computeOpportunityScore(contact) {
    let score = 20;
    score += Math.min(contact.tags.length * 8, 24);
    if (contact.note.trim()) score += 10;
    if (contact.why_saved.trim()) score += 10;
    if (contact.next_follow_up_at) {
      const follow = safeDate(contact.next_follow_up_at);
      if (follow) {
        const days = Math.floor((follow.getTime() - Date.now()) / 86400000);
        if (days <= 14) score += 12;
      }
    }
    if (contact.intro_status === "Accepted") score += 12;
    if (contact.earning_potential === "High") score += 10;
    if (contact.earning_potential === "Medium") score += 5;
    score += Math.min(contact.credibility_log.length * 4, 12);
    if (contact.wur_track === "Active") score += 10;
    if (contact.radar_region === "NIGERIA" || contact.radar_region === "AFRICA") score += 5;
    return Math.max(0, Math.min(100, score));
  }

  function renderInsightList(target, lines) {
    if (!target) return;
    if (!lines.length) {
      target.innerHTML = "<p class='empty-hint'>No items yet.</p>";
      return;
    }
    const ul = document.createElement("ul");
    ul.className = "insight-list";
    lines.forEach((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      ul.appendChild(li);
    });
    target.innerHTML = "";
    target.appendChild(ul);
  }

  function renderImportAudits() {
    if (!importAuditList) return;
    importAuditList.innerHTML = "";

    if (!importAudits.length) {
      importAuditList.innerHTML = "<p class='empty-hint'>No import runs yet.</p>";
      return;
    }

    importAudits.forEach((audit) => {
      const row = document.createElement("div");
      row.className = "contact-card";
      row.style.marginBottom = "8px";

      const date = new Date(audit.timestamp);
      const header = document.createElement("p");
      header.className = "text-secondary text-sm";
      header.textContent = `${date.toLocaleString()} • ${formatImportMode(audit.mode)}`;

      const stats = document.createElement("p");
      stats.textContent = `Added ${audit.inserted}, Updated ${audit.updated}, Skipped ${audit.skipped}, Invalid ${audit.invalid}`;

      const meta = document.createElement("p");
      meta.className = "text-secondary text-sm";
      const name = audit.fileName ? `File: ${audit.fileName}` : "File: —";
      meta.textContent = `${name} • Total contacts: ${audit.totalAfterImport}`;

      row.appendChild(header);
      row.appendChild(stats);
      row.appendChild(meta);
      importAuditList.appendChild(row);
    });
  }

  async function refreshImportAudits() {
    importAudits = await StorageManager.getImportAudits();
    renderImportAudits();
  }

  async function checkActiveTab() {
    let tab;
    try {
      [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    } catch (error) {
      capturePanel.style.display = "none";
      previewName.innerText = "Could not read current tab. Ensure Tabs permission is enabled.";
      console.warn("LinkScout: tabs.query failed", error);
      return;
    }

    if (tab && isLinkedInProfileUrl(tab.url)) {
      capturePanel.style.display = "block";
      await captureProfileFromTab(tab.id);
    } else {
      capturePanel.style.display = "none";
    }
  }

  async function captureProfileFromTab(tabId, forceRefresh = false) {
    previewName.innerText = "Reading profile...";
    previewHeadline.innerText = "";
    previewRole.innerText = "";
    previewCompany.innerText = "";
    previewCompanyLink.innerText = "";
    setCaptureBusy(true, forceRefresh ? "Refreshing profile capture..." : "Reading profile capture...");

    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["content/selectors.js", "content/content.js"]
      });
    } catch (err) {
      console.log("Scripts might already be injected.", err);
    }

    const response = await new Promise((resolve) => {
      chrome.tabs.sendMessage(
        tabId,
        {
          type: "CAPTURE_PROFILE",
          forceRefresh,
          debug: false,
          attempts: forceRefresh ? 12 : 6,
          delayMs: 350
        },
        (result) => {
          if (chrome.runtime.lastError) {
            resolve({ success: false, error: chrome.runtime.lastError.message });
            return;
          }
          resolve(result || { success: false });
        }
      );
    });

    if (response && response.success) {
      lastCapturePayload = response;
      currentProfile = normalizeContact(response.data || {});
      renderPreview(currentProfile);

      if (hasProfileSignal(currentProfile)) {
        saveBtn.disabled = false;
        captureStatus.innerText = response?.meta?.ready
          ? "Profile captured."
          : "Partial profile captured. You can refresh to improve it.";
      } else {
        currentProfile = null;
        saveBtn.disabled = true;
        captureStatus.innerText = "Profile still loading on LinkedIn. Click Refresh Capture in 1-2 seconds.";
      }

      refreshCaptureBtn.disabled = false;
      return;
    }

    previewName.innerText = "Unable to read profile fields yet.";
    previewHeadline.innerText = "Click Refresh Capture after the profile fully loads.";
    previewRole.innerText = "";
    previewCompany.innerText = "— • —";
    previewCompanyLink.innerText = "";
    currentProfile = null;
    saveBtn.disabled = true;
    refreshCaptureBtn.disabled = false;
    captureStatus.innerText = "Capture failed. Reload LinkedIn profile, then click Refresh Capture.";
  }

  function renderPreview(profile) {
    previewName.innerText = profile.name;
    previewHeadline.innerText = profile.headline;
    previewRole.innerText = profile.experience_role && profile.experience_role !== "—"
      ? `Recent role: ${profile.experience_role}`
      : "Recent role: —";
    previewCompany.innerText = `${profile.company} • ${safeString(profile.location) || "—"}`;
    const companyUrl = sanitizeCompanyUrl(profile.company_url);
    if (companyUrl) {
      previewCompanyLink.textContent = "Open company page";
      previewCompanyLink.style.textDecoration = "underline";
      previewCompanyLink.style.cursor = "pointer";
      previewCompanyLink.onclick = () => chrome.tabs.create({ url: companyUrl });
    } else {
      previewCompanyLink.textContent = "";
      previewCompanyLink.style.textDecoration = "none";
      previewCompanyLink.style.cursor = "default";
      previewCompanyLink.onclick = null;
    }

    const existing = allContacts.find((c) => c.profile_url && c.profile_url === profile.profile_url);
    if (existing) {
      previewNote.value = safeString(existing.note);
      previewWhySaved.value = safeString(existing.why_saved);
      previewFollowUp.value = dateToInputValue(existing.next_follow_up_at);
      previewPlaybook.value = safeString(existing.outreach_playbook) || "Warm Intro";
      previewIntroStatus.value = safeString(existing.intro_status) || "Not Requested";
      previewIntroTarget.value = safeString(existing.intro_target);
      previewEarning.value = safeString(existing.earning_potential) || "Unknown";
      previewCredibility.value = (existing.credibility_log || []).join("\n");
      previewPostedAlert.checked = Boolean(existing.posted_signal_at);
      previewRadar.value = safeString(existing.radar_region) || "GLOBAL";
      previewWur.value = safeString(existing.wur_track) || "None";
      previewStage.value = safeString(existing.company_stage) || "Scouting";
      previewDmBucket.value = safeString(existing.dm_bucket) || inferDmBucket(profile.headline, profile.experience_role);
      previewDmStatus.value = safeString(existing.dm_status) || "NOT_SENT";
      activeDmVariant = Number(existing.dm_variant || 0);
      previewDmDraft.value = buildPersonalizedDm(existing, previewDmBucket.value, activeDmVariant, previewDmStatus.value);

      document.querySelectorAll(".tags-container input[type='checkbox']").forEach((cb) => {
        cb.checked = (existing.tags || []).includes(cb.value);
      });

      currentProfile.id = existing.id;
      currentProfile.saved_at = existing.saved_at;
      currentProfile.timeline_events = existing.timeline_events || [];
      saveBtn.innerText = "Update Contact";
    } else {
      previewNote.value = "";
      previewWhySaved.value = "";
      previewFollowUp.value = "";
      previewPlaybook.value = "Warm Intro";
      previewIntroStatus.value = "Not Requested";
      previewIntroTarget.value = "";
      previewEarning.value = "Unknown";
      previewCredibility.value = "";
      previewPostedAlert.checked = false;
      previewRadar.value = "GLOBAL";
      previewWur.value = "None";
      previewStage.value = "Scouting";
      previewDmBucket.value = inferDmBucket(profile.headline, profile.experience_role);
      previewDmStatus.value = "NOT_SENT";
      activeDmVariant = Math.floor(Math.random() * 2);
      previewDmDraft.value = buildPersonalizedDm(profile, previewDmBucket.value, activeDmVariant, "NOT_SENT");
      document.querySelectorAll(".tags-container input[type='checkbox']").forEach((cb) => {
        cb.checked = false;
      });
      saveBtn.innerText = "Save Contact";
    }
  }

  async function refreshDashboard() {
    allContacts = (await StorageManager.getAllContacts()).map(normalizeContact);
    document.getElementById("stat-total").innerText = allContacts.length;
    await refreshPaceBanner();
    renderContactList();
    renderIntegrityCheck();
    renderMemoryLane();
    renderFollowUpRadar();
    renderPriorityQueue();
    renderCompanyTimeline();
    renderWeeklyWins();
  }

  function renderContactList() {
    const listEl = document.getElementById("contact-list");
    listEl.innerHTML = "";

    const query = safeString(searchInput.value).toLowerCase();
    const activeTag = filterTag.value;
    const activeBucket = filterBucket ? filterBucket.value : "ALL";
    const activeDmStatus = filterDmStatus ? filterDmStatus.value : "ALL";
    const activeSort = sortBy.value;

    let filtered = allContacts.filter((c) => {
      const name = safeString(c.name).toLowerCase();
      const company = safeString(c.company).toLowerCase();
      const headline = safeString(c.headline).toLowerCase();
      const role = safeString(c.experience_role).toLowerCase();
      const matchSearch = name.includes(query) || company.includes(query) || headline.includes(query) || role.includes(query);
      const matchTag = activeTag === "ALL" || (c.tags || []).includes(activeTag);
      const matchBucket = activeBucket === "ALL" || c.dm_bucket === activeBucket;
      const matchDm = activeDmStatus === "ALL"
        || (activeDmStatus === "FOLLOWUP_DUE" ? isFollowUpDue(c) : c.dm_status === activeDmStatus);
      return matchSearch && matchTag && matchBucket && matchDm;
    });

    filtered.sort((a, b) => {
      if (activeSort === "date_desc") return new Date(b.saved_at) - new Date(a.saved_at);
      if (activeSort === "date_asc") return new Date(a.saved_at) - new Date(b.saved_at);
      if (activeSort === "name_asc") return a.name.localeCompare(b.name);
      return 0;
    });

    filtered.forEach((contact) => {
      const card = document.createElement("div");
      card.className = "contact-card";

      const topRow = document.createElement("div");
      topRow.style.display = "flex";
      topRow.style.justifyContent = "space-between";

      const title = document.createElement("h4");
      title.setAttribute("data-url", contact.profile_url || "");
      title.textContent = contact.name || "—";

      const date = document.createElement("span");
      date.style.fontSize = "10px";
      date.style.color = "#999";
      date.textContent = new Date(contact.saved_at).toLocaleDateString();

      topRow.appendChild(title);
      topRow.appendChild(date);

      const headline = document.createElement("p");
      headline.textContent = contact.headline || "—";

      const role = document.createElement("p");
      role.className = "text-secondary text-sm";
      role.textContent = contact.experience_role && contact.experience_role !== "—"
        ? `Recent role: ${contact.experience_role}`
        : "Recent role: —";

      const company = document.createElement("p");
      company.className = "text-company";
      company.style.marginTop = "4px";
      company.textContent = `${contact.company || "—"} • Stage: ${contact.company_stage || "Scouting"}`;

      const scoreLine = document.createElement("p");
      scoreLine.className = "text-secondary text-sm";
      scoreLine.style.marginTop = "4px";
      const score = computeOpportunityScore(contact);
      const followUpText = contact.next_follow_up_at ? `Follow-up: ${dateToInputValue(contact.next_follow_up_at)}` : "Follow-up: not set";
      scoreLine.innerHTML = `<span class='score-chip'>Score ${score}</span> • ${followUpText}`;

      const companyLink = document.createElement("p");
      companyLink.className = "text-secondary text-sm";
      companyLink.style.marginTop = "4px";
      if (contact.company_url) {
        const companyAnchor = document.createElement("a");
        companyAnchor.href = "#";
        companyAnchor.textContent = "Open company page";
        companyAnchor.addEventListener("click", (event) => {
          event.preventDefault();
          chrome.tabs.create({ url: contact.company_url });
        });
        companyLink.appendChild(companyAnchor);
      }

      const tags = document.createElement("div");
      tags.className = "contact-tags";
      const bucketBadge = document.createElement("span");
      bucketBadge.className = "dm-badge";
      bucketBadge.textContent = DM_BUCKET_LABELS[contact.dm_bucket] || "Unassigned";
      tags.appendChild(bucketBadge);

      const dmBadge = document.createElement("span");
      const due = isFollowUpDue(contact);
      dmBadge.className = `dm-badge ${due ? "dm-badge--due" : (contact.dm_status !== "NOT_SENT" ? "dm-badge--sent" : "")}`;
      dmBadge.textContent = due ? "Follow-Up Due" : (DM_STATUS_LABELS[contact.dm_status] || "Not Sent");
      tags.appendChild(dmBadge);

      (contact.tags || []).forEach((tag) => {
        const tagNode = document.createElement("span");
        tagNode.className = "tag-badge";
        tagNode.textContent = tag;
        tags.appendChild(tagNode);
      });

      const actions = document.createElement("div");
      actions.className = "card-actions";
      const copyCardDmBtn = document.createElement("button");
      copyCardDmBtn.type = "button";
      copyCardDmBtn.textContent = "Copy DM";
      copyCardDmBtn.addEventListener("click", async () => {
        const nextVar = (Number(contact.dm_variant || 0) + 1) % 2;
        const msg = buildPersonalizedDm(contact, contact.dm_bucket, nextVar, contact.dm_status);
        try {
          await navigator.clipboard.writeText(msg);
          copyCardDmBtn.textContent = "Copied!";
          setTimeout(() => { copyCardDmBtn.textContent = "Copy DM"; }, 1500);
        } catch {
          copyCardDmBtn.textContent = "Copy failed";
        }
      });

      const sendCardBtn = document.createElement("button");
      sendCardBtn.type = "button";
      const nextSendStatus = contact.dm_status === "NOT_SENT"
        ? "SENT"
        : (contact.dm_status === "SENT" ? "FOLLOWUP_1" : "FOLLOWUP_2");
      sendCardBtn.textContent = contact.dm_status === "NOT_SENT" ? "Mark Sent" : "Log Follow-Up";
      sendCardBtn.addEventListener("click", async () => {
        await StorageManager.logDmAction(contact.id, nextSendStatus, (Number(contact.dm_variant || 0) + 1) % 2);
        let activeDmVariant = 0;

  const DM_BUCKET_LABELS = {
    A_RECRUITER: "A · Recruiter",
    B_FOUNDER: "B · Founder",
    C_PEER: "C · Peer Dev",
    D_REFERRAL: "D · Referral",
    UNASSIGNED: "Unassigned"
  };

  const DM_STATUS_LABELS = {
    NOT_SENT: "Not Sent",
    SENT: "Sent",
    FOLLOWUP_1: "Follow-Up 1",
    FOLLOWUP_2: "Follow-Up 2",
    REPLIED: "Replied",
    BOOKED: "Booked",
    CLOSED: "Closed"
  };

  await refreshDashboard();
      });

      const repliedCardBtn = document.createElement("button");
      repliedCardBtn.type = "button";
      repliedCardBtn.textContent = "Replied";
      repliedCardBtn.addEventListener("click", async () => {
        await StorageManager.logDmAction(contact.id, "REPLIED", contact.dm_variant || 0);
        let activeDmVariant = 0;

  const DM_BUCKET_LABELS = {
    A_RECRUITER: "A · Recruiter",
    B_FOUNDER: "B · Founder",
    C_PEER: "C · Peer Dev",
    D_REFERRAL: "D · Referral",
    UNASSIGNED: "Unassigned"
  };

  const DM_STATUS_LABELS = {
    NOT_SENT: "Not Sent",
    SENT: "Sent",
    FOLLOWUP_1: "Follow-Up 1",
    FOLLOWUP_2: "Follow-Up 2",
    REPLIED: "Replied",
    BOOKED: "Booked",
    CLOSED: "Closed"
  };

  await refreshDashboard();
      });

      actions.appendChild(copyCardDmBtn);
      actions.appendChild(sendCardBtn);
      if (contact.dm_status !== "REPLIED" && contact.dm_status !== "BOOKED") {
        actions.appendChild(repliedCardBtn);
      }

      card.appendChild(topRow);
      card.appendChild(headline);
      card.appendChild(role);
      card.appendChild(company);
      card.appendChild(scoreLine);
      card.appendChild(companyLink);
      card.appendChild(tags);
      card.appendChild(actions);

      card.querySelector("h4").addEventListener("click", (e) => {
        const url = e.target.getAttribute("data-url") || "";
        if (url) {
          chrome.tabs.create({ url });
          StorageManager.touchLastVisited(contact.id);
        }
      });

      listEl.appendChild(card);
    });

    if (filtered.length === 0) {
      listEl.innerHTML = "<p class='empty-hint'>No contacts found.</p>";
    }
  }

  function renderIntegrityCheck() {
    const problematic = allContacts
      .map((contact) => ({ contact, issues: extractChecklistIssues(contact) }))
      .filter((item) => item.issues.length > 0)
      .slice(0, 8)
      .map((item) => `${item.contact.name}: ${item.issues.join(", ")}`);
    renderInsightList(integrityList, problematic);
  }

  function renderMemoryLane() {
    const lines = allContacts
      .slice()
      .sort((a, b) => new Date(b.last_visited || b.updated_at) - new Date(a.last_visited || a.updated_at))
      .slice(0, 8)
      .map((contact) => {
        const latest = (contact.timeline_events || [])[0];
        const label = latest ? `${latest.type}: ${latest.note || "activity"}` : "No recorded activity";
        return `${contact.name} - ${label}`;
      });
    renderInsightList(memoryLaneList, lines);
  }

  function renderFollowUpRadar() {
    const now = new Date();
    const lines = allContacts
      .filter((contact) => safeDate(contact.next_follow_up_at))
      .sort((a, b) => new Date(a.next_follow_up_at) - new Date(b.next_follow_up_at))
      .slice(0, 8)
      .map((contact) => {
        const due = new Date(contact.next_follow_up_at);
        const days = Math.ceil((due.getTime() - now.getTime()) / 86400000);
        const state = days < 0 ? "overdue" : `${days}d`;
        return `${contact.name} - ${dateToInputValue(contact.next_follow_up_at)} (${state})`;
      });
    renderInsightList(followupRadarList, lines);
  }

  function renderPriorityQueue() {
    const now = new Date();
    const lines = allContacts
      .map((contact) => {
        const score = computeOpportunityScore(contact);
        const due = safeDate(contact.next_follow_up_at);
        const overdueBoost = due && due < now ? 15 : 0;
        return {
          contact,
          weight: score + overdueBoost
        };
      })
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 8)
      .map((item) => `${item.contact.name} - priority ${item.weight}`);
    renderInsightList(priorityQueueList, lines);
  }

  function renderCompanyTimeline() {
    const byCompany = new Map();
    allContacts.forEach((contact) => {
      const company = contact.company || "—";
      const events = contact.timeline_events || [];
      events.forEach((event) => {
        if (!byCompany.has(company)) byCompany.set(company, []);
        byCompany.get(company).push({
          at: event.at,
          who: contact.name,
          type: event.type,
          note: event.note
        });
      });
    });

    const lines = Array.from(byCompany.entries())
      .map(([company, events]) => {
        events.sort((a, b) => new Date(b.at) - new Date(a.at));
        const latest = events[0];
        const date = dateToInputValue(latest?.at);
        return `${company}: ${latest?.who || "—"} - ${latest?.type || "update"} (${date || "n/a"})`;
      })
      .slice(0, 8);

    renderInsightList(companyTimelineList, lines);
  }

  function renderWeeklyWins() {
    const weekAgo = Date.now() - 7 * 86400000;
    const savedThisWeek = allContacts.filter((c) => safeDate(c.saved_at)?.getTime() >= weekAgo).length;
    const updatedThisWeek = allContacts.filter((c) => safeDate(c.updated_at)?.getTime() >= weekAgo).length;
    const introsAccepted = allContacts.filter((c) => c.intro_status === "Accepted").length;
    const avgScore = allContacts.length
      ? Math.round(allContacts.reduce((sum, c) => sum + computeOpportunityScore(c), 0) / allContacts.length)
      : 0;
    const domainSet = new Set(allContacts.map((c) => inferDomain(c)).filter(Boolean));

    renderInsightList(weeklyWinsList, [
      `New contacts this week: ${savedThisWeek}`,
      `Updated contacts this week: ${updatedThisWeek}`,
      `Accepted intro requests: ${introsAccepted}`,
      `Average opportunity score: ${avgScore}`,
      `Domain diversity score: ${domainSet.size}`
    ]);
  }

  searchInput.addEventListener("input", renderContactList);
  filterTag.addEventListener("change", renderContactList);
  if (filterBucket) filterBucket.addEventListener("change", renderContactList);
  if (filterDmStatus) filterDmStatus.addEventListener("change", renderContactList);
  sortBy.addEventListener("change", renderContactList);

  if (previewDmBucket) {
    previewDmBucket.addEventListener("change", () => {
      if (!currentProfile) return;
      previewDmDraft.value = buildPersonalizedDm(currentProfile, previewDmBucket.value, activeDmVariant, previewDmStatus.value);
    });
  }

  if (previewDmStatus) {
    previewDmStatus.addEventListener("change", () => {
      if (!currentProfile) return;
      previewDmDraft.value = buildPersonalizedDm(currentProfile, previewDmBucket.value, activeDmVariant, previewDmStatus.value);
    });
  }

  if (rotateDmBtn) {
    rotateDmBtn.addEventListener("click", () => {
      if (!currentProfile) return;
      activeDmVariant = (activeDmVariant + 1) % 2;
      previewDmDraft.value = buildPersonalizedDm(currentProfile, previewDmBucket.value, activeDmVariant, previewDmStatus.value);
    });
  }

  if (copyDmBtn) {
    copyDmBtn.addEventListener("click", async () => {
      const text = safeString(previewDmDraft.value).trim();
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        dmActionStatus.innerText = "DM copied to clipboard.";
        setTimeout(() => { dmActionStatus.innerText = ""; }, 2000);
      } catch {
        dmActionStatus.innerText = "Copy failed — select and copy manually.";
      }
    });
  }

  if (markDmSentBtn) {
    markDmSentBtn.addEventListener("click", async () => {
      if (!currentProfile) return;
      if (!currentProfile.id) {
        saveBtn.click();
        return;
      }
      const nextStatus = previewDmStatus.value === "NOT_SENT" ? "SENT" : (previewDmStatus.value === "SENT" ? "FOLLOWUP_1" : previewDmStatus.value);
      previewDmStatus.value = nextStatus;
      await StorageManager.logDmAction(currentProfile.id, nextStatus, activeDmVariant);
      dmActionStatus.innerText = `Logged ${DM_STATUS_LABELS[nextStatus] || nextStatus} (+3d follow-up set).`;
      setTimeout(() => { dmActionStatus.innerText = ""; }, 3000);
      let activeDmVariant = 0;

  const DM_BUCKET_LABELS = {
    A_RECRUITER: "A · Recruiter",
    B_FOUNDER: "B · Founder",
    C_PEER: "C · Peer Dev",
    D_REFERRAL: "D · Referral",
    UNASSIGNED: "Unassigned"
  };

  const DM_STATUS_LABELS = {
    NOT_SENT: "Not Sent",
    SENT: "Sent",
    FOLLOWUP_1: "Follow-Up 1",
    FOLLOWUP_2: "Follow-Up 2",
    REPLIED: "Replied",
    BOOKED: "Booked",
    CLOSED: "Closed"
  };

  await refreshDashboard();
    });
  }

  refreshCaptureBtn.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !isLinkedInProfileUrl(tab.url)) {
      previewName.innerText = "Open a LinkedIn profile tab first.";
      previewHeadline.innerText = "";
      previewCompany.innerText = "";
      captureStatus.innerText = "No active LinkedIn profile tab found.";
      return;
    }

    await captureProfileFromTab(tab.id, true);
  });

  inspectPayloadBtn.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !isLinkedInProfileUrl(tab.url)) {
      captureStatus.innerText = "No active LinkedIn profile tab found.";
      return;
    }

    payloadDebug.style.display = "none";
    copyPayloadBtn.style.display = "none";
    captureStatus.innerText = "Collecting full DOM payload...";

    const response = await new Promise((resolve) => {
      chrome.tabs.sendMessage(
        tab.id,
        {
          type: "CAPTURE_PROFILE",
          forceRefresh: true,
          debug: true,
          attempts: 12,
          delayMs: 300
        },
        (result) => {
          if (chrome.runtime.lastError) {
            resolve({ success: false, error: chrome.runtime.lastError.message });
            return;
          }
          resolve(result || { success: false });
        }
      );
    });

    if (!response?.success) {
      captureStatus.innerText = "Could not collect payload. Refresh profile and try again.";
      return;
    }

    lastCapturePayload = response;
    payloadDebug.textContent = JSON.stringify(response, null, 2);
    payloadDebug.style.display = "block";
    copyPayloadBtn.style.display = "block";
    captureStatus.innerText = "DOM payload ready.";
  });

  copyPayloadBtn.addEventListener("click", async () => {
    if (!lastCapturePayload) {
      captureStatus.innerText = "No payload captured yet.";
      return;
    }

    try {
      await navigator.clipboard.writeText(JSON.stringify(lastCapturePayload, null, 2));
      captureStatus.innerText = "Payload copied to clipboard.";
    } catch {
      captureStatus.innerText = "Copy failed. Select payload text manually.";
    }
  });

  saveBtn.addEventListener("click", async () => {
    if (!currentProfile) return;

    const selectedTags = Array.from(document.querySelectorAll(".tags-container input[type='checkbox']:checked")).map((cb) => cb.value);
    const stage = previewStage.value;
    const note = previewNote.value.slice(0, 500);
    const whySaved = previewWhySaved.value.slice(0, 280);
    const followUpDate = previewFollowUp.value ? previewFollowUp.value : "";
    const credibilityLog = toCredibilityArray(previewCredibility.value);
    const isUpdate = saveBtn.innerText.toLowerCase().includes("update");

    currentProfile.tags = selectedTags;
    currentProfile.company_stage = stage;
    currentProfile.note = note;
    currentProfile.why_saved = whySaved;
    currentProfile.next_follow_up_at = followUpDate;
    currentProfile.outreach_playbook = previewPlaybook.value;
    currentProfile.intro_status = previewIntroStatus.value;
    currentProfile.intro_target = previewIntroTarget.value.slice(0, 120);
    currentProfile.earning_potential = previewEarning.value;
    currentProfile.credibility_log = credibilityLog;
    currentProfile.posted_signal_at = previewPostedAlert.checked ? new Date().toISOString() : "";
    currentProfile.radar_region = previewRadar.value;
    currentProfile.wur_track = previewWur.value;
    currentProfile.dm_bucket = previewDmBucket ? previewDmBucket.value : inferDmBucket(currentProfile.headline, currentProfile.experience_role);
    currentProfile.dm_status = previewDmStatus ? previewDmStatus.value : "NOT_SENT";
    currentProfile.dm_variant = activeDmVariant;
    currentProfile.domain = inferDomain(currentProfile);
    currentProfile.updated_at = new Date().toISOString();
    currentProfile.save_action = isUpdate ? "updated" : "saved";

    await StorageManager.saveContact(currentProfile);

    if (previewPostedAlert.checked && currentProfile.id) {
      await StorageManager.addTimelineEntry(currentProfile.id, "post", "Manual they-posted alert recorded");
    }

    saveStatus.innerText = isUpdate ? "Updated successfully!" : "Saved successfully!";
    setTimeout(() => {
      saveStatus.innerText = "";
    }, 3000);
    saveBtn.innerText = "Update Contact";

    let activeDmVariant = 0;

  const DM_BUCKET_LABELS = {
    A_RECRUITER: "A · Recruiter",
    B_FOUNDER: "B · Founder",
    C_PEER: "C · Peer Dev",
    D_REFERRAL: "D · Referral",
    UNASSIGNED: "Unassigned"
  };

  const DM_STATUS_LABELS = {
    NOT_SENT: "Not Sent",
    SENT: "Sent",
    FOLLOWUP_1: "Follow-Up 1",
    FOLLOWUP_2: "Follow-Up 2",
    REPLIED: "Replied",
    BOOKED: "Booked",
    CLOSED: "Closed"
  };

  await refreshDashboard();

    if (notionSettings?.enabled && notionSettings?.syncOnSave) {
      setNotionStatus("Syncing saved contact to Notion...");
      const syncRes = await sendBackgroundMessage({
        type: "NOTION_SYNC_CONTACT",
        source: "save",
        contact: currentProfile
      });
      if (syncRes?.success) {
        setNotionStatus("Contact synced to Notion.");
      } else {
        setNotionStatus(`Notion sync failed: ${safeString(syncRes?.reason || syncRes?.error)}`, true);
      }
      await refreshNotionLogs();
    }
  });

  exportBtn.addEventListener("click", () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(allContacts, null, 2));
    const dlAnchorElem = document.createElement("a");
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `LinkScout_Backup_${new Date().toISOString().split("T")[0]}.json`);
    dlAnchorElem.click();
  });

  if (importConnectionsBtn) {
    const connStatus = document.getElementById("connections-import-status");
    const setConnStatus = (msg) => {
      if (connStatus) connStatus.innerText = msg;
      setImportStatus(msg);
    };

    importConnectionsBtn.addEventListener("click", async () => {
      setConnStatus("Reading visible connections on active LinkedIn tab...");
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !safeString(tab.url).includes("linkedin.com/")) {
        setConnStatus("Open your LinkedIn Connections page first.");
        return;
      }

      try {
        const [{ result }] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            const seen = new Map();
            const links = Array.from(document.querySelectorAll('a[href*="/in/"]'));
            links.forEach((a) => {
              const rawHref = a.getAttribute("href") || "";
              const match = rawHref.match(/\/in\/([^/?#]+)/i);
              if (!match) return;
              const slug = match[1].replace(/\/+$/, "");
              const profileUrl = `https://www.linkedin.com/in/${slug}/`;

              const card = a.closest("li, [data-view-name], .mn-connection-card, div");
              const rawText = (card ? card.innerText : a.innerText || "").trim();
              const lines = rawText
                .split(/\n+/)
                .map((s) => s.trim())
                .filter((s) => s && !/^(message|connected on|remove|more|\d+\s*(mutual|connection))/i.test(s));

              const name = lines[0] || "";
              const headline = lines[1] || "—";
              if (!name || name.length < 2 || /^(home|network|jobs|messaging|notifications|me|for business)$/i.test(name)) {
                return;
              }

              const existing = seen.get(profileUrl);
              if (!existing || (existing.headline === "—" && headline !== "—")) {
                seen.set(profileUrl, {
                  name,
                  headline,
                  profile_url: profileUrl,
                  company_stage: "Connected",
                  tags: ["NETWORK"]
                });
              }
            });
            return Array.from(seen.values());
          }
        });

        const extracted = Array.isArray(result) ? result : [];
        if (extracted.length === 0) {
          setConnStatus("No visible connection cards found. Scroll so cards are on screen and try again.");
          return;
        }

        const summary = await StorageManager.importContacts(extracted, { mode: "merge" });
        await StorageManager.saveImportAudit({
          file_name: "linkedin-visible-connections",
          mode: "merge",
          total_in_file: extracted.length,
          inserted: summary.inserted,
          updated: summary.updated,
          skipped: summary.skipped,
          invalid: summary.invalid
        });
        let activeDmVariant = 0;

  const DM_BUCKET_LABELS = {
    A_RECRUITER: "A · Recruiter",
    B_FOUNDER: "B · Founder",
    C_PEER: "C · Peer Dev",
    D_REFERRAL: "D · Referral",
    UNASSIGNED: "Unassigned"
  };

  const DM_STATUS_LABELS = {
    NOT_SENT: "Not Sent",
    SENT: "Sent",
    FOLLOWUP_1: "Follow-Up 1",
    FOLLOWUP_2: "Follow-Up 2",
    REPLIED: "Replied",
    BOOKED: "Booked",
    CLOSED: "Closed"
  };

  await refreshDashboard();
        await refreshImportAudits();
        setConnStatus(`Visible scan: ${extracted.length} found — +${summary.inserted} new, ${summary.updated} merged.`);
      } catch (err) {
        console.error("Visible connection import failed", err);
        setConnStatus("Could not read tab. Reload the LinkedIn Connections tab and try again.");
      }
    });
  }

  importBtn.addEventListener("click", () => {
    importStatus.innerText = "";
    importInput.value = "";
    importInput.click();
  });

  importInput.addEventListener("change", async () => {
    const file = importInput.files?.[0];
    if (!file) {
      setImportStatus("Import cancelled.");
      return;
    }

    setImportStatus("Reading import file...");

    try {
      const rawText = await file.text();
      const payload = JSON.parse(rawText);
      const mode = ["merge", "skip", "replace"].includes(importMode?.value) ? importMode.value : "merge";
      const candidates = parseImportPayload(payload)
        .map(normalizeContact)
        .filter((contact) => contact.name !== "—" || contact.profile_url || contact.headline !== "—");

      if (!candidates.length) {
        setImportStatus("No valid contacts found in the selected JSON.");
        return;
      }

      const preview = await StorageManager.importContacts(candidates, { mode, dryRun: true });
      const previewText = `Preview (${formatImportMode(mode)}): ${preview.inserted} added, ${preview.updated} matched, ${preview.skipped} skipped, ${preview.invalid} invalid.`;
      const proceed = window.confirm(`${previewText}\n\nProceed with import?`);
      if (!proceed) {
        setImportStatus(`${previewText} Import cancelled.`);
        return;
      }

      const summary = await StorageManager.importContacts(candidates, { mode, dryRun: false });
      await StorageManager.saveImportAudit({
        ...summary,
        mode,
        fileName: file.name
      });
      let activeDmVariant = 0;

  const DM_BUCKET_LABELS = {
    A_RECRUITER: "A · Recruiter",
    B_FOUNDER: "B · Founder",
    C_PEER: "C · Peer Dev",
    D_REFERRAL: "D · Referral",
    UNASSIGNED: "Unassigned"
  };

  const DM_STATUS_LABELS = {
    NOT_SENT: "Not Sent",
    SENT: "Sent",
    FOLLOWUP_1: "Follow-Up 1",
    FOLLOWUP_2: "Follow-Up 2",
    REPLIED: "Replied",
    BOOKED: "Booked",
    CLOSED: "Closed"
  };

  await refreshDashboard();
      await refreshImportAudits();
      setImportStatus(`Import complete (${formatImportMode(mode)}): ${summary.inserted} added, ${summary.updated} updated, ${summary.skipped} skipped, ${summary.invalid} invalid.`);

      if (notionSettings?.enabled) {
        setNotionStatus("Import completed. Running Notion sync...");
        const syncRes = await sendBackgroundMessage({ type: "NOTION_SYNC_ALL", source: "import" });
        if (syncRes?.success) {
          setNotionStatus("Notion batch sync completed after import.");
        } else {
          setNotionStatus(`Notion batch sync failed: ${safeString(syncRes?.reason || syncRes?.error)}`, true);
        }
        await refreshNotionLogs();
      }
    } catch (error) {
      console.error("LinkScout import failed", error);
      setImportStatus("Import failed. Select a valid LinkScout JSON export.");
    }
  });

  notionSaveSettingsBtn.addEventListener("click", async () => {
    setNotionStatus("Saving Notion settings...");
    const payload = {
      enabled: Boolean(notionEnabled.checked),
      autoSync: Boolean(notionAutoSync.checked),
      syncOnSave: Boolean(notionSyncOnSave.checked),
      syncIntervalMinutes: Math.max(1, Number(notionInterval.value || 15)),
      token: safeString(notionToken.value).trim(),
      databaseId: safeString(notionDatabaseId.value).trim()
    };

    const result = await sendBackgroundMessage({ type: "NOTION_SAVE_SETTINGS", settings: payload });
    if (!result?.success) {
      setNotionStatus(`Failed to save Notion settings: ${safeString(result?.error) || "Unknown error"}`, true);
      return;
    }

    renderNotionSettings(result.settings || payload);
    setNotionStatus("Notion settings saved.");
    await refreshNotionLogs();
  });

  notionTestConnectionBtn.addEventListener("click", async () => {
    setNotionStatus("Testing Notion connection...");
    const result = await sendBackgroundMessage({ type: "NOTION_TEST_CONNECTION" });
    if (!result?.success) {
      setNotionStatus(`Connection failed: ${safeString(result?.error) || "Unknown error"}`, true);
      await refreshNotionLogs();
      return;
    }
    setNotionStatus(`Connection successful: ${safeString(result?.title) || "Database reachable"}`);
    await refreshNotionLogs();
  });

  notionSyncNowBtn.addEventListener("click", async () => {
    setNotionStatus("Running Notion sync for all contacts...");
    const result = await sendBackgroundMessage({ type: "NOTION_SYNC_ALL", source: "manual" });
    if (!result?.success) {
      setNotionStatus(`Batch sync failed: ${safeString(result?.reason || result?.error)}`, true);
      await refreshNotionLogs();
      return;
    }
    const summary = result?.summary || {};
    setNotionStatus(`Sync complete: created ${summary.created || 0}, updated ${summary.updated || 0}, failed ${summary.failed || 0}.`);
    await refreshNotionLogs();
  });

  notionClearLogsBtn.addEventListener("click", async () => {
    const result = await sendBackgroundMessage({ type: "NOTION_CLEAR_LOGS" });
    if (result?.success) {
      setNotionStatus("Sync logs cleared.");
      renderNotionLogs([]);
      return;
    }
    setNotionStatus(`Failed to clear logs: ${safeString(result?.error) || "Unknown error"}`, true);
  });

  setInterval(() => {
    refreshNotionLogs();
  }, 8000);
});