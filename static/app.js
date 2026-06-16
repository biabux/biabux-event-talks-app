// App State
let appData = {
    updated_at: "",
    entries: [],
    filteredEntries: []
};

let activeFilters = {
    search: "",
    type: "all"
};

// SVG Character Progress Ring Circle Constants
const CIRCLE_RADIUS = 10;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

// DOM Elements
const elements = {
    refreshBtn: document.getElementById("refresh-btn"),
    spinnerIcon: document.querySelector(".spinner-icon"),
    lastUpdatedText: document.getElementById("last-updated-text"),
    searchInput: document.getElementById("search-input"),
    filterPillsList: document.getElementById("filter-pills-list"),
    feedTimeline: document.getElementById("feed-timeline"),
    loadingState: document.getElementById("loading-state"),
    errorState: document.getElementById("error-state"),
    errorMessage: document.getElementById("error-message"),
    emptyState: document.getElementById("empty-state"),
    retryBtn: document.getElementById("retry-btn"),
    clearFiltersBtn: document.getElementById("clear-filters-btn"),
    
    // Modal Elements
    tweetModal: document.getElementById("tweet-modal"),
    modalBackdrop: document.getElementById("modal-backdrop"),
    closeModalBtn: document.getElementById("close-modal-btn"),
    tweetDate: document.getElementById("tweet-date"),
    tweetTypeBadge: document.getElementById("tweet-type-badge"),
    tweetTextarea: document.getElementById("tweet-textarea"),
    charCount: document.getElementById("char-count"),
    charProgress: document.getElementById("char-progress"),
    copyTweetBtn: document.getElementById("copy-tweet-btn"),
    submitTweetBtn: document.getElementById("submit-tweet-btn")
};

// Initialize the Application
document.addEventListener("DOMContentLoaded", () => {
    // Fetch initial release notes
    fetchReleaseNotes();

    // Setup Event Listeners
    elements.refreshBtn.addEventListener("click", fetchReleaseNotes);
    elements.retryBtn.addEventListener("click", fetchReleaseNotes);
    elements.clearFiltersBtn.addEventListener("click", clearFilters);
    
    // Search input
    elements.searchInput.addEventListener("input", (e) => {
        activeFilters.search = e.target.value.trim().toLowerCase();
        applyFiltersAndRender();
    });

    // Category filter pills
    elements.filterPillsList.addEventListener("click", (e) => {
        const pill = e.target.closest(".pill");
        if (!pill) return;

        // Toggle active class
        document.querySelectorAll(".filter-pills .pill").forEach(p => p.classList.remove("active"));
        pill.classList.add("active");

        activeFilters.type = pill.dataset.type;
        applyFiltersAndRender();
    });

    // Modal Close Listeners
    elements.closeModalBtn.addEventListener("click", closeTweetModal);
    elements.modalBackdrop.addEventListener("click", closeTweetModal);
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !elements.tweetModal.classList.contains("hidden")) {
            closeTweetModal();
        }
    });

    // Tweet Input Character Counter Listener
    elements.tweetTextarea.addEventListener("input", updateTweetCounter);
    
    // Copy Tweet button
    elements.copyTweetBtn.addEventListener("click", copyTweetToClipboard);
    
    // Submit Tweet button
    elements.submitTweetBtn.addEventListener("click", postTweetToTwitter);

    // Init progress circle
    if (elements.charProgress) {
        elements.charProgress.style.strokeDasharray = `${CIRCLE_CIRCUMFERENCE} ${CIRCLE_CIRCUMFERENCE}`;
        elements.charProgress.style.strokeDashoffset = CIRCLE_CIRCUMFERENCE;
    }
});

// Fetch release notes from backend Flask API
async function fetchReleaseNotes() {
    // Show loading spinner & set loading state
    elements.spinnerIcon.classList.add("spinning");
    elements.refreshBtn.disabled = true;
    
    elements.loadingState.classList.remove("hidden");
    elements.feedTimeline.classList.add("hidden");
    elements.errorState.classList.add("hidden");
    elements.emptyState.classList.add("hidden");

    try {
        const response = await fetch("/api/releases");
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        
        const data = await response.json();
        if (data.error) {
            throw new Error(data.error);
        }

        appData.updated_at = data.updated_at || new Date().toISOString();
        appData.entries = data.entries || [];
        
        // Format last updated text
        const formattedDate = formatISOToLocal(appData.updated_at);
        elements.lastUpdatedText.textContent = `Last Refreshed: ${formattedDate}`;

        applyFiltersAndRender();

    } catch (err) {
        console.error("Error fetching release notes:", err);
        elements.errorMessage.textContent = err.message || "Failed to load release notes.";
        elements.errorState.classList.remove("hidden");
        elements.loadingState.classList.add("hidden");
    } finally {
        elements.spinnerIcon.classList.remove("spinning");
        elements.refreshBtn.disabled = false;
    }
}

// Format ISO string from XML metadata to readable string
function formatISOToLocal(isoStr) {
    if (!isoStr) return "N/A";
    try {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return isoStr;
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " " + d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch (e) {
        return isoStr;
    }
}

// Clear all filter settings
function clearFilters() {
    elements.searchInput.value = "";
    activeFilters.search = "";
    activeFilters.type = "all";
    
    document.querySelectorAll(".filter-pills .pill").forEach(p => {
        if (p.dataset.type === "all") {
            p.classList.add("active");
        } else {
            p.classList.remove("active");
        }
    });

    applyFiltersAndRender();
}

// Apply keyword search and type filter to the stored feed data
function applyFiltersAndRender() {
    const searchVal = activeFilters.search;
    const typeVal = activeFilters.type;

    // Filter local data
    const filtered = appData.entries.map(entry => {
        // Deep copy of entry to prevent mutating main list
        const entryCopy = { ...entry, updates: [...entry.updates] };
        
        entryCopy.updates = entryCopy.updates.filter(update => {
            // Match category type
            const typeMatches = (typeVal === "all") || (update.type.toLowerCase() === typeVal);
            
            // Match search keywords
            const searchMatches = !searchVal || 
                update.text.toLowerCase().includes(searchVal) || 
                update.type.toLowerCase().includes(searchVal) ||
                entry.date.toLowerCase().includes(searchVal);

            return typeMatches && searchMatches;
        });

        return entryCopy;
    }).filter(entry => entry.updates.length > 0); // Keep only entries that have matches

    appData.filteredEntries = filtered;
    renderTimeline();
}

// Render filtered release notes
function renderTimeline() {
    elements.loadingState.classList.add("hidden");

    if (appData.filteredEntries.length === 0) {
        elements.feedTimeline.classList.add("hidden");
        elements.emptyState.classList.remove("hidden");
        return;
    }

    elements.emptyState.classList.add("hidden");
    elements.feedTimeline.classList.remove("hidden");
    elements.feedTimeline.innerHTML = "";

    appData.filteredEntries.forEach(entry => {
        // Create date group wrapper
        const dateGroup = document.createElement("div");
        dateGroup.className = "date-group";

        // Date header
        const dateHeader = document.createElement("div");
        dateHeader.className = "date-header";
        dateHeader.innerHTML = `
            <div class="date-bullet"></div>
            <h2 class="date-title">${escapeHTML(entry.date)}</h2>
        `;
        dateGroup.appendChild(dateHeader);

        // Updates container
        const updatesList = document.createElement("div");
        updatesList.className = "updates-list";

        entry.updates.forEach(update => {
            const card = document.createElement("article");
            card.className = "update-card";
            card.dataset.id = update.id;
            
            const badgeClass = update.type.toLowerCase();
            
            card.innerHTML = `
                <div class="card-header">
                    <span class="badge ${badgeClass}">${escapeHTML(update.type)}</span>
                    <div class="card-actions">
                        <button class="btn-tweet-sm" title="Draft Tweet about this update">
                            <svg viewBox="0 0 24 24" width="12" height="12">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                            </svg>
                            <span>Tweet</span>
                        </button>
                    </div>
                </div>
                <div class="card-body">
                    ${update.html}
                </div>
            `;

            // Tweet button event listener
            card.querySelector(".btn-tweet-sm").addEventListener("click", () => {
                openTweetModal(entry.date, update.type, update.text, entry.link);
            });

            updatesList.appendChild(card);
        });

        dateGroup.appendChild(updatesList);
        elements.feedTimeline.appendChild(dateGroup);
    });
}

// Open Tweet Composer Modal with dynamically formatted template
function openTweetModal(date, type, text, link) {
    elements.tweetDate.textContent = date;
    
    // Clear previous badge styles and add the new one
    elements.tweetTypeBadge.className = "badge " + type.toLowerCase();
    elements.tweetTypeBadge.textContent = type;

    // Compose Tweet Content
    // Structure: BigQuery [Type] (Date): [Excerpt] \n\nRead: [Link] #BigQuery #GoogleCloud
    const header = `BigQuery [${type}] (${date}): `;
    const footer = `\n\nRead details: ${link} #BigQuery #GoogleCloud`;
    
    // Calculate character allocation
    const targetLimit = 280;
    const reservedLen = header.length + footer.length;
    const maxExcerptLen = targetLimit - reservedLen;
    
    let excerpt = text;
    if (text.length > maxExcerptLen) {
        // Truncate to ensure the total size stays under 280
        excerpt = text.substring(0, maxExcerptLen - 3) + "...";
    }

    const initialTweet = `${header}${excerpt}${footer}`;
    
    elements.tweetTextarea.value = initialTweet;
    elements.tweetModal.classList.remove("hidden");
    
    // Focus textarea
    setTimeout(() => elements.tweetTextarea.focus(), 100);
    
    updateTweetCounter();
}

// Close the Tweet Composer Modal
function closeTweetModal() {
    elements.tweetModal.classList.add("hidden");
    // Clear state
    elements.tweetTextarea.value = "";
}

// Update character counters and the SVG progress circle
function updateTweetCounter() {
    const text = elements.tweetTextarea.value;
    const textLen = text.length;
    const limit = 280;
    const remaining = limit - textLen;

    elements.charCount.textContent = remaining;

    // Handle styling warning thresholds
    const container = elements.charCount.parentElement;
    container.classList.remove("char-warning", "char-danger");
    elements.submitTweetBtn.disabled = false;
    
    if (remaining < 0) {
        container.classList.add("char-danger");
        elements.submitTweetBtn.disabled = true; // Block tweeting if too long
    } else if (remaining <= 20) {
        container.classList.add("char-warning");
    }

    // Update SVG progress ring
    const percent = Math.min(100, (textLen / limit) * 100);
    const offset = CIRCLE_CIRCUMFERENCE - (percent / 100) * CIRCLE_CIRCUMFERENCE;
    
    elements.charProgress.style.strokeDashoffset = offset;
    
    // Dynamic color indicator for progress ring
    if (remaining < 0) {
        elements.charProgress.style.stroke = "var(--color-danger)";
    } else if (remaining <= 20) {
        elements.charProgress.style.stroke = "var(--color-warning)";
    } else {
        elements.charProgress.style.stroke = "var(--color-primary)";
    }
}

// Copy draft text to clipboard
function copyTweetToClipboard() {
    const text = elements.tweetTextarea.value;
    navigator.clipboard.writeText(text).then(() => {
        // Visual feedback
        const btnText = elements.copyTweetBtn.querySelector("span");
        const originalText = btnText.textContent;
        btnText.textContent = "Copied!";
        elements.copyTweetBtn.style.borderColor = "var(--color-success)";
        
        setTimeout(() => {
            btnText.textContent = originalText;
            elements.copyTweetBtn.style.borderColor = "";
        }, 2000);
    }).catch(err => {
        console.error("Could not copy text: ", err);
    });
}

// Open Tweet Web Intent URL
function postTweetToTwitter() {
    const text = elements.tweetTextarea.value;
    if (text.length > 280) return; // Prevent posting if too long
    
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, "_blank", "noopener,noreferrer");
}

// Helper: Escape HTML string
function escapeHTML(str) {
    if (!str) return "";
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
