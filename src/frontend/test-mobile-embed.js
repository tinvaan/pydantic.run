import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 375, height: 667 }
  });
  const page = await context.newPage();

  try {
    console.log('Navigating to the embed mobile page...');
    await page.goto('http://localhost:5173/src/embed/examples/embed-mobile.html');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    console.log('Page loaded. Checking for iframes...');
    
    // Find all iframes on the page
    const iframes = await page.locator('iframe').all();
    console.log(`Found ${iframes.length} iframes on the page`);
    
    // Check each iframe for Run button visibility
    for (let i = 0; i < iframes.length; i++) {
      console.log(`\nChecking iframe ${i + 1}:`);
      
      try {
        const frame = await iframes[i].contentFrame();
        if (frame) {
          // Wait for the frame to load
          await frame.waitForLoadState('networkidle', { timeout: 5000 });
          
          // Look for Run button in various possible selectors
          const runButtonSelectors = [
            'button[data-testid="run-button"]',
            'button:has-text("Run")',
            '.run-button',
            '[class*="run"]',
            'button[aria-label*="run" i]',
            'button[title*="run" i]'
          ];
          
          let runButtonFound = false;
          let runButtonVisible = false;
          let runButtonSelector = '';
          
          for (const selector of runButtonSelectors) {
            const button = frame.locator(selector).first();
            if (await button.count() > 0) {
              runButtonFound = true;
              runButtonSelector = selector;
              runButtonVisible = await button.isVisible();
              break;
            }
          }
          
          console.log(`  - Run button found: ${runButtonFound}`);
          if (runButtonFound) {
            console.log(`  - Run button selector: ${runButtonSelector}`);
            console.log(`  - Run button visible: ${runButtonVisible}`);
          }
          
          // Check for footer elements
          const footerSelectors = [
            'footer',
            '.footer',
            '[class*="footer"]',
            '.embed-footer',
            '.actions',
            '.controls'
          ];
          
          let footerFound = false;
          let footerVisible = false;
          let footerSelector = '';
          
          for (const selector of footerSelectors) {
            const footer = frame.locator(selector).first();
            if (await footer.count() > 0) {
              footerFound = true;
              footerSelector = selector;
              footerVisible = await footer.isVisible();
              break;
            }
          }
          
          console.log(`  - Footer found: ${footerFound}`);
          if (footerFound) {
            console.log(`  - Footer selector: ${footerSelector}`);
            console.log(`  - Footer visible: ${footerVisible}`);
          }
          
          // Get iframe src for identification
          const iframeSrc = await iframes[i].getAttribute('src');
          console.log(`  - Iframe src: ${iframeSrc}`);
          
        } else {
          console.log(`  - Could not access frame content (iframe ${i + 1})`);
        }
      } catch (error) {
        console.log(`  - Error checking iframe ${i + 1}: ${error.message}`);
      }
    }
    
    // Take a screenshot
    console.log('\nTaking screenshot...');
    await page.screenshot({ 
      path: '/home/harish/Workspaces/misc/pydantic.run/src/frontend/mobile-embed-screenshot.png',
      fullPage: true
    });
    console.log('Screenshot saved as mobile-embed-screenshot.png');
    
    // Get page title and URL for verification
    const title = await page.title();
    const url = page.url();
    console.log(`\nPage details:`);
    console.log(`  - Title: ${title}`);
    console.log(`  - URL: ${url}`);
    console.log(`  - Viewport: 375x667 (mobile)`);
    
  } catch (error) {
    console.error('Error during test:', error);
  } finally {
    await browser.close();
  }
})();