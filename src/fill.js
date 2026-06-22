import { classifyField } from './fields.js'
import { generateProfile, makeRng } from './data.js'

/** Map a classified category to a value from a generated profile. */
export function valueForCategory(category, profile) {
  return profile[category] ?? profile.text
}

const FILLABLE_TYPES = new Set(['', 'text', 'email', 'tel', 'url', 'number', 'date', 'password', 'search'])

function isFillable(el) {
  const tag = (el.tagName || '').toLowerCase()
  if (tag === 'textarea') return true
  if (tag !== 'input') return false
  const type = (el.getAttribute('type') || 'text').toLowerCase()
  return FILLABLE_TYPES.has(type)
}

function labelFor(el, doc) {
  if (el.id) {
    const lbl = doc.querySelector(`label[for="${el.id}"]`)
    if (lbl) return lbl.textContent || ''
  }
  return ''
}

/**
 * Fill every fillable field in a document with one coherent fake profile.
 * Pure w.r.t. data (deterministic with a seed) — works in the page and in jsdom.
 * @returns {{ filled: number, profile: object }}
 */
export function fillDocument(doc, opts = {}) {
  const { locale = 'fr', rng = makeRng(Math.floor((opts.seed ?? 1))) } = opts
  const profile = generateProfile(locale, rng)
  let filled = 0

  doc.querySelectorAll('input, textarea').forEach((el) => {
    if (!isFillable(el)) return
    const category = classifyField({
      type: el.getAttribute('type') || '',
      name: el.getAttribute('name') || '',
      id: el.id || '',
      placeholder: el.getAttribute('placeholder') || '',
      autocomplete: el.getAttribute('autocomplete') || '',
      label: labelFor(el, doc),
    })
    el.value = valueForCategory(category, profile)
    // Notify frameworks (React/Vue) listening for input/change.
    el.dispatchEvent?.(new (doc.defaultView?.Event || Event)('input', { bubbles: true }))
    el.dispatchEvent?.(new (doc.defaultView?.Event || Event)('change', { bubbles: true }))
    filled++
  })

  return { filled, profile }
}
