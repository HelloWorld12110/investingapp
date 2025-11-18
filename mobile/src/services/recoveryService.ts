import { EncryptedSeed, decryptSeed, deriveKey, verifySeedHmac } from './keyService'

export type RecoveryFactors = { passwordKey: Uint8Array }

export function restoreSeed(enc: EncryptedSeed, factors: RecoveryFactors): Uint8Array {
  const key = deriveKey(factors.passwordKey, enc.kdf)
  if (!verifySeedHmac(enc, key)) {
    throw new Error('Backup integrity check failed')
  }
  return decryptSeed(enc, key)
}
