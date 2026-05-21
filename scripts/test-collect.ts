import puppeteer from 'puppeteer'
import { resolve } from 'path'
import { execSync } from 'child_process'

const EXTENSION_PATH = resolve(import.meta.dirname, '../dist/extension')
const VIDEO_URL = 'https://www.bilibili.com/video/BV1hrRCB1Ea6/'

async function main() {
  console.log('=== 端到端测试（含 Dashboard onboarding） ===\n')

  execSync('npm run build', { cwd: resolve(import.meta.dirname, '..'), stdio: 'pipe' })
  console.log('构建完成')

  const browser = await puppeteer.launch({
    headless: false,
    args: [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
      '--no-sandbox',
      '--autoplay-policy=no-user-gesture-required',
    ],
  })

  await new Promise(r => setTimeout(r, 3000))

  let extId = ''
  for (const t of await browser.targets()) {
    const match = t.url().match(/chrome-extension:\/\/([a-z]{32})/)
    if (match) { extId = match[1]; break }
  }
  console.log('扩展 ID:', extId)

  // Step 1: Open B站 and play video
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 800 })
  await page.goto(VIDEO_URL, { waitUntil: 'networkidle2', timeout: 30000 })
  await page.waitForSelector('video', { timeout: 15000 })
  await page.keyboard.press('Space')
  await new Promise(r => setTimeout(r, 3000))
  console.log('Step 1: 打开B站视频')

  // Step 2: Wait for data
  console.log('Step 2: 等待40秒...')
  await new Promise(r => setTimeout(r, 40000))

  // Step 3: Open Dashboard and complete onboarding
  console.log('Step 3: 打开 Dashboard')
  const dashPage = await browser.newPage()
  await dashPage.setViewport({ width: 480, height: 800 })
  await dashPage.goto(`chrome-extension://${extId}/dashboard/index.html`, { timeout: 5000 })
  await new Promise(r => setTimeout(r, 2000))

  // Click "跳过" button to skip onboarding
  const skipBtn = await dashPage.$('button')
  if (skipBtn) {
    // Get all buttons and find the skip/next one
    const buttons = await dashPage.$$('button')
    for (const btn of buttons) {
      const text = await btn.evaluate(el => el.textContent)
      console.log('按钮:', text)
      if (text?.includes('跳过')) {
        await btn.click()
        console.log('点击了"跳过"按钮')
        break
      }
    }
  }
  await new Promise(r => setTimeout(r, 3000))

  // Step 4: Check Dashboard content after onboarding
  console.log('\n--- Dashboard 内容 ---')
  const dashContent = await dashPage.evaluate(() => {
    const root = document.getElementById('root')
    return root?.innerText || '(空)'
  })
  console.log(dashContent.substring(0, 500))

  // Check if real data is shown
  const hasRealData = dashContent.includes('分钟') || dashContent.includes('小时') || dashContent.includes('知识')
  console.log('\nDashboard 显示真实数据:', hasRealData ? '✅ 是' : '❌ 否')

  // Step 5: Also verify Popup
  console.log('\n--- Popup 内容 ---')
  const popupPage = await browser.newPage()
  await popupPage.goto(`chrome-extension://${extId}/popup/popup.html`, { timeout: 5000 })
  await new Promise(r => setTimeout(r, 2000))
  const popupText = await popupPage.evaluate(() => document.getElementById('content')?.innerText || '')
  console.log(popupText.substring(0, 300))
  await popupPage.close()

  await browser.close()
  console.log('\n=== 测试完成 ===')
}

main().catch(err => {
  console.error('失败:', err)
  process.exit(1)
})