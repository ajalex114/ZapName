// Background script for ZapName extension
class ZapNameBackground {
    constructor() {
        this.storage = new ZapNameStorage();
        this.init();
    }

    init() {
        this.setupCommandListeners();
        this.setupMessageListeners();
        this.setupInstallListener();
        this.setupStorageListener();
    }

    setupCommandListeners() {
        // Handle keyboard shortcuts defined in manifest
        chrome.commands.onCommand.addListener(async (command) => {
            try {
                switch (command) {
                    case 'open-extension':
                        await this.handleOpenExtension();
                        break;
                    case 'add-hotkey-from-selection':
                        await this.handleAddHotkeyFromSelection();
                        break;
                    default:
                        console.log('Unknown command:', command);
                }
            } catch (error) {
                console.error('Error handling command:', error);
                await this.storage.logError('handleCommand', error);
            }
        });
    }

    setupMessageListeners() {
        // Listen for messages from content scripts and popup
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleMessage(request, sender, sendResponse);
            return true; // Will respond asynchronously
        });
    }

    setupInstallListener() {
        // Handle extension installation/update
        chrome.runtime.onInstalled.addListener(async (details) => {
            try {
                if (details.reason === 'install') {
                    await this.handleFirstInstall();
                } else if (details.reason === 'update') {
                    await this.handleUpdate(details.previousVersion);
                }
            } catch (error) {
                console.error('Error handling install:', error);
                await this.storage.logError('handleInstall', error);
            }
        });
    }

    setupStorageListener() {
        // Listen for storage changes to sync settings across tabs
        chrome.storage.onChanged.addListener(async (changes, areaName) => {
            if (areaName === 'local' && changes.zapname_settings) {
                // Notify all content scripts about settings change
                await this.notifySettingsChange(changes.zapname_settings.newValue);
            }
        });
    }

    async handleMessage(request, sender, sendResponse) {
        try {
            switch (request.action) {
                case 'openPopup':
                    await this.openPopup(request.url);
                    sendResponse({ success: true });
                    break;
                
                case 'getHotkeys':
                    const hotkeys = await this.storage.getHotkeys();
                    sendResponse({ success: true, hotkeys });
                    break;
                
                case 'saveHotkey':
                    const saved = await this.storage.saveHotkey(request.hotkey, request.expandedText);
                    sendResponse({ success: saved });
                    break;
                
                case 'deleteHotkey':
                    const deleted = await this.storage.deleteHotkey(request.hotkey);
                    sendResponse({ success: deleted });
                    break;
                
                case 'getSettings':
                    const settings = await this.getSettings();
                    sendResponse({ success: true, settings });
                    break;
                
                case 'logMetric':
                    await this.storage.logMetric(request.metric, request.context);
                    sendResponse({ success: true });
                    break;
                
                default:
                    console.log('Unknown message action:', request.action);
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        } catch (error) {
            console.error('Error handling message:', error);
            await this.storage.logError('handleMessage', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleOpenExtension() {
        try {
            // Log metric
            await this.storage.logMetric('extension_activated', { source: 'keyboard_shortcut' });
            
            // Open extension popup
            await this.openPopup();
        } catch (error) {
            console.error('Error opening extension:', error);
            throw error;
        }
    }

    async handleAddHotkeyFromSelection() {
        try {
            // Get the active tab
            const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (!activeTab) {
                console.error('No active tab found');
                return;
            }
            
            // Send message to content script to handle selection
            await chrome.tabs.sendMessage(activeTab.id, {
                action: 'addHotkeyFromSelection'
            });
            
            // Log metric
            await this.storage.logMetric('hotkey_add_shortcut_used');
            
        } catch (error) {
            console.error('Error handling add hotkey from selection:', error);
            
            // If content script is not available, just open popup
            try {
                await this.openPopup();
            } catch (popupError) {
                console.error('Error opening popup as fallback:', popupError);
            }
        }
    }

    async openPopup(customUrl = null) {
        try {
            let popupUrl = customUrl || chrome.runtime.getURL('popup.html');
            
            // In Manifest V3, we can't directly open the popup programmatically
            // Instead, we'll try to open it as a new window or tab
            const popupWidth = 450;
            const popupHeight = 600;
            
            // Calculate center position
            const left = Math.round((screen.width / 2) - (popupWidth / 2));
            const top = Math.round((screen.height / 2) - (popupHeight / 2));
            
            // Create a popup window
            await chrome.windows.create({
                url: popupUrl,
                type: 'popup',
                width: popupWidth,
                height: popupHeight,
                left: left,
                top: top,
                focused: true
            });
            
        } catch (error) {
            console.error('Error opening popup:', error);
            
            // Fallback: open as new tab
            try {
                await chrome.tabs.create({
                    url: customUrl || chrome.runtime.getURL('popup.html'),
                    active: true
                });
            } catch (tabError) {
                console.error('Error opening tab as fallback:', tabError);
                throw error;
            }
        }
    }

    async getSettings() {
        try {
            const result = await chrome.storage.local.get('zapname_settings');
            return result.zapname_settings || {
                enableSounds: false,
                enableNotifications: true,
                caseSensitive: false,
                triggerKeys: 'both'
            };
        } catch (error) {
            console.error('Error getting settings:', error);
            throw error;
        }
    }

    async notifySettingsChange(newSettings) {
        try {
            // Get all tabs
            const tabs = await chrome.tabs.query({});
            
            // Send settings update to all content scripts
            for (const tab of tabs) {
                try {
                    await chrome.tabs.sendMessage(tab.id, {
                        action: 'settingsChanged',
                        settings: newSettings
                    });
                } catch (error) {
                    // Ignore errors for tabs that don't have content script
                    console.log(`Could not send settings to tab ${tab.id}:`, error.message);
                }
            }
        } catch (error) {
            console.error('Error notifying settings change:', error);
        }
    }

    async handleFirstInstall() {
        try {
            console.log('ZapName extension installed for the first time');
            
            // Set default settings
            const defaultSettings = {
                enableSounds: false,
                enableNotifications: true,
                caseSensitive: false,
                triggerKeys: 'both'
            };
            
            await chrome.storage.local.set({
                zapname_settings: defaultSettings
            });
            
            // Log installation metric
            await this.storage.logMetric('extension_installed', {
                version: chrome.runtime.getManifest().version,
                installTime: new Date().toISOString()
            });
            
            // Optionally open welcome page
            await chrome.tabs.create({
                url: chrome.runtime.getURL('options.html'),
                active: true
            });
            
        } catch (error) {
            console.error('Error handling first install:', error);
            await this.storage.logError('handleFirstInstall', error);
        }
    }

    async handleUpdate(previousVersion) {
        try {
            console.log(`ZapName extension updated from ${previousVersion} to ${chrome.runtime.getManifest().version}`);
            
            // Log update metric
            await this.storage.logMetric('extension_updated', {
                previousVersion,
                newVersion: chrome.runtime.getManifest().version,
                updateTime: new Date().toISOString()
            });
            
            // Handle any migration logic here if needed
            await this.performMigration(previousVersion);
            
        } catch (error) {
            console.error('Error handling update:', error);
            await this.storage.logError('handleUpdate', error);
        }
    }

    async performMigration(fromVersion) {
        try {
            // Add migration logic here for future versions
            // Example:
            // if (this.isVersionLessThan(fromVersion, '2.0.0')) {
            //     await this.migrateToV2();
            // }
            
            console.log(`No migration needed from version ${fromVersion}`);
            
        } catch (error) {
            console.error('Error performing migration:', error);
            await this.storage.logError('performMigration', error);
        }
    }

    isVersionLessThan(version1, version2) {
        // Simple version comparison
        const v1Parts = version1.split('.').map(Number);
        const v2Parts = version2.split('.').map(Number);
        
        for (let i = 0; i < Math.max(v1Parts.length, v2Parts.length); i++) {
            const v1Part = v1Parts[i] || 0;
            const v2Part = v2Parts[i] || 0;
            
            if (v1Part < v2Part) return true;
            if (v1Part > v2Part) return false;
        }
        
        return false;
    }

    // Context menu support (optional enhancement)
    setupContextMenus() {
        try {
            // Remove existing context menus
            chrome.contextMenus.removeAll();
            
            // Add context menu for text selection
            chrome.contextMenus.create({
                id: 'add-hotkey-from-selection',
                title: 'Add as ZapName hotkey',
                contexts: ['selection'],
                documentUrlPatterns: ['http://*/*', 'https://*/*']
            });
            
            // Handle context menu clicks
            chrome.contextMenus.onClicked.addListener(async (info, tab) => {
                if (info.menuItemId === 'add-hotkey-from-selection') {
                    try {
                        const selectedText = info.selectionText;
                        if (selectedText) {
                            const popupUrl = chrome.runtime.getURL('popup.html') + 
                                           '?selectedText=' + encodeURIComponent(selectedText) + 
                                           '&source=context_menu';
                            await this.openPopup(popupUrl);
                        }
                    } catch (error) {
                        console.error('Error handling context menu click:', error);
                    }
                }
            });
            
        } catch (error) {
            console.error('Error setting up context menus:', error);
        }
    }

    // Cleanup on extension unload
    cleanup() {
        try {
            // Log extension shutdown
            this.storage.logMetric('extension_shutdown', {
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            console.error('Error during cleanup:', error);
        }
    }
}

// Initialize background script
const zapNameBackground = new ZapNameBackground();

// Optional: Set up context menus (uncomment if desired)
// zapNameBackground.setupContextMenus();

// Handle extension shutdown
chrome.runtime.onSuspend.addListener(() => {
    zapNameBackground.cleanup();
});
