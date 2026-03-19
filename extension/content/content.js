// main content script to extract LinkedIn data based on selectors
console.log("LinkScout content script loaded.");

function normalizeText(value) {
    return (value || "").replace(/\s+/g, " ").trim();
}

function getSelectorList(selectorOrList) {
    if (!selectorOrList) return [];
    return Array.isArray(selectorOrList) ? selectorOrList : [selectorOrList];
}

function queryFirst(root, selectorOrList) {
    const selectors = getSelectorList(selectorOrList);
    for (const selector of selectors) {
        const node = root.querySelector(selector);
        if (node) return node;
    }
    return null;
}

function queryFirstText(root, selectorOrList, fallback = "—") {
    const node = queryFirst(root, selectorOrList);
    if (!node) return fallback;
    const text = normalizeText(node.textContent);
    return text || fallback;
}

function getCurrentProfilePath() {
    return (window.location.pathname || "").replace(/\/+$/, "").toLowerCase();
}

function toPathFromHref(href) {
    if (!href) return "";
    try {
        return new URL(href, window.location.origin).pathname.replace(/\/+$/, "").toLowerCase();
    } catch {
        return "";
    }
}

function textLooksLikeName(text) {
    if (!text || text === "—") return false;
    if (text.length < 3 || text.length > 90) return false;
    if (/\d{3,}/.test(text)) return false;
    if (/\b(1st|2nd|3rd)\b/i.test(text)) return false;
    if (/followers?|connections?|contact info|message|more/i.test(text)) return false;
    const words = text.split(/\s+/).filter(Boolean);
    return words.length >= 2 && words.length <= 8;
}

function textLooksLikeHeadline(text) {
    if (!text || text === "—") return false;
    if (text.length < 12 || text.length > 220) return false;
    if (textLooksLikeName(text)) return false;
    if (/followers?|connections?|contact info|1st|2nd|3rd|message|more profiles|explore premium|view my|show all/i.test(text)) return false;
    return true;
}

function textLooksLikeLocation(text) {
    if (!text || text === "—") return false;
    if (text.length < 4 || text.length > 80) return false;
    if (/followers?|connections?|contact info|message|more profiles|explore premium/i.test(text)) return false;
    if (!text.includes(",")) return false;
    return true;
}

function normalizeNameCandidate(text) {
    if (!text) return "—";
    const cleaned = normalizeText(text)
        .replace(/\s*·\s*(1st|2nd|3rd)\b/gi, "")
        .replace(/\s*\(.*?\)\s*$/, "")
        .replace(/\s{2,}/g, " ")
        .trim();
    return cleaned || "—";
}

function normalizeLocationCandidate(text) {
    if (!text) return "—";
    const firstChunk = normalizeText(text).split(/[·•]/)[0].trim();
    const cleaned = firstChunk
        .replace(/\bcontact info\b/i, "")
        .replace(/[\-–—|]+$/g, "")
        .trim();
    return cleaned || "—";
}

function normalizeHeadlineCandidate(text) {
    if (!text) return "—";
    const cleaned = normalizeText(text)
        .replace(/\s*[-–—]?\s*[·•]\s*[-–—]?\s*/g, " | ")
        .replace(/\s*\|\s*/g, " | ")
        .replace(/(\s\|\s)+/g, " | ")
        .replace(/^[\|\-–—\s]+|[\|\-–—\s]+$/g, "")
        .trim();
    return cleaned || "—";
}

function normalizeRoleCandidate(text) {
    if (!text) return "—";
    const cleaned = normalizeText(text)
        .replace(/^(?:…|\.\.\.)\s*more\b/i, "")
        .replace(/[\-–—|]+$/g, "")
        .trim();
    return cleaned || "—";
}

function normalizeAboutCandidate(text) {
    if (!text) return "—";
    const cleaned = normalizeText(text)
        .replace(/^about\s*/i, "")
        .replace(/(?:…|\.\.\.)\s*more$/i, "")
        .replace(/\bmore$/i, "")
        .trim();
    return cleaned || "—";
}

function normalizeCompanyCandidate(text) {
    if (!text) return "—";
    const normalized = normalizeText(text);

    const firstChunk = normalized.split(/[·•|]/)[0].trim();
    const withoutNoise = firstChunk
        .replace(/^(?:…|\.\.\.)\s*more\b/i, "")
        .replace(/\b(Full-time|Part-time|Self-employed|Contract|Internship|Freelance|Temporary)\b/i, "")
        .replace(/\bcontact info\b/i, "")
        .replace(/[\-–—|]+$/g, "")
        .trim();

    return withoutNoise || "—";
}

function normalizeCompanyUrlCandidate(href) {
    if (!href) return "";
    try {
        const url = new URL(href, window.location.origin);
        const clean = `${url.origin}${url.pathname}`;
        if (/^https:\/\/(www\.)?linkedin\.com\/(company|school)\//i.test(clean)) {
            return clean;
        }
        return "";
    } catch {
        return "";
    }
}

function textLooksLikeRole(text) {
    return /(engineer|developer|architect|officer|consultant|manager|lead|founder|coach|director|ceo|cto|principal)/i.test(text || "");
}

function isValidRoleCandidate(text) {
    const value = normalizeText(text);
    if (!value || value === "—") return false;
    if (value.length < 3 || value.length > 100) return false;
    if (/^(experience|show all|more|…\s*more)$/i.test(value)) return false;
    if (/\d{4}|\b(?:yrs?|mos?|present)\b/i.test(value)) return false;
    if (/[,]/.test(value) && value.split(",").length > 2) return false;
    if (/followers?|connections?|skills?|recommendation/i.test(value)) return false;
    return textLooksLikeRole(value);
}

function isValidCompanyCandidate(text) {
    const value = normalizeCompanyCandidate(text);
    if (!value || value === "—") return false;
    if (value.length < 2 || value.length > 90) return false;
    if (/^(\.{2,}|…\s*more|more|show all|show job)$/i.test(value)) return false;
    if (/\bmore\b/i.test(value) && value.split(/\s+/).length <= 2) return false;
    if (/(followers?|connections?|contact info|recommendation|skills?)/i.test(value)) return false;
    if (/\b(present|remote|hybrid)\b/i.test(value)) return false;
    if (/^(hiring|profile enhanced)/i.test(value)) return false;
    if (textLooksLikeRole(value) && value.split(/\s+/).length <= 5) return false;
    return true;
}

function getVisibleTextCandidates(root) {
    const seen = new Set();
    const results = [];
    for (const el of Array.from(root.querySelectorAll("h1,h2,h3,p,span,li,div,a"))) {
        const text = normalizeText(el.textContent);
        if (!text || text.length < 2) continue;
        if (seen.has(text)) continue;
        seen.add(text);
        results.push(text);
    }
    return results;
}

function getSectionSnapshots() {
    const sections = Array.from(document.querySelectorAll("main section"));
    return sections.map((section, index) => {
        const headingEl = section.querySelector("h1,h2,h3");
        return {
            index,
            section,
            heading: normalizeText(headingEl?.textContent)
        };
    });
}

function getSectionByHeading(pattern) {
    return getSectionSnapshots().find((item) => pattern.test(item.heading || "")) || null;
}

function extractTopCardFromSections() {
    const snapshots = getSectionSnapshots();
    if (!snapshots.length) {
        return { name: "—", headline: "—", location: "—" };
    }

    const top = snapshots[0];
    const texts = getVisibleTextCandidates(top.section);

    const normalizedHeading = normalizeNameCandidate(top.heading);
    const result = {
        name: textLooksLikeName(normalizedHeading) ? normalizedHeading : "—",
        headline: "—",
        location: "—"
    };

    if (result.name === "—") {
        const nameCandidate = texts
            .map(normalizeNameCandidate)
            .find(textLooksLikeName);
        if (nameCandidate) result.name = nameCandidate;
    }

    const locationCandidate = texts.find((text) => textLooksLikeLocation(normalizeLocationCandidate(text)));
    if (locationCandidate) result.location = normalizeLocationCandidate(locationCandidate);

    const headlinePipeCandidate = texts.find((text) => {
        const value = normalizeText(text);
        if (!value.includes("|")) return false;
        if (!textLooksLikeHeadline(value)) return false;
        if (value.includes(result.name)) return false;
        return true;
    });
    if (headlinePipeCandidate) {
        result.headline = normalizeHeadlineCandidate(headlinePipeCandidate);
        return result;
    }

    const headlineCandidate = texts.find((text) => {
        const value = normalizeText(text);
        if (!textLooksLikeHeadline(value)) return false;
        if (text === result.name) return false;
        if (textLooksLikeLocation(text)) return false;
        if (/\b(1st|2nd|3rd)\b/i.test(value)) return false;
        return true;
    });
    if (headlineCandidate) result.headline = normalizeHeadlineCandidate(headlineCandidate);

    return result;
}

function extractTopCardFallback() {
    const result = {
        name: "—",
        headline: "—",
        location: "—"
    };

    const currentPath = getCurrentProfilePath();
    const profileAnchors = Array.from(document.querySelectorAll("main a[href*='/in/']"));

    const exactAnchor = profileAnchors.find((anchor) => toPathFromHref(anchor.getAttribute("href")) === currentPath);
    const anchor = exactAnchor || profileAnchors[0] || null;

    if (anchor) {
        const heading = anchor.querySelector("h1, h2") || anchor.closest("main")?.querySelector("h1, h2");
        const headingText = normalizeNameCandidate(heading?.textContent);
        if (textLooksLikeName(headingText)) {
            result.name = headingText;
        }

        const scope = anchor.closest("section, article, div") || document.querySelector("main") || document;
        const textBlocks = Array.from(scope.querySelectorAll("p, span, div"))
            .map((el) => normalizeText(el.textContent))
            .filter(Boolean);

        const headline = textBlocks.find(textLooksLikeHeadline);
        if (headline) result.headline = normalizeHeadlineCandidate(headline);

        const location = textBlocks.find((text) => textLooksLikeLocation(normalizeLocationCandidate(text)));
        if (location) result.location = normalizeLocationCandidate(location);
    }

    if (result.name === "—") {
        const hCandidate = Array.from(document.querySelectorAll("main h1, main h2"))
            .map((el) => normalizeNameCandidate(el.textContent))
            .find(textLooksLikeName);
        if (hCandidate) result.name = hCandidate;
    }

    if (result.name === "—") {
        const ogTitle = normalizeText(document.querySelector("meta[property='og:title']")?.getAttribute("content"));
        if (ogTitle) {
            result.name = normalizeNameCandidate(ogTitle.split("|")[0]);
        }
    }

    if (result.headline === "—") {
        const desc = normalizeText(document.querySelector("meta[name='description']")?.getAttribute("content"));
        if (textLooksLikeHeadline(desc)) {
            result.headline = normalizeHeadlineCandidate(desc);
        }
    }

    const sectionFallback = extractTopCardFromSections();
    if (result.name === "—" && sectionFallback.name !== "—") result.name = sectionFallback.name;
    if (result.headline === "—" && sectionFallback.headline !== "—") result.headline = sectionFallback.headline;
    if (result.location === "—" && sectionFallback.location !== "—") result.location = sectionFallback.location;

    return result;
}

function extractAboutFallback() {
    const aboutSection = getSectionByHeading(/^about$/i) || getSectionByHeading(/about/i);
    if (!aboutSection) return "—";

    const candidates = getVisibleTextCandidates(aboutSection.section)
        .filter((text) => text.length > 35)
        .filter((text) => !/^about$/i.test(text))
        .filter((text) => !/^top skills/i.test(text));

    if (!candidates.length) return "—";
    const normalizedCandidates = candidates.map((text) => normalizeAboutCandidate(text)).filter((text) => text !== "—");
    if (!normalizedCandidates.length) return "—";
    const longCandidate = normalizedCandidates.find((text) => text.length > 90);
    return longCandidate || normalizedCandidates[0] || "—";
}

function extractLocationFromExperienceFallback() {
    const experienceSection = getSectionByHeading(/^experience$/i) || getSectionByHeading(/experience/i);
    if (!experienceSection) return "—";

    const texts = getVisibleTextCandidates(experienceSection.section)
        .map((text) => normalizeLocationCandidate(text))
        .filter((text) => textLooksLikeLocation(text))
        .filter((text) => !/\bremote\b/i.test(text));

    return texts[0] || "—";
}

function extractCompanyFromExperienceFallback() {
    const experienceSection = getSectionByHeading(/^experience$/i) || getSectionByHeading(/experience/i);
    if (!experienceSection) return "—";

    const blacklist = /(experience|show all|see all|followers?|connections?|message|recommendation)/i;
    const texts = getVisibleTextCandidates(experienceSection.section)
        .filter((text) => text.length >= 3 && text.length <= 80)
        .filter((text) => !blacklist.test(text))
        .filter((text) => !/^\d/.test(text))
        .filter((text) => !/\d{4}/.test(text));

    const employmentTypeRegex = /(Full-time|Part-time|Self-employed|Contract|Internship|Freelance|Temporary)/i;
    const employmentLines = texts.filter((text) => employmentTypeRegex.test(text));
    for (const line of employmentLines) {
        const lineText = normalizeText(line);
        const match = lineText.match(/^(.+?)(?:\s*[·•|\-]?\s*)(Full-time|Part-time|Self-employed|Contract|Internship|Freelance|Temporary)\b/i);
        const raw = match ? match[1] : lineText.split(/[·•]/)[0];
        const cleaned = normalizeCompanyCandidate(raw);
        if (cleaned && !textLooksLikeRole(cleaned) && isValidCompanyCandidate(cleaned)) {
            return cleaned;
        }
    }

    const atCandidate = texts.find((text) => /( at | @ )/i.test(text));
    if (atCandidate) {
        const atCompany = normalizeCompanyCandidate(atCandidate.split(/ at | @ /i).pop()) || "—";
        if (isValidCompanyCandidate(atCompany)) {
            return atCompany;
        }
    }

    const companyCandidate = texts.find((text) => {
        if (!isValidCompanyCandidate(text)) return false;
        if (textLooksLikeName(text)) return false;
        if (textLooksLikeLocation(text)) return false;
        if (text.includes("|")) return false;
        return text.split(/\s+/).length <= 8;
    });

    return normalizeCompanyCandidate(companyCandidate) || "—";
}

function extractCompanyLinkFromExperienceFallback() {
    const experienceSection = getSectionByHeading(/^experience$/i) || getSectionByHeading(/experience/i);
    if (!experienceSection) return "";

    const anchors = Array.from(experienceSection.section.querySelectorAll("a[href]"));
    for (const anchor of anchors) {
        const normalized = normalizeCompanyUrlCandidate(anchor.getAttribute("href"));
        if (normalized) return normalized;
    }

    return "";
}

function extractRoleFromExperienceFallback() {
    const experienceSection = getSectionByHeading(/^experience$/i) || getSectionByHeading(/experience/i);
    if (!experienceSection) return "—";

    const texts = getVisibleTextCandidates(experienceSection.section)
        .filter((text) => text.length >= 3 && text.length <= 100)
        .filter((text) => !/^(experience|show all|more|…\s*more)$/i.test(text));

    const direct = texts.find((text) => isValidRoleCandidate(text));
    if (direct) return normalizeRoleCandidate(direct);

    const combined = texts.find((text) =>
        /(engineer|developer|architect|officer|consultant|manager|lead|founder|coach|director|ceo|cto|principal)/i.test(text)
    );
    if (combined) {
        const split = combined.split(/[·•|]/).map((part) => normalizeRoleCandidate(part));
        const rolePart = split.find((part) => isValidRoleCandidate(part));
        if (rolePart) return rolePart;
    }

    return "—";
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function getExperienceSection() {
    const sectionFromAnchor = document.getElementById("experience")?.closest("section");
    if (sectionFromAnchor) return sectionFromAnchor;

    const selectorSection = queryFirst(document, window.SELECTORS?.experience?.section || []);
    if (selectorSection) return selectorSection;

    return Array.from(document.querySelectorAll("section")).find((section) => {
        const heading = section.querySelector("h2, h3");
        return /experience/i.test(normalizeText(heading?.textContent));
    }) || null;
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

    const basic = window.SELECTORS?.basicProfile || {};
    data.name = queryFirstText(document, basic.name, "—");
    data.headline = queryFirstText(document, basic.headline, "—");
    data.location = queryFirstText(document, basic.location, "—");
    data.about = queryFirstText(document, basic.about, "—");
    const photoNode = queryFirst(document, basic.photo_url);
    if (photoNode && photoNode.src) data.photo_url = photoNode.src;

    const fallback = extractTopCardFallback();
    if (data.name === "—" && fallback.name !== "—") data.name = fallback.name;
    if (data.headline === "—" && fallback.headline !== "—") data.headline = fallback.headline;
    if (data.location === "—" && fallback.location !== "—") data.location = fallback.location;
    if (data.about === "—") {
        const aboutFallback = extractAboutFallback();
        if (aboutFallback !== "—") data.about = aboutFallback;
    }

    data.about = normalizeAboutCandidate(data.about);
    
    // Sometimes 'about' requires clicking 'show more' or is hidden, we just grab what we can
    if (data.about.length > 300) {
        data.about = data.about.substring(0, 300) + "..."; // PRD requirement: first 300 chars
    }

    return data;
}

// 2. Extract Most Recent Experience Data
function getRecentExperienceData() {
    const expNode = getExperienceSection();
    if (!expNode) return { company: "—", role: "—", company_url: "" };

    const itemSelector = getSelectorList(window.SELECTORS?.experience?.item || []);
    let firstLi = null;
    for (const selector of itemSelector) {
        firstLi = expNode.querySelector(selector);
        if (firstLi) break;
    }
    if (!firstLi) {
        firstLi = expNode.querySelector("li");
    }
    if (!firstLi) return { company: "—", role: "—", company_url: "" };
    
    // Check if it's a multi-role company block (e.g. user got promoted within same company)
    const nestedUL = firstLi.querySelector("ul");
    const isMultiRole = nestedUL !== null;

    let company = "—";
    let role = "—";
    let companyUrl = "";

    if (isMultiRole) {
        company = queryFirstText(firstLi, window.SELECTORS?.experience?.multiRole?.companyName, "—").split("\n")[0];
        role = queryFirstText(firstLi, window.SELECTORS?.experience?.multiRole?.subRoleTitle, "—");
    } else {
        company = queryFirstText(firstLi, window.SELECTORS?.experience?.companyAndType, "—");
        role = queryFirstText(firstLi, window.SELECTORS?.experience?.jobTitle, "—");
        // "CompanyName · Full-time" -> "CompanyName"
        company = company.split(/[·•]/)[0] || "—";
    }

    const companyAnchor = firstLi.querySelector("a[href*='/company/'], a[href*='/school/']");
    companyUrl = normalizeCompanyUrlCandidate(companyAnchor?.getAttribute("href"));

    company = normalizeCompanyCandidate(company);

    if (!isValidCompanyCandidate(company)) {
        company = "—";
    }

    return { company, role, company_url: companyUrl };
}

// 3. Assemble Full Payload
function extractFullProfile() {
    const basicInfo = getBasicProfileData();
    const normalizedName = normalizeNameCandidate(basicInfo.name);
    const fallbackLocation = extractLocationFromExperienceFallback();
    const normalizedLocation = normalizeLocationCandidate(
        basicInfo.location !== "—" ? basicInfo.location : fallbackLocation
    );
    const normalizedHeadline = normalizeHeadlineCandidate(basicInfo.headline);
    const expInfo = getRecentExperienceData();
    const fallbackRole = extractRoleFromExperienceFallback();
    const normalizedRole = isValidRoleCandidate(expInfo.role)
        ? normalizeRoleCandidate(expInfo.role)
        : normalizeRoleCandidate(fallbackRole);
    const headlineCompanyMatch = normalizedHeadline.match(/(?:at|@)\s+(.+)$/i);
    const fallbackCompany = headlineCompanyMatch ? normalizeText(headlineCompanyMatch[1]) : "—";
    const experienceFallbackCompany = extractCompanyFromExperienceFallback();
    const experienceFallbackCompanyUrl = extractCompanyLinkFromExperienceFallback();
    const company = isValidCompanyCandidate(expInfo.company)
        ? normalizeCompanyCandidate(expInfo.company)
        : (isValidCompanyCandidate(experienceFallbackCompany)
            ? normalizeCompanyCandidate(experienceFallbackCompany)
            : (isValidCompanyCandidate(fallbackCompany) ? normalizeCompanyCandidate(fallbackCompany) : "—"));
    const companyUrl = normalizeCompanyUrlCandidate(expInfo.company_url) || normalizeCompanyUrlCandidate(experienceFallbackCompanyUrl);

    return {
        id: "ls_" + Date.now().toString() + "_" + Math.random().toString(36).substring(2, 7),
        name: normalizedName,
        headline: normalizedHeadline,
        experience_role: normalizedRole,
        company,
        company_url: companyUrl,
        location: normalizedLocation,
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

function buildDebugPayload(profile) {
    const sectionHeadings = getSectionSnapshots().map((entry) => entry.heading || "(no heading)");
    const experienceSection = getExperienceSection();
    const experienceTexts = experienceSection ? getVisibleTextCandidates(experienceSection).slice(0, 80) : [];
    const aboutSection = getSectionByHeading(/^about$/i) || getSectionByHeading(/about/i);
    const aboutTexts = aboutSection ? getVisibleTextCandidates(aboutSection.section).slice(0, 40) : [];

    return {
        url: window.location.href,
        timestamp: new Date().toISOString(),
        sectionHeadings,
        profileSnapshot: profile,
        experienceTexts,
        aboutTexts
    };
}

function hasProfileSignal(profile) {
    if (!profile) return false;
    const name = normalizeText(profile.name);
    const secondary = [profile.headline, profile.company, profile.location, profile.about]
        .map((v) => normalizeText(v))
        .some((value) => value && value !== "—");
    return name && name !== "—" && secondary;
}

async function extractWithRetry(options = {}) {
    const forceRefresh = Boolean(options.forceRefresh);
    const attempts = Number(options.attempts) || (forceRefresh ? 10 : 5);
    const delayMs = Number(options.delayMs) || 350;

    const includeDebug = Boolean(options.debug);
    let latest = null;
    for (let i = 0; i < attempts; i += 1) {
        latest = extractFullProfile();
        if (hasProfileSignal(latest)) {
            const payload = {
                success: true,
                data: latest,
                meta: {
                    ready: true,
                    attempt: i + 1,
                    attempts
                }
            };
            if (includeDebug) {
                payload.debug = buildDebugPayload(latest);
            }
            return {
                ...payload
            };
        }

        if (i < attempts - 1) {
            await sleep(delayMs);
        }
    }

    const payload = {
        success: true,
        data: latest || extractFullProfile(),
        meta: {
            ready: false,
            attempt: attempts,
            attempts
        }
    };
    if (includeDebug) {
        payload.debug = buildDebugPayload(payload.data);
    }
    return payload;
}

// Listen for messages from the sidebar or background script to trigger extraction
if (!window.linkscoutListenerAdded) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.type === "CAPTURE_PROFILE") {
            console.log("LinkScout: Extraction triggered.");
            extractWithRetry(request)
                .then((result) => sendResponse(result))
                .catch((error) => {
                    sendResponse({
                        success: false,
                        error: error?.message || "Unknown capture error"
                    });
                });

            return true;
        }
        return false;
    });
    window.linkscoutListenerAdded = true;
}
