const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Set viewport to mobile size
  await page.setViewportSize({ width: 375, height: 667 });
  
  // Navigate to the mobile embed example
  await page.goto('http://localhost:5173/src/embed/examples/embed-mobile.html');
  
  // Wait for the embedded editors to load
  await page.waitForTimeout(3000);
  
  // Take screenshots of each example
  console.log('Taking screenshots of embedded editors...');
  
  // Example 1
  const example1 = await page.locator('#mobile-editor1 iframe').first();
  if (await example1.count() > 0) {
    const frame1 = page.frameLocator('#mobile-editor1 iframe').first();
    
    // Check if Run button is visible
    const runButton1 = frame1.locator('button:has-text("Run")');
    const isRunVisible1 = await runButton1.isVisible().catch(() => false);
    console.log('Example 1 - Run button visible:', isRunVisible1);
    
    // Get bounding box of the iframe
    const box1 = await example1.boundingBox();
    console.log('Example 1 iframe dimensions:', box1);
    
    // Check footer visibility
    const footer1 = frame1.locator('footer');
    const isFooterVisible1 = await footer1.isVisible().catch(() => false);
    console.log('Example 1 - Footer visible:', isFooterVisible1);
    
    if (isFooterVisible1) {
      const footerBox1 = await footer1.boundingBox().catch(() => null);
      console.log('Example 1 - Footer position:', footerBox1);
    }
  }
  
  // Example 2
  const example2 = await page.locator('#mobile-editor2 iframe').first();
  if (await example2.count() > 0) {
    const frame2 = page.frameLocator('#mobile-editor2 iframe').first();
    
    const runButton2 = frame2.locator('button:has-text("Run")');
    const isRunVisible2 = await runButton2.isVisible().catch(() => false);
    console.log('Example 2 - Run button visible:', isRunVisible2);
    
    const footer2 = frame2.locator('footer');
    const isFooterVisible2 = await footer2.isVisible().catch(() => false);
    console.log('Example 2 - Footer visible:', isFooterVisible2);
  }
  
  // Example 3
  const example3 = await page.locator('#mobile-editor3 iframe').first();
  if (await example3.count() > 0) {
    const frame3 = page.frameLocator('#mobile-editor3 iframe').first();
    
    const runButton3 = frame3.locator('button:has-text("Run")');
    const isRunVisible3 = await runButton3.isVisible().catch(() => false);
    console.log('Example 3 - Run button visible:', isRunVisible3);
    
    const footer3 = frame3.locator('footer');
    const isFooterVisible3 = await footer3.isVisible().catch(() => false);
    console.log('Example 3 - Footer visible:', isFooterVisible3);
  }
  
  // Take full page screenshot
  await page.screenshot({ path: 'embed-mobile-test.png', fullPage: true });
  console.log('Screenshot saved as embed-mobile-test.png');
  
  // Try to scroll within the first iframe to see if footer becomes visible
  if (await example1.count() > 0) {
    const frame1 = page.frameLocator('#mobile-editor1 iframe').first();
    await frame1.locator('.col').evaluate(el => el.scrollTop = el.scrollHeight);
    await page.waitForTimeout(1000);
    
    const runButtonAfterScroll = frame1.locator('button:has-text("Run")');
    const isVisibleAfterScroll = await runButtonAfterScroll.isVisible().catch(() => false);
    console.log('Example 1 - Run button visible after scroll:', isVisibleAfterScroll);
  }
  
  // Keep browser open for manual inspection
  console.log('Browser will stay open for inspection. Press Ctrl+C to close.');
  
  // Wait indefinitely (for manual inspection)
  await page.waitForTimeout(300000);
  
  await browser.close();
})();