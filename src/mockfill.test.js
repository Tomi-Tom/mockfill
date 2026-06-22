import { describe, it, expect } from 'vitest'
import { JSDOM } from 'jsdom'
import { classifyField } from './fields.js'
import { generateProfile, makeRng } from './data.js'
import { fillDocument, valueForCategory, chooseSelectOption } from './fill.js'
import {
  availableLocales, canUseLocale, effectiveLocale, FREE_LOCALES, PREMIUM_LOCALES,
} from './gating.js'

describe('classifyField', () => {
  it('uses the input type as a strong signal', () => {
    expect(classifyField({ type: 'email' })).toBe('email')
    expect(classifyField({ type: 'tel' })).toBe('phone')
  })
  it('reads name / placeholder heuristics', () => {
    expect(classifyField({ name: 'user_first_name' })).toBe('firstName')
    expect(classifyField({ placeholder: 'Votre prénom' })).toBe('firstName')
    expect(classifyField({ name: 'company_name' })).toBe('company')
    expect(classifyField({ id: 'zipcode' })).toBe('zip')
  })
  it('uses autocomplete attributes', () => {
    expect(classifyField({ autocomplete: 'family-name' })).toBe('lastName')
  })
  it('falls back to text', () => {
    expect(classifyField({ name: 'mystery_blob' })).toBe('text')
  })
})

describe('generateProfile', () => {
  it('is deterministic for a given seed', () => {
    expect(generateProfile('fr', makeRng(42))).toEqual(generateProfile('fr', makeRng(42)))
  })
  it('produces a coherent, well-formed profile', () => {
    const p = generateProfile('us', makeRng(7))
    expect(p.fullName).toBe(`${p.firstName} ${p.lastName}`)
    expect(p.email).toMatch(/@/)
    expect(p.phone).toMatch(/\d/)
  })
  it('localises phone format', () => {
    expect(generateProfile('fr', makeRng(3)).phone).toMatch(/^0[67] /)
    expect(generateProfile('us', makeRng(3)).phone).toMatch(/^\(\d{3}\)/)
  })
})

describe('fillDocument', () => {
  const formHtml = `
    <form>
      <label for="e">Email</label><input id="e" type="email" name="email" />
      <input name="first_name" placeholder="Prénom" />
      <input name="phone" type="tel" />
      <textarea name="message"></textarea>
      <input type="submit" value="Go" />
    </form>`

  it('fills every fillable field with a coherent profile and skips submit', () => {
    const doc = new JSDOM(formHtml).window.document
    const { filled, profile } = fillDocument(doc, { locale: 'fr', seed: 5 })
    expect(filled).toBe(4)
    expect(doc.querySelector('#e').value).toBe(profile.email)
    expect(doc.querySelector('[name="first_name"]').value).toBe(profile.firstName)
    expect(doc.querySelector('[name="phone"]').value).toBe(profile.phone)
    expect(doc.querySelector('[type="submit"]').value).toBe('Go') // untouched
  })

  it('dispatches input events so frameworks notice', () => {
    const doc = new JSDOM('<input id="x" name="email" />').window.document
    let fired = 0
    doc.querySelector('#x').addEventListener('input', () => fired++)
    fillDocument(doc, { seed: 1 })
    expect(fired).toBe(1)
  })

  it('selects a real <select> option (not the placeholder) and counts it', () => {
    const html = `<form>
      <select id="country">
        <option value="">Choose a country…</option>
        <option value="fr">France</option>
        <option value="us">United States</option>
      </select>
    </form>`
    const doc = new JSDOM(html).window.document
    const { filled } = fillDocument(doc, { seed: 3 })
    expect(filled).toBe(1)
    const val = doc.querySelector('#country').value
    expect(['fr', 'us']).toContain(val)
    expect(val).not.toBe('')
  })

  it('leaves a select with only a placeholder untouched', () => {
    const doc = new JSDOM('<select id="s"><option value="">Select…</option></select>').window.document
    const { filled } = fillDocument(doc, { seed: 1 })
    expect(filled).toBe(0)
    expect(doc.querySelector('#s').value).toBe('')
  })
})

describe('chooseSelectOption', () => {
  it('skips the placeholder when real options exist', () => {
    const v = chooseSelectOption(
      [{ value: '', text: 'Choose…' }, { value: 'm', text: 'Male' }, { value: 'f', text: 'Female' }],
      makeRng(2),
    )
    expect(['m', 'f']).toContain(v)
  })
  it('ignores disabled options', () => {
    const v = chooseSelectOption(
      [{ value: 'x', text: 'X', disabled: true }, { value: 'y', text: 'Y' }],
      makeRng(1),
    )
    expect(v).toBe('y')
  })
  it('returns null when nothing is selectable', () => {
    expect(chooseSelectOption([{ value: '', text: 'Pick one' }], makeRng(1))).toBeNull()
    expect(chooseSelectOption([], makeRng(1))).toBeNull()
  })
  it('is deterministic for a given seed', () => {
    const opts = [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }, { value: 'c', text: 'C' }]
    expect(chooseSelectOption(opts, makeRng(9))).toBe(chooseSelectOption(opts, makeRng(9)))
  })
})

describe('valueForCategory', () => {
  it('falls back to text for unknown categories', () => {
    const p = generateProfile('fr', makeRng(1))
    expect(valueForCategory('definitely-unknown', p)).toBe(p.text)
  })
})

describe('gating (freemium)', () => {
  it('free users get FR + US only', () => {
    expect(availableLocales({ premium: false })).toEqual(FREE_LOCALES)
  })
  it('premium unlocks extra locales', () => {
    const all = availableLocales({ premium: true })
    PREMIUM_LOCALES.forEach((l) => expect(all).toContain(l))
  })
  it('canUseLocale gates premium locales', () => {
    expect(canUseLocale('de', { premium: false })).toBe(false)
    expect(canUseLocale('de', { premium: true })).toBe(true)
    expect(canUseLocale('fr', { premium: false })).toBe(true)
  })
  it('effectiveLocale never blocks a free user from filling', () => {
    expect(effectiveLocale('de', { premium: false })).toBe('fr')
    expect(effectiveLocale('us', { premium: false })).toBe('us')
  })
})
