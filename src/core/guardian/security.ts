// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import type { RadioStation } from '../types'

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F]/g
// Strip Unicode BiDi override/embedding characters often used in spoofing attacks
const BIDI_SPOOF_RE = /[\u202A-\u202E\u2066-\u2069]/g
const HTML_TAG_RE = /<[^>]*>/g
const SCRIPT_PROTOCOL_RE = /(?:javascript|vbscript|data)\s*:/gi

const MAX_URL_LENGTH = 2048

const PRIVATE_IPV4_RE =
  /^(?:127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(?:1[6-9]|2\d|3[0-1])\.)/

const PRIVATE_IPV6_HOSTS = new Set(['::1', '[::1]', '::', '[::]'])

export interface UrlValidationOptions {
  allowHttp?: boolean
  maxLength?: number
}

export interface UrlValidationResult {
  valid: boolean
  sanitizedUrl: string | null
  reason?: string
}

/**
 * Strips HTML tags, control/BiDi spoofing characters, and collapses whitespace.
 * Safe for untrusted external radio metadata and user input alike.
 */
export function sanitizeText(raw: unknown, maxLength = 120): string {
  if (typeof raw !== 'string') return ''
  const cleaned = raw
    .replace(CONTROL_CHARS_RE, ' ')
    .replace(BIDI_SPOOF_RE, '')
    .replace(HTML_TAG_RE, '')
    .replace(SCRIPT_PROTOCOL_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength).trim() : cleaned
}

/**
 * Validates and sanitizes an Explorer pseudonym.
 * Real names are never required; pseudonyms are constrained to safe printable characters.
 */
export function validateExplorerName(raw: string): {
  valid: boolean
  sanitized: string
  error?: string
} {
  const cleaned = sanitizeText(raw, 28)
    .replace(/[<>"{}`\\;]/g, '')
    .trim()
  if (cleaned.length < 2) {
    return {
      valid: false,
      sanitized: cleaned,
      error: 'Callsign must be at least 2 characters.',
    }
  }
  if (cleaned.length > 24) {
    return {
      valid: false,
      sanitized: cleaned.slice(0, 24),
      error: 'Callsign must be 24 characters or fewer.',
    }
  }
  return { valid: true, sanitized: cleaned }
}

/**
 * Strictly validates external URLs (streams, homepages, favicons).
 * Rejects dangerous protocols (javascript:, data:, file:, blob:, vbscript:),
 * embedded credentials, loopback/private network SSRF targets, and oversized URLs.
 */
export function validateExternalUrl(
  raw: unknown,
  options?: UrlValidationOptions,
): UrlValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, sanitizedUrl: null, reason: 'URL is not a string' }
  }
  const trimmed = raw
    .replace(CONTROL_CHARS_RE, '')
    .replace(BIDI_SPOOF_RE, '')
    .trim()
  const maxLen = options?.maxLength ?? MAX_URL_LENGTH
  if (!trimmed || trimmed.length > maxLen) {
    return { valid: false, sanitizedUrl: null, reason: 'URL empty or too long' }
  }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return { valid: false, sanitizedUrl: null, reason: 'Malformed URL syntax' }
  }

  const allowedProtocols = options?.allowHttp
    ? new Set(['https:', 'http:'])
    : new Set(['https:'])
  if (!allowedProtocols.has(parsed.protocol)) {
    return {
      valid: false,
      sanitizedUrl: null,
      reason: `Unsupported URL scheme: ${parsed.protocol}`,
    }
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      sanitizedUrl: null,
      reason: 'Embedded credentials in URLs are not permitted',
    }
  }

  const host = parsed.hostname.toLowerCase()
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    PRIVATE_IPV4_RE.test(host) ||
    PRIVATE_IPV6_HOSTS.has(host) ||
    host.startsWith('[fe80:') ||
    host.startsWith('[fc') ||
    host.startsWith('[fd')
  ) {
    return {
      valid: false,
      sanitizedUrl: null,
      reason: 'Localhost and private network hosts are blocked',
    }
  }

  return { valid: true, sanitizedUrl: parsed.toString() }
}

/**
 * Sanitizes an external RadioStation object as untrusted input.
 * Returns null if the station lacks a valid name or safe stream URL.
 */
export function sanitizeRadioStation(station: RadioStation): RadioStation | null {
  const streamCheck = validateExternalUrl(station.streamUrl, { allowHttp: true })
  if (!streamCheck.valid || !streamCheck.sanitizedUrl) return null

  const name = sanitizeText(station.name, 96)
  if (name.length < 2) return null

  const homepageCheck = station.homepage
    ? validateExternalUrl(station.homepage, { allowHttp: false })
    : { valid: false, sanitizedUrl: null }

  const faviconCheck = station.favicon
    ? validateExternalUrl(station.favicon, { allowHttp: false })
    : { valid: false, sanitizedUrl: null }

  const tags = Array.isArray(station.tags)
    ? station.tags
        .map((t) => sanitizeText(t, 26).toLowerCase())
        .filter((t) => t.length > 1)
        .slice(0, 6)
    : []

  return {
    ...station,
    id: sanitizeText(station.id, 128) || `st-${name.slice(0, 24)}`,
    name,
    country: sanitizeText(station.country, 64) || 'International',
    countryCode: sanitizeText(station.countryCode, 4).toUpperCase(),
    state: station.state ? sanitizeText(station.state, 64) || undefined : undefined,
    city: station.city ? sanitizeText(station.city, 64) || undefined : undefined,
    tags,
    codec: station.codec ? sanitizeText(station.codec, 16).toUpperCase() : undefined,
    homepage: homepageCheck.valid ? homepageCheck.sanitizedUrl ?? undefined : undefined,
    favicon: faviconCheck.valid ? faviconCheck.sanitizedUrl ?? undefined : undefined,
    streamUrl: streamCheck.sanitizedUrl,
    isHttps: streamCheck.sanitizedUrl.startsWith('https://'),
  }
}

/**
 * Generates a non-PII local Explorer identifier using Web Crypto when available.
 */
export function generateExplorerId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(8)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  let code = ''
  for (let i = 0; i < bytes.length; i += 1) {
    code += alphabet[bytes[i] % alphabet.length]
  }
  return `EXP-${code.slice(0, 4)}-${code.slice(4)}`
}

/**
 * Sanitizes station report note text before saving locally.
 */
export function sanitizeReportNotes(raw: string): string {
  return sanitizeText(raw, 400)
}
