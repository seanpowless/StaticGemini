/**
 * StaticGemini - Gemini JSON Parser
 * Parses Google TakeOut Gemini export format
 */

const GeminiParser = {
    /**
     * Parse Gemini JSON export
     * @param {Object} data - Raw JSON data from Gemini export
     * @returns {Array} Array of parsed conversations
     */
    parse(data) {
        try {
            // Handle different potential export formats
            let conversations = [];

            // Format 1: Direct conversations array
            if (Array.isArray(data)) {
                conversations = data.map((conv, index) => this.parseConversation(conv, index));
            }
            // Format 2: Object with conversations property
            else if (data.conversations && Array.isArray(data.conversations)) {
                conversations = data.conversations.map((conv, index) => this.parseConversation(conv, index));
            }
            // Format 3: Object with items/chats property
            else if (data.items && Array.isArray(data.items)) {
                conversations = data.items.map((conv, index) => this.parseConversation(conv, index));
            }
            else if (data.chats && Array.isArray(data.chats)) {
                conversations = data.chats.map((conv, index) => this.parseConversation(conv, index));
            }
            // Format 4: Single conversation object
            else if (data.messages || data.turns) {
                conversations = [this.parseConversation(data, 0)];
            }
            // Format 5: Nested structure
            else if (data.data) {
                return this.parse(data.data);
            }

            // Filter out invalid conversations
            conversations = conversations.filter(conv => conv && conv.messages && conv.messages.length > 0);

            // Sort by timestamp (most recent first)
            conversations.sort((a, b) => b.timestamp - a.timestamp);

            // Add unique IDs
            conversations.forEach((conv, index) => {
                if (!conv.id) {
                    conv.id = this.generateId(conv, index);
                }
            });

            return conversations;
        } catch (error) {
            console.error('Error parsing Gemini JSON:', error);
            throw new Error('Failed to parse Gemini export. Please ensure you uploaded a valid Gemini JSON export.');
        }
    },

    /**
     * Parse a single conversation
     * @param {Object} conv - Conversation data
     * @param {Number} index - Conversation index
     * @returns {Object} Parsed conversation
     */
    parseConversation(conv, index) {
        try {
            const conversation = {
                id: conv.id || conv.conversation_id || null,
                title: this.extractTitle(conv),
                timestamp: this.extractTimestamp(conv),
                messages: this.extractMessages(conv),
                metadata: this.extractMetadata(conv)
            };

            return conversation;
        } catch (error) {
            console.error('Error parsing conversation:', error, conv);
            return null;
        }
    },

    /**
     * Extract conversation title
     * @param {Object} conv - Conversation data
     * @returns {String} Conversation title
     */
    extractTitle(conv) {
        // Try various possible title fields
        if (conv.title) return conv.title;
        if (conv.name) return conv.name;
        if (conv.conversation_name) return conv.conversation_name;

        // Generate title from first user message
        const messages = this.extractMessages(conv);
        if (messages && messages.length > 0) {
            const firstUserMessage = messages.find(m => m.role === 'user');
            if (firstUserMessage && firstUserMessage.content) {
                return this.truncateText(firstUserMessage.content, 60);
            }
        }

        return 'Untitled Conversation';
    },

    /**
     * Extract timestamp
     * @param {Object} conv - Conversation data
     * @returns {Number} Unix timestamp
     */
    extractTimestamp(conv) {
        // Try various timestamp fields
        if (conv.timestamp) {
            return this.normalizeTimestamp(conv.timestamp);
        }
        if (conv.created_at || conv.createdAt) {
            return this.normalizeTimestamp(conv.created_at || conv.createdAt);
        }
        if (conv.updated_at || conv.updatedAt) {
            return this.normalizeTimestamp(conv.updated_at || conv.updatedAt);
        }
        if (conv.date) {
            return this.normalizeTimestamp(conv.date);
        }

        // Use first message timestamp
        const messages = this.extractMessages(conv);
        if (messages && messages.length > 0 && messages[0].timestamp) {
            return messages[0].timestamp;
        }

        // Default to now
        return Date.now();
    },

    /**
     * Normalize various timestamp formats to Unix timestamp
     * @param {*} timestamp - Timestamp in various formats
     * @returns {Number} Unix timestamp
     */
    normalizeTimestamp(timestamp) {
        if (typeof timestamp === 'number') {
            // If it's in seconds, convert to milliseconds
            return timestamp > 1000000000000 ? timestamp : timestamp * 1000;
        }
        if (typeof timestamp === 'string') {
            return new Date(timestamp).getTime();
        }
        return Date.now();
    },

    /**
     * Extract messages from conversation
     * @param {Object} conv - Conversation data
     * @returns {Array} Array of messages
     */
    extractMessages(conv) {
        let rawMessages = [];

        // Try various message field names
        if (conv.messages && Array.isArray(conv.messages)) {
            rawMessages = conv.messages;
        } else if (conv.turns && Array.isArray(conv.turns)) {
            rawMessages = conv.turns;
        } else if (conv.history && Array.isArray(conv.history)) {
            rawMessages = conv.history;
        } else if (conv.chat && Array.isArray(conv.chat)) {
            rawMessages = conv.chat;
        }

        // Parse each message
        return rawMessages.map((msg, index) => this.parseMessage(msg, index)).filter(Boolean);
    },

    /**
     * Parse a single message
     * @param {Object} msg - Message data
     * @param {Number} index - Message index
     * @returns {Object} Parsed message
     */
    parseMessage(msg, index) {
        try {
            // Determine role (user or model/assistant)
            let role = 'user';
            if (msg.role) {
                role = msg.role.toLowerCase();
                if (role === 'model' || role === 'assistant' || role === 'gemini') {
                    role = 'gemini';
                } else {
                    role = 'user';
                }
            } else if (msg.author) {
                const author = msg.author.toLowerCase();
                if (author.includes('gemini') || author.includes('model') || author.includes('assistant')) {
                    role = 'gemini';
                }
            } else if (msg.sender) {
                const sender = msg.sender.toLowerCase();
                if (sender.includes('gemini') || sender.includes('model') || sender.includes('assistant')) {
                    role = 'gemini';
                }
            }

            // Extract content
            let content = '';
            if (typeof msg === 'string') {
                content = msg;
            } else if (msg.content) {
                if (typeof msg.content === 'string') {
                    content = msg.content;
                } else if (msg.content.text) {
                    content = msg.content.text;
                } else if (Array.isArray(msg.content)) {
                    // Handle multi-part content
                    content = msg.content.map(part => {
                        if (typeof part === 'string') return part;
                        if (part.text) return part.text;
                        return '';
                    }).join('\n');
                }
            } else if (msg.text) {
                content = msg.text;
            } else if (msg.message) {
                content = msg.message;
            }

            // Extract timestamp
            let timestamp = this.normalizeTimestamp(msg.timestamp || msg.created_at || msg.createdAt || msg.time || Date.now());

            // Extract variants (Gemini-specific)
            let variants = [];
            if (msg.variants && Array.isArray(msg.variants)) {
                variants = msg.variants;
            } else if (msg.alternatives && Array.isArray(msg.alternatives)) {
                variants = msg.alternatives;
            }

            // Extract metadata
            const metadata = {
                variants: variants,
                rating: msg.rating || null,
                feedback: msg.feedback || null,
                searchResults: msg.searchResults || msg.search_results || null,
                images: msg.images || null,
                citations: msg.citations || null
            };

            return {
                role,
                content: content.trim(),
                timestamp,
                metadata
            };
        } catch (error) {
            console.error('Error parsing message:', error, msg);
            return null;
        }
    },

    /**
     * Extract conversation metadata
     * @param {Object} conv - Conversation data
     * @returns {Object} Metadata
     */
    extractMetadata(conv) {
        return {
            model: conv.model || conv.model_name || 'Gemini',
            language: conv.language || 'en',
            tags: conv.tags || [],
            starred: conv.starred || false,
            archived: conv.archived || false
        };
    },

    /**
     * Generate a unique ID for a conversation
     * @param {Object} conv - Conversation data
     * @param {Number} index - Conversation index
     * @returns {String} Generated ID
     */
    generateId(conv, index) {
        const timestamp = conv.timestamp || Date.now();
        const titleHash = this.simpleHash(conv.title || '');
        return `conv_${timestamp}_${titleHash}_${index}`;
    },

    /**
     * Simple hash function for strings
     * @param {String} str - String to hash
     * @returns {String} Hash
     */
    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(36);
    },

    /**
     * Truncate text to specified length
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
     * Validate parsed conversations
     * @param {Array} conversations - Parsed conversations
     * @returns {Object} Validation result
     */
    validate(conversations) {
        if (!Array.isArray(conversations)) {
            return { valid: false, error: 'Conversations must be an array' };
        }

        if (conversations.length === 0) {
            return { valid: false, error: 'No conversations found in export' };
        }

        const invalidConversations = conversations.filter(conv => {
            return !conv.id || !conv.messages || conv.messages.length === 0;
        });

        if (invalidConversations.length > 0) {
            return {
                valid: false,
                error: `${invalidConversations.length} invalid conversation(s) found`,
                invalidConversations
            };
        }

        return {
            valid: true,
            count: conversations.length,
            totalMessages: conversations.reduce((sum, conv) => sum + conv.messages.length, 0)
        };
    },

    /**
     * Get statistics from conversations
     * @param {Array} conversations - Parsed conversations
     * @returns {Object} Statistics
     */
    getStats(conversations) {
        const totalConversations = conversations.length;
        const totalMessages = conversations.reduce((sum, conv) => sum + conv.messages.length, 0);
        const avgMessagesPerConv = totalMessages / totalConversations;

        const userMessages = conversations.reduce((sum, conv) => {
            return sum + conv.messages.filter(m => m.role === 'user').length;
        }, 0);

        const geminiMessages = conversations.reduce((sum, conv) => {
            return sum + conv.messages.filter(m => m.role === 'gemini').length;
        }, 0);

        const dateRange = {
            oldest: Math.min(...conversations.map(c => c.timestamp)),
            newest: Math.max(...conversations.map(c => c.timestamp))
        };

        return {
            totalConversations,
            totalMessages,
            userMessages,
            geminiMessages,
            avgMessagesPerConv: Math.round(avgMessagesPerConv * 10) / 10,
            dateRange
        };
    }
};

// Make available globally
window.GeminiParser = GeminiParser;
