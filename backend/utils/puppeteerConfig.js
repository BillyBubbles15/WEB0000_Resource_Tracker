const puppeteer = require('puppeteer');
const os = require('os');
const fs = require('fs');
const { execSync } = require('child_process');

/**
 * Get Puppeteer launch options that work on both ARM and x86 architectures
 * This function tries to use system Chrome/Chromium first, then falls back to
 * Puppeteer's bundled Chrome with architecture-specific optimizations
 */
function getPuppeteerLaunchOptions() {
  const arch = os.arch();
  const platform = os.platform();
  
  // Base args that work on all platforms
  const args = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-accelerated-2d-canvas',
    '--no-first-run',
    '--no-zygote',
    '--disable-gpu',
    '--disable-software-rasterizer'
  ];

  const options = {
    headless: 'new',
    args: args
  };

  // Try to use system Chrome/Chromium if available (works better on ARM)
  const possibleChromePaths = [
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/snap/bin/chromium', // Snap package
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', // macOS
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', // Windows
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe' // Windows 32-bit
  ];

  // Find first available Chrome executable
  for (const chromePath of possibleChromePaths) {
    if (chromePath && fs.existsSync(chromePath)) {
      options.executablePath = chromePath;
      console.log(`[PDF] Using system Chrome at: ${chromePath}`);
      break;
    }
  }

  // If still not found, try to find Chrome in system PATH
  if (!options.executablePath) {
    try {
      const chromeCommands = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable'];
      for (const cmd of chromeCommands) {
        try {
          const foundPath = execSync(`which ${cmd}`, { encoding: 'utf8', stdio: 'pipe' }).trim();
          if (foundPath && fs.existsSync(foundPath)) {
            options.executablePath = foundPath;
            console.log(`[PDF] Found Chrome in PATH: ${foundPath}`);
            break;
          }
        } catch (e) {
          // Command not found, continue
        }
      }
    } catch (e) {
      // PATH search failed, continue with bundled Chrome
    }
  }

  // If no system Chrome found and on ARM, add ARM-specific optimizations
  if (!options.executablePath && (arch === 'arm64' || arch === 'arm')) {
    args.push('--single-process'); // Helps on ARM systems with limited resources
    console.log(`[PDF] Using Puppeteer bundled Chrome with ARM-specific configuration (${arch})`);
  } else if (!options.executablePath) {
    console.log(`[PDF] Using Puppeteer bundled Chrome (${platform}/${arch})`);
  }

  return options;
}

/**
 * Launch Puppeteer browser with cross-platform configuration
 * @returns {Promise<Object>} Puppeteer browser instance
 */
async function launchBrowser() {
  const launchOptions = getPuppeteerLaunchOptions();
  try {
    return await puppeteer.launch(launchOptions);
  } catch (error) {
    console.error('[PDF] Failed to launch browser:', error.message);
    
    // Provide helpful error message
    if (error.message.includes('Failed to launch') || error.message.includes('Code: 2')) {
      const arch = os.arch();
      console.error(`[PDF] Architecture: ${arch}`);
      console.error('[PDF] Troubleshooting:');
      console.error('  1. Install system Chrome/Chromium:');
      if (os.platform() === 'linux') {
        console.error('     - Ubuntu/Debian: sudo apt-get install chromium-browser');
        console.error('     - CentOS/RHEL: sudo yum install chromium');
        console.error('     - Alpine: apk add chromium');
      }
      console.error('  2. Or set CHROME_PATH environment variable to Chrome executable');
      console.error('  3. Or set CHROMIUM_PATH environment variable to Chromium executable');
    }
    
    throw error;
  }
}

module.exports = {
  getPuppeteerLaunchOptions,
  launchBrowser
};

