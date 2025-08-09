// Popup script for new-whois extension

document.addEventListener('DOMContentLoaded', function() {
    console.log('new-whois popup loaded');
    
    // Get extension info from manifest
    const manifest = chrome.runtime.getManifest();
    
    // Update version number if available
    if (manifest.version) {
        const versionItems = document.querySelectorAll('.info-item');
        versionItems.forEach(item => {
            const label = item.querySelector('.label');
            if (label && label.textContent === 'Version:') {
                const value = item.querySelector('.value');
                if (value) {
                    value.textContent = manifest.version;
                }
            }
        });
    }
    
    // Handle button clicks
    const settingsBtn = document.getElementById('toggleBtn');
    const aboutBtn = document.getElementById('aboutBtn');
    
    if (settingsBtn) {
        settingsBtn.addEventListener('click', function() {
            console.log('Settings clicked - ready for future features');
            // Future settings functionality can be added here
            settingsBtn.textContent = 'Coming Soon...';
            setTimeout(() => {
                settingsBtn.textContent = 'Settings';
            }, 1500);
        });
    }
    
    if (aboutBtn) {
        aboutBtn.addEventListener('click', function() {
            // Open extension homepage or info
            chrome.tabs.create({
                url: 'https://extension.js.org'
            });
        });
    }
    
    // Display current tab info (if needed for future features)
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if (tabs[0]) {
            console.log('Current tab:', tabs[0].url);
            // Future tab-specific functionality can be added here
        }
    });
}); 
