// Content script for ZapName extension - handles text expansion in web pages
class ZapNameContentScript {
    constructor() {
        this.storage = new ZapNameStorage();
        this.settings = {
            enableSounds: false,
            enableNotifications: true,
            caseSensitive: false,
            triggerKeys: 'both'
        };
        this.lastTypedText = '';
        this.isProcessing = false;
        this.init();
    }

    async init() {
        await this.loadSettings();
        this.setupEventListeners();
        this.setupMessageListener();
    }

    async loadSettings() {
        try {
            const result = await chrome.storage.local.get('zapname_settings');
            if (result.zapname_settings) {
                this.settings = { ...this.settings, ...result.zapname_settings };
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    setupEventListeners() {
        // Listen for keydown events to capture text input
        document.addEventListener('keydown', (e) => this.handleKeyDown(e), true);
        
        // Listen for input events to track text changes
        document.addEventListener('input', (e) => this.handleInput(e), true);
        
        // Listen for focus events to track active element
        document.addEventListener('focusin', (e) => this.handleFocusIn(e), true);
    }

    setupMessageListener() {
        // Listen for messages from background script
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            if (request.action === 'addHotkeyFromSelection') {
                this.handleAddHotkeyFromSelection();
            } else if (request.action === 'openExtension') {
                this.handleOpenExtension();
            }
            sendResponse({ success: true });
        });
    }

    handleKeyDown(e) {
        // Skip if processing or in password field
        if (this.isProcessing || this.isPasswordField(e.target)) {
            return;
        }

        // Check if this is a trigger key
        const isTriggerKey = this.isTriggerKey(e.key);
        if (!isTriggerKey) {
            return;
        }

        // Get the current input element
        const inputElement = e.target;
        if (!this.isValidInputElement(inputElement)) {
            return;
        }

        // Extract the word before cursor
        const wordBeforeCursor = this.getWordBeforeCursor(inputElement);
        if (!wordBeforeCursor) {
            return;
        }

        // Check if it's a hotkey and expand it
        this.checkAndExpandHotkey(wordBeforeCursor, inputElement, e);
    }

    handleInput(e) {
        // Track typed text for address bar handling
        if (this.isAddressBar(e.target)) {
            this.lastTypedText = e.target.value;
        }
    }

    handleFocusIn(e) {
        // Clear last typed text when focusing new element
        this.lastTypedText = '';
    }

    isTriggerKey(key) {
        switch (this.settings.triggerKeys) {
            case 'space':
                return key === ' ';
            case 'tab':
                return key === 'Tab';
            case 'both':
                return key === ' ' || key === 'Tab';
            default:
                return key === ' ' || key === 'Tab';
        }
    }

    isValidInputElement(element) {
        // Check if element is a valid input for text expansion
        const tagName = element.tagName.toLowerCase();
        
        // Text inputs, textareas
        if (tagName === 'input') {
            const type = element.type.toLowerCase();
            return ['text', 'email', 'url', 'search', 'tel'].includes(type);
        }
        
        if (tagName === 'textarea') {
            return true;
        }
        
        // Contenteditable elements
        if (element.contentEditable === 'true') {
            return true;
        }
        
        // Address bar (special case)
        if (this.isAddressBar(element)) {
            return true;
        }
        
        return false;
    }

    isPasswordField(element) {
        if (element.tagName.toLowerCase() === 'input') {
            return element.type.toLowerCase() === 'password';
        }
        return false;
    }

    isAddressBar(element) {
        // Check if element is the address bar
        // This is a simplified check - address bar detection can be complex
        return element === document.activeElement && 
               (window.location.href === 'chrome://newtab/' || 
                element.closest('[role="combobox"]') !== null);
    }

    getWordBeforeCursor(element) {
        try {
            let text = '';
            let cursorPos = 0;
            
            if (element.tagName.toLowerCase() === 'input' || element.tagName.toLowerCase() === 'textarea') {
                text = element.value;
                cursorPos = element.selectionStart;
            } else if (element.contentEditable === 'true') {
                // Handle contenteditable elements
                const selection = window.getSelection();
                if (selection.rangeCount > 0) {
                    const range = selection.getRangeAt(0);
                    text = element.textContent;
                    cursorPos = this.getCaretPosition(element);
                }
            } else if (this.isAddressBar(element)) {
                text = this.lastTypedText;
                cursorPos = text.length;
            }
            
            if (!text || cursorPos === 0) {
                return '';
            }
            
            // Extract word before cursor
            const textBeforeCursor = text.substring(0, cursorPos);
            const words = textBeforeCursor.split(/\s+/);
            return words[words.length - 1] || '';
            
        } catch (error) {
            console.error('Error getting word before cursor:', error);
            return '';
        }
    }

    getCaretPosition(element) {
        // Get caret position in contenteditable element
        let caretPos = 0;
        const sel = window.getSelection();
        
        if (sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            const preCaretRange = range.cloneRange();
            preCaretRange.selectNodeContents(element);
            preCaretRange.setEnd(range.endContainer, range.endOffset);
            caretPos = preCaretRange.toString().length;
        }
        
        return caretPos;
    }

    async checkAndExpandHotkey(word, inputElement, event) {
        if (!word || this.isProcessing) {
            return;
        }
        
        this.isProcessing = true;
        
        try {
            // Check case sensitivity
            const hotkey = this.settings.caseSensitive ? word : word.toLowerCase();
            const hotkeys = await this.storage.getHotkeys();
            
            let expandedText = null;
            if (this.settings.caseSensitive) {
                expandedText = hotkeys[hotkey];
            } else {
                // Case insensitive search
                const lowerHotkeys = Object.keys(hotkeys).reduce((acc, key) => {
                    acc[key.toLowerCase()] = hotkeys[key];
                    return acc;
                }, {});
                expandedText = lowerHotkeys[hotkey];
            }
            
            if (expandedText) {
                // Prevent the trigger key from being added
                event.preventDefault();
                
                // Perform the expansion
                await this.expandText(word, expandedText, inputElement);
                
                // Log metrics
                const context = {
                    hotkey: word,
                    expandedText: expandedText,
                    charsSaved: Math.max(0, expandedText.length - word.length)
                };
                
                if (this.isAddressBar(inputElement)) {
                    await this.storage.logMetric('hotkey_applied_in_address_bar', context);
                } else {
                    await this.storage.logMetric('hotkey_applied_in_text_field', context);
                }
                
                // Show notification if enabled
                if (this.settings.enableNotifications) {
                    this.showNotification(word, expandedText);
                }
                
                // Play sound if enabled
                if (this.settings.enableSounds) {
                    this.playSound();
                }
            }
        } catch (error) {
            console.error('Error checking hotkey:', error);
            await this.storage.logError('checkAndExpandHotkey', error);
        } finally {
            this.isProcessing = false;
        }
    }

    async expandText(hotkey, expandedText, inputElement) {
        try {
            if (inputElement.tagName.toLowerCase() === 'input' || inputElement.tagName.toLowerCase() === 'textarea') {
                // Handle regular input/textarea elements
                const currentValue = inputElement.value;
                const cursorPos = inputElement.selectionStart;
                const hotkeyLength = hotkey.length;
                
                // Replace the hotkey with expanded text
                const newValue = currentValue.substring(0, cursorPos - hotkeyLength) + 
                               expandedText + 
                               currentValue.substring(cursorPos);
                
                inputElement.value = newValue;
                
                // Set cursor position after expanded text
                const newCursorPos = cursorPos - hotkeyLength + expandedText.length;
                inputElement.setSelectionRange(newCursorPos, newCursorPos);
                
                // Trigger input event to notify other scripts
                inputElement.dispatchEvent(new Event('input', { bubbles: true }));
                
            } else if (inputElement.contentEditable === 'true') {
                // Handle contenteditable elements
                const selection = window.getSelection();
                if (selection.rangeCount > 0) {
                    const range = selection.getRangeAt(0);
                    
                    // Create new range to select the hotkey
                    const newRange = document.createRange();
                    newRange.setStart(range.endContainer, range.endOffset - hotkey.length);
                    newRange.setEnd(range.endContainer, range.endOffset);
                    
                    // Replace with expanded text
                    selection.removeAllRanges();
                    selection.addRange(newRange);
                    
                    const textNode = document.createTextNode(expandedText);
                    newRange.deleteContents();
                    newRange.insertNode(textNode);
                    
                    // Move cursor to end
                    newRange.setStartAfter(textNode);
                    newRange.collapse(true);
                    selection.removeAllRanges();
                    selection.addRange(newRange);
                }
            } else if (this.isAddressBar(inputElement)) {
                // Handle address bar (this is complex and may not work in all cases)
                // For now, we'll just try to simulate typing
                this.simulateTyping(inputElement, expandedText, hotkey);
            }
            
        } catch (error) {
            console.error('Error expanding text:', error);
            throw error;
        }
    }

    simulateTyping(element, expandedText, hotkey) {
        // This is a simplified approach for address bar
        // Real implementation would need more sophisticated handling
        try {
            // Clear the hotkey
            for (let i = 0; i < hotkey.length; i++) {
                element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
            }
            
            // Type the expanded text
            for (const char of expandedText) {
                element.dispatchEvent(new KeyboardEvent('keydown', { key: char, bubbles: true }));
                element.dispatchEvent(new KeyboardEvent('keypress', { key: char, bubbles: true }));
            }
        } catch (error) {
            console.error('Error simulating typing:', error);
        }
    }

    showNotification(hotkey, expandedText) {
        try {
            // Create a subtle notification
            const notification = document.createElement('div');
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: #007bff;
                color: white;
                padding: 12px 16px;
                border-radius: 6px;
                font-family: 'Segoe UI', sans-serif;
                font-size: 14px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                z-index: 10000;
                max-width: 300px;
                word-wrap: break-word;
                animation: zapNameSlideIn 0.3s ease-out;
            `;
            
            notification.innerHTML = `
                <strong>${this.escapeHtml(hotkey)}</strong> → ${this.escapeHtml(expandedText.substring(0, 50))}${expandedText.length > 50 ? '...' : ''}
            `;
            
            // Add CSS animation
            if (!document.getElementById('zapname-styles')) {
                const style = document.createElement('style');
                style.id = 'zapname-styles';
                style.textContent = `
                    @keyframes zapNameSlideIn {
                        from { transform: translateX(100%); opacity: 0; }
                        to { transform: translateX(0); opacity: 1; }
                    }
                    @keyframes zapNameSlideOut {
                        from { transform: translateX(0); opacity: 1; }
                        to { transform: translateX(100%); opacity: 0; }
                    }
                `;
                document.head.appendChild(style);
            }
            
            document.body.appendChild(notification);
            
            // Remove after 3 seconds
            setTimeout(() => {
                notification.style.animation = 'zapNameSlideOut 0.3s ease-out';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.parentNode.removeChild(notification);
                    }
                }, 300);
            }, 3000);
            
        } catch (error) {
            console.error('Error showing notification:', error);
        }
    }

    playSound() {
        try {
            // Create a subtle sound feedback
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.1);
            
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
            
        } catch (error) {
            console.error('Error playing sound:', error);
        }
    }

    async handleAddHotkeyFromSelection() {
        try {
            const selectedText = window.getSelection().toString().trim();
            if (selectedText) {
                // Open popup with selected text
                const popupUrl = chrome.runtime.getURL('popup.html') + '?selectedText=' + encodeURIComponent(selectedText) + '&source=selection';
                chrome.runtime.sendMessage({
                    action: 'openPopup',
                    url: popupUrl
                });
            } else {
                // No text selected, just open normal popup
                chrome.runtime.sendMessage({
                    action: 'openPopup'
                });
            }
        } catch (error) {
            console.error('Error handling add hotkey from selection:', error);
        }
    }

    handleOpenExtension() {
        try {
            chrome.runtime.sendMessage({
                action: 'openPopup'
            });
        } catch (error) {
            console.error('Error handling open extension:', error);
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize content script
let zapNameContentScript;
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        zapNameContentScript = new ZapNameContentScript();
    });
} else {
    zapNameContentScript = new ZapNameContentScript();
}
