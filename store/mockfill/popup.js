import {
  FREE_LOCALES, PREMIUM_LOCALES, PREMIUM_FEATURES, DEFAULT_SETTINGS,
  effectiveLocale, canUseLocale,
} from './src/gating.js'

const LOCALE_LABELS = {
  fr: '🇫🇷 France', us: '🇺🇸 United States',
  de: '🇩🇪 Germany', es: '🇪🇸 Spain', it: '🇮🇹 Italy', uk: '🇬🇧 United Kingdom',
}

const hasChrome = typeof chrome !== 'undefined' && chrome.scripting && chrome.tabs
const settings = { ...DEFAULT_SETTINGS } // premium=false in MVP; flips to true would unlock locales

const $ = (id) => document.getElementById(id)

function renderLocaleSelect() {
  const sel = $('locale')
  sel.innerHTML = ''
  for (const loc of [...FREE_LOCALES, ...PREMIUM_LOCALES]) {
    const opt = document.createElement('option')
    opt.value = loc
    const locked = !canUseLocale(loc, settings)
    opt.textContent = LOCALE_LABELS[loc] + (locked ? ' 🔒 Pro' : '')
    opt.disabled = locked
    sel.appendChild(opt)
  }
  sel.value = effectiveLocale('fr', settings)
}

function renderPremium() {
  const ul = $('premium-list')
  ul.innerHTML = ''
  for (const f of PREMIUM_FEATURES) {
    const li = document.createElement('li')
    li.innerHTML = `<svg class="lock" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>${f.label}</span>`
    ul.appendChild(li)
  }
}

async function doFill() {
  const status = $('status')
  const locale = effectiveLocale($('locale').value, settings)
  if (!hasChrome) {
    status.textContent = '(popup preview — the extension fills the active page)'
    return
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    await chrome.storage.local.set({ locale, seed: Math.floor(Math.random() * 65535) })
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['inject.js'] })
    // inject.js writes the count asynchronously; read it back.
    await new Promise((r) => setTimeout(r, 120))
    const { lastFilled } = await chrome.storage.local.get('lastFilled')
    status.textContent = lastFilled > 0 ? `✓ ${lastFilled} field(s) filled` :
      lastFilled === 0 ? 'No fields detected on this page' : 'Could not fill this page'
  } catch (e) {
    status.textContent = 'Could not fill this page'
  }
}

$('fill').addEventListener('click', doFill)
$('upsell').addEventListener('click', () => {
  $('status').textContent = 'Premium coming soon — thanks for your interest!'
})

renderLocaleSelect()
renderPremium()
