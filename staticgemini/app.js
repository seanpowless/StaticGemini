/**
 * StaticGemini - Main Application
 * Coordinates all modules and manages application state
 */

const App = {
    conversations: [],
    currentConversationId: null,
    storageKey: 'staticgemini_conversations',

    /**
     * Initialize application
     */
    init() {
        console.log('StaticGemini - Initializing...');

        // Initialize UI
        UI.init();

        // Setup event listeners
        this.setupEventListeners();

        // Load from localStorage
        this.loadFromStorage();

        // Handle initial route
        this.handleRoute();

        // Setup hash change listener
        window.addEventListener('hashchange', () => {
            this.handleRoute();
        });

        console.log('StaticGemini - Ready!');
    },

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // File upload
        document.getElementById('jsonUpload').addEventListener('change', (e) => {
            this.handleFileUpload(e);
        });

        // Drag and drop
        document.body.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
        });

        document.body.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();

            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFileUpload({ target: { files } });
            }
        });

        // Conversation selected
        window.addEventListener('conversation-selected', (e) => {
            this.selectConversation(e.detail.id);
        });

        // Sidebar search
        window.addEventListener('sidebar-search', (e) => {
            this.handleSidebarSearch(e.detail.query);
        });

        // Conversation delete
        window.addEventListener('conversation-delete', (e) => {
            this.deleteConversation(e.detail.id);
        });

        // New chat button (just shows welcome screen)
        document.getElementById('newChatButton').addEventListener('click', () => {
            this.showWelcomeScreen();
        });

        if (document.getElementById('mobileNewChat')) {
            document.getElementById('mobileNewChat').addEventListener('click', () => {
                this.showWelcomeScreen();
            });
        }
    },

    /**
     * Handle file upload
     * @param {Event} e - File input change event
     */
    async handleFileUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.name.endsWith('.json')) {
            UI.showToast('Please upload a JSON file', 'error');
            return;
        }

        UI.showLoading('Parsing Gemini export...');

        try {
            // Read file
            const text = await this.readFile(file);

            // Parse JSON
            let data;
            try {
                data = JSON.parse(text);
            } catch (error) {
                throw new Error('Invalid JSON file. Please ensure you uploaded a valid Gemini export.');
            }

            // Parse conversations
            const conversations = GeminiParser.parse(data);

            // Validate
            const validation = GeminiParser.validate(conversations);
            if (!validation.valid) {
                throw new Error(validation.error);
            }

            // Store conversations
            this.conversations = conversations;

            // Initialize search engine
            SearchEngine.init(this.conversations);

            // Save to localStorage
            this.saveToStorage();

            // Render conversation list
            UI.renderConversationList(this.conversations);

            // Show stats
            const stats = GeminiParser.getStats(conversations);
            UI.showToast(
                `Loaded ${stats.totalConversations} conversations with ${stats.totalMessages} messages`,
                'success'
            );

            // Select first conversation
            if (conversations.length > 0) {
                this.selectConversation(conversations[0].id);
            }

            // Reset file input
            e.target.value = '';

        } catch (error) {
            console.error('Error loading file:', error);
            UI.showToast(error.message || 'Failed to load Gemini export', 'error');
        } finally {
            UI.hideLoading();
        }
    },

    /**
     * Read file as text
     * @param {File} file - File to read
     * @returns {Promise<String>} File contents
     */
    readFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    },

    /**
     * Select and display conversation
     * @param {String} conversationId - Conversation ID
     */
    selectConversation(conversationId) {
        const conversation = this.conversations.find(c => c.id === conversationId);
        if (!conversation) {
            console.error('Conversation not found:', conversationId);
            return;
        }

        this.currentConversationId = conversationId;
        UI.renderConversation(conversation);
    },

    /**
     * Handle sidebar search
     * @param {String} query - Search query
     */
    handleSidebarSearch(query) {
        const filtered = SearchEngine.filterConversations(query);
        UI.renderConversationList(filtered);
    },

    /**
     * Delete conversation
     * @param {String} conversationId - Conversation ID
     */
    deleteConversation(conversationId) {
        this.conversations = this.conversations.filter(c => c.id !== conversationId);

        // Update search index
        SearchEngine.init(this.conversations);

        // Save to storage
        this.saveToStorage();

        // Re-render list
        UI.renderConversationList(this.conversations);

        // Show welcome screen
        this.showWelcomeScreen();

        // Clear hash
        window.location.hash = '';
    },

    /**
     * Show welcome screen
     */
    showWelcomeScreen() {
        this.currentConversationId = null;
        UI.currentConversation = null;
        document.getElementById('welcomeScreen').style.display = 'flex';
        document.getElementById('messages').style.display = 'none';

        // Clear active state
        document.querySelectorAll('.conversation-item').forEach(item => {
            item.classList.remove('active');
        });

        // Clear hash
        if (window.location.hash) {
            window.location.hash = '';
        }
    },

    /**
     * Handle routing
     */
    handleRoute() {
        const hash = window.location.hash;

        // Route: #/c/{conversationId}
        const conversationMatch = hash.match(/^#\/c\/(.+)$/);
        if (conversationMatch) {
            const conversationId = decodeURIComponent(conversationMatch[1]);
            if (this.conversations.some(c => c.id === conversationId)) {
                this.selectConversation(conversationId);
            } else {
                console.warn('Conversation not found in route:', conversationId);
                this.showWelcomeScreen();
            }
        } else {
            // No specific route - show welcome or first conversation
            if (this.conversations.length > 0 && !this.currentConversationId) {
                // Don't auto-select, show welcome screen
                this.showWelcomeScreen();
            }
        }
    },

    /**
     * Save conversations to localStorage
     */
    saveToStorage() {
        try {
            const data = {
                conversations: this.conversations,
                lastUpdated: Date.now(),
                version: '1.0.0'
            };
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            console.log('Saved to localStorage:', this.conversations.length, 'conversations');
        } catch (error) {
            console.error('Failed to save to localStorage:', error);
            // Handle quota exceeded
            if (error.name === 'QuotaExceededError') {
                UI.showToast('Storage quota exceeded. Some data may not be saved.', 'error');
            }
        }
    },

    /**
     * Load conversations from localStorage
     */
    loadFromStorage() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            if (!stored) {
                console.log('No stored data found');
                return;
            }

            const data = JSON.parse(stored);

            // Validate version (future-proofing)
            if (!data.version || !data.conversations) {
                console.warn('Invalid stored data format');
                return;
            }

            this.conversations = data.conversations;

            // Initialize search engine
            if (this.conversations.length > 0) {
                SearchEngine.init(this.conversations);
            }

            // Render conversation list
            UI.renderConversationList(this.conversations);

            console.log('Loaded from localStorage:', this.conversations.length, 'conversations');

            // Show toast
            if (this.conversations.length > 0) {
                const stats = GeminiParser.getStats(this.conversations);
                UI.showToast(
                    `Loaded ${stats.totalConversations} cached conversations`,
                    'success'
                );
            }

        } catch (error) {
            console.error('Failed to load from localStorage:', error);
            // Clear corrupted data
            localStorage.removeItem(this.storageKey);
        }
    },

    /**
     * Clear all data
     */
    clearAllData() {
        if (confirm('Clear all conversations and data? This cannot be undone.')) {
            this.conversations = [];
            this.currentConversationId = null;
            SearchEngine.clear();
            localStorage.removeItem(this.storageKey);
            UI.renderConversationList([]);
            this.showWelcomeScreen();
            UI.showToast('All data cleared', 'success');
        }
    },

    /**
     * Export all conversations
     */
    exportAllConversations() {
        if (this.conversations.length === 0) {
            UI.showToast('No conversations to export', 'error');
            return;
        }

        const data = {
            conversations: this.conversations,
            exportedAt: new Date().toISOString(),
            version: '1.0.0',
            stats: GeminiParser.getStats(this.conversations)
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gemini-conversations-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);

        UI.showToast('All conversations exported', 'success');
    },

    /**
     * Get application stats
     * @returns {Object} Application statistics
     */
    getStats() {
        if (this.conversations.length === 0) {
            return {
                conversations: 0,
                messages: 0,
                storageUsed: 0
            };
        }

        const stats = GeminiParser.getStats(this.conversations);

        // Calculate storage usage
        const stored = localStorage.getItem(this.storageKey);
        const storageUsed = stored ? new Blob([stored]).size : 0;

        return {
            ...stats,
            storageUsed,
            storageUsedMB: (storageUsed / 1024 / 1024).toFixed(2)
        };
    }
};

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        App.init();
    });
} else {
    App.init();
}

// Make available globally for debugging
window.App = App;

// Expose utility functions globally
window.clearAllData = () => App.clearAllData();
window.exportAll = () => App.exportAllConversations();
window.getStats = () => App.getStats();

// Log welcome message
console.log(`
╔═══════════════════════════════════════╗
║                                       ║
║         StaticGemini v1.0.0          ║
║   Google Gemini UI Clone - Static    ║
║                                       ║
║  Commands:                            ║
║  - clearAllData() - Clear all data    ║
║  - exportAll() - Export all convos    ║
║  - getStats() - Get statistics        ║
║                                       ║
╚═══════════════════════════════════════╝
`);
