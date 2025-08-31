// Storage management for ZapName extension
class ZapNameStorage {
  constructor() {
    this.storageKey = 'zapname_hotkeys';
    this.metricsKey = 'zapname_metrics';
  }

  // Get all hotkeys from storage
  async getHotkeys() {
    try {
      const result = await chrome.storage.local.get(this.storageKey);
      return result[this.storageKey] || {};
    } catch (error) {
      console.error('Error getting hotkeys:', error);
      this.logError('getHotkeys', error);
      return {};
    }
  }

  // Save a new hotkey
  async saveHotkey(hotkey, expandedText) {
    try {
      const hotkeys = await this.getHotkeys();
      hotkeys[hotkey] = expandedText;
      
      await chrome.storage.local.set({
        [this.storageKey]: hotkeys
      });
      
      // Log metrics
      await this.logMetric('hotkey_added');
      
      return true;
    } catch (error) {
      console.error('Error saving hotkey:', error);
      this.logError('saveHotkey', error);
      return false;
    }
  }

  // Delete a hotkey
  async deleteHotkey(hotkey) {
    try {
      const hotkeys = await this.getHotkeys();
      delete hotkeys[hotkey];
      
      await chrome.storage.local.set({
        [this.storageKey]: hotkeys
      });
      
      return true;
    } catch (error) {
      console.error('Error deleting hotkey:', error);
      this.logError('deleteHotkey', error);
      return false;
    }
  }

  // Check if a hotkey exists
  async hotkeyExists(hotkey) {
    try {
      const hotkeys = await this.getHotkeys();
      return hotkeys.hasOwnProperty(hotkey);
    } catch (error) {
      console.error('Error checking hotkey existence:', error);
      this.logError('hotkeyExists', error);
      return false;
    }
  }

  // Get expanded text for a hotkey
  async getExpandedText(hotkey) {
    try {
      const hotkeys = await this.getHotkeys();
      return hotkeys[hotkey] || null;
    } catch (error) {
      console.error('Error getting expanded text:', error);
      this.logError('getExpandedText', error);
      return null;
    }
  }

  // Log metrics
  async logMetric(action, context = {}) {
    try {
      const result = await chrome.storage.local.get(this.metricsKey);
      const metrics = result[this.metricsKey] || {};
      
      const timestamp = new Date().toISOString();
      const metricKey = `${action}_${Date.now()}`;
      
      metrics[metricKey] = {
        action,
        timestamp,
        context
      };

      await chrome.storage.local.set({
        [this.metricsKey]: metrics
      });
    } catch (error) {
      console.error('Error logging metric:', error);
    }
  }

  // Log errors
  async logError(operation, error) {
    try {
      const errorLog = {
        operation,
        error: error.message || error.toString(),
        timestamp: new Date().toISOString(),
        stack: error.stack
      };

      // Store in local storage for debugging
      const result = await chrome.storage.local.get('zapname_errors');
      const errors = result.zapname_errors || [];
      errors.push(errorLog);
      
      // Keep only last 100 errors
      if (errors.length > 100) {
        errors.splice(0, errors.length - 100);
      }

      await chrome.storage.local.set({
        zapname_errors: errors
      });
    } catch (logError) {
      console.error('Error logging error:', logError);
    }
  }

  // Get metrics for debugging/analytics
  async getMetrics() {
    try {
      const result = await chrome.storage.local.get(this.metricsKey);
      return result[this.metricsKey] || {};
    } catch (error) {
      console.error('Error getting metrics:', error);
      return {};
    }
  }

  // Clear all data (for testing or reset)
  async clearAllData() {
    try {
      await chrome.storage.local.clear();
      return true;
    } catch (error) {
      console.error('Error clearing data:', error);
      this.logError('clearAllData', error);
      return false;
    }
  }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ZapNameStorage;
} else {
  window.ZapNameStorage = ZapNameStorage;
}
