# ZapName - Text Expansion Chrome Extension

ZapName is a powerful Chrome extension that allows you to create custom text shortcuts (hotkeys) that automatically expand to longer text snippets. Perfect for email signatures, common phrases, addresses, and any text you type frequently.

## Features

### Core Functionality
- ✨ **Text Expansion**: Type a short hotkey followed by space/tab to expand to full text
- 🔧 **Multiple Input Methods**: Add hotkeys via popup, options page, or text selection
- 💾 **Local Storage**: All data stored locally on your machine for privacy
- ⚡ **Fast Performance**: Instant text expansion with minimal overhead

### User Interface
- 🎨 **Intuitive Popup**: Quick access via extension icon
- 📊 **Management Dashboard**: Full-featured options page for managing all hotkeys
- 🔍 **Search & Filter**: Easily find and organize your hotkeys
- 📈 **Usage Statistics**: Track your productivity gains

### Advanced Features
- ⌨️ **Keyboard Shortcuts**: 
  - `Ctrl+Shift+Z` (Cmd+Shift+Z on Mac) - Open extension
  - `Ctrl+Shift+A` (Cmd+Shift+A on Mac) - Add hotkey from selected text
- 🔧 **Customizable Settings**: Configure trigger keys, notifications, and behavior
- 📦 **Export/Import**: Backup and share your hotkey collections
- 🔔 **Visual Feedback**: Optional notifications and sound effects
- 📊 **Analytics**: Track expansions and characters saved

### Compatibility
- 🌐 **Universal**: Works in text fields, textareas, and contenteditable elements
- 🚫 **Security**: Disabled in password fields for security
- 🎯 **Smart Detection**: Automatically detects appropriate input contexts

## Installation

### Option 1: Chrome Web Store (Recommended)
*Note: This extension is not yet published to the Chrome Web Store*

### Option 2: Developer Mode Installation

1. **Download the Extension**
   ```bash
   git clone https://github.com/your-username/zapname.git
   cd zapname
   ```

2. **Generate Icons** (Required)
   - Open `src/icons/generate-icons.html` in your browser
   - Click the download buttons to save `icon16.png`, `icon48.png`, and `icon128.png`
   - Place these files in the `src/icons/` directory

3. **Load in Chrome**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `src` folder from this project
   - The extension should now appear in your extensions list

4. **Set Up Keyboard Shortcuts** (Optional)
   - Go to `chrome://extensions/shortcuts`
   - Find "ZapName" and configure the keyboard shortcuts
   - Recommended: `Ctrl+Shift+Z` for "Activate ZapName extension"

## Quick Start

### Adding Your First Hotkey

1. **Via Extension Popup**
   - Click the ZapName extension icon
   - Enter a short hotkey (e.g., "addr")
   - Enter the expanded text (e.g., "123 Main St, City, State 12345")
   - Click "Save"

2. **Via Text Selection**
   - Select any text on a webpage
   - Press `Ctrl+Shift+A` (or your configured shortcut)
   - Enter a hotkey for the selected text
   - Click "Save"

3. **Via Options Page**
   - Right-click the extension icon and select "Options"
   - Click "Add New Hotkey"
   - Fill in the details and save

### Using Hotkeys

1. **In any text field**, type your hotkey
2. **Press Space or Tab** to trigger expansion
3. **Watch the magic happen** as your text expands instantly!

## Examples

Here are some practical hotkey examples:

| Hotkey | Expanded Text | Use Case |
|--------|---------------|----------|
| `addr` | `123 Main Street, Anytown, ST 12345` | Address |
| `email` | `john.doe@company.com` | Email address |
| `sig` | `Best regards,<br>John Doe<br>Software Engineer` | Email signature |
| `phone` | `+1 (555) 123-4567` | Phone number |
| `meeting` | `Thanks for the meeting. Here are the action items:` | Meeting follow-up |
| `ty` | `Thank you for your time and consideration.` | Quick thanks |

## Settings

### Trigger Keys
- **Space**: Expand hotkeys when space is pressed
- **Tab**: Expand hotkeys when tab is pressed  
- **Both**: Expand on either space or tab (default)

### Notifications
- **Visual Notifications**: Show expansion confirmations
- **Sound Feedback**: Play audio when hotkeys expand

### Case Sensitivity
- **Case Sensitive**: Hotkeys must match exact case
- **Case Insensitive**: Hotkeys work regardless of case (default)

## File Structure

```
src/
├── manifest.json          # Extension configuration
├── popup.html             # Extension popup interface
├── popup.css              # Popup styles
├── popup.js               # Popup functionality
├── options.html           # Options page interface
├── options.css            # Options page styles
├── options.js             # Options page functionality
├── content.js             # Text expansion logic
├── background.js          # Background service worker
├── storage.js             # Data storage management
└── icons/
    ├── generate-icons.html # Icon generator utility
    ├── icon16.png         # 16x16 icon (generated)
    ├── icon48.png         # 48x48 icon (generated)
    └── icon128.png        # 128x128 icon (generated)
```

## Development

### Prerequisites
- Chrome browser
- Basic knowledge of HTML, CSS, and JavaScript

### Building
No build process required - this is a vanilla JavaScript extension.

### Testing
1. Load the extension in developer mode
2. Test hotkey creation and expansion
3. Verify keyboard shortcuts work
4. Check options page functionality

### Contributing
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Privacy & Security

- **Local Storage Only**: All data stays on your device
- **No Network Requests**: Extension works completely offline
- **Password Field Protection**: Automatically disabled in password inputs
- **Open Source**: Code is fully auditable

## Troubleshooting

### Common Issues

**Hotkeys not expanding:**
- Check if you're in a supported text field
- Verify the hotkey exists in your list
- Ensure you're using the correct trigger key (space/tab)

**Extension not responding:**
- Reload the extension at `chrome://extensions/`
- Check browser console for errors
- Restart Chrome if needed

**Keyboard shortcuts not working:**
- Go to `chrome://extensions/shortcuts`
- Verify shortcuts are configured
- Check for conflicts with other extensions

### Support
- Check the [Issues](https://github.com/your-username/zapname/issues) page
- Create a new issue if your problem isn't listed
- Include browser version and extension version in bug reports

## Roadmap

### Planned Features
- [ ] Cloud sync for hotkeys
- [ ] Team/shared hotkey collections
- [ ] Advanced text formatting options
- [ ] Variable substitution (date, time, etc.)
- [ ] Context-aware hotkeys
- [ ] Firefox support

### Known Limitations
- Address bar expansion has limited functionality due to browser security
- Some web applications may intercept keystrokes
- ContentEditable elements may have inconsistent behavior

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Inspired by text expansion tools like TextExpander and PhraseExpress
- Built with modern Chrome Extension Manifest V3
- Uses vanilla JavaScript for maximum compatibility

---

**Happy typing! 🚀**

*ZapName - Because life's too short to type the same thing twice.*
