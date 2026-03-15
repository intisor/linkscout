// State
let currentProfile = null;
let allContacts = [];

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

  // On Load: Render Dashboard & Check Active Tab
  await refreshDashboard();
  checkActiveTab();

  // 1. Check if the active tab is a LinkedIn profile
  async function checkActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (tab && tab.url && tab.url.includes("linkedin.com/in/")) {
      capturePanel.style.display = "block";
      
      // Inject content scripts explicitly to ensure they are available in case tab was manually reloaded
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["content/selectors.js", "content/content.js"]
        });
      } catch (err) {
        console.log("Scripts might already be injected.", err);
      }

      // Request data via message
      chrome.tabs.sendMessage(tab.id, { type: "CAPTURE_PROFILE" }, (response) => {
        if (response && response.success) {
          currentProfile = response.data;
          renderPreview(currentProfile);
        } else {
          document.getElementById("preview-name").innerText = "Failed to extract profile. Refresh tab.";
        }
      });
    } else {
      capturePanel.style.display = "none";
    }
  }

  // 2. Render Capture Preview
  function renderPreview(profile) {
    document.getElementById("preview-name").innerText = profile.name;
    document.getElementById("preview-headline").innerText = profile.headline;
    document.getElementById("preview-company").innerText = `${profile.company} • ${profile.location}`;
    
    // Check if already in storage to pre-fill note and tags
    const existing = allContacts.find(c => c.profile_url === profile.profile_url);
    if(existing) {
      document.getElementById("preview-note").value = existing.note || "";
      document.getElementById("preview-stage").value = existing.company_stage || "Scouting";
      
      document.querySelectorAll(".tags-container input[type='checkbox']").forEach(cb => {
        cb.checked = existing.tags.includes(cb.value);
      });
      // Merge IDs to update
      currentProfile.id = existing.id;
      currentProfile.saved_at = existing.saved_at;
      saveBtn.innerText = "Update Contact";
    }
  }

  // 3. Save Logic
  saveBtn.addEventListener("click", async () => {
    if (!currentProfile) return;

    // Get input data
    const selectedTags = Array.from(document.querySelectorAll(".tags-container input[type='checkbox']:checked")).map(cb => cb.value);
    const stage = document.getElementById("preview-stage").value;
    const note = document.getElementById("preview-note").value;

    currentProfile.tags = selectedTags;
    currentProfile.company_stage = stage;
    currentProfile.note = note;

    await StorageManager.saveContact(currentProfile);
    
    saveStatus.innerText = "Saved successfully!";
    setTimeout(() => { saveStatus.innerText = ""; }, 3000);
    saveBtn.innerText = "Update Contact"; // Switch to update mode

    await refreshDashboard();
  });

  // 4. Dashboard Sync
  async function refreshDashboard() {
    allContacts = await StorageManager.getAllContacts();
    document.getElementById("stat-total").innerText = allContacts.length;
    renderContactList();
  }

  function renderContactList() {
    const listEl = document.getElementById("contact-list");
    listEl.innerHTML = "";

    const query = searchInput.value.toLowerCase();
    const activeTag = filterTag.value;
    const activeSort = sortBy.value;

    let filtered = allContacts.filter(c => {
      const matchSearch = c.name.toLowerCase().includes(query) || c.company.toLowerCase().includes(query) || c.headline.toLowerCase().includes(query);
      const matchTag = activeTag === "ALL" || c.tags.includes(activeTag);
      return matchSearch && matchTag;
    });

    // Sorting
    filtered.sort((a, b) => {
      if (activeSort === "date_desc") return new Date(b.saved_at) - new Date(a.saved_at);
      if (activeSort === "date_asc") return new Date(a.saved_at) - new Date(b.saved_at);
      if (activeSort === "name_asc") return a.name.localeCompare(b.name);
      return 0;
    });

    filtered.forEach(contact => {
      const card = document.createElement("div");
      card.className = "contact-card";
      
      const tagsHtml = contact.tags.map(t => `<span class="tag-badge">${t}</span>`).join('');
      
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between;">
          <h4 data-url="${contact.profile_url}">${contact.name}</h4>
          <span style="font-size:10px; color:#999;">${new Date(contact.saved_at).toLocaleDateString()}</span>
        </div>
        <p>${contact.headline}</p>
        <p class="text-company" style="margin-top:4px;">${contact.company} <span style="font-weight:normal; color:#666;">• Stage: ${contact.company_stage}</span></p>
        <div class="contact-tags">${tagsHtml}</div>
      `;

      // Open tab on click
      card.querySelector("h4").addEventListener("click", (e) => {
        chrome.tabs.create({ url: e.target.getAttribute("data-url") });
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

  // 5. JSON Export (FR-22)
  exportBtn.addEventListener("click", () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(allContacts, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `LinkScout_Backup_${new Date().toISOString().split('T')[0]}.json`);
    dlAnchorElem.click();
  });
});
