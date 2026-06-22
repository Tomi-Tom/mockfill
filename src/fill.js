import { classifyField } from './fields.js'
import { generateProfile, makeRng } from './data.js'

/** Map a classified category to a value from a generated profile. */
export function valueForCategory(category, profile) {
  return profile[category] ?? profile.text
}

const FILLABLE_TYPES = new Set(['', 'text', 'email', 'tel', 'url', 'number', 'date', 'password', 'search'])

// Options whose label is just a prompt, not a real choice.
const PLACEHOLDER_OPTION = /^(\s*|-+|\.{2,}|select\b.*|choose\b.*|choisir.*|please select.*|pick one.*|n\/?a)$/i

/**
 * Pick a plausible option value for a <select>.
 * You can't type into a <select>, so we choose one of its real options,
 * skipping the usual "Choose…" placeholder when other options exist.
 * @param {{ value: string, text?: string, disabled?: boolean }[]} options
 * @returns {string|null} the chosen value, or null if nothing is selectable
 */
export function chooseSelectOption(options, rng = makeRng(1)) {
  const usable = options.filter((o) => !o.disabled && o.value !== '')
  const real = usable.filter((o) => !PLACEHOLDER_OPTION.test((o.text || '').trim()))
  const pool = real.length ? real : usable
  if (pool.length === 0) return null
  return pool[Math.floor(rng() * pool.length)].value
}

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

  // <select>: choose a real option instead of leaving the default placeholder.
  doc.querySelectorAll('select').forEach((el) => {
    if (el.disabled) return
    const options = [...(el.options || [])].map((o) => ({
      value: o.value,
      text: o.textContent || '',
      disabled: o.disabled,
    }))
    const choice = chooseSelectOption(options, rng)
    if (choice == null) return
    el.value = choice
    el.dispatchEvent?.(new (doc.defaultView?.Event || Event)('input', { bubbles: true }))
    el.dispatchEvent?.(new (doc.defaultView?.Event || Event)('change', { bubbles: true }))
    filled++
  })

  return { filled, profile }
}
