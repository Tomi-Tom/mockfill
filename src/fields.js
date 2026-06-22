// Pure field classification — no DOM. Given a field's signals, guess its kind.

export const CATEGORIES = [
  'email', 'firstName', 'lastName', 'fullName', 'phone',
  'address', 'city', 'zip', 'company', 'url', 'number', 'date', 'password', 'text',
]

// Ordered: first match wins (most specific first).
const RULES = [
  ['email', /e-?mail|courriel/i],
  ['firstName', /first.?name|prenom|prénom|given.?name|fname/i],
  ['lastName', /last.?name|surname|nom.?de.?famille|lname/i],
  ['fullName', /full.?name|your.?name|\bname\b|nom\b/i],
  ['phone', /phone|tel|mobile|portable|telephone|téléphone/i],
  ['zip', /zip|postal|cp\b|code.?postal/i],
  ['city', /city|ville|town/i],
  ['address', /address|adresse|street|rue|addr/i],
  ['company', /company|société|societe|organi[sz]ation|entreprise|business/i],
  ['url', /url|website|site.?web|homepage/i],
  ['date', /date|birth|naissance|dob/i],
]

/**
 * Classify a field from its signals.
 * @param {{ type?: string, name?: string, id?: string, placeholder?: string, label?: string, autocomplete?: string }} f
 * @returns {typeof CATEGORIES[number]}
 */
export function classifyField(f = {}) {
  const type = (f.type || '').toLowerCase()

  // Strong signals from the input type / autocomplete attributes.
  if (type === 'email') return 'email'
  if (type === 'tel') return 'phone'
  if (type === 'url') return 'url'
  if (type === 'date') return 'date'
  if (type === 'password') return 'password'
  if (type === 'number') return 'number'

  const ac = (f.autocomplete || '').toLowerCase()
  if (ac.includes('email')) return 'email'
  if (ac === 'given-name') return 'firstName'
  if (ac === 'family-name') return 'lastName'
  if (ac === 'name') return 'fullName'
  if (ac === 'tel') return 'phone'
  if (ac.includes('postal-code')) return 'zip'

  // Heuristic on name/id/placeholder/label text.
  const hay = [f.name, f.id, f.placeholder, f.label].filter(Boolean).join(' ')
  for (const [cat, re] of RULES) {
    if (re.test(hay)) return cat
  }
  return 'text'
}
