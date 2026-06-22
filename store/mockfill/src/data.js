// Local datasets + seedable generators. Pure — no network, no DOM.
// The whole "realistic data" promise lives here, bundled, offline.

export const LOCALES = {
  fr: {
    firstNames: ['Camille', 'Lucas', 'Léa', 'Hugo', 'Manon', 'Nathan', 'Chloé', 'Louis', 'Emma', 'Gabriel'],
    lastNames: ['Martin', 'Bernard', 'Dubois', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Lefebvre', 'Garnier', 'Faure'],
    cities: ['Paris', 'Lyon', 'Marseille', 'Toulouse', 'Bordeaux', 'Lille', 'Nantes', 'Nice'],
    streets: ['rue de la République', 'avenue des Champs', 'rue Victor Hugo', 'impasse des Lilas'],
    companies: ['Atelier Dubois', 'Groupe Lumen', 'Société Vela', 'Maison Petit'],
    phone: () => 'fr',
  },
  us: {
    firstNames: ['James', 'Olivia', 'Liam', 'Emma', 'Noah', 'Ava', 'William', 'Sophia', 'Mason', 'Mia'],
    lastNames: ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Wilson', 'Moore'],
    cities: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Seattle', 'Austin', 'Denver'],
    streets: ['Main St', 'Oak Ave', 'Maple Dr', 'Cedar Ln', 'Park Blvd'],
    companies: ['Acme Inc', 'Globex', 'Initech', 'Umbrella LLC'],
    phone: () => 'us',
  },
}

export const DOMAINS = ['example.com', 'test.dev', 'mailinator.com', 'demo.io']

/** Deterministic PRNG (mulberry32) so tests are stable; app passes Math.random-based seed. */
export function makeRng(seed = 1) {
  let a = seed >>> 0
  return function next() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)]
const digits = (n, rng) => Array.from({ length: n }, () => Math.floor(rng() * 10)).join('')

export function generateProfile(locale = 'fr', rng = makeRng(1)) {
  const L = LOCALES[locale] || LOCALES.fr
  const firstName = pick(L.firstNames, rng)
  const lastName = pick(L.lastNames, rng)
  const handle = `${firstName}.${lastName}`.toLowerCase().normalize('NFD').replace(/[^\w.]/g, '')
  const phone = locale === 'fr' ? `0${6 + Math.floor(rng() * 2)} ${digits(2, rng)} ${digits(2, rng)} ${digits(2, rng)} ${digits(2, rng)}`
    : `(${digits(3, rng)}) ${digits(3, rng)}-${digits(4, rng)}`
  const zip = locale === 'fr' ? digits(5, rng) : digits(5, rng)

  return {
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`,
    email: `${handle}@${pick(DOMAINS, rng)}`,
    phone,
    company: pick(L.companies, rng),
    city: pick(L.cities, rng),
    address: `${1 + Math.floor(rng() * 200)} ${pick(L.streets, rng)}`,
    zip,
    url: `https://${handle}.${pick(['dev', 'io', 'com'], rng)}`,
    number: String(1 + Math.floor(rng() * 1000)),
    date: `20${10 + Math.floor(rng() * 15)}-0${1 + Math.floor(rng() * 9)}-1${Math.floor(rng() * 9)}`,
    password: `Pw!${digits(6, rng)}`,
    text: pick(['Lorem ipsum', 'Sample text', 'Test text', 'Hello world'], rng),
  }
}
