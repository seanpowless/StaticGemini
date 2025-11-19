# StaticGemini

**A pixel-perfect Google Gemini UI clone that runs entirely client-side, loading conversations from Gemini JSON exports.**

![StaticGemini](assets/gemini-logo.svg)

## Features

✨ **Pixel-Perfect Gemini Replica**
- Full Material Design 3 aesthetic
- Google Sans typography
- Colorful, playful Gemini branding
- Responsive design (desktop + mobile)

💬 **Complete Conversation Viewer**
- View all your exported Gemini conversations
- Multi-turn conversation support
- Response variants (if available in export)
- Markdown rendering with syntax highlighting
- Code blocks with copy functionality

🔍 **Powerful Search**
- Sidebar conversation search
- Full-text search (Ctrl/Cmd+K)
- Real-time filtering
- Search result highlighting

📤 **Export Options**
- Export as Markdown
- Copy to clipboard
- Share conversation links
- Export all conversations as JSON

🎨 **Material Design 3**
- Clean, colorful Google aesthetic
- Smooth animations and transitions
- Touch-optimized for mobile
- Accessibility-focused

💾 **Client-Side Storage**
- Conversations cached in localStorage
- No backend required
- Completely private and offline
- Fast performance

## Quick Start

### Option 1: Open Directly (Recommended)

Simply open `index.html` in your web browser:

```bash
open index.html
```

### Option 2: Local Server

For best results, use a local HTTP server:

```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000

# Node.js (http-server)
npx http-server -p 8000
```

Then open: `http://localhost:8000`

### Option 3: Host Online

Upload the entire `staticgemini` folder to any static hosting service:
- GitHub Pages
- Netlify
- Vercel
- FlashStor 6
- Any web server

## How to Use

### 1. Export Your Gemini Conversations

#### Method 1: Google Takeout (Official)

1. Go to [Google Takeout](https://takeout.google.com/)
2. Click "Deselect all"
3. Scroll down and select "Gemini" or "Bard"
4. Click "Next step"
5. Choose export format (JSON recommended)
6. Click "Create export"
7. Wait for email notification
8. Download and extract the archive

#### Method 2: Manual Export (If Available)

Some Gemini interfaces may offer direct conversation export. Check for:
- Settings → Export data
- Conversation menu → Export
- Share → Export as JSON

### 2. Load Your Export

1. Open StaticGemini in your browser
2. Click **"Load Gemini Export"** button
3. Select your exported JSON file
4. Wait for parsing (large files may take a moment)
5. Your conversations will appear in the sidebar!

**Alternative:** Drag and drop your JSON file anywhere on the page.

### 3. Navigate Your Conversations

- **Click** any conversation in the sidebar to view it
- Use the **search bar** to filter conversations
- Press **Ctrl/Cmd+K** for full-text search
- Click the **⋮** menu for export options

## Supported JSON Formats

StaticGemini automatically detects and parses various Gemini export formats:

```json
{
  "conversations": [
    {
      "id": "conv_123",
      "title": "Conversation Title",
      "messages": [
        {
          "role": "user",
          "content": "Hello, Gemini!",
          "timestamp": 1234567890000
        },
        {
          "role": "model",
          "content": "Hello! How can I help you today?",
          "timestamp": 1234567891000
        }
      ]
    }
  ]
}
```

The parser handles variations in:
- Field names (messages/turns/history/chat)
- Role names (user/model/assistant/gemini)
- Content structures (string/object/array)
- Timestamp formats (milliseconds/seconds/ISO strings)

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + K` | Open full-text search |
| `Escape` | Close search modal |
| `Click conversation` | View conversation |
| `Drag & Drop` | Upload JSON file |

## Features in Detail

### Sidebar Features
- ✅ Scrollable conversation list
- ✅ Search bar with real-time filtering
- ✅ Date grouping (Today, Yesterday, Last 7 days, etc.)
- ✅ Active conversation highlighting
- ✅ Material Design animations

### Conversation View
- ✅ User messages (right-aligned, light blue background)
- ✅ Gemini messages (left-aligned, white background)
- ✅ Gemini sparkle avatar with gradient
- ✅ User avatar with initial
- ✅ Timestamp formatting
- ✅ Markdown rendering (headers, lists, links, etc.)
- ✅ Code syntax highlighting
- ✅ Copy code button
- ✅ Message actions (copy text)

### Search
- ✅ Sidebar search (filters conversations)
- ✅ Full-text search modal (Ctrl/Cmd+K)
- ✅ Search result snippets with highlighting
- ✅ Fast indexing for large datasets

### Export Options
- ✅ Export conversation as Markdown
- ✅ Copy conversation to clipboard
- ✅ Share conversation link (#/c/{id})
- ✅ Delete conversation from view
- ✅ Export all conversations as JSON

## Browser Console Commands

Open the browser console (F12) and use these commands:

```javascript
// Get statistics
getStats()
// Output: { totalConversations: 50, totalMessages: 500, ... }

// Export all conversations
exportAll()
// Downloads: gemini-conversations-{timestamp}.json

// Clear all data (warning: cannot be undone!)
clearAllData()
```

## Technical Details

### Stack
- **Pure HTML/CSS/JavaScript** - No build step required
- **Material Design 3** - Google's latest design system
- **marked.js** - Markdown rendering
- **highlight.js** - Code syntax highlighting
- **Google Fonts** - Google Sans, Roboto, Roboto Mono
- **Material Icons** - Google's icon font

### File Structure
```
staticgemini/
├── index.html              # Main HTML page
├── app.js                  # Application logic & state
├── parser.js               # Gemini JSON parser
├── search.js               # Search engine
├── ui.js                   # UI components & rendering
├── styles.css              # Material Design 3 styles
├── assets/
│   ├── gemini-logo.svg     # Gemini logo
│   └── icons/              # Additional icons
└── README.md               # This file
```

### Storage
- Conversations are cached in **localStorage**
- Limit: ~5-10 MB depending on browser
- Cleared when you clear browser data
- No data sent to servers

### Performance
- Handles **200+ conversations** smoothly
- Lazy loading for large conversations
- Indexed search for fast lookups
- 60fps Material Design animations
- Optimized for mobile devices

## Privacy

🔒 **100% Client-Side & Private**
- No data sent to any server
- No analytics or tracking
- No external API calls
- All processing happens locally in your browser
- Conversations stored only in your browser's localStorage

## Browser Support

✅ **Tested On:**
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

📱 **Mobile Support:**
- iOS Safari
- Chrome Mobile
- Firefox Mobile
- Samsung Internet

## Troubleshooting

### "Failed to parse Gemini export"
- Ensure you uploaded a valid JSON file
- Check that the file isn't corrupted
- Try exporting your conversations again

### "No conversations found in export"
- Verify the JSON structure matches expected format
- Check browser console for detailed error messages
- The export may be in an unsupported format

### Conversations not loading from cache
- Check if browser localStorage is enabled
- You may have exceeded the storage quota
- Try clearing old data: `clearAllData()`

### Code syntax highlighting not working
- Ensure you have internet connection (for CDN resources)
- Or download highlight.js locally

### Mobile sidebar won't close
- Tap outside the sidebar
- Or tap the menu icon again

## Customization

### Change Color Scheme
Edit `styles.css` and modify the CSS variables:

```css
:root {
    --md-sys-color-primary: #1A73E8;  /* Google Blue */
    --user-message-bg: #E3F2FD;       /* Light Blue */
    /* ... more colors ... */
}
```

### Add Custom Fonts
Edit the `<head>` section in `index.html`:

```html
<link href="https://fonts.googleapis.com/css2?family=YourFont&display=swap" rel="stylesheet">
```

### Modify Parser
Edit `parser.js` to handle custom JSON formats or add new features.

## FAQ

**Q: Can I edit conversations?**
A: No, StaticGemini is a viewer only. The composer is disabled.

**Q: Can I continue conversations?**
A: No, this is a static viewer. Use the official Gemini interface to continue conversations.

**Q: Where is my data stored?**
A: All data is stored in your browser's localStorage. Nothing is sent to any server.

**Q: Can I use this offline?**
A: Yes! Once loaded, it works completely offline (except for CDN resources - download them locally for full offline support).

**Q: How do I update to a new version?**
A: Replace all files except your data. Your localStorage cache will persist.

**Q: Can I host this on my own server?**
A: Absolutely! Just upload the entire folder to any web server or static host.

## License

MIT License - Feel free to use, modify, and distribute!

## Credits

- Inspired by Google Gemini's beautiful interface
- Built with Material Design 3
- Uses marked.js and highlight.js
- Icons from Google Material Icons

## Version

**StaticGemini v1.0.0**

---

**Made with ✨ for Gemini enthusiasts**

Need help? Check the browser console for debug info or file an issue!
