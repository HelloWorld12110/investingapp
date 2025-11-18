import { randomBytes } from 'ethers'
import { hkdf } from '@noble/hashes/hkdf'
import { sha256 } from '@noble/hashes/sha256'
import { hmac } from '@noble/hashes/hmac'
import { ChaCha20Poly1305 } from '@stablelib/chacha20poly1305'
import { ethers } from 'ethers'

export type SeedBytes = Uint8Array
export type KdfParams = { salt: Uint8Array; info: Uint8Array; macInfo: Uint8Array }
export type EncryptedSeed = { ciphertext: Uint8Array; nonce: Uint8Array; hmac: Uint8Array; kdf: KdfParams }

export function generateSeed(bytes = 32): SeedBytes {
  return randomBytes(bytes)
}

export function derivePrivateKeyFromSeed(seed: SeedBytes, path = "m/44'/60'/0'/0/0"): string {
  const hd = ethers.HDNodeWallet.fromSeed(seed)
  const child = hd.derivePath(path)
  return child.privateKey
}

export function deriveAddressFromPrivateKey(privateKey: string): string {
  return new ethers.Wallet(privateKey).address
}

export function deriveKey(password: Uint8Array, params: KdfParams): Uint8Array {
  return hkdf(sha256, password, params.salt, params.info, 32)
}

export function encryptSeed(seed: SeedBytes, passwordKey: Uint8Array, nonce?: Uint8Array): EncryptedSeed {
  const n = nonce ?? randomBytes(12)
  const aead = new ChaCha20Poly1305(passwordKey)
  const c = aead.seal(n, seed)
  const kdf: KdfParams = { salt: randomBytes(16), info: randomBytes(16), macInfo: randomBytes(16) }
  const macKey = hkdf(sha256, passwordKey, kdf.salt, kdf.macInfo, 32)
  const mac = hmac(sha256, macKey, concat(n, c))
  return { ciphertext: c, nonce: n, hmac: mac, kdf }
}

export function decryptSeed(data: EncryptedSeed, passwordKey: Uint8Array): SeedBytes {
  const aead = new ChaCha20Poly1305(passwordKey)
  const p = aead.open(data.nonce, data.ciphertext)
  if (!p) throw new Error('Decryption failed')
  return p
}

export function verifySeedHmac(data: EncryptedSeed, passwordKey: Uint8Array): boolean {
  const macKey = hkdf(sha256, passwordKey, data.kdf.salt, data.kdf.macInfo, 32)
  const calc = hmac(sha256, macKey, concat(data.nonce, data.ciphertext))
  return equalBytes(calc, data.hmac)
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length)
  out.set(a, 0)
  out.set(b, a.length)
  return out
}

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}
