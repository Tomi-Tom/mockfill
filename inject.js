// Injected on demand by the popup (chrome.scripting). Runs in the page's
// isolated world, dynamically imports the SAME tested module as the unit tests,
// so there is a single source of truth for the fill logic.
(async () => {
  try {
    const mod = await import(chrome.runtime.getURL('src/fill.js'))
    const { locale = 'fr', seed } = await chrome.storage.local.get(['locale', 'seed'])
    const res = mod.fillDocument(document, { locale, seed: typeof seed === 'number' ? seed : 1 })
    await chrome.storage.local.set({ lastFilled: res.filled })
  } catch (e) {
    await chrome.storage.local.set({ lastFilled: -1, lastError: String(e) })
  }
})()
