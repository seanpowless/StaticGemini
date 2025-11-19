/**
 * StaticGemini - UI Components and Rendering
 * Handles all UI rendering and interactions
 */

const UI = {
    elements: {},
    currentConversation: null,
    isMobile: false,

    /**
     * Initialize UI
     */
    init() {
        this.cacheElements();
        this.detectMobile();
        this.setupEventListeners();
        this.setupMarkdown();
        console.log('UI initialized');
    },

    /**
     * Cache DOM elements
     */
    cacheElements() {
        this.elements = {
            // Sidebar
            sidebar: document.getElementById('sidebar'),
            sidebarSearch: document.getElementById('sidebarSearch'),
            conversationList: document.getElementById('conversationList'),
            emptyState: document.getElementById('emptyState'),
            newChatButton: document.getElementById('newChatButton'),
            uploadButton: document.getElementById('uploadButton'),
            jsonUpload: document.getElementById('jsonUpload'),

            // Mobile
            mobileHeader: document.getElementById('mobileHeader'),
            mobileSidebarToggle: document.getElementById('mobileSidebarToggle'),
            mobileNewChat: document.getElementById('mobileNewChat'),

            // Main content
            messagesContainer: document.getElementById('messagesContainer'),
            welcomeScreen: document.getElementById('welcomeScreen'),
            messages: document.getElementById('messages'),
            topBar: document.querySelector('.top-bar'),

            // Top bar actions
            searchButton: document.getElementById('searchButton'),
            exportButton: document.getElementById('exportButton'),
            conversationMenuButton: document.getElementById('conversationMenuButton'),

            // Menus and modals
            conversationMenu: document.getElementById('conversationMenu'),
            searchModal: document.getElementById('searchModal'),
            searchModalInput: document.getElementById('searchModalInput'),
            searchResults: document.getElementById('searchResults'),
            closeSearchModal: document.getElementById('closeSearchModal'),

            // Loading and toasts
            loadingOverlay: document.getElementById('loadingOverlay'),
            toastContainer: document.getElementById('toastContainer')
        };
    },

    /**
     * Detect if mobile device
     */
    detectMobile() {
        this.isMobile = window.innerWidth <= 768;
        window.addEventListener('resize', () => {
            this.isMobile = window.innerWidth <= 768;
        });
    },

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Upload button
        this.elements.uploadButton.addEventListener('click', () => {
            this.elements.jsonUpload.click();
        });

        // Sidebar search
        this.elements.sidebarSearch.addEventListener('input', (e) => {
            this.handleSidebarSearch(e.target.value);
        });

        // Mobile sidebar toggle
        if (this.elements.mobileSidebarToggle) {
            this.elements.mobileSidebarToggle.addEventListener('click', () => {
                this.toggleMobileSidebar();
            });
        }

        // Search modal
        this.elements.searchButton.addEventListener('click', () => {
            this.openSearchModal();
        });

        this.elements.closeSearchModal.addEventListener('click', () => {
            this.closeSearchModal();
        });

        this.elements.searchModalInput.addEventListener('input', (e) => {
            this.handleFullTextSearch(e.target.value);
        });

        // Close search modal on escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.elements.searchModal.style.display !== 'none') {
                this.closeSearchModal();
            }
            // Ctrl/Cmd + K to open search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                this.openSearchModal();
            }
        });

        // Close search modal on backdrop click
        this.elements.searchModal.addEventListener('click', (e) => {
            if (e.target === this.elements.searchModal) {
                this.closeSearchModal();
            }
        });

        // Conversation menu
        this.elements.conversationMenuButton.addEventListener('click', (e) => {
            this.toggleConversationMenu(e);
        });

        // Close menu on outside click
        document.addEventListener('click', (e) => {
            if (!this.elements.conversationMenuButton.contains(e.target) &&
                !this.elements.conversationMenu.contains(e.target)) {
                this.closeConversationMenu();
            }
        });

        // Export actions
        document.getElementById('exportMarkdown').addEventListener('click', () => {
            this.exportAsMarkdown();
            this.closeConversationMenu();
        });

        document.getElementById('copyToClipboard').addEventListener('click', () => {
            this.copyToClipboard();
            this.closeConversationMenu();
        });

        document.getElementById('shareLink').addEventListener('click', () => {
            this.shareLink();
            this.closeConversationMenu();
        });

        document.getElementById('deleteConversation').addEventListener('click', () => {
            this.deleteConversation();
            this.closeConversationMenu();
        });
    },

    /**
     * Setup Markdown renderer
     */
    setupMarkdown() {
        if (typeof marked !== 'undefined') {
            marked.setOptions({
                breaks: true,
                gfm: true,
                highlight: function(code, lang) {
                    if (typeof hljs !== 'undefined' && lang && hljs.getLanguage(lang)) {
                        try {
                            return hljs.highlight(code, { language: lang }).value;
                        } catch (err) {
                            console.error('Highlight error:', err);
                        }
                    }
                    return code;
                }
            });
        }
    },

    /**
     * Render conversation list
     * @param {Array} conversations - Array of conversations
     */
    renderConversationList(conversations) {
        if (!conversations || conversations.length === 0) {
            this.elements.emptyState.style.display = 'flex';
            return;
        }

        this.elements.emptyState.style.display = 'none';

        // Group by date
        const grouped = this.groupConversationsByDate(conversations);

        // Build HTML
        let html = '';
        Object.entries(grouped).forEach(([label, convs]) => {
            html += `
                <div class="date-group">
                    <div class="date-label">${label}</div>
                    ${convs.map(conv => this.renderConversationItem(conv)).join('')}
                </div>
            `;
        });

        this.elements.conversationList.innerHTML = html;

        // Add click handlers
        this.elements.conversationList.querySelectorAll('.conversation-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (!e.target.closest('.conversation-menu-icon')) {
                    const id = item.dataset.id;
                    window.dispatchEvent(new CustomEvent('conversation-selected', { detail: { id } }));
                }
            });
        });
    },

    /**
     * Group conversations by date
     * @param {Array} conversations - Array of conversations
     * @returns {Object} Grouped conversations
     */
    groupConversationsByDate(conversations) {
        const now = Date.now();
        const oneDay = 24 * 60 * 60 * 1000;
        const sevenDays = 7 * oneDay;
        const thirtyDays = 30 * oneDay;

        const groups = {
            'Today': [],
            'Yesterday': [],
            'Last 7 days': [],
            'Last 30 days': [],
            'Older': []
        };

        conversations.forEach(conv => {
            const age = now - conv.timestamp;

            if (age < oneDay) {
                groups['Today'].push(conv);
            } else if (age < 2 * oneDay) {
                groups['Yesterday'].push(conv);
            } else if (age < sevenDays) {
                groups['Last 7 days'].push(conv);
            } else if (age < thirtyDays) {
                groups['Last 30 days'].push(conv);
            } else {
                groups['Older'].push(conv);
            }
        });

        // Remove empty groups
        Object.keys(groups).forEach(key => {
            if (groups[key].length === 0) {
                delete groups[key];
            }
        });

        return groups;
    },

    /**
     * Render single conversation item
     * @param {Object} conversation - Conversation object
     * @returns {String} HTML string
     */
    renderConversationItem(conversation) {
        const isActive = this.currentConversation && this.currentConversation.id === conversation.id;
        const preview = conversation.messages.length > 0
            ? this.truncateText(conversation.messages[0].content, 50)
            : '';

        return `
            <div class="conversation-item ${isActive ? 'active' : ''}" data-id="${conversation.id}">
                <span class="material-icons conversation-icon">chat_bubble_outline</span>
                <div class="conversation-content">
                    <div class="conversation-title">${this.escapeHtml(conversation.title)}</div>
                    <div class="conversation-preview">${this.escapeHtml(preview)}</div>
                </div>
                <span class="material-icons conversation-menu-icon">more_vert</span>
            </div>
        `;
    },

    /**
     * Render conversation
     * @param {Object} conversation - Conversation object
     */
    renderConversation(conversation) {
        this.currentConversation = conversation;

        // Hide welcome screen
        this.elements.welcomeScreen.style.display = 'none';
        this.elements.messages.style.display = 'block';

        // Render messages
        const messagesHtml = conversation.messages.map((msg, index) =>
            this.renderMessage(msg, index)
        ).join('');

        this.elements.messages.innerHTML = messagesHtml;

        // Add code copy buttons
        this.addCodeCopyButtons();

        // Scroll to bottom
        this.scrollToBottom();

        // Update active state in sidebar
        this.updateActiveConversation(conversation.id);

        // Close mobile sidebar if open
        if (this.isMobile) {
            this.closeMobileSidebar();
        }

        // Update URL hash
        window.location.hash = `#/c/${conversation.id}`;
    },

    /**
     * Render single message
     * @param {Object} message - Message object
     * @param {Number} index - Message index
     * @returns {String} HTML string
     */
    renderMessage(message, index) {
        const isUser = message.role === 'user';
        const avatar = isUser ? this.getUserAvatar() : '';
        const author = isUser ? 'You' : 'Gemini';
        const time = this.formatTimestamp(message.timestamp);

        // Render content with Markdown
        let content = message.content;
        if (typeof marked !== 'undefined') {
            content = marked.parse(content);
        }

        return `
            <div class="message ${message.role}" data-index="${index}">
                <div class="message-avatar">${avatar}</div>
                <div class="message-content">
                    <div class="message-header">
                        <span class="message-author">${author}</span>
                        <span class="message-timestamp">${time}</span>
                    </div>
                    <div class="message-body">
                        ${content}
                    </div>
                    ${this.renderMessageActions(message, index)}
                    ${message.metadata.variants && message.metadata.variants.length > 0 ?
                        this.renderResponseVariants(message.metadata.variants) : ''}
                </div>
            </div>
        `;
    },

    /**
     * Render message actions
     * @param {Object} message - Message object
     * @param {Number} index - Message index
     * @returns {String} HTML string
     */
    renderMessageActions(message, index) {
        return `
            <div class="message-actions">
                <button class="message-action-button" onclick="UI.copyMessageText(${index})">
                    <span class="material-icons">content_copy</span>
                    <span>Copy</span>
                </button>
            </div>
        `;
    },

    /**
     * Render response variants
     * @param {Array} variants - Array of response variants
     * @returns {String} HTML string
     */
    renderResponseVariants(variants) {
        if (!variants || variants.length === 0) return '';

        return `
            <div class="response-variants">
                ${variants.map((variant, index) => `
                    <button class="variant-button ${index === 0 ? 'active' : ''}"
                            onclick="UI.showVariant(${index})">
                        Response ${index + 1}
                    </button>
                `).join('')}
            </div>
        `;
    },

    /**
     * Add copy buttons to code blocks
     */
    addCodeCopyButtons() {
        this.elements.messages.querySelectorAll('pre code').forEach((codeBlock, index) => {
            const pre = codeBlock.parentElement;

            // Skip if already wrapped
            if (pre.parentElement.classList.contains('code-block-wrapper')) {
                return;
            }

            // Get language
            const language = Array.from(codeBlock.classList)
                .find(cls => cls.startsWith('language-'))
                ?.replace('language-', '') || 'code';

            // Create wrapper
            const wrapper = document.createElement('div');
            wrapper.className = 'code-block-wrapper';

            // Create header
            const header = document.createElement('div');
            header.className = 'code-block-header';
            header.innerHTML = `
                <span class="code-language">${language}</span>
                <button class="copy-code-button" data-code-index="${index}">
                    <span class="material-icons">content_copy</span>
                    <span>Copy</span>
                </button>
            `;

            // Wrap code block
            pre.parentElement.insertBefore(wrapper, pre);
            wrapper.appendChild(header);
            wrapper.appendChild(pre);

            // Add click handler
            header.querySelector('.copy-code-button').addEventListener('click', () => {
                this.copyCode(codeBlock.textContent, index);
            });
        });
    },

    /**
     * Copy code to clipboard
     * @param {String} code - Code to copy
     * @param {Number} index - Code block index
     */
    copyCode(code, index) {
        navigator.clipboard.writeText(code).then(() => {
            this.showToast('Code copied to clipboard', 'success');

            // Update button text temporarily
            const button = document.querySelector(`[data-code-index="${index}"]`);
            if (button) {
                const originalHtml = button.innerHTML;
                button.innerHTML = `
                    <span class="material-icons">check</span>
                    <span>Copied!</span>
                `;
                setTimeout(() => {
                    button.innerHTML = originalHtml;
                }, 2000);
            }
        }).catch(err => {
            console.error('Failed to copy code:', err);
            this.showToast('Failed to copy code', 'error');
        });
    },

    /**
     * Copy message text to clipboard
     * @param {Number} index - Message index
     */
    copyMessageText(index) {
        if (!this.currentConversation) return;

        const message = this.currentConversation.messages[index];
        if (!message) return;

        navigator.clipboard.writeText(message.content).then(() => {
            this.showToast('Message copied to clipboard', 'success');
        }).catch(err => {
            console.error('Failed to copy message:', err);
            this.showToast('Failed to copy message', 'error');
        });
    },

    /**
     * Get user avatar (first letter of username or default)
     * @returns {String} Avatar text
     */
    getUserAvatar() {
        return 'U'; // Could be customized
    },

    /**
     * Format timestamp
     * @param {Number} timestamp - Unix timestamp
     * @returns {String} Formatted time
     */
    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const oneDay = 24 * 60 * 60 * 1000;

        if (diff < oneDay && date.getDate() === now.getDate()) {
            // Today - show time
            return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        } else if (diff < 7 * oneDay) {
            // This week - show day and time
            return date.toLocaleDateString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
        } else {
            // Older - show date
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }
    },

    /**
     * Update active conversation in sidebar
     * @param {String} conversationId - Conversation ID
     */
    updateActiveConversation(conversationId) {
        this.elements.conversationList.querySelectorAll('.conversation-item').forEach(item => {
            if (item.dataset.id === conversationId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    },

    /**
     * Handle sidebar search
     * @param {String} query - Search query
     */
    handleSidebarSearch(query) {
        window.dispatchEvent(new CustomEvent('sidebar-search', { detail: { query } }));
    },

    /**
     * Handle full-text search
     * @param {String} query - Search query
     */
    handleFullTextSearch(query) {
        if (!query || query.trim().length === 0) {
            this.elements.searchResults.innerHTML = '<div style="padding: 2rem; text-align: center; color: #5F6368;">Start typing to search...</div>';
            return;
        }

        const results = SearchEngine.search(query);

        if (results.length === 0) {
            this.elements.searchResults.innerHTML = '<div style="padding: 2rem; text-align: center; color: #5F6368;">No results found</div>';
            return;
        }

        const html = results.slice(0, 20).map(result => {
            const snippet = result.matches[0]?.highlight || result.conversation.title;
            return `
                <div class="search-result-item" data-id="${result.conversation.id}">
                    <div class="search-result-title">${this.escapeHtml(result.conversation.title)}</div>
                    <div class="search-result-snippet">${snippet}</div>
                </div>
            `;
        }).join('');

        this.elements.searchResults.innerHTML = html;

        // Add click handlers
        this.elements.searchResults.querySelectorAll('.search-result-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.dataset.id;
                window.dispatchEvent(new CustomEvent('conversation-selected', { detail: { id } }));
                this.closeSearchModal();
            });
        });
    },

    /**
     * Open search modal
     */
    openSearchModal() {
        this.elements.searchModal.style.display = 'flex';
        this.elements.searchModalInput.value = '';
        this.elements.searchModalInput.focus();
        this.elements.searchResults.innerHTML = '<div style="padding: 2rem; text-align: center; color: #5F6368;">Start typing to search...</div>';
    },

    /**
     * Close search modal
     */
    closeSearchModal() {
        this.elements.searchModal.style.display = 'none';
        this.elements.searchModalInput.value = '';
    },

    /**
     * Toggle conversation menu
     * @param {Event} e - Click event
     */
    toggleConversationMenu(e) {
        e.stopPropagation();

        const menu = this.elements.conversationMenu;
        const button = e.currentTarget;
        const rect = button.getBoundingClientRect();

        if (menu.style.display === 'none' || menu.style.display === '') {
            menu.style.display = 'block';
            menu.style.top = `${rect.bottom + 8}px`;
            menu.style.right = `${window.innerWidth - rect.right}px`;
        } else {
            menu.style.display = 'none';
        }
    },

    /**
     * Close conversation menu
     */
    closeConversationMenu() {
        this.elements.conversationMenu.style.display = 'none';
    },

    /**
     * Export current conversation as Markdown
     */
    exportAsMarkdown() {
        if (!this.currentConversation) return;

        let markdown = `# ${this.currentConversation.title}\n\n`;
        markdown += `*Exported from Gemini on ${new Date().toLocaleDateString()}*\n\n`;
        markdown += `---\n\n`;

        this.currentConversation.messages.forEach(message => {
            const author = message.role === 'user' ? 'You' : 'Gemini';
            const time = new Date(message.timestamp).toLocaleString();
            markdown += `## ${author}\n`;
            markdown += `*${time}*\n\n`;
            markdown += `${message.content}\n\n`;
            markdown += `---\n\n`;
        });

        // Download
        const blob = new Blob([markdown], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.sanitizeFilename(this.currentConversation.title)}.md`;
        a.click();
        URL.revokeObjectURL(url);

        this.showToast('Conversation exported as Markdown', 'success');
    },

    /**
     * Copy current conversation to clipboard
     */
    copyToClipboard() {
        if (!this.currentConversation) return;

        let text = `${this.currentConversation.title}\n\n`;
        this.currentConversation.messages.forEach(message => {
            const author = message.role === 'user' ? 'You' : 'Gemini';
            text += `${author}:\n${message.content}\n\n`;
        });

        navigator.clipboard.writeText(text).then(() => {
            this.showToast('Conversation copied to clipboard', 'success');
        }).catch(err => {
            console.error('Failed to copy:', err);
            this.showToast('Failed to copy conversation', 'error');
        });
    },

    /**
     * Share link to current conversation
     */
    shareLink() {
        if (!this.currentConversation) return;

        const url = `${window.location.origin}${window.location.pathname}#/c/${this.currentConversation.id}`;
        navigator.clipboard.writeText(url).then(() => {
            this.showToast('Share link copied to clipboard', 'success');
        }).catch(err => {
            console.error('Failed to copy link:', err);
            this.showToast('Failed to copy link', 'error');
        });
    },

    /**
     * Delete conversation from view
     */
    deleteConversation() {
        if (!this.currentConversation) return;

        if (confirm('Delete this conversation from view? This will not affect your exported data.')) {
            window.dispatchEvent(new CustomEvent('conversation-delete', {
                detail: { id: this.currentConversation.id }
            }));
            this.showToast('Conversation deleted from view', 'success');
        }
    },

    /**
     * Toggle mobile sidebar
     */
    toggleMobileSidebar() {
        this.elements.sidebar.classList.toggle('open');
    },

    /**
     * Close mobile sidebar
     */
    closeMobileSidebar() {
        this.elements.sidebar.classList.remove('open');
    },

    /**
     * Show loading overlay
     * @param {String} message - Loading message
     */
    showLoading(message = 'Loading...') {
        this.elements.loadingOverlay.querySelector('p').textContent = message;
        this.elements.loadingOverlay.style.display = 'flex';
    },

    /**
     * Hide loading overlay
     */
    hideLoading() {
        this.elements.loadingOverlay.style.display = 'none';
    },

    /**
     * Show toast notification
     * @param {String} message - Toast message
     * @param {String} type - Toast type (success, error, info)
     */
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="material-icons">${this.getToastIcon(type)}</span>
            <span>${message}</span>
        `;

        this.elements.toastContainer.appendChild(toast);

        // Remove after 3 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    },

    /**
     * Get toast icon based on type
     * @param {String} type - Toast type
     * @returns {String} Icon name
     */
    getToastIcon(type) {
        switch (type) {
            case 'success': return 'check_circle';
            case 'error': return 'error';
            default: return 'info';
        }
    },

    /**
     * Scroll messages to bottom
     */
    scrollToBottom() {
        this.elements.messagesContainer.scrollTop = this.elements.messagesContainer.scrollHeight;
    },

    /**
     * Sanitize filename
     * @param {String} filename - Filename to sanitize
     * @returns {String} Sanitized filename
     */
    sanitizeFilename(filename) {
        return filename.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    },

    /**
     * Truncate text
     * @param {String} text - Text to truncate
     * @param {Number} maxLength - Maximum length
     * @returns {String} Truncated text
     */
    truncateText(text, maxLength = 100) {
        if (!text) return '';
        text = text.trim().replace(/\s+/g, ' ');
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength).trim() + '...';
    },

    /**
     * Escape HTML
     * @param {String} text - Text to escape
     * @returns {String} Escaped HTML
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// Make available globally
window.UI = UI;
