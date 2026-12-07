import type { ContinentId } from './types'

const COUNTRY_TO_CONTINENT: Record<string, ContinentId> = {
  // Africa
  DZ: 'africa', AO: 'africa', BJ: 'africa', BW: 'africa', BF: 'africa',
  BI: 'africa', CM: 'africa', CV: 'africa', CF: 'africa', TD: 'africa',
  KM: 'africa', CG: 'africa', CD: 'africa', CI: 'africa', DJ: 'africa',
  EG: 'africa', GQ: 'africa', ER: 'africa', SZ: 'africa', ET: 'africa',
  GA: 'africa', GM: 'africa', GH: 'africa', GN: 'africa', GW: 'africa',
  KE: 'africa', LS: 'africa', LR: 'africa', LY: 'africa', MG: 'africa',
  MW: 'africa', ML: 'africa', MR: 'africa', MU: 'africa', MA: 'africa',
  MZ: 'africa', NA: 'africa', NE: 'africa', NG: 'africa', RW: 'africa',
  ST: 'africa', SN: 'africa', SC: 'africa', SL: 'africa', SO: 'africa',
  ZA: 'africa', SS: 'africa', SD: 'africa', TZ: 'africa', TG: 'africa',
  TN: 'africa', UG: 'africa', ZM: 'africa', ZW: 'africa', RE: 'africa',

  // Antarctica
  AQ: 'antarctica',

  // Asia
  AF: 'asia', AM: 'asia', AZ: 'asia', BH: 'asia', BD: 'asia', BT: 'asia',
  BN: 'asia', KH: 'asia', CN: 'asia', CY: 'asia', GE: 'asia', IN: 'asia',
  ID: 'asia', IR: 'asia', IQ: 'asia', IL: 'asia', JP: 'asia', JO: 'asia',
  KZ: 'asia', KW: 'asia', KG: 'asia', LA: 'asia', LB: 'asia', MY: 'asia',
  MV: 'asia', MN: 'asia', MM: 'asia', NP: 'asia', KP: 'asia', OM: 'asia',
  PK: 'asia', PS: 'asia', PH: 'asia', QA: 'asia', SA: 'asia', SG: 'asia',
  KR: 'asia', LK: 'asia', SY: 'asia', TW: 'asia', TJ: 'asia', TH: 'asia',
  TL: 'asia', TR: 'asia', TM: 'asia', AE: 'asia', UZ: 'asia', VN: 'asia',
  YE: 'asia', HK: 'asia', MO: 'asia',

  // Europe
  AL: 'europe', AD: 'europe', AT: 'europe', BY: 'europe', BE: 'europe',
  BA: 'europe', BG: 'europe', HR: 'europe', CZ: 'europe', DK: 'europe',
  EE: 'europe', FI: 'europe', FR: 'europe', DE: 'europe', GR: 'europe',
  HU: 'europe', IS: 'europe', IE: 'europe', IT: 'europe', XK: 'europe',
  LV: 'europe', LI: 'europe', LT: 'europe', LU: 'europe', MT: 'europe',
  MD: 'europe', MC: 'europe', ME: 'europe', NL: 'europe', MK: 'europe',
  NO: 'europe', PL: 'europe', PT: 'europe', RO: 'europe', RU: 'europe',
  SM: 'europe', RS: 'europe', SK: 'europe', SI: 'europe', ES: 'europe',
  SE: 'europe', CH: 'europe', UA: 'europe', GB: 'europe', UK: 'europe',
  VA: 'europe', FO: 'europe', GI: 'europe',

  // North America
  AG: 'north-america', BS: 'north-america', BB: 'north-america', BZ: 'north-america',
  CA: 'north-america', CR: 'north-america', CU: 'north-america', DM: 'north-america',
  DO: 'north-america', SV: 'north-america', GD: 'north-america', GT: 'north-america',
  HT: 'north-america', HN: 'north-america', JM: 'north-america', MX: 'north-america',
  NI: 'north-america', PA: 'north-america', KN: 'north-america', LC: 'north-america',
  VC: 'north-america', TT: 'north-america', US: 'north-america', PR: 'north-america',
  GL: 'north-america', BM: 'north-america',

  // South America
  AR: 'south-america', BO: 'south-america', BR: 'south-america', CL: 'south-america',
  CO: 'south-america', EC: 'south-america', GY: 'south-america', PY: 'south-america',
  PE: 'south-america', SR: 'south-america', UY: 'south-america', VE: 'south-america',
  GF: 'south-america', FK: 'south-america',

  // Oceania
  AU: 'oceania', FJ: 'oceania', KI: 'oceania', MH: 'oceania', FM: 'oceania',
  NR: 'oceania', NZ: 'oceania', PW: 'oceania', PG: 'oceania', WS: 'oceania',
  SB: 'oceania', TO: 'oceania', TV: 'oceania', VU: 'oceania', NC: 'oceania',
  PF: 'oceania', GU: 'oceania',
}

/**
 * Resolves a station's continent from ISO country code, country name, or lat/lon fallback.
 */
export function resolveContinent(
  countryCode?: string,
  countryName?: string,
  latitude?: number,
  longitude?: number,
): ContinentId | null {
  const code = (countryCode || '').trim().toUpperCase()
  if (code && COUNTRY_TO_CONTINENT[code]) {
    return COUNTRY_TO_CONTINENT[code]
  }

  const name = (countryName || '').trim().toLowerCase()
  if (name.includes('antarctica')) return 'antarctica'
  if (name.includes('united states') || name.includes('canada') || name.includes('mexico')) {
    return 'north-america'
  }
  if (name.includes('brazil') || name.includes('argentina') || name.includes('chile')) {
    return 'south-america'
  }
  if (name.includes('australia') || name.includes('new zealand')) return 'oceania'
  if (name.includes('united kingdom') || name.includes('france') || name.includes('germany')) {
    return 'europe'
  }
  if (name.includes('japan') || name.includes('india') || name.includes('korea')) {
    return 'asia'
  }
  if (name.includes('south africa') || name.includes('nigeria') || name.includes('kenya')) {
    return 'africa'
  }

  if (typeof latitude === 'number' && typeof longitude === 'number') {
    if (latitude <= -60) return 'antarctica'
    if (longitude < -30) {
      return latitude >= 12 ? 'north-america' : 'south-america'
    }
    if (longitude >= 110 && latitude <= -8) return 'oceania'
    if (latitude >= 35 && longitude >= -25 && longitude <= 45) return 'europe'
    if (latitude < 35 && longitude >= -20 && longitude <= 52) return 'africa'
    return 'asia'
  }

  return null
}

/**
 * Gently infers a rough local region code from browser locale ONLY (zero geolocation permissions).
 * Used purely locally to evaluate the FIRST CONTACT achievement accurately.
 */
export function detectLocalRegionCode(): string | null {
  try {
    const lang =
      typeof navigator !== 'undefined' ? navigator.language || '' : ''
    const parts = lang.split('-')
    if (parts.length >= 2 && parts[1].length === 2) {
      return parts[1].toUpperCase()
    }
  } catch {
    // Ignore
  }
  return null
}
