import React, { useState } from 'react'
import { View, Text, Button, StyleSheet, TextInput, ActivityIndicator } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { AuthStackParamList } from '../navigation/AuthNavigator'
import { downloadBackup } from '../services/storageService'
import { restoreSeed } from '../services/recoveryService'
import { getProfile } from '../services/profileService'
import { id as keccakId, getBytes } from 'ethers'
import * as LocalAuthentication from 'expo-local-authentication'
import { encryptSeed } from '../services/keyService'
import { saveLocal, uploadBackup } from '../services/storageService'

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>

export default function RecoveryScreen(_props: Props) {
  const [handle, setHandle] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const onRestore = async () => {
    try {
      setLoading(true)
      setStatus(null)
      const ok = await LocalAuthentication.authenticateAsync({ promptMessage: 'Authenticate to restore' })
      if (!ok.success) {
        setStatus('Authentication required')
        return
      }
      const profile = await getProfile(handle)
      const payload = await downloadBackup(profile.aptos_account_address)
      const parsed = JSON.parse(payload)
      const enc = {
        ciphertext: new Uint8Array(parsed.ciphertext),
        nonce: new Uint8Array(parsed.nonce),
        hmac: new Uint8Array(parsed.hmac),
        kdf: { salt: new Uint8Array(parsed.kdf.salt), info: new Uint8Array(parsed.kdf.info), macInfo: new Uint8Array(parsed.kdf.macInfo) },
      }
      const factors = { passwordKey: getBytes(keccakId(`password:${handle}:${profile.aptos_salt}`)) }
      const seed = restoreSeed(enc, factors)
      const reenc = encryptSeed(seed, factors.passwordKey)
      const encryptedSeedJson = JSON.stringify({
        ciphertext: Array.from(reenc.ciphertext),
        nonce: Array.from(reenc.nonce),
        hmac: Array.from(reenc.hmac),
        kdf: { salt: Array.from(reenc.kdf.salt), info: Array.from(reenc.kdf.info), macInfo: Array.from(reenc.kdf.macInfo) },
      })
      await saveLocal('encrypted_seed', encryptedSeedJson)
      try {
        await uploadBackup(profile.aptos_account_address, encryptedSeedJson)
        setStatus(`Restored ${seed.length} bytes and re-bound backup`)
      } catch {
        setStatus(`Restored ${seed.length} bytes; backup re-upload skipped (offline or server unreachable)`)        
      }
    } catch (e: any) {
      const msg = String(e?.message || '')
      if (msg.includes('Backup download failed')) {
        setStatus('Backup not found or access denied. Ensure you previously uploaded an encrypted backup from the original device and re-authenticated with Google.')
      } else if (msg.includes('Backup integrity check failed')) {
        setStatus('Backup integrity check failed. Verify your handle and try again. If the issue persists, re-create and re-upload the backup from the original device.')
      } else {
        setStatus(msg || 'Restore failed')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Recover</Text>
      <TextInput placeholder="Your handle" value={handle} onChangeText={setHandle} style={styles.input} />
      <Button title={loading ? 'Restoring...' : 'Restore'} onPress={onRestore} disabled={loading} />
      {loading && <ActivityIndicator style={styles.loader} />}
      {status && <Text style={styles.status}>{status}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, justifyContent: 'center' },
  title: { fontSize: 20, marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 8 },
  loader: { marginTop: 8 },
  status: { marginTop: 8, color: '#666' },
})
