// Popup functionality for ZapName extension
class PopupManager {
    constructor() {
        this.storage = new ZapNameStorage();
        this.init();
    }

    async init() {
        await this.setupEventListeners();
        await this.loadRecentHotkeys();
        await this.checkForSelectedText();
        await this.logMetric('extension_activated');
    }

    async setupEventListeners() {
        // Save button
        document.getElementById('saveButton').addEventListener('click', () => {
            this.saveHotkey();
        });

        // Enter key on inputs
        document.getElementById('hotkeyInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('expandedTextInput').focus();
            }
        });

        document.getElementById('expandedTextInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                this.saveHotkey();
            }
        });

        // Manage button
        document.getElementById('manageButton').addEventListener('click', () => {
            chrome.runtime.openOptionsPage();
        });

        // Help button
        document.getElementById('helpButton').addEventListener('click', () => {
            this.showHelp();
        });

        // Input validation
        document.getElementById('hotkeyInput').addEventListener('input', (e) => {
            this.validateInput();
        });

        document.getElementById('expandedTextInput').addEventListener('input', (e) => {
            this.validateInput();
        });
    }

    async saveHotkey() {
        const hotkeyInput = document.getElementById('hotkeyInput');
        const expandedTextInput = document.getElementById('expandedTextInput');
        const saveButton = document.getElementById('saveButton');
        const messageDiv = document.getElementById('message');

        const hotkey = hotkeyInput.value.trim();
        const expandedText = expandedTextInput.value.trim();

        // Validate inputs
        if (!hotkey) {
            this.showMessage('Please enter a hotkey', 'error');
            hotkeyInput.focus();
            return;
        }

        if (!expandedText) {
            this.showMessage('Please enter expanded text', 'error');
            expandedTextInput.focus();
            return;
        }

        // Check if hotkey already exists
        const exists = await this.storage.hotkeyExists(hotkey);
        if (exists) {
            const confirmed = confirm(`Hotkey "${hotkey}" already exists. Do you want to replace it?`);
            if (!confirmed) {
                return;
            }
        }

        // Disable button during save
        saveButton.disabled = true;
        saveButton.textContent = 'Saving...';

        try {
            const success = await this.storage.saveHotkey(hotkey, expandedText);
            
            if (success) {
                this.showMessage('Hotkey saved successfully!', 'success');
                
                // Clear inputs
                hotkeyInput.value = '';
                expandedTextInput.value = '';
                
                // Reload recent hotkeys
                await this.loadRecentHotkeys();
                
                // Log metric based on context
                const urlParams = new URLSearchParams(window.location.search);
                const source = urlParams.get('source') || 'popup';
                await this.storage.logMetric(`hotkey_added_from_${source}`);
                
                // Focus back to hotkey input
                hotkeyInput.focus();
            } else {
                this.showMessage('Failed to save hotkey. Please try again.', 'error');
            }
        } catch (error) {
            console.error('Error saving hotkey:', error);
            this.showMessage('An error occurred. Please try again.', 'error');
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = 'Save';
        }
    }

    async loadRecentHotkeys() {
        const recentList = document.getElementById('recentList');
        
        try {
            const hotkeys = await this.storage.getHotkeys();
            const hotkeyEntries = Object.entries(hotkeys);
            
            if (hotkeyEntries.length === 0) {
                recentList.innerHTML = '<p class="no-hotkeys">No hotkeys added yet</p>';
                return;
            }

            // Show last 5 hotkeys
            const recentHotkeys = hotkeyEntries.slice(-5).reverse();
            
            recentList.innerHTML = recentHotkeys.map(([hotkey, expandedText]) => {
                const truncatedText = expandedText.length > 50 
                    ? expandedText.substring(0, 50) + '...' 
                    : expandedText;
                
                return `
                    <div class="hotkey-item">
                        <div class="hotkey-info">
                            <div class="hotkey-name">${this.escapeHtml(hotkey)}</div>
                            <div class="hotkey-text">${this.escapeHtml(truncatedText)}</div>
                        </div>
                        <button class="delete-btn" onclick="popupManager.deleteHotkey('${this.escapeHtml(hotkey)}')">×</button>
                    </div>
                `;
            }).join('');
        } catch (error) {
            console.error('Error loading hotkeys:', error);
            recentList.innerHTML = '<p class="no-hotkeys">Error loading hotkeys</p>';
        }
    }

    async deleteHotkey(hotkey) {
        const confirmed = confirm(`Are you sure you want to delete "${hotkey}"?`);
        if (!confirmed) return;

        try {
            const success = await this.storage.deleteHotkey(hotkey);
            if (success) {
                this.showMessage('Hotkey deleted successfully!', 'success');
                await this.loadRecentHotkeys();
            } else {
                this.showMessage('Failed to delete hotkey', 'error');
            }
        } catch (error) {
            console.error('Error deleting hotkey:', error);
            this.showMessage('Error deleting hotkey', 'error');
        }
    }

    async checkForSelectedText() {
        // Check if popup was opened with selected text
        const urlParams = new URLSearchParams(window.location.search);
        const selectedText = urlParams.get('selectedText');
        
        if (selectedText) {
            document.getElementById('expandedTextInput').value = decodeURIComponent(selectedText);
            document.getElementById('hotkeyInput').focus();
            
            // Log metric for selection-based addition
            await this.storage.logMetric('hotkey_added_from_selection');
        } else {
            document.getElementById('hotkeyInput').focus();
        }
    }

    validateInput() {
        const hotkey = document.getElementById('hotkeyInput').value.trim();
        const expandedText = document.getElementById('expandedTextInput').value.trim();
        const saveButton = document.getElementById('saveButton');
        
        saveButton.disabled = !hotkey || !expandedText;
    }

    showMessage(text, type) {
        const messageDiv = document.getElementById('message');
        messageDiv.textContent = text;
        messageDiv.className = `message ${type}`;
        messageDiv.style.display = 'block';
        
        // Hide message after 3 seconds
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }

    showHelp() {
        const helpText = `ZapName - Text Expander Help

How to use:
1. Add hotkeys by typing a short text (hotkey) and the text it should expand to
2. Use your hotkeys in any text field on websites - just type the hotkey followed by a space or tab
3. Hotkeys work in most text inputs but not in password fields

Keyboard Shortcuts:
• Ctrl+Shift+Z (Cmd+Shift+Z on Mac) - Open this popup
• Ctrl+Shift+A (Cmd+Shift+A on Mac) - Add hotkey from selected text
• Ctrl+Enter - Save hotkey (when in expanded text field)

Tips:
• Keep hotkeys short and memorable (e.g., "addr" for address)
• Use consistent patterns (e.g., "sig1", "sig2" for different signatures)
• Hotkeys are case-sensitive

Managing Hotkeys:
• Click "Manage All Hotkeys" to see all your hotkeys
• Delete hotkeys by clicking the × button
• Export/import hotkeys from the management page`;

        alert(helpText);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    async logMetric(action, context = {}) {
        try {
            await this.storage.logMetric(action, context);
        } catch (error) {
            console.error('Error logging metric:', error);
        }
    }
}

// Initialize popup when DOM is loaded
let popupManager;
document.addEventListener('DOMContentLoaded', () => {
    popupManager = new PopupManager();
});
