// LinkScout Local Storage wrapper
const StorageManager = {
  // Save contact
  saveContact: async (contact) => {
    const contacts = await StorageManager.getAllContacts();
    
    // Deduplicate by profile_url or id
    const existingIndex = contacts.findIndex(c => c.profile_url === contact.profile_url);
    if (existingIndex > -1) {
      contacts[existingIndex] = { 
        ...contacts[existingIndex], 
        ...contact, 
        updated_at: new Date().toISOString() 
      };
    } else {
      contacts.push(contact);
    }

    return new Promise((resolve) => {
      chrome.storage.local.set({ contacts }, () => {
        resolve(true);
      });
    });
  },

  // Retrieve all contacts
  getAllContacts: async () => {
    return new Promise((resolve) => {
      chrome.storage.local.get(['contacts'], (result) => {
        resolve(result.contacts || []);
      });
    });
  },

  // Delete contact
  deleteContact: async (id) => {
    let contacts = await StorageManager.getAllContacts();
    contacts = contacts.filter(c => c.id !== id);
    return new Promise((resolve) => {
      chrome.storage.local.set({ contacts }, () => resolve(true));
    });
  }
};
