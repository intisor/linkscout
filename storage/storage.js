// LinkScout Local Storage wrapper
const CONTACTS_KEY = "contacts";
const IMPORT_AUDITS_KEY = "import_audits";
const DM_LOG_KEY = "dm_activity_log";

const DM_BUCKETS = ["UNASSIGNED", "A_RECRUITER", "B_FOUNDER", "C_PEER", "D_REFERRAL"];
const DM_STATUSES = ["NOT_SENT", "SENT", "FOLLOWUP_1", "FOLLOWUP_2", "REPLIED", "BOOKED", "CLOSED"];

function inferDmBucket(headline, role) {
  const text = `${ensureString(headline)} ${ensureString(role)}`.toLowerCase();
  if (/(recruiter|talent|headhunter|acquisition|hiring|hr\b|people ops|staffing)/.test(text)) {
    return "A_RECRUITER";
  }
  if (/(founder|co-founder|cto|ceo|chief|director|vp\b|engineering manager|tech lead|owner|proprietor)/.test(text)) {
    return "B_FOUNDER";
  }
  if (/(engineer|developer|dev\b|programmer|architect|devops|cybersecurity|backend|frontend|full[\s-]?stack|software|mobile|\.net|c#)/.test(text)) {
    return "C_PEER";
  }
  if (text.trim() && text.trim() !== "—") {
    return "D_REFERRAL";
  }
  return "UNASSIGNED";
}

function addDaysYmd(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function nowIso() {
  return new Date().toISOString();
}

function ensureString(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function normalizeDateYmd(value) {
  const raw = ensureString(value).trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

function ensureStringArray(values) {
  if (!Array.isArray(values)) return [];
  return values
    .map((item) => ensureString(item).trim())
    .filter(Boolean);
}

function ensureTimelineEvent(event) {
  return {
    at: ensureString(event?.at) || nowIso(),
    type: ensureString(event?.type) || "note",
    note: ensureString(event?.note).slice(0, 280)
  };
}

function ensureTimeline(values) {
  if (!Array.isArray(values)) return [];
  return values
    .map(ensureTimelineEvent)
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 40);
}

function pushTimelineEvent(existingTimeline, type, note) {
  const next = [
    ensureTimelineEvent({
      at: nowIso(),
      type,
      note
    }),
    ...ensureTimeline(existingTimeline)
  ];
  return ensureTimeline(next);
}

function toSafeContact(raw) {
  const safeNote = ensureString(raw?.note).slice(0, 500);
  const safeWhySaved = ensureString(raw?.why_saved).slice(0, 280);
  const safeCredibilityLog = ensureStringArray(raw?.credibility_log).slice(0, 20);
  const safeTimeline = ensureTimeline(raw?.timeline_events);

  return {
    id: raw?.id || ("ls_" + Date.now().toString() + "_" + Math.random().toString(36).slice(2, 7)),
    name: raw?.name || "—",
    headline: raw?.headline || "—",
    experience_role: raw?.experience_role || "—",
    company: raw?.company || "—",
    company_url: raw?.company_url || "",
    location: raw?.location || "—",
    about: raw?.about || "—",
    profile_url: raw?.profile_url || "",
    tags: Array.isArray(raw?.tags) ? raw.tags : [],
    note: safeNote,
    why_saved: safeWhySaved,
    next_follow_up_at: normalizeDateYmd(raw?.next_follow_up_at),
    outreach_playbook: ensureString(raw?.outreach_playbook, "Warm Intro"),
    intro_status: ensureString(raw?.intro_status, "Not Requested"),
    intro_target: ensureString(raw?.intro_target).slice(0, 120),
    earning_potential: ensureString(raw?.earning_potential, "Unknown"),
    credibility_log: safeCredibilityLog,
    posted_signal_at: ensureString(raw?.posted_signal_at),
    radar_region: ensureString(raw?.radar_region, "GLOBAL"),
    wur_track: ensureString(raw?.wur_track, "None"),
    domain: ensureString(raw?.domain).slice(0, 80),
    timeline_events: safeTimeline,
    sync_status: ensureString(raw?.sync_status, "pending"),
    sync_error: ensureString(raw?.sync_error),
    synced_to_notion_at: ensureString(raw?.synced_to_notion_at),
    notion_page_id: ensureString(raw?.notion_page_id),
    sync_retry_count: Number(raw?.sync_retry_count || 0),
    company_stage: raw?.company_stage || "Scouting",
    dm_bucket: DM_BUCKETS.includes(raw?.dm_bucket) ? raw.dm_bucket : inferDmBucket(raw?.headline, raw?.experience_role),
    dm_status: DM_STATUSES.includes(raw?.dm_status) ? raw.dm_status : "NOT_SENT",
    dm_sent_at: ensureString(raw?.dm_sent_at),
    dm_last_followup_at: ensureString(raw?.dm_last_followup_at),
    dm_variant: Number(raw?.dm_variant || 0),
    saved_at: raw?.saved_at || new Date().toISOString(),
    last_visited: raw?.last_visited || new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

function getContactIdentity(contact) {
  return contact.profile_url || contact.id || "";
}

function buildContactIndex(contacts) {
  const index = new Map();
  contacts.forEach((contact) => {
    const identity = getContactIdentity(contact);
    if (identity) {
      index.set(identity, contact);
    }
  });
  return index;
}

function isMeaningfulText(value) {
  const normalized = typeof value === "string" ? value.trim() : "";
  return normalized && normalized !== "—";
}

function mergeTags(existingTags, incomingTags) {
  const base = Array.isArray(existingTags) ? existingTags : [];
  const next = Array.isArray(incomingTags) ? incomingTags : [];
  return Array.from(new Set([...base, ...next]));
}

function mergeContactRecord(existing, incoming) {
  const noteChanged = isMeaningfulText(incoming.note) && incoming.note !== existing.note;
  const whyChanged = isMeaningfulText(incoming.why_saved) && incoming.why_saved !== existing.why_saved;
  const followUpChanged = isMeaningfulText(incoming.next_follow_up_at) && incoming.next_follow_up_at !== existing.next_follow_up_at;

  const nextTimeline = ensureTimeline(existing.timeline_events);
  let mergedTimeline = nextTimeline;
  if (noteChanged) {
    mergedTimeline = pushTimelineEvent(mergedTimeline, "note", "Updated note");
  }
  if (whyChanged) {
    mergedTimeline = pushTimelineEvent(mergedTimeline, "why", "Updated why saved");
  }
  if (followUpChanged) {
    mergedTimeline = pushTimelineEvent(mergedTimeline, "follow-up", "Updated follow-up date");
  }

  const merged = {
    ...existing,
    ...incoming,
    name: isMeaningfulText(incoming.name) ? incoming.name : existing.name,
    headline: isMeaningfulText(incoming.headline) ? incoming.headline : existing.headline,
    experience_role: isMeaningfulText(incoming.experience_role) ? incoming.experience_role : existing.experience_role,
    company: isMeaningfulText(incoming.company) ? incoming.company : existing.company,
    company_url: isMeaningfulText(incoming.company_url) ? incoming.company_url : existing.company_url,
    location: isMeaningfulText(incoming.location) ? incoming.location : existing.location,
    about: isMeaningfulText(incoming.about) ? incoming.about : existing.about,
    note: isMeaningfulText(incoming.note) ? incoming.note : existing.note,
    why_saved: isMeaningfulText(incoming.why_saved) ? incoming.why_saved : existing.why_saved,
    next_follow_up_at: isMeaningfulText(incoming.next_follow_up_at) ? incoming.next_follow_up_at : existing.next_follow_up_at,
    outreach_playbook: isMeaningfulText(incoming.outreach_playbook) ? incoming.outreach_playbook : existing.outreach_playbook,
    intro_status: isMeaningfulText(incoming.intro_status) ? incoming.intro_status : existing.intro_status,
    intro_target: isMeaningfulText(incoming.intro_target) ? incoming.intro_target : existing.intro_target,
    earning_potential: isMeaningfulText(incoming.earning_potential) ? incoming.earning_potential : existing.earning_potential,
    posted_signal_at: isMeaningfulText(incoming.posted_signal_at) ? incoming.posted_signal_at : existing.posted_signal_at,
    radar_region: isMeaningfulText(incoming.radar_region) ? incoming.radar_region : existing.radar_region,
    wur_track: isMeaningfulText(incoming.wur_track) ? incoming.wur_track : existing.wur_track,
    domain: isMeaningfulText(incoming.domain) ? incoming.domain : existing.domain,
    credibility_log: mergeTags(existing.credibility_log, incoming.credibility_log),
    timeline_events: mergedTimeline,
    sync_status: "pending",
    sync_error: "",
    sync_retry_count: 0,
    tags: mergeTags(existing.tags, incoming.tags),
    company_stage: (incoming.company_stage && incoming.company_stage !== "Scouting") ? incoming.company_stage : existing.company_stage,
    saved_at: existing.saved_at || incoming.saved_at,
    updated_at: new Date().toISOString()
  };

  if (!isMeaningfulText(merged.profile_url)) {
    merged.profile_url = existing.profile_url || incoming.profile_url || "";
  }

  return merged;
}

const StorageManager = {
  // Save contact
  saveContact: async (contact) => {
    const contacts = await StorageManager.getAllContacts();
    const normalized = toSafeContact(contact);
    const actionLabel = ensureString(contact?.save_action, "saved");
    
    // Deduplicate by profile_url or id
    const existingIndex = contacts.findIndex((c) =>
      (normalized.profile_url && c.profile_url === normalized.profile_url) || c.id === normalized.id
    );

    if (existingIndex > -1) {
      contacts[existingIndex] = { 
        ...contacts[existingIndex], 
        ...normalized,
        sync_status: "pending",
        sync_error: "",
        sync_retry_count: 0,
        timeline_events: pushTimelineEvent(
          contacts[existingIndex].timeline_events,
          "save",
          actionLabel === "updated" ? "Updated contact" : "Saved contact"
        ),
        saved_at: contacts[existingIndex].saved_at || normalized.saved_at,
        updated_at: new Date().toISOString() 
      };
    } else {
      normalized.timeline_events = pushTimelineEvent(normalized.timeline_events, "save", "Saved contact");
      normalized.sync_status = "pending";
      normalized.sync_error = "";
      normalized.sync_retry_count = 0;
      contacts.push(normalized);
    }

    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: contacts }, () => {
        resolve(true);
      });
    });
  },

  // Import a batch of contacts with merge semantics
  importContacts: async (contacts, options = {}) => {
    const mode = ["merge", "skip", "replace"].includes(options.mode) ? options.mode : "merge";
    const dryRun = options.dryRun === true;
    const existingContacts = await StorageManager.getAllContacts();
    const index = buildContactIndex(existingContacts);

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    let invalid = 0;

    contacts.forEach((contact) => {
      const normalized = toSafeContact(contact);
      const identity = getContactIdentity(normalized);

      if (!identity) {
        invalid += 1;
        return;
      }

      const existing = index.get(identity);
      if (!existing) {
        normalized.timeline_events = pushTimelineEvent(normalized.timeline_events, "import", "Imported contact");
        normalized.sync_status = "pending";
        normalized.sync_error = "";
        normalized.sync_retry_count = 0;
        index.set(identity, normalized);
        inserted += 1;
        return;
      }

      if (mode === "skip") {
        skipped += 1;
        return;
      }

      if (mode === "replace") {
        index.set(identity, {
          ...normalized,
          sync_status: "pending",
          sync_error: "",
          sync_retry_count: 0,
          timeline_events: pushTimelineEvent(existing.timeline_events, "import", "Replaced by import"),
          saved_at: existing.saved_at || normalized.saved_at,
          updated_at: new Date().toISOString()
        });
      } else {
        const merged = mergeContactRecord(existing, normalized);
        merged.timeline_events = pushTimelineEvent(merged.timeline_events, "import", "Merged by import");
        merged.sync_status = "pending";
        merged.sync_error = "";
        merged.sync_retry_count = 0;
        index.set(identity, merged);
      }
      updated += 1;
    });

    const mergedContacts = Array.from(index.values());

    if (dryRun) {
      return { inserted, updated, skipped, invalid, total: mergedContacts.length, mode };
    }

    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: mergedContacts }, () => {
        resolve({ inserted, updated, skipped, invalid, total: mergedContacts.length, mode });
      });
    });
  },

  // Import audit history
  getImportAudits: async () => {
    return new Promise((resolve) => {
      chrome.storage.local.get([IMPORT_AUDITS_KEY], (result) => {
        const audits = Array.isArray(result[IMPORT_AUDITS_KEY]) ? result[IMPORT_AUDITS_KEY] : [];
        resolve(audits);
      });
    });
  },

  saveImportAudit: async (audit) => {
    const audits = await StorageManager.getImportAudits();
    const entry = {
      id: "imp_" + Date.now().toString(36),
      timestamp: new Date().toISOString(),
      mode: audit?.mode || "merge",
      inserted: Number(audit?.inserted || 0),
      updated: Number(audit?.updated || 0),
      skipped: Number(audit?.skipped || 0),
      invalid: Number(audit?.invalid || 0),
      totalAfterImport: Number(audit?.total || 0),
      fileName: typeof audit?.fileName === "string" ? audit.fileName : ""
    };

    const next = [entry, ...audits].slice(0, 20);
    return new Promise((resolve) => {
      chrome.storage.local.set({ [IMPORT_AUDITS_KEY]: next }, () => resolve(entry));
    });
  },

  // Retrieve all contacts
  getAllContacts: async () => {
    return new Promise((resolve) => {
      chrome.storage.local.get([CONTACTS_KEY], (result) => {
        const contacts = Array.isArray(result[CONTACTS_KEY]) ? result[CONTACTS_KEY] : [];
        resolve(contacts.map(toSafeContact));
      });
    });
  },

  // Delete contact
  deleteContact: async (id) => {
    let contacts = await StorageManager.getAllContacts();
    contacts = contacts.filter((c) => c.id !== id);
    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: contacts }, () => resolve(true));
    });
  },

  // Update contact timestamp when profile is opened from dashboard
  touchLastVisited: async (id) => {
    const contacts = await StorageManager.getAllContacts();
    const updated = contacts.map((contact) => {
      if (contact.id !== id) return contact;
      return {
        ...contact,
        timeline_events: pushTimelineEvent(contact.timeline_events, "visit", "Opened profile"),
        last_visited: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: updated }, () => resolve(true));
    });
  },

  addTimelineEntry: async (id, type, note) => {
    const contacts = await StorageManager.getAllContacts();
    const updated = contacts.map((contact) => {
      if (contact.id !== id) return contact;
      return {
        ...contact,
        timeline_events: pushTimelineEvent(contact.timeline_events, type, note),
        updated_at: nowIso()
      };
    });

    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: updated }, () => resolve(true));
    });
  },

  setContactSyncState: async (id, state) => {
    const contacts = await StorageManager.getAllContacts();
    const updated = contacts.map((contact) => {
      if (contact.id !== id) return contact;
      return {
        ...contact,
        sync_status: ensureString(state?.sync_status, contact.sync_status || "pending"),
        sync_error: ensureString(state?.sync_error, ""),
        synced_to_notion_at: ensureString(state?.synced_to_notion_at, contact.synced_to_notion_at || ""),
        notion_page_id: ensureString(state?.notion_page_id, contact.notion_page_id || ""),
        sync_retry_count: Number(state?.sync_retry_count ?? contact.sync_retry_count ?? 0),
        updated_at: nowIso()
      };
    });

    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: updated }, () => resolve(true));
    });
  },

  setManyContactSyncStates: async (states) => {
    const byId = new Map((Array.isArray(states) ? states : []).map((state) => [state.id, state]));
    const contacts = await StorageManager.getAllContacts();
    const updated = contacts.map((contact) => {
      const state = byId.get(contact.id);
      if (!state) return contact;
      return {
        ...contact,
        sync_status: ensureString(state?.sync_status, contact.sync_status || "pending"),
        sync_error: ensureString(state?.sync_error, ""),
        synced_to_notion_at: ensureString(state?.synced_to_notion_at, contact.synced_to_notion_at || ""),
        notion_page_id: ensureString(state?.notion_page_id, contact.notion_page_id || ""),
        sync_retry_count: Number(state?.sync_retry_count ?? contact.sync_retry_count ?? 0),
        updated_at: nowIso()
      };
    });

    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: updated }, () => resolve(true));
    });
  },

  getDmLog: async () => {
    return new Promise((resolve) => {
      chrome.storage.local.get([DM_LOG_KEY], (result) => {
        const list = Array.isArray(result[DM_LOG_KEY]) ? result[DM_LOG_KEY] : [];
        resolve(list);
      });
    });
  },

  getDmPaceStats: async () => {
    const log = await StorageManager.getDmLog();
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayMs = startOfToday.getTime();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    let lastHour = 0;
    let today = 0;
    let thisWeek = 0;

    log.forEach((entry) => {
      if (entry.type !== "SENT" && entry.type !== "FOLLOWUP_1" && entry.type !== "FOLLOWUP_2") return;
      const ts = new Date(entry.at).getTime();
      if (Number.isNaN(ts)) return;
      if (ts >= oneHourAgo) lastHour += 1;
      if (ts >= todayMs) today += 1;
      if (ts >= sevenDaysAgo) thisWeek += 1;
    });

    return { lastHour, today, thisWeek, hourCap: 15, dayCap: 45 };
  },

  logDmAction: async (id, nextStatus, variant = 0) => {
    const contacts = await StorageManager.getAllContacts();
    const now = nowIso();
    const status = DM_STATUSES.includes(nextStatus) ? nextStatus : "SENT";
    let matchedBucket = "UNASSIGNED";

    const updated = contacts.map((contact) => {
      if (contact.id !== id) return contact;
      matchedBucket = contact.dm_bucket || inferDmBucket(contact.headline, contact.experience_role);
      const isInitialSend = status === "SENT";
      const isFollowUp = status === "FOLLOWUP_1" || status === "FOLLOWUP_2";
      const nextFollowUp = isInitialSend && !contact.next_follow_up_at
        ? addDaysYmd(3)
        : (isFollowUp ? addDaysYmd(4) : contact.next_follow_up_at);

      return {
        ...contact,
        dm_bucket: matchedBucket,
        dm_status: status,
        dm_sent_at: isInitialSend ? (contact.dm_sent_at || now) : contact.dm_sent_at,
        dm_last_followup_at: isFollowUp ? now : contact.dm_last_followup_at,
        dm_variant: Number(variant || contact.dm_variant || 0),
        company_stage: (status === "REPLIED" || status === "BOOKED") && contact.company_stage === "Scouting"
          ? "Talking"
          : contact.company_stage,
        next_follow_up_at: nextFollowUp,
        timeline_events: pushTimelineEvent(contact.timeline_events, "dm", `DM ${status.toLowerCase()}`),
        updated_at: now
      };
    });

    const log = await StorageManager.getDmLog();
    const nextLog = [{ at: now, contact_id: id, bucket: matchedBucket, type: status }, ...log].slice(0, 1500);

    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: updated, [DM_LOG_KEY]: nextLog }, () => resolve(true));
    });
  }
};
