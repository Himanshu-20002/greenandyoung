import crypto from 'node:crypto'

const GUEST_TOKEN_BYTES = 32 // 256 bits of CSPRNG entropy
const GUEST_TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/ // 32 bytes encoded as base64url (no padding)
const SHA256_HEX_FORMAT = /^[a-f0-9]{64}$/
const PROJECT_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/**
 * Generates a cryptographically secure 256-bit guest project token.
 * Raw token must only be returned once to the caller / HttpOnly cookie and NEVER persisted.
 */
export function generateGuestProjectToken(): string {
  return crypto.randomBytes(GUEST_TOKEN_BYTES).toString('base64url')
}

/**
 * Validates raw guest token format before hashing or verification.
 */
export function isValidGuestProjectTokenFormat(token: unknown): token is string {
  return typeof token === 'string' && GUEST_TOKEN_FORMAT.test(token)
}

/**
 * Validates stored SHA-256 hex digest format.
 */
export function isValidGuestTokenHashFormat(hash: unknown): hash is string {
  return typeof hash === 'string' && SHA256_HEX_FORMAT.test(hash)
}

/**
 * Computes a deterministic SHA-256 hex digest for persistence in CustomerProject.guestTokenHash.
 */
export function hashGuestProjectToken(rawToken: string): string {
  if (!isValidGuestProjectTokenFormat(rawToken)) {
    throw new Error('Malformed guest project token format.')
  }
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex')
}

/**
 * Verifies a presented raw guest token against a stored SHA-256 hex hash
 * using constant-time comparison to prevent timing side-channels.
 */
export function verifyGuestProjectToken(presentedToken: unknown, storedHash: unknown): boolean {
  if (!isValidGuestProjectTokenFormat(presentedToken) || !isValidGuestTokenHashFormat(storedHash)) {
    return false
  }

  const computedDigest = crypto.createHash('sha256').update(presentedToken, 'utf8').digest()
  const storedDigest = Buffer.from(storedHash, 'hex')

  if (computedDigest.length !== storedDigest.length) {
    return false
  }

  return crypto.timingSafeEqual(computedDigest, storedDigest)
}

/**
 * Generates a non-sequential, human-readable project reference code (e.g. GY-7K9M-2P4X)
 * using Node CSPRNG so project codes cannot be sequentially enumerated.
 */
export function generateProjectCode(): string {
  const bytes = crypto.randomBytes(8)
  let chars = ''
  for (let i = 0; i < 8; i++) {
    chars += PROJECT_CODE_ALPHABET[bytes[i] % PROJECT_CODE_ALPHABET.length]
  }
  return `GY-${chars.slice(0, 4)}-${chars.slice(4, 8)}`
}
