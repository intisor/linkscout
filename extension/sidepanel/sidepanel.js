// State
let currentProfile = null;
let allContacts = [];
let lastCapturePayload = null;

document.addEventListener("DOMContentLoaded", async () => {
  console.log("LinkScout Side Panel loaded.");

  // DOM Elements
  const capturePanel = document.getElementById("capture-panel");
  const saveBtn = document.getElementById("save-btn");
  const saveStatus = document.getElementById("save-status");
  const searchInput = document.getElementById("search-input");
  const filterTag = document.getElementById("filter-tag");
  const sortBy = document.getElementById("sort-by");
  const exportBtn = document.getElementById("export-btn");
  const refreshCaptureBtn = document.getElementById("refresh-capture-btn");
  const inspectPayloadBtn = document.getElementById("inspect-payload-btn");
  const copyPayloadBtn = document.getElementById("copy-payload-btn");
  const payloadDebug = document.getElementById("payload-debug");
  const captureStatus = document.getElementById("capture-status");
  const previewName = document.getElementById("preview-name");
  const previewHeadline = document.getElementById("preview-headline");
  const previewRole = document.getElementById("preview-role");
  const previewCompany = document.getElementById("preview-company");
  const previewCompanyLink = document.getElementById("preview-company-link");
  const previewStage = document.getElementById("preview-stage");
  const previewNote = document.getElementById("preview-note");

  // On Load: Render Dashboard & Check Active Tab
  await refreshDashboard();
  await checkActiveTab();

  function safeString(value) {
    return typeof value === "string" ? value : "";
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
      note: safeString(contact.note),
      tags: Array.isArray(contact.tags) ? contact.tags : []
    };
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
    if (text) {
      captureStatus.innerText = text;
    }
  }

  // 1. Check if the active tab is a LinkedIn profile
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

    // Inject content scripts explicitly to ensure they are available in case tab was manually reloaded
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
    if (response?.error) {
      console.warn("LinkScout: capture failed", response.error);
    }
  }

  // 2. Render Capture Preview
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
    
    // Check if already in storage to pre-fill note and tags
    const existing = allContacts.find((c) => c.profile_url && c.profile_url === profile.profile_url);
    if (existing) {
      previewNote.value = safeString(existing.note);
      previewStage.value = safeString(existing.company_stage) || "Scouting";
      
      document.querySelectorAll(".tags-container input[type='checkbox']").forEach((cb) => {
        cb.checked = (existing.tags || []).includes(cb.value);
      });

      // Merge IDs to update
      currentProfile.id = existing.id;
      currentProfile.saved_at = existing.saved_at;
      saveBtn.innerText = "Update Contact";
    } else {
      previewNote.value = "";
      previewStage.value = "Scouting";
      document.querySelectorAll(".tags-container input[type='checkbox']").forEach((cb) => {
        cb.checked = false;
      });
      saveBtn.innerText = "Save Contact";
    }
  }

  // 3. Save Logic
  saveBtn.addEventListener("click", async () => {
    if (!currentProfile) return;

    // Get input data
    const selectedTags = Array.from(document.querySelectorAll(".tags-container input[type='checkbox']:checked")).map((cb) => cb.value);
    const stage = previewStage.value;
    const note = previewNote.value.slice(0, 500);

    currentProfile.tags = selectedTags;
    currentProfile.company_stage = stage;
    currentProfile.note = note;
    currentProfile.updated_at = new Date().toISOString();

    await StorageManager.saveContact(currentProfile);
    
    saveStatus.innerText = "Saved successfully!";
    setTimeout(() => { saveStatus.innerText = ""; }, 3000);
    saveBtn.innerText = "Update Contact"; // Switch to update mode

    await refreshDashboard();
  });

  // 4. Dashboard Sync
  async function refreshDashboard() {
    allContacts = (await StorageManager.getAllContacts()).map(normalizeContact);
    document.getElementById("stat-total").innerText = allContacts.length;
    renderContactList();
  }

  function renderContactList() {
    const listEl = document.getElementById("contact-list");
    listEl.innerHTML = "";

    const query = safeString(searchInput.value).toLowerCase();
    const activeTag = filterTag.value;
    const activeSort = sortBy.value;

    let filtered = allContacts.filter((c) => {
      const name = safeString(c.name).toLowerCase();
      const company = safeString(c.company).toLowerCase();
      const headline = safeString(c.headline).toLowerCase();
      const role = safeString(c.experience_role).toLowerCase();
      const matchSearch = name.includes(query) || company.includes(query) || headline.includes(query) || role.includes(query);
      const matchTag = activeTag === "ALL" || (c.tags || []).includes(activeTag);
      return matchSearch && matchTag;
    });

    // Sorting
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
      (contact.tags || []).forEach((tag) => {
        const tagNode = document.createElement("span");
        tagNode.className = "tag-badge";
        tagNode.textContent = tag;
        tags.appendChild(tagNode);
      });

      card.appendChild(topRow);
      card.appendChild(headline);
      card.appendChild(role);
      card.appendChild(company);
      card.appendChild(companyLink);
      card.appendChild(tags);

      // Open tab on click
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
      listEl.innerHTML = "<p style='text-align:center; color:#999; font-size:12px;'>No contacts found.</p>";
    }
  }

  // Refilter Listeners
  searchInput.addEventListener("input", renderContactList);
  filterTag.addEventListener("change", renderContactList);
  sortBy.addEventListener("change", renderContactList);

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

  // 5. JSON Export (FR-22)
  exportBtn.addEventListener("click", () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(allContacts, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `LinkScout_Backup_${new Date().toISOString().split('T')[0]}.json`);
    dlAnchorElem.click();
  });
});
