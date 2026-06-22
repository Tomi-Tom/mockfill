import { describe, it, expect } from 'vitest'
import { JSDOM } from 'jsdom'
import { classifyField } from './fields.js'
import { generateProfile, makeRng } from './data.js'
import { fillDocument, valueForCategory } from './fill.js'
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
