// main content script to extract LinkedIn data based on selectors
console.log("LinkScout content script loaded.");

// Helper: Get node list of all sections
function getSectionsList() {
    return document.querySelectorAll("section[data-view-name='profile-card']");
}

function getSectionWithId(list, sectionId) {
   return Array.from(list).find(sec => sec.children[0]?.id === sectionId) || null;
}

// 1. Extract Basic Profile Data
function getBasicProfileData() {
    const data = {
        name: "—",
        headline: "—",
        location: "—",
        about: "—",
        profile_url: window.location.href.split('?')[0],
        photo_url: ""
    };

    for (const [key, selector] of Object.entries(window.SELECTORS.basicProfile)) {
        if(key === 'photo_url') continue; // Optional
        const element = document.querySelector(selector);
        if (element) {
            data[key] = element.textContent.trim();
        }
    }
    
    // Sometimes 'about' requires clicking 'show more' or is hidden, we just grab what we can
    if(data.about.length > 300) {
        data.about = data.about.substring(0, 300) + "..."; // PRD requirement: first 300 chars
    }

    return data;
}

// 2. Extract Most Recent Experience Data
function getRecentExperienceData() {
    const sections = getSectionsList();
    const expNode = getSectionWithId(sections, "experience");
    if (!expNode) return { company: "—", role: "—" };

    const ul = expNode.children[2]?.querySelector("div > ul");
    if (!ul) return { company: "—", role: "—" };

    const firstLi = ul.querySelector("li"); // Get the very first experience item
    if(!firstLi) return { company: "—", role: "—" };
    
    // Check if it's a multi-role company block (e.g. user got promoted within same company)
    const nestedUL = firstLi.querySelector("ul");
    const isMultiRole = nestedUL !== null;

    let company = "—";
    let role = "—";

    if (isMultiRole) {
        const companyEl = firstLi.querySelector(window.SELECTORS.experience.multiRole.companyName);
        const roleEl = firstLi.querySelector(window.SELECTORS.experience.multiRole.subli.jobTitle);
        company = companyEl ? companyEl.textContent.trim().split('\n')[0] : "—";
        role = roleEl ? roleEl.textContent.trim() : "—";
    } else {
        const companyEl = firstLi.querySelector(window.SELECTORS.experience.companyAndType);
        const roleEl = firstLi.querySelector(window.SELECTORS.experience.jobTitle);
        // "CompanyName · Full-time" -> "CompanyName"
        company = companyEl ? companyEl.textContent.trim().split(' · ')[0] : "—";
        role = roleEl ? roleEl.textContent.trim() : "—";
    }

    return { company, role };
}

// 3. Assemble Full Payload
function extractFullProfile() {
    const basicInfo = getBasicProfileData();
    const expInfo = getRecentExperienceData();

    return {
        id: "ls_" + Date.now().toString() + "_" + Math.random().toString(36).substring(2, 7),
        name: basicInfo.name,
        headline: basicInfo.headline,
        company: expInfo.company !== "—" ? expInfo.company : "—", // Favor explicit experience block, fallback to headline later if needed
        location: basicInfo.location,
        about: basicInfo.about,
        profile_url: basicInfo.profile_url,
        tags: [],
        note: "",
        company_stage: "Scouting",
        saved_at: new Date().toISOString(),
        last_visited: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };
}

// Listen for messages from the sidebar or background script to trigger extraction
if (!window.linkscoutListenerAdded) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.type === "CAPTURE_PROFILE") {
            console.log("LinkScout: Extraction triggered.");
            const profileData = extractFullProfile();
            sendResponse({ success: true, data: profileData });
        }
        return true; // Keep message channel open for async response
    });
    window.linkscoutListenerAdded = true;
}
