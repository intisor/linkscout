// LinkScout Local Storage wrapper
const CONTACTS_KEY = "contacts";

function toSafeContact(raw) {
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
    note: typeof raw?.note === "string" ? raw.note.slice(0, 500) : "",
    company_stage: raw?.company_stage || "Scouting",
    saved_at: raw?.saved_at || new Date().toISOString(),
    last_visited: raw?.last_visited || new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

const StorageManager = {
  // Save contact
  saveContact: async (contact) => {
    const contacts = await StorageManager.getAllContacts();
    const normalized = toSafeContact(contact);
    
    // Deduplicate by profile_url or id
    const existingIndex = contacts.findIndex((c) =>
      (normalized.profile_url && c.profile_url === normalized.profile_url) || c.id === normalized.id
    );

    if (existingIndex > -1) {
      contacts[existingIndex] = { 
        ...contacts[existingIndex], 
        ...normalized,
        saved_at: contacts[existingIndex].saved_at || normalized.saved_at,
        updated_at: new Date().toISOString() 
      };
    } else {
      contacts.push(normalized);
    }

    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: contacts }, () => {
        resolve(true);
      });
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
        last_visited: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    return new Promise((resolve) => {
      chrome.storage.local.set({ [CONTACTS_KEY]: updated }, () => resolve(true));
    });
  }
};
