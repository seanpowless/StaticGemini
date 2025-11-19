/**
 * StaticGemini - Search Engine
 * Full-text search functionality for conversations
 */

const SearchEngine = {
    conversations: [],
    searchIndex: new Map(),
    initialized: false,

    /**
     * Initialize search engine with conversations
     * @param {Array} conversations - Array of conversations
     */
    init(conversations) {
        this.conversations = conversations;
        this.buildIndex();
        this.initialized = true;
    },

    /**
     * Build search index for fast lookups
     */
    buildIndex() {
        this.searchIndex.clear();

        this.conversations.forEach((conversation, convIndex) => {
            const tokens = new Set();

            // Index conversation title
            this.tokenize(conversation.title).forEach(token => tokens.add(token));

            // Index all message content
            conversation.messages.forEach((message, msgIndex) => {
                this.tokenize(message.content).forEach(token => tokens.add(token));
            });

            // Store tokens with conversation reference
            tokens.forEach(token => {
                if (!this.searchIndex.has(token)) {
                    this.searchIndex.set(token, []);
                }
                this.searchIndex.get(token).push({
                    conversationIndex: convIndex,
                    conversationId: conversation.id
                });
            });
        });

        console.log(`Search index built: ${this.searchIndex.size} unique tokens`);
    },

    /**
     * Tokenize text into searchable tokens
     * @param {String} text - Text to tokenize
     * @returns {Array} Array of tokens
     */
    tokenize(text) {
        if (!text) return [];

        // Convert to lowercase and remove special characters
        const normalized = text.toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        // Split into words
        const words = normalized.split(' ').filter(word => word.length > 0);

        // Also create bigrams for better phrase matching
        const tokens = [...words];
        for (let i = 0; i < words.length - 1; i++) {
            tokens.push(`${words[i]} ${words[i + 1]}`);
        }

        return tokens;
    },

    /**
     * Search conversations
     * @param {String} query - Search query
     * @returns {Array} Array of search results
     */
    search(query) {
        if (!query || query.trim().length === 0) {
            return [];
        }

        const queryTokens = this.tokenize(query);
        if (queryTokens.length === 0) {
            return [];
        }

        // Find conversations matching query tokens
        const matchScores = new Map();

        queryTokens.forEach(queryToken => {
            // Exact match
            if (this.searchIndex.has(queryToken)) {
                this.searchIndex.get(queryToken).forEach(ref => {
                    const score = matchScores.get(ref.conversationId) || 0;
                    matchScores.set(ref.conversationId, score + 10); // Exact match bonus
                });
            }

            // Partial match (starts with query token)
            this.searchIndex.forEach((refs, indexToken) => {
                if (indexToken.startsWith(queryToken) && indexToken !== queryToken) {
                    refs.forEach(ref => {
                        const score = matchScores.get(ref.conversationId) || 0;
                        matchScores.set(ref.conversationId, score + 5); // Partial match
                    });
                }
            });
        });

        // Convert to results array
        const results = Array.from(matchScores.entries())
            .map(([conversationId, score]) => {
                const conversation = this.conversations.find(c => c.id === conversationId);
                if (!conversation) return null;

                return {
                    conversation,
                    score,
                    matches: this.findMatches(conversation, query)
                };
            })
            .filter(Boolean);

        // Sort by score (descending)
        results.sort((a, b) => b.score - a.score);

        return results;
    },

    /**
     * Find matching snippets in conversation
     * @param {Object} conversation - Conversation object
     * @param {String} query - Search query
     * @returns {Array} Array of matching snippets
     */
    findMatches(conversation, query) {
        const matches = [];
        const queryLower = query.toLowerCase();

        // Check title
        if (conversation.title.toLowerCase().includes(queryLower)) {
            matches.push({
                type: 'title',
                text: conversation.title,
                highlight: this.highlightText(conversation.title, query)
            });
        }

        // Check messages
        conversation.messages.forEach((message, index) => {
            const contentLower = message.content.toLowerCase();
            if (contentLower.includes(queryLower)) {
                matches.push({
                    type: 'message',
                    messageIndex: index,
                    role: message.role,
                    text: this.getSnippet(message.content, query),
                    highlight: this.highlightText(this.getSnippet(message.content, query), query)
                });
            }
        });

        return matches;
    },

    /**
     * Get snippet around query match
     * @param {String} text - Full text
     * @param {String} query - Search query
     * @param {Number} contextLength - Characters of context
     * @returns {String} Text snippet
     */
    getSnippet(text, query, contextLength = 100) {
        const queryLower = query.toLowerCase();
        const textLower = text.toLowerCase();
        const index = textLower.indexOf(queryLower);

        if (index === -1) return text.substring(0, 200);

        const start = Math.max(0, index - contextLength);
        const end = Math.min(text.length, index + query.length + contextLength);

        let snippet = text.substring(start, end);
        if (start > 0) snippet = '...' + snippet;
        if (end < text.length) snippet = snippet + '...';

        return snippet;
    },

    /**
     * Highlight query in text
     * @param {String} text - Text to highlight
     * @param {String} query - Search query
     * @returns {String} HTML with highlighted query
     */
    highlightText(text, query) {
        if (!text || !query) return text;

        const queryLower = query.toLowerCase();
        const textLower = text.toLowerCase();
        let result = '';
        let lastIndex = 0;

        let index = textLower.indexOf(queryLower);
        while (index !== -1) {
            result += this.escapeHtml(text.substring(lastIndex, index));
            result += '<mark>' + this.escapeHtml(text.substring(index, index + query.length)) + '</mark>';
            lastIndex = index + query.length;
            index = textLower.indexOf(queryLower, lastIndex);
        }

        result += this.escapeHtml(text.substring(lastIndex));
        return result;
    },

    /**
     * Escape HTML special characters
     * @param {String} text - Text to escape
     * @returns {String} Escaped text
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    /**
     * Filter conversations by search query (sidebar search)
     * @param {String} query - Search query
     * @returns {Array} Filtered conversations
     */
    filterConversations(query) {
        if (!query || query.trim().length === 0) {
            return this.conversations;
        }

        const queryLower = query.toLowerCase();

        return this.conversations.filter(conversation => {
            // Check title
            if (conversation.title.toLowerCase().includes(queryLower)) {
                return true;
            }

            // Check messages
            return conversation.messages.some(message => {
                return message.content.toLowerCase().includes(queryLower);
            });
        });
    },

    /**
     * Get search suggestions based on partial query
     * @param {String} query - Partial search query
     * @param {Number} limit - Maximum number of suggestions
     * @returns {Array} Array of suggestions
     */
    getSuggestions(query, limit = 5) {
        if (!query || query.trim().length < 2) {
            return [];
        }

        const queryLower = query.toLowerCase();
        const suggestions = new Set();

        // Find tokens that start with query
        this.searchIndex.forEach((refs, token) => {
            if (token.startsWith(queryLower) && suggestions.size < limit) {
                suggestions.add(token);
            }
        });

        return Array.from(suggestions);
    },

    /**
     * Get popular search terms
     * @param {Number} limit - Maximum number of terms
     * @returns {Array} Array of popular terms
     */
    getPopularTerms(limit = 10) {
        const termCounts = new Map();

        this.searchIndex.forEach((refs, token) => {
            // Skip very short tokens and bigrams
            if (token.length < 4 || token.includes(' ')) return;
            termCounts.set(token, refs.length);
        });

        return Array.from(termCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit)
            .map(([term]) => term);
    },

    /**
     * Clear search index
     */
    clear() {
        this.conversations = [];
        this.searchIndex.clear();
        this.initialized = false;
    }
};

// Make available globally
window.SearchEngine = SearchEngine;
