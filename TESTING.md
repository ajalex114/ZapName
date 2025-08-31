# ZapName Extension Testing Guide

This guide provides step-by-step instructions for testing the ZapName Chrome extension to ensure all features work correctly.
git br
## Pre-Testing Setup

### 1. Install Extension
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right corner)
3. Click "Load unpacked" and select the `src` folder
4. Verify the ZapName extension appears in the extensions list

### 2. Generate Icons (Required)
1. Open `src/icons/generate-icons.html` in your browser
2. Download all three icons (icon16.png, icon48.png, icon128.png)
3. Save them in the `src/icons/` directory
4. Reload the extension if already loaded

### 3. Configure Keyboard Shortcuts (Optional)
1. Go to `chrome://extensions/shortcuts`
2. Find "ZapName" in the list
3. Set shortcuts (recommended: Ctrl+Shift+Z for activation)

## Core Functionality Tests

### Test 1: Basic Hotkey Creation and Expansion

**Via Popup:**
1. Click the ZapName extension icon
2. Enter hotkey: `test`
3. Enter expanded text: `This is a test expansion`
4. Click "Save"
5. Verify success message appears

**Testing Expansion:**
1. Go to any website with a text field (e.g., Google search)
2. Type `test` followed by a space
3. Verify text expands to "This is a test expansion"

**Expected Result:** ✅ Text should expand instantly and cursor should be positioned after expanded text

### Test 2: Multiple Input Methods

**Via Text Selection:**
1. Go to any webpage with text
2. Select a phrase (e.g., "Hello World")
3. Press Ctrl+Shift+A (or configured shortcut)
4. Enter hotkey: `hw`
5. Save the hotkey
6. Test expansion in a text field by typing `hw` + space

**Via Options Page:**
1. Right-click extension icon → Options
2. Click "Add New Hotkey"
3. Create hotkey: `email` → `john.doe@example.com`
4. Save and test expansion

**Expected Result:** ✅ All three methods should successfully create working hotkeys

### Test 3: Text Field Compatibility

Test expansion in various input types:
1. **Regular text input:** ✅ Should work
2. **Textarea:** ✅ Should work  
3. **Contenteditable div:** ✅ Should work
4. **Password field:** ❌ Should NOT work (security feature)
5. **Email input:** ✅ Should work
6. **Search input:** ✅ Should work

### Test 4: Settings Configuration

1. Open Options page → Settings tab
2. Test each setting:
   - **Enable Sounds:** Toggle and test (listen for audio on expansion)
   - **Enable Notifications:** Toggle and test (look for notification popup)
   - **Case Sensitive:** Create `TEST` hotkey, test with `test` (should/shouldn't work)
   - **Trigger Keys:** Set to "Tab only", test with space (shouldn't work) and tab (should work)

## Advanced Feature Tests

### Test 5: Search and Management

1. Create 5+ hotkeys with different names
2. Open Options → Hotkeys tab
3. Use search box to filter hotkeys
4. Edit a hotkey (change expanded text)
5. Delete a hotkey
6. Verify all operations work correctly

### Test 6: Export/Import

1. Create several test hotkeys
2. Go to Options → Export/Import tab
3. Click "Export Hotkeys" and save file
4. Click "Clear All Hotkeys" and confirm
5. Import the saved file
6. Verify all hotkeys are restored

### Test 7: Keyboard Shortcuts

1. Test Ctrl+Shift+Z (opens extension popup)
2. Test Ctrl+Shift+A with text selected (opens popup with prefilled text)
3. Verify shortcuts work from any webpage

### Test 8: Statistics

1. Use several hotkeys multiple times
2. Go to Options → Statistics tab
3. Verify counters update:
   - Total Expansions
   - Characters Saved
   - Most Used Hotkey
   - Recent Activity

## Edge Cases and Error Handling

### Test 9: Duplicate Hotkeys

1. Create hotkey `dup` with text "Original"
2. Try to create another `dup` hotkey with text "Duplicate"
3. Verify confirmation dialog appears
4. Test both accepting and declining the replacement

### Test 10: Special Characters

Test hotkeys and expansions with:
- Emojis: `smile` → `😊`
- Special chars: `arrow` → `→`
- Line breaks: `addr` → `123 Main St\nCity, State`
- HTML-like text: `tag` → `<div>content</div>`

### Test 11: Performance

1. Create 50+ hotkeys
2. Test expansion speed (should be instant)
3. Test search performance in options page
4. Verify no noticeable lag in typing

### Test 12: Browser Restart

1. Create several hotkeys
2. Close and restart Chrome
3. Verify all hotkeys are preserved
4. Test that expansions still work

## Cross-Browser Compatibility

### Chrome
- ✅ Primary target - should work perfectly

### Edge (Chromium-based)
- ✅ Should work with same codebase
- Test installation and basic functionality

### Firefox
- ❌ Not supported (different extension API)

## Error Scenarios

### Test 13: Network Issues
1. Disable internet connection
2. Test all functionality
3. Verify extension works completely offline

### Test 14: Storage Limits
1. Create hotkeys with very long expanded text (10,000+ characters)
2. Create 1000+ hotkeys
3. Verify graceful handling of storage limits

### Test 15: Malformed Data
1. Manually corrupt extension storage via DevTools
2. Reload extension
3. Verify error handling and recovery

## Performance Benchmarks

### Expected Metrics
- **Expansion Time:** < 50ms from trigger to completion
- **Memory Usage:** < 10MB total
- **Storage Size:** Efficient storage of hotkey data
- **CPU Impact:** Minimal background processing

### Measurement Tools
1. Chrome DevTools → Performance tab
2. Chrome Task Manager (Shift+Esc)
3. Extension storage inspection via DevTools

## Bug Reporting

When reporting issues, include:
1. **Browser:** Chrome version number
2. **Extension Version:** Found in chrome://extensions/
3. **Steps to Reproduce:** Exact sequence of actions
4. **Expected vs Actual:** What should happen vs what happened
5. **Console Errors:** Any JavaScript errors in DevTools
6. **Screenshots:** If applicable

## Test Results Template

```
## Test Results - [Date]

### Environment
- Browser: Chrome [version]
- OS: [operating system]
- Extension Version: 1.0.0

### Core Tests
- [ ] Basic hotkey creation/expansion
- [ ] Multiple input methods
- [ ] Text field compatibility
- [ ] Settings configuration

### Advanced Tests
- [ ] Search and management
- [ ] Export/import
- [ ] Keyboard shortcuts
- [ ] Statistics

### Edge Cases
- [ ] Duplicate hotkeys
- [ ] Special characters
- [ ] Performance
- [ ] Browser restart

### Issues Found
1. [Issue description]
2. [Issue description]

### Overall Status
✅ PASS / ❌ FAIL

### Notes
[Additional observations]
```

---

**Testing Checklist Complete!** 

Run through these tests to ensure ZapName works perfectly before sharing with others.
