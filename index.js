// @ts-nocheck
const { eventSource, event_types } = SillyTavern.getContext();

function getAvatarUrl(avatarFile) {
    if (!avatarFile) return '/img/ai4.png';
    return `/characters/${encodeURIComponent(avatarFile)}`;
}

function getCleanTagline(char) {
    const notes = char.creator_notes || char.data?.creator_notes || '';
    if (notes.trim().length > 0) {
        return notes.trim();
    }
    const desc = (char.description || '').trim();
    if (!desc || desc.startsWith('[') || desc.startsWith('{') || /^Name\s*:/i.test(desc)) {
        const firstMes = (char.first_mes || '').replace(/\*+/g, '').trim();
        return firstMes || 'Ready to chat';
    }
    return desc;
}

function renderCharacterLists(filterText = '') {
    const context = SillyTavern.getContext();
    const characters = context.characters || [];
    const query = filterText.trim().toLowerCase();

    const filtered = characters
        .map((char, index) => ({ char, index }))
        .filter(({ char }) => !query || char.name.toLowerCase().includes(query));

    // Populate Left Sidebar List
    const sidebarList = document.getElementById('cai-sidebar-chats');
    if (sidebarList) {
        sidebarList.innerHTML = '';
        filtered.forEach(({ char, index }) => {
            const item = document.createElement('div');
            item.className = 'cai-chat-item';
            if (String(context.characterId) === String(index)) {
                item.classList.add('active');
            }
            item.innerHTML = `
                <img src="${getAvatarUrl(char.avatar)}" alt="${char.name}">
                <span>${char.name}</span>
            `;
            item.addEventListener('click', () => {
                context.selectCharacterById(index);
                hideHomeScreen();
            });
            sidebarList.appendChild(item);
        });
    }

    // Populate Home Screen "For you" Grid
    const cardGrid = document.getElementById('cai-home-grid');
    if (cardGrid) {
        cardGrid.innerHTML = '';
        filtered.forEach(({ char, index }) => {
            const creatorName = char.creator || char.data?.creator;
            const creator = creatorName ? `By @${creatorName}` : 'Local Character';
            const tagline = getCleanTagline(char);
            const card = document.createElement('div');
            card.className = 'cai-char-card';
            card.innerHTML = `
                <img src="${getAvatarUrl(char.avatar)}" alt="${char.name}">
                <div class="cai-card-info">
                    <div class="cai-card-name">${char.name}</div>
                    <div class="cai-card-creator">${creator}</div>
                    <div class="cai-card-desc">${tagline}</div>
                </div>
            `;
            card.addEventListener('click', () => {
                context.selectCharacterById(index);
                hideHomeScreen();
            });
            cardGrid.appendChild(card);
        });
    }
}

function showHomeScreen() {
    document.body.classList.remove('cai-in-chat');
    const home = document.getElementById('cai-home-screen');
    const chat = document.getElementById('chat');
    const form = document.getElementById('form_sheld') || document.getElementById('send_form');
    if (home) home.style.display = 'block';
    if (chat) chat.style.display = 'none';
    if (form) form.style.display = 'none';
    renderCharacterLists();
}

function hideHomeScreen() {
    document.body.classList.add('cai-in-chat');
    const home = document.getElementById('cai-home-screen');
    const chat = document.getElementById('chat');
    const form = document.getElementById('form_sheld') || document.getElementById('send_form');
    if (home) home.style.display = 'none';
    if (chat) chat.style.display = '';
    if (form) form.style.display = '';
    updateRightSidebar();
}

function setSidebarCollapsed(collapsed) {
    document.body.classList.toggle('cai-sidebar-collapsed', collapsed);
    localStorage.setItem('cai_sidebar_collapsed', collapsed ? '1' : '0');
}

function updateInputPlaceholder() {
    const ctx = SillyTavern.getContext();
    const textarea = document.getElementById('send_textarea');
    if (!textarea) return;

    const charName = ctx.characters?.[ctx.characterId]?.name || 'character';
    const isOffline = ctx.onlineStatus === 'no_connection';
    const targetPlaceholder = isOffline
        ? 'Not connected to API — connect KoboldCPP or your desired API'
        : `Message ${charName}...`;

    textarea.dataset.caiOffline = isOffline ? 'true' : 'false';

    if (textarea.getAttribute('placeholder') !== targetPlaceholder) {
        textarea.setAttribute('placeholder', targetPlaceholder);
    }
}

function updateRightSidebar() {
    const ctx = SillyTavern.getContext();
    const char = ctx.characters?.[ctx.characterId];
    if (!char) return;

    const avatarEl = document.getElementById('cai-right-avatar');
    const nameEl = document.getElementById('cai-right-name');
    const creatorEl = document.getElementById('cai-right-creator');
    const bioEl = document.getElementById('cai-right-bio');
    const personaValEl = document.getElementById('cai-right-persona-val');
    const styleValEl = document.getElementById('cai-right-style-val');

    const creatorName = char.creator || char.data?.creator;

    if (avatarEl) avatarEl.src = getAvatarUrl(char.avatar);
    if (nameEl) nameEl.textContent = char.name || 'Character';
    if (creatorEl) creatorEl.textContent = creatorName ? `By @${creatorName}` : 'Local Character';
    if (bioEl) bioEl.textContent = getCleanTagline(char);
    if (personaValEl) personaValEl.textContent = `${ctx.name1 || 'User'} ›`;

    const isOffline = !ctx.onlineStatus || ctx.onlineStatus === 'no_connection';
    if (styleValEl) {
        if (isOffline) {
            styleValEl.textContent = 'Offline ›';
        } else {
            const cleanModel = String(ctx.onlineStatus)
                .replace(/^koboldcpp\//i, '')
                .replace(/\.gguf$/i, '');
            styleValEl.textContent = `${cleanModel} ›`;
        }
    }

    updateChatHeader();
}

function updateChatHeader() {
    const ctx = SillyTavern.getContext();
    const char = ctx.characters?.[ctx.characterId];
    const chat = document.getElementById('chat');
    if (!char || !chat) return;

    let header = document.getElementById('cai-chat-header');
    if (!header) {
        header = document.createElement('div');
        header.id = 'cai-chat-header';
        header.innerHTML = `
            <img class="cai-chat-header-avatar" id="cai-chat-header-avatar" src="/img/ai4.png" alt="">
            <div class="cai-chat-header-name" id="cai-chat-header-name"></div>
            <div class="cai-chat-header-bio" id="cai-chat-header-bio"></div>
            <div class="cai-chat-header-creator" id="cai-chat-header-creator"></div>
        `;
        chat.prepend(header);
    }

    const avatarEl = document.getElementById('cai-chat-header-avatar');
    const nameEl = document.getElementById('cai-chat-header-name');
    const bioEl = document.getElementById('cai-chat-header-bio');
    const creatorEl = document.getElementById('cai-chat-header-creator');

    if (avatarEl) avatarEl.src = getAvatarUrl(char.avatar);
    if (nameEl) nameEl.textContent = char.name || 'Character';
    if (bioEl) bioEl.textContent = getCleanTagline(char);
    const creatorName = char.creator || char.data?.creator;
    if (creatorEl) {
        creatorEl.textContent = creatorName ? `By @${creatorName}` : 'Local Character';
    }
}

function initCaiUi() {
    if (document.getElementById('cai-sidebar')) return;

    document.body.classList.add('cai-ui-active');
    if (localStorage.getItem('cai_sidebar_collapsed') === '1') {
        document.body.classList.add('cai-sidebar-collapsed');
    }

    // Floating List Button (visible when sidebar is collapsed)
    const expandBtn = document.createElement('button');
    expandBtn.id = 'cai-expand-sidebar-btn';
    expandBtn.className = 'cai-icon-btn';
    expandBtn.title = 'Open sidebar';
    expandBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
    `;
    document.body.appendChild(expandBtn);

    // Build Left Sidebar
    const sidebar = document.createElement('aside');
    sidebar.id = 'cai-sidebar';
    sidebar.innerHTML = `
        <div class="cai-sidebar-header">
            <div class="cai-brand" id="cai-home-btn">(character.ai)</div>
            <button class="cai-icon-btn" id="cai-collapse-sidebar-btn" title="Collapse sidebar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="11 17 6 12 11 7"></polyline>
                    <polyline points="18 17 13 12 18 7"></polyline>
                </svg>
            </button>
        </div>
        <input type="text" class="cai-search-box" id="cai-search-input" placeholder="Search">
        <div class="cai-section-label">Characters</div>
        <div class="cai-chat-list" id="cai-sidebar-chats"></div>
        <div class="cai-sidebar-footer">
            <div class="cai-nav-item" id="cai-about-btn">About</div>
            <div class="cai-nav-item" id="cai-toggle-st-bar">Toggle ST Top Bar</div>
        </div>
    `;
    document.body.appendChild(sidebar);

    // Build About Modal
    const aboutModal = document.createElement('div');
    aboutModal.id = 'cai-about-modal';
    aboutModal.innerHTML = `
        <div class="cai-about-card">
            <div class="cai-about-header">
                <span class="cai-about-title">(character.ai) Classic UI</span>
                <button class="cai-icon-btn" id="cai-about-close" title="Close">✕</button>
            </div>
            <p class="cai-about-text">
                A clean, Character.AI-inspired interface theme for SillyTavern featuring a two-sidebar layout, centered character header, and pill-style chat bubbles.
            </p>
            <p class="cai-about-disclaimer">
                Unofficial fan-made extension for SillyTavern. Not affiliated with or endorsed by Character Technologies, Inc.
            </p>
            <p class="cai-about-disclaimer">
                Created by @JJoshOfficial (on X, GitHub)
            </p>
            <p class="cai-about-disclaimer">
                Special thanks to Google Gemini for making this possible. Most of the code was written by me, with Gemini assisting in improving and fixing it.
            </p>
        </div>
    `;
    document.body.appendChild(aboutModal);

    // Build Right Character Sidebar
    const rightSidebar = document.createElement('aside');
    rightSidebar.id = 'cai-right-sidebar';
    rightSidebar.innerHTML = `
        <div class="cai-right-profile">
            <img class="cai-right-avatar" id="cai-right-avatar" src="/img/ai4.png" alt="">
            <div class="cai-right-meta">
                <div class="cai-right-name" id="cai-right-name">Character</div>
                <div class="cai-right-creator" id="cai-right-creator">Local Character</div>
            </div>
        </div>
        <div class="cai-right-bio" id="cai-right-bio"></div>
        <button class="cai-right-newchat" id="cai-right-newchat-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
            </svg>
            New chat
        </button>
        <div class="cai-right-menu">
            <div class="cai-right-row" id="cai-right-history">
                <div class="cai-right-row-left">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    <span>History</span>
                </div>
                <span class="cai-right-row-val">›</span>
            </div>
            <div class="cai-right-row" id="cai-right-customize">
                <div class="cai-right-row-left">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                    <span>Customize</span>
                </div>
                <span class="cai-right-row-val">›</span>
            </div>
            <div class="cai-right-row" id="cai-right-persona">
                <div class="cai-right-row-left">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    <span>Persona</span>
                </div>
                <span class="cai-right-row-val" id="cai-right-persona-val">User ›</span>
            </div>
            <div class="cai-right-row" id="cai-right-style">
                <div class="cai-right-row-left">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line>
                        <line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line>
                        <line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line>
                    </svg>
                    <span>Style</span>
                </div>
                <span class="cai-right-row-val" id="cai-right-style-val">Local LLM ›</span>
            </div>
        </div>
    `;
    document.body.appendChild(rightSidebar);

    // Build Welcome Home Screen inside #sheld
    const sheld = document.getElementById('sheld');
    const context = SillyTavern.getContext();
    const userName = context.name1 || 'User';
    const userAvatar = document.querySelector('#user_avatar_block .avatar img')?.src || '/img/ai4.png';

    const homeScreen = document.createElement('div');
    homeScreen.id = 'cai-home-screen';
    homeScreen.style.display = 'none';
    homeScreen.innerHTML = `
        <div class="cai-home-topbar">
            <div>
                <div class="cai-welcome-sub">Welcome back,</div>
                <div class="cai-welcome-user-row">
                    <img class="cai-user-avatar" src="${userAvatar}" alt="${userName}">
                    <div class="cai-welcome-name">${userName}</div>
                </div>
            </div>
            <input type="text" class="cai-home-search" id="cai-home-search-input" placeholder="Search">
        </div>
        <div class="cai-grid-section">
            <div class="cai-grid-title">For you</div>
            <div class="cai-card-grid" id="cai-home-grid"></div>
        </div>
    `;
    if (sheld) {
        sheld.prepend(homeScreen);
    }

    // Event Listeners
    document.getElementById('cai-home-btn').addEventListener('click', showHomeScreen);
    document.getElementById('cai-collapse-sidebar-btn').addEventListener('click', () => setSidebarCollapsed(true));
    expandBtn.addEventListener('click', () => setSidebarCollapsed(false));

    // Wire Right Sidebar Buttons to Native SillyTavern Actions
    document.getElementById('cai-right-newchat-btn').addEventListener('click', () => {
        document.getElementById('option_start_new_chat')?.click();
    });
    document.getElementById('cai-right-history').addEventListener('click', () => {
        document.getElementById('option_select_chat')?.click();
    });

    function openStDrawer(buttonSelector, drawerSelector) {
            const drawer = document.querySelector(drawerSelector);
            const icon = document.querySelector(`${buttonSelector} .drawer-icon`) || document.querySelector(buttonSelector);
            if (icon) {
                icon.click();
            }
        }

    document.getElementById('cai-right-customize').addEventListener('click', () => {
        openStDrawer('#rightNavDrawerIcon', '#right-nav-panel');
    });
    document.getElementById('cai-right-persona').addEventListener('click', () => {
        openStDrawer('#persona-management-button', '#PersonaManagement');
    });
    document.getElementById('cai-right-style').addEventListener('click', () => {
        openStDrawer('#sys-settings-button', '#rm_api_block');
    });
    const sidebarSearch = document.getElementById('cai-search-input');
    const homeSearch = document.getElementById('cai-home-search-input');

    sidebarSearch.addEventListener('input', (e) => {
        homeSearch.value = e.target.value;
        renderCharacterLists(e.target.value);
    });

    homeSearch.addEventListener('input', (e) => {
        sidebarSearch.value = e.target.value;
        renderCharacterLists(e.target.value);
    });

    document.getElementById('cai-about-btn').addEventListener('click', () => {
        document.getElementById('cai-about-modal').classList.add('open');
    });

    document.getElementById('cai-about-close').addEventListener('click', () => {
        document.getElementById('cai-about-modal').classList.remove('open');
    });

    aboutModal.addEventListener('click', (e) => {
        if (e.target === aboutModal) {
            aboutModal.classList.remove('open');
        }
    });

    document.getElementById('cai-toggle-st-bar').addEventListener('click', () => {
        document.body.classList.toggle('cai-show-st-top');
    });

    eventSource.on(event_types.CHAT_CHANGED, () => {
        const ctx = SillyTavern.getContext();
        if (ctx.characterId === undefined) {
            showHomeScreen();
        } else {
            hideHomeScreen();
            renderCharacterLists();
            updateInputPlaceholder();
        }
    });

    // Keep input placeholder synced with API connection state & active character
    const sendTextarea = document.getElementById('send_textarea');
    if (sendTextarea) {
        const placeholderObserver = new MutationObserver(() => {
            updateInputPlaceholder();
            updateRightSidebar();
        });
        placeholderObserver.observe(sendTextarea, { attributes: true, attributeFilter: ['placeholder'] });
    }

    renderCharacterLists();
    updateInputPlaceholder();
    if (context.characterId === undefined) {
        showHomeScreen();
    } else {
        document.body.classList.add('cai-in-chat');
        updateRightSidebar();
    }
}

eventSource.on(event_types.APP_READY, initCaiUi);