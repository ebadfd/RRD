interface ExtensionConfig {
  dayThreshold: number;
  rdapBaseUrl: string;
  domainPath: string;
}

type StatusType = "success" | "error";

const DEFAULT_CONFIG: ExtensionConfig = {
  dayThreshold: 29,
  rdapBaseUrl: "https://rdap.org/",
  domainPath: "domain",
};

let currentConfig: ExtensionConfig = { ...DEFAULT_CONFIG };

document.addEventListener("DOMContentLoaded", async () => {
  console.log("RRD configuration page loaded");
  await loadCurrentConfig();
  setupEventListeners();
  updatePreview();
});

async function loadCurrentConfig(): Promise<void> {
  try {
    const result = await chrome.storage.sync.get("extension_config");
    if (result.extension_config) {
      currentConfig = { ...DEFAULT_CONFIG, ...result.extension_config };
    }

    const configMap: Record<keyof ExtensionConfig, string | number> = {
      dayThreshold: currentConfig.dayThreshold,
      rdapBaseUrl: currentConfig.rdapBaseUrl,
      domainPath: currentConfig.domainPath,
    };

    for (const [id, value] of Object.entries(configMap)) {
      const inputEl = document.getElementById(id) as HTMLInputElement | null;
      if (inputEl) {
        inputEl.value = String(value);
      }
    }
  } catch (error) {
    console.error("Error loading configuration:", error);
    showStatus(
      `Failed to load configuration: ${(error as Error).message}`,
      "error",
    );
  }
}

function setupEventListeners(): void {
  const form = document.getElementById("configForm") as HTMLFormElement | null;
  const resetBtn = document.getElementById(
    "resetBtn",
  ) as HTMLButtonElement | null;
  const testBtn = document.getElementById(
    "testBtn",
  ) as HTMLButtonElement | null;

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    await saveConfiguration();
  });

  resetBtn?.addEventListener("click", async () => {
    if (confirm("Are you sure you want to reset all settings to defaults?")) {
      await resetToDefaults();
    }
  });

  testBtn?.addEventListener("click", async () => {
    await testConfiguration();
  });

  form?.querySelectorAll<HTMLInputElement>("input").forEach((input) => {
    input.addEventListener("input", updatePreview);
  });
}

async function saveConfiguration(): Promise<void> {
  const saveBtn = document.getElementById(
    "saveBtn",
  ) as HTMLButtonElement | null;
  if (!saveBtn) return;

  try {
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    const configForm = document.getElementById(
      "configForm",
    ) as HTMLFormElement | null;
    if (!configForm) return;

    const formData = new FormData(configForm);
    const newConfig: ExtensionConfig = {
      dayThreshold: parseInt(formData.get("dayThreshold") as string, 10),
      rdapBaseUrl: (formData.get("rdapBaseUrl") as string).trim(),
      domainPath: (formData.get("domainPath") as string).trim(),
    };

    if (!validateConfig(newConfig)) return;

    await chrome.storage.sync.set({ extension_config: newConfig });
    currentConfig = newConfig;
    updatePreview();
    showStatus("Configuration saved successfully!", "success");
  } catch (error) {
    console.error("Error saving configuration:", error);
    showStatus(
      "Error saving configuration: " + (error as Error).message,
      "error",
    );
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Configuration";
  }
}

async function resetToDefaults(): Promise<void> {
  try {
    await chrome.storage.sync.set({ extension_config: DEFAULT_CONFIG });
    currentConfig = { ...DEFAULT_CONFIG };

    (document.getElementById(
      "dayThreshold",
    ) as HTMLInputElement | null)!.value = String(DEFAULT_CONFIG.dayThreshold);
    (document.getElementById("rdapBaseUrl") as HTMLInputElement | null)!.value =
      DEFAULT_CONFIG.rdapBaseUrl;
    (document.getElementById("domainPath") as HTMLInputElement | null)!.value =
      DEFAULT_CONFIG.domainPath;

    updatePreview();
    showStatus("Configuration reset to defaults", "success");
  } catch (error) {
    console.error("Error resetting configuration:", error);
    showStatus(
      "Error resetting configuration: " + (error as Error).message,
      "error",
    );
  }
}

async function testConfiguration(): Promise<void> {
  const testBtn = document.getElementById(
    "testBtn",
  ) as HTMLButtonElement | null;
  if (!testBtn) return;

  try {
    testBtn.disabled = true;
    testBtn.textContent = "Testing...";

    const configForm = document.getElementById(
      "configForm",
    ) as HTMLFormElement | null;
    if (!configForm) return;

    const formData = new FormData(configForm);
    const testConfig: ExtensionConfig = {
      dayThreshold: parseInt(formData.get("dayThreshold") as string, 10),
      rdapBaseUrl: (formData.get("rdapBaseUrl") as string).trim(),
      domainPath: (formData.get("domainPath") as string).trim(),
    };

    if (!validateConfig(testConfig)) return;

    const testDomain = "google.com";
    const testUrl = `${testConfig.rdapBaseUrl}${testConfig.domainPath}/${testDomain}`;
    showStatus("Testing RDAP endpoint...", "success");

    const response = await fetch(testUrl, {
      method: "GET",
      headers: { accept: "application/json, application/rdap+json" },
    });

    if (response.ok) {
      const data = await response.json();
      if ("ldhName" in data) {
        showStatus(
          `Test successful! Retrieved data for ${data.ldhName}`,
          "success",
        );
      } else {
        showStatus(
          "Test completed, but response format may be unexpected",
          "error",
        );
      }
    } else {
      showStatus(
        `Test failed: ${response.status} ${response.statusText}`,
        "error",
      );
    }
  } catch (error) {
    console.error("Test error:", error);
    showStatus("Test failed: " + (error as Error).message, "error");
  } finally {
    testBtn.disabled = false;
    testBtn.textContent = "Test Configuration";
  }
}

function validateConfig(config: ExtensionConfig): boolean {
  if (
    !config.dayThreshold ||
    config.dayThreshold < 1 ||
    config.dayThreshold > 365
  ) {
    showStatus("Day threshold must be between 1 and 365", "error");
    return false;
  }

  try {
    new URL(config.rdapBaseUrl);
  } catch {
    showStatus("RDAP Base URL must be a valid URL", "error");
    return false;
  }

  if (!config.rdapBaseUrl.endsWith("/")) {
    showStatus("RDAP Base URL should end with /", "error");
    return false;
  }

  if (!config.domainPath.trim()) {
    showStatus("Domain path cannot be empty", "error");
    return false;
  }

  if (config.domainPath.startsWith("/")) {
    showStatus("Domain path should not start with /", "error");
    return false;
  }

  return true;
}

function updatePreview(): void {
  const configForm = document.getElementById(
    "configForm",
  ) as HTMLFormElement | null;
  if (!configForm) return;

  const formData = new FormData(configForm);
  const dayThreshold = formData.get("dayThreshold") || "-";
  const rdapBaseUrl = formData.get("rdapBaseUrl") || "-";
  const domainPath = formData.get("domainPath") || "-";

  const previewDays = document.getElementById("previewDays");
  const previewUrl = document.getElementById("previewUrl");

  if (previewDays) previewDays.textContent = `${dayThreshold} days`;
  if (previewUrl)
    previewUrl.textContent = `${rdapBaseUrl}${domainPath}/[domain]`;
}

function showStatus(message: string, type: StatusType): void {
  const statusEl = document.getElementById("statusMessage");
  if (statusEl) {
    statusEl.textContent = message;
    statusEl.className = `alert alert-${type}`;
  }
}
