export interface ExtensionConfig {
  dayThreshold: number;
  rdapBaseUrl: string;
  domainPath: string;
}

export const DEFAULT_CONFIG: ExtensionConfig = {
  dayThreshold: 29,
  rdapBaseUrl: "https://rdap.org/",
  domainPath: "domain",
};

class ConfigService {
  private readonly STORAGE_KEY = "extension_config";

  async getConfig(): Promise<ExtensionConfig> {
    try {
      const result = await chrome.storage.sync.get(this.STORAGE_KEY);
      const savedConfig = result[this.STORAGE_KEY];

      if (savedConfig) {
        // Merge saved config with defaults to ensure all properties exist
        return {
          ...DEFAULT_CONFIG,
          ...savedConfig,
        };
      }

      return DEFAULT_CONFIG;
    } catch (error) {
      console.error("Error loading config:", error);
      return DEFAULT_CONFIG;
    }
  }

  async saveConfig(config: Partial<ExtensionConfig>): Promise<boolean> {
    try {
      const currentConfig = await this.getConfig();
      const updatedConfig = {
        ...currentConfig,
        ...config,
      };

      await chrome.storage.sync.set({
        [this.STORAGE_KEY]: updatedConfig,
      });

      console.log("Config saved successfully:", updatedConfig);
      return true;
    } catch (error) {
      console.error("Error saving config:", error);
      return false;
    }
  }

  async resetConfig(): Promise<boolean> {
    try {
      await chrome.storage.sync.set({
        [this.STORAGE_KEY]: DEFAULT_CONFIG,
      });

      console.log("Config reset to defaults");
      return true;
    } catch (error) {
      console.error("Error resetting config:", error);
      return false;
    }
  }
}

export const configService = new ConfigService();
export { ConfigService };
