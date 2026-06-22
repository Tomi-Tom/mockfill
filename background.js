// Minimal background service worker (MV3).
// Lets users fill the active tab's form via a keyboard shortcut, WITHOUT
// opening the popup. It reuses the EXACT same on-demand injection (inject.js)
// the popup runs, which in turn imports the single tested fill module
// (src/fill.js) — no duplicated data generators or fill logic.

export const FILL_COMMAND = 'fill-active-form'

/**
 * Run the shared fill injection in a given tab.
 * Pure-ish wrapper kept small and testable: it only orchestrates the two
 * chrome.* calls and returns the resulting "filled" count from storage.
 * @param {object} chromeApi - the chrome namespace (injectable for tests)
 * @param {number} tabId
 * @returns {Promise<number>} fields filled (-1 on failure)
 */
export async function fillTab(chromeApi, tabId) {
  if (tabId == null) return -1
  await chromeApi.storage.local.set({ seed: Math.floor(Math.random() * 65535) })
  await chromeApi.scripting.executeScript({ target: { tabId }, files: ['inject.js'] })
  const { lastFilled } = await chromeApi.storage.local.get('lastFilled')
  return typeof lastFilled === 'number' ? lastFilled : -1
}

/**
 * Resolve the active tab in the current window and fill it.
 * @param {object} chromeApi - the chrome namespace (injectable for tests)
 * @returns {Promise<number>} fields filled (-1 on failure / no tab)
 */
export async function fillActiveTab(chromeApi) {
  const [tab] = await chromeApi.tabs.query({ active: true, currentWindow: true })
  if (!tab) return -1
  return fillTab(chromeApi, tab.id)
}

// Wire the keyboard command when running inside the extension. Guarded so the
// module can be imported by unit tests in plain Node (no chrome global).
if (typeof chrome !== 'undefined' && chrome.commands && chrome.commands.onCommand) {
  chrome.commands.onCommand.addListener((command) => {
    if (command !== FILL_COMMAND) return
    fillActiveTab(chrome).catch(() => {})
  })
}
