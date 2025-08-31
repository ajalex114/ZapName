// Options page functionality for ZapName extension
class OptionsManager {
    constructor() {
        this.storage = new ZapNameStorage();
        this.currentEditingHotkey = null;
        this.settings = {
            enableSounds: false,
            enableNotifications: true,
            caseSensitive: false,
            triggerKeys: 'both'
        };
        this.init();
    }

    async init() {
        await this.setupTabs();
        await this.setupEventListeners();
        await this.loadSettings();
        await this.loadHotkeys();
        await this.loadStats();
    }

    setupTabs() {
        const tabButtons = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');

        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tabId = button.getAttribute('data-tab');
                
                // Remove active class from all tabs and content
                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabContents.forEach(content => content.classList.remove('active'));
                
                // Add active class to clicked tab and corresponding content
                button.classList.add('active');
                document.getElementById(`${tabId}-tab`).classList.add('active');
                
                // Load tab-specific data
                if (tabId === 'stats') {
                    this.loadStats();
                }
            });
        });
    }

    async setupEventListeners() {
        // Search functionality
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.filterHotkeys(e.target.value);
        });

        document.getElementById('clearSearch').addEventListener('click', () => {
            document.getElementById('searchInput').value = '';
            this.filterHotkeys('');
        });

        // Add hotkey button
        document.getElementById('addHotkeyBtn').addEventListener('click', () => {
            this.openModal();
        });

        // Modal events
        document.getElementById('modalSave').addEventListener('click', () => {
            this.saveHotkeyFromModal();
        });

        document.getElementById('modalCancel').addEventListener('click', () => {
            this.closeModal();
        });

        // Close modal on background click
        document.getElementById('hotkeyModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('hotkeyModal')) {
                this.closeModal();
            }
        });

        // Settings events
        document.getElementById('saveSettings').addEventListener('click', () => {
            this.saveSettings();
        });

        document.getElementById('resetSettings').addEventListener('click', () => {
            this.resetSettings();
        });

        // Export/Import events
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportHotkeys();
        });

        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('importFile').click();
        });

        document.getElementById('importFile').addEventListener('change', (e) => {
            this.importHotkeys(e.target.files[0]);
        });

        document.getElementById('clearAllBtn').addEventListener('click', () => {
            this.clearAllHotkeys();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    async loadHotkeys() {
        try {
            const hotkeys = await this.storage.getHotkeys();
            const hotkeyEntries = Object.entries(hotkeys);
            
            this.updateStats(hotkeyEntries.length);
            this.renderHotkeys(hotkeyEntries);
        } catch (error) {
            console.error('Error loading hotkeys:', error);
            this.showStatus('Error loading hotkeys', 'error');
        }
    }

    renderHotkeys(hotkeyEntries) {
        const hotkeysList = document.getElementById('hotkeysList');
        
        if (hotkeyEntries.length === 0) {
            hotkeysList.innerHTML = '<div class="no-hotkeys">No hotkeys found</div>';
            return;
        }

        hotkeysList.innerHTML = hotkeyEntries.map(([hotkey, expandedText]) => {
            const truncatedText = expandedText.length > 100 
                ? expandedText.substring(0, 100) + '...' 
                : expandedText;
            
            return `
                <div class="hotkey-row" data-hotkey="${this.escapeHtml(hotkey)}">
                    <div class="hotkey-content">
                        <div class="hotkey-name">${this.escapeHtml(hotkey)}</div>
                        <div class="hotkey-expanded">${this.escapeHtml(truncatedText)}</div>
                    </div>
                    <div class="hotkey-actions">
                        <button class="action-btn-small" onclick="optionsManager.editHotkey('${this.escapeHtml(hotkey)}')">Edit</button>
                        <button class="action-btn-small danger" onclick="optionsManager.deleteHotkey('${this.escapeHtml(hotkey)}')">Delete</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    filterHotkeys(searchTerm) {
        const rows = document.querySelectorAll('.hotkey-row');
        const lowerSearchTerm = searchTerm.toLowerCase();
        
        rows.forEach(row => {
            const hotkey = row.querySelector('.hotkey-name').textContent.toLowerCase();
            const expanded = row.querySelector('.hotkey-expanded').textContent.toLowerCase();
            
            if (hotkey.includes(lowerSearchTerm) || expanded.includes(lowerSearchTerm)) {
                row.style.display = 'flex';
            } else {
                row.style.display = 'none';
            }
        });
    }

    updateStats(totalHotkeys) {
        document.getElementById('totalHotkeys').textContent = totalHotkeys;
        // For now, set recently used to 0 - can be enhanced with usage tracking
        document.getElementById('recentlyUsed').textContent = '0';
    }

    openModal(hotkey = '', expandedText = '') {
        this.currentEditingHotkey = hotkey;
        document.getElementById('modalTitle').textContent = hotkey ? 'Edit Hotkey' : 'Add New Hotkey';
        document.getElementById('modalHotkey').value = hotkey;
        document.getElementById('modalExpanded').value = expandedText;
        document.getElementById('hotkeyModal').style.display = 'block';
        
        // Focus on the appropriate field
        if (hotkey) {
            document.getElementById('modalExpanded').focus();
        } else {
            document.getElementById('modalHotkey').focus();
        }
    }

    closeModal() {
        document.getElementById('hotkeyModal').style.display = 'none';
        this.currentEditingHotkey = null;
    }

    async saveHotkeyFromModal() {
        const hotkeyInput = document.getElementById('modalHotkey');
        const expandedInput = document.getElementById('modalExpanded');
        
        const hotkey = hotkeyInput.value.trim();
        const expandedText = expandedInput.value.trim();
        
        if (!hotkey || !expandedText) {
            alert('Please fill in both fields');
            return;
        }

        try {
            // If editing and hotkey changed, delete old one
            if (this.currentEditingHotkey && this.currentEditingHotkey !== hotkey) {
                await this.storage.deleteHotkey(this.currentEditingHotkey);
            }
            
            const success = await this.storage.saveHotkey(hotkey, expandedText);
            
            if (success) {
                this.closeModal();
                await this.loadHotkeys();
                
                const action = this.currentEditingHotkey ? 'updated' : 'added';
                this.showStatus(`Hotkey ${action} successfully!`, 'success');
                
                // Log metric
                await this.storage.logMetric('hotkey_added_from_page');
            } else {
                alert('Failed to save hotkey');
            }
        } catch (error) {
            console.error('Error saving hotkey:', error);
            alert('An error occurred while saving');
        }
    }

    async editHotkey(hotkey) {
        try {
            const expandedText = await this.storage.getExpandedText(hotkey);
            if (expandedText !== null) {
                this.openModal(hotkey, expandedText);
            }
        } catch (error) {
            console.error('Error loading hotkey for editing:', error);
            alert('Error loading hotkey');
        }
    }

    async deleteHotkey(hotkey) {
        const confirmed = confirm(`Are you sure you want to delete "${hotkey}"?`);
        if (!confirmed) return;

        try {
            const success = await this.storage.deleteHotkey(hotkey);
            if (success) {
                await this.loadHotkeys();
                this.showStatus('Hotkey deleted successfully!', 'success');
            } else {
                alert('Failed to delete hotkey');
            }
        } catch (error) {
            console.error('Error deleting hotkey:', error);
            alert('Error deleting hotkey');
        }
    }

    async loadSettings() {
        try {
            const result = await chrome.storage.local.get('zapname_settings');
            const settings = result.zapname_settings || this.settings;
            
            document.getElementById('enableSounds').checked = settings.enableSounds;
            document.getElementById('enableNotifications').checked = settings.enableNotifications;
            document.getElementById('caseSensitive').checked = settings.caseSensitive;
            document.getElementById('triggerKeys').value = settings.triggerKeys;
            
            this.settings = settings;
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    async saveSettings() {
        try {
            this.settings = {
                enableSounds: document.getElementById('enableSounds').checked,
                enableNotifications: document.getElementById('enableNotifications').checked,
                caseSensitive: document.getElementById('caseSensitive').checked,
                triggerKeys: document.getElementById('triggerKeys').value
            };
            
            await chrome.storage.local.set({
                zapname_settings: this.settings
            });
            
            this.showStatus('Settings saved successfully!', 'success');
        } catch (error) {
            console.error('Error saving settings:', error);
            this.showStatus('Error saving settings', 'error');
        }
    }

    async resetSettings() {
        const confirmed = confirm('Are you sure you want to reset all settings to defaults?');
        if (!confirmed) return;

        try {
            this.settings = {
                enableSounds: false,
                enableNotifications: true,
                caseSensitive: false,
                triggerKeys: 'both'
            };
            
            await chrome.storage.local.set({
                zapname_settings: this.settings
            });
            
            await this.loadSettings();
            this.showStatus('Settings reset to defaults!', 'success');
        } catch (error) {
            console.error('Error resetting settings:', error);
            this.showStatus('Error resetting settings', 'error');
        }
    }

    async exportHotkeys() {
        try {
            const hotkeys = await this.storage.getHotkeys();
            const exportData = {
                version: '1.0',
                timestamp: new Date().toISOString(),
                hotkeys: hotkeys,
                settings: this.settings
            };
            
            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `zapname-hotkeys-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            
            URL.revokeObjectURL(url);
            this.showStatus('Hotkeys exported successfully!', 'success');
        } catch (error) {
            console.error('Error exporting hotkeys:', error);
            this.showStatus('Error exporting hotkeys', 'error');
        }
    }

    async importHotkeys(file) {
        if (!file) return;

        try {
            const text = await file.text();
            const data = JSON.parse(text);
            
            if (!data.hotkeys) {
                throw new Error('Invalid file format');
            }
            
            const confirmed = confirm(`This will import ${Object.keys(data.hotkeys).length} hotkeys. Existing hotkeys with the same names will be overwritten. Continue?`);
            if (!confirmed) return;
            
            // Import hotkeys
            for (const [hotkey, expandedText] of Object.entries(data.hotkeys)) {
                await this.storage.saveHotkey(hotkey, expandedText);
            }
            
            // Import settings if available
            if (data.settings) {
                await chrome.storage.local.set({
                    zapname_settings: data.settings
                });
                await this.loadSettings();
            }
            
            await this.loadHotkeys();
            this.showStatus('Hotkeys imported successfully!', 'success');
            
        } catch (error) {
            console.error('Error importing hotkeys:', error);
            this.showStatus('Error importing hotkeys. Please check the file format.', 'error');
        }
        
        // Clear the file input
        document.getElementById('importFile').value = '';
    }

    async clearAllHotkeys() {
        const confirmed = confirm('Are you sure you want to delete ALL hotkeys? This action cannot be undone.');
        if (!confirmed) return;

        const doubleConfirmed = confirm('This will permanently delete all your hotkeys. Are you absolutely sure?');
        if (!doubleConfirmed) return;

        try {
            await this.storage.clearAllData();
            await this.loadHotkeys();
            this.showStatus('All hotkeys cleared!', 'success');
        } catch (error) {
            console.error('Error clearing hotkeys:', error);
            this.showStatus('Error clearing hotkeys', 'error');
        }
    }

    async loadStats() {
        try {
            const metrics = await this.storage.getMetrics();
            const hotkeys = await this.storage.getHotkeys();
            
            // Calculate statistics
            let totalExpansions = 0;
            let charsSaved = 0;
            const usageCount = {};
            
            Object.values(metrics).forEach(metric => {
                if (metric.action === 'hotkey_applied_in_text_field' || 
                    metric.action === 'hotkey_applied_in_address_bar') {
                    totalExpansions++;
                    
                    if (metric.context && metric.context.hotkey && metric.context.charsSaved) {
                        charsSaved += metric.context.charsSaved;
                        usageCount[metric.context.hotkey] = (usageCount[metric.context.hotkey] || 0) + 1;
                    }
                }
            });
            
            // Find most used hotkey
            let mostUsed = 'None';
            let maxUsage = 0;
            Object.entries(usageCount).forEach(([hotkey, count]) => {
                if (count > maxUsage) {
                    maxUsage = count;
                    mostUsed = hotkey;
                }
            });
            
            // Update UI
            document.getElementById('totalExpansions').textContent = totalExpansions;
            document.getElementById('charsSaved').textContent = charsSaved;
            document.getElementById('mostUsed').textContent = mostUsed;
            
            // Load recent activity
            this.loadRecentActivity(metrics);
            
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    loadRecentActivity(metrics) {
        const recentActivity = document.getElementById('recentActivity');
        
        // Get recent metrics (last 10)
        const recentMetrics = Object.values(metrics)
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .slice(0, 10);
        
        if (recentMetrics.length === 0) {
            recentActivity.innerHTML = '<p>No recent activity</p>';
            return;
        }
        
        recentActivity.innerHTML = recentMetrics.map(metric => {
            const time = new Date(metric.timestamp).toLocaleString();
            const actionText = this.getActionDisplayText(metric.action);
            
            return `
                <div class="activity-item">
                    <span class="activity-text">${actionText}</span>
                    <span class="activity-time">${time}</span>
                </div>
            `;
        }).join('');
    }

    getActionDisplayText(action) {
        const actionMap = {
            'extension_activated': 'Extension opened',
            'hotkey_added': 'Hotkey added',
            'hotkey_added_from_page': 'Hotkey added from options page',
            'hotkey_added_from_popup': 'Hotkey added from popup',
            'hotkey_added_from_selection': 'Hotkey added from text selection',
            'hotkey_applied_in_text_field': 'Hotkey expanded in text field',
            'hotkey_applied_in_address_bar': 'Hotkey expanded in address bar'
        };
        
        return actionMap[action] || action;
    }

    showStatus(message, type) {
        // Show status in the export/import tab
        const statusDiv = document.getElementById('importStatus');
        if (statusDiv) {
            statusDiv.textContent = message;
            statusDiv.className = `status-message ${type}`;
            statusDiv.style.display = 'block';
            
            setTimeout(() => {
                statusDiv.style.display = 'none';
            }, 3000);
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize options manager when DOM is loaded
let optionsManager;
document.addEventListener('DOMContentLoaded', () => {
    optionsManager = new OptionsManager();
});
