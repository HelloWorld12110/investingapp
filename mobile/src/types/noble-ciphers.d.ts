declare module '@noble/ciphers' {
  export function aes256gcm(key: Uint8Array): {
    encrypt: (nonce: Uint8Array, plaintext: Uint8Array, aad?: Uint8Array) => Uint8Array
    decrypt: (nonce: Uint8Array, ciphertext: Uint8Array, aad?: Uint8Array) => Uint8Array
  }
}
declare module '@noble/ciphers/aes' {
  export function aes256gcm(key: Uint8Array): {
    encrypt: (nonce: Uint8Array, plaintext: Uint8Array, aad?: Uint8Array) => Uint8Array
    decrypt: (nonce: Uint8Array, ciphertext: Uint8Array, aad?: Uint8Array) => Uint8Array
  }
}
declare module 'expo-clipboard' {
  export function setStringAsync(text: string): Promise<void>
}
declare module 'expo-secure-store' {
  export function getItemAsync(key: string): Promise<string | null>
  export function setItemAsync(key: string, value: string): Promise<void>
  export function deleteItemAsync(key: string): Promise<void>
}
declare module 'react-native-qrcode-svg' {
  import { ComponentType } from 'react'
  const QRCode: ComponentType<{ value: string; size?: number }>
  export default QRCode
}
declare module 'ethers'
declare module '@solana/web3.js'
