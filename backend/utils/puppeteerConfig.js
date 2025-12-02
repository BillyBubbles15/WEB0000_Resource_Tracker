const puppeteer = require('puppeteer');
const { install, canDownload, Browser, detectBrowserPlatform } = require('@puppeteer/browsers');
const os = require('os');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Cache directory for downloaded browsers
const cacheDir = path.join(process.cwd(), '.local-chromium');

/**
 * Get the correct Chrome executable path for the current architecture
 * Downloads Chrome automatically if needed for ARM architecture
 */
async function getChromeExecutablePath() {
  const arch = os.arch();
  const platform = os.platform();
  
  // Try to use system Chrome/Chromium first (works better on ARM)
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
      console.log(`[PDF] Using system Chrome at: ${chromePath}`);
      return chromePath;
    }
  }

  // If still not found, try to find Chrome in system PATH
  try {
    const chromeCommands = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable'];
    const pathCommand = platform === 'win32' ? 'where' : 'which';
    
    for (const cmd of chromeCommands) {
      try {
        const foundPath = execSync(`${pathCommand} ${cmd}`, { encoding: 'utf8', stdio: 'pipe' }).trim().split('\n')[0];
        if (foundPath && fs.existsSync(foundPath)) {
          console.log(`[PDF] Found Chrome in PATH: ${foundPath}`);
          return foundPath;
        }
      } catch (e) {
        // Command not found, continue
      }
    }
  } catch (e) {
    // PATH search failed, continue
  }

  // For ARM architecture, download the correct Chrome version
  if (arch === 'arm64' || arch === 'arm') {
    try {
      const browserPlatform = detectBrowserPlatform();
      if (!browserPlatform) {
        throw new Error(`Unsupported platform: ${platform} ${arch}`);
      }

      // Get Chrome version from Puppeteer's package or use latest
      // Puppeteer 24.x uses Chrome 142.x
      const chromeVersion = '142.0.7444.175'; // Compatible with Puppeteer 24.11.1

      // Check if Chrome is already downloaded by looking in cache
      const chromeExecutable = getChromeExecutableFromCache(cacheDir, browserPlatform, chromeVersion);
      
      if (chromeExecutable && fs.existsSync(chromeExecutable)) {
        console.log(`[PDF] Using downloaded Chrome for ARM at: ${chromeExecutable}`);
        return chromeExecutable;
      }

      // Download Chrome for ARM
      console.log(`[PDF] Downloading Chrome for ARM architecture (${arch})...`);
      console.log(`[PDF] This may take a few minutes on first run...`);
      
      const executablePath = await install({
        browser: Browser.CHROMIUM,
        platform: browserPlatform,
        cacheDir: cacheDir,
        buildId: chromeVersion
      });

      // The install function returns the executable path directly
      if (executablePath && fs.existsSync(executablePath)) {
        console.log(`[PDF] Chrome downloaded successfully for ARM at: ${executablePath}`);
        return executablePath;
      }

      // Try to find the executable in the installation directory
      const downloadedPath = getChromeExecutableFromCache(cacheDir, browserPlatform, chromeVersion);
      if (downloadedPath && fs.existsSync(downloadedPath)) {
        console.log(`[PDF] Chrome downloaded successfully for ARM at: ${downloadedPath}`);
        return downloadedPath;
      }

      throw new Error('Chrome executable not found after download');
    } catch (error) {
      console.error(`[PDF] Failed to download Chrome for ARM:`, error.message);
      console.error(`[PDF] Falling back to Puppeteer bundled Chrome...`);
      // Fall through to use Puppeteer's bundled Chrome
    }
  }

  // Fallback: Use Puppeteer's bundled Chrome (may not work on ARM)
  console.log(`[PDF] Using Puppeteer bundled Chrome (${platform}/${arch})`);
  return undefined;
}

/**
 * Get Chrome executable path from cache directory
 */
function getChromeExecutableFromCache(cacheDir, platform, version) {
  // The cache structure is: cacheDir/chromium-{platform}-{version}/
  const installDir = path.join(cacheDir, `chromium-${platform}-${version}`);
  
  if (!fs.existsSync(installDir)) {
    return null;
  }

  // Check common Chrome executable locations
  const possiblePaths = [];
  
  if (platform === 'linux') {
    // For ARM Linux, it might be chrome-linux-arm64 or chrome-linux64
    possiblePaths.push(
      path.join(installDir, 'chrome-linux-arm64', 'chrome'),
      path.join(installDir, 'chrome-linux64', 'chrome'),
      path.join(installDir, 'chrome', 'chrome')
    );
  } else if (platform === 'darwin') {
    possiblePaths.push(
      path.join(installDir, 'chrome-mac-arm64', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
      path.join(installDir, 'chrome-mac-x64', 'Chromium.app', 'Contents', 'MacOS', 'Chromium')
    );
  } else if (platform === 'win32' || platform === 'win64') {
    possiblePaths.push(
      path.join(installDir, 'chrome-win64', 'chrome.exe'),
      path.join(installDir, 'chrome', 'chrome.exe')
    );
  }

  // Find first existing path
  for (const execPath of possiblePaths) {
    if (fs.existsSync(execPath)) {
      return execPath;
    }
  }

  // If no standard path found, search recursively
  try {
    const files = fs.readdirSync(installDir, { recursive: true });
    for (const file of files) {
      const fullPath = path.join(installDir, file);
      if (file === 'chrome' || file === 'chrome.exe' || file === 'Chromium') {
        const stat = fs.statSync(fullPath);
        if (stat.isFile() && (process.platform === 'win32' ? file.endsWith('.exe') : true)) {
          return fullPath;
        }
      }
    }
  } catch (e) {
    // Search failed
  }

  return null;
}

/**
 * Get Puppeteer launch options that work on both ARM and x86 architectures
 * This function tries to use system Chrome/Chromium first, then downloads
 * the correct Chrome version for ARM if needed
 */
async function getPuppeteerLaunchOptions() {
  const arch = os.arch();
  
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

  // Get Chrome executable path (downloads for ARM if needed)
  const chromePath = await getChromeExecutablePath();
  if (chromePath) {
    options.executablePath = chromePath;
  }

  // If on ARM and using downloaded/bundled Chrome, add ARM-specific optimizations
  if ((arch === 'arm64' || arch === 'arm') && !options.executablePath) {
    args.push('--single-process'); // Helps on ARM systems with limited resources
  }

  return options;
}

/**
 * Launch Puppeteer browser with cross-platform configuration
 * Automatically downloads Chrome for ARM architecture if needed
 * @returns {Promise<Object>} Puppeteer browser instance
 */
async function launchBrowser() {
  let launchOptions;
  try {
    launchOptions = await getPuppeteerLaunchOptions();
  } catch (error) {
    console.error('[PDF] Failed to get launch options:', error.message);
    throw error;
  }

  try {
    return await puppeteer.launch(launchOptions);
  } catch (error) {
    console.error('[PDF] Failed to launch browser:', error.message);
    
    // Provide helpful error message
    if (error.message.includes('Failed to launch') || error.message.includes('Code: 2')) {
      const arch = os.arch();
      const platform = os.platform();
      console.error(`[PDF] Architecture: ${arch}, Platform: ${platform}`);
      console.error('[PDF] Troubleshooting:');
      
      if (arch === 'arm64' || arch === 'arm') {
        console.error('  For ARM architecture:');
        console.error('  1. The system attempted to download Chrome automatically');
        console.error('  2. If download failed, ensure you have internet connectivity');
        console.error('  3. Or install system Chrome/Chromium manually:');
        if (platform === 'linux') {
          console.error('     - Ubuntu/Debian: sudo apt-get install chromium-browser');
          console.error('     - CentOS/RHEL: sudo yum install chromium');
          console.error('     - Alpine: apk add chromium');
        }
        console.error('  4. Or set CHROME_PATH environment variable to Chrome executable');
        console.error('  5. Or set CHROMIUM_PATH environment variable to Chromium executable');
      } else {
        console.error('  1. Install system Chrome/Chromium:');
        if (platform === 'linux') {
          console.error('     - Ubuntu/Debian: sudo apt-get install chromium-browser');
          console.error('     - CentOS/RHEL: sudo yum install chromium');
          console.error('     - Alpine: apk add chromium');
        }
        console.error('  2. Or set CHROME_PATH environment variable to Chrome executable');
        console.error('  3. Or set CHROMIUM_PATH environment variable to Chromium executable');
      }
    }
    
    throw error;
  }
}

module.exports = {
  getPuppeteerLaunchOptions,
  launchBrowser
};

