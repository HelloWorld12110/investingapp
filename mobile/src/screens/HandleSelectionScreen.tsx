import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, ActivityIndicator } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../navigation/AuthNavigator';
import { setItem } from '../utils/storage';
import { keylessLogin } from '../services/aptosService';
import { deriveAccountsFromSalt } from '../services/accountDerivation';
import { checkHandleAvailable, createProfile } from '../services/profileService';
import { generateSeed, encryptSeed } from '../services/keyService';
import { saveLocal, uploadBackup } from '../services/storageService';
import { id as keccakId, getBytes } from 'ethers';
import * as LocalAuthentication from 'expo-local-authentication';

type Props = NativeStackScreenProps<AuthStackParamList, 'HandleSelection'>;

export default function HandleSelectionScreen({ navigation }: Props) {
  const [handle, setHandle] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    try {
      setLoading(true);
      setStatus(null);
      if (!/^[a-z0-9_]{3,20}$/i.test(handle)) {
        setStatus('Handle must be 3-20 chars, alphanumeric/underscore only');
        return;
      }
      const available = await checkHandleAvailable(handle);
      if (!available) {
        setStatus('Handle is taken. Try another.');
        return;
      }
      const ok = await LocalAuthentication.authenticateAsync({ promptMessage: 'Authenticate to continue' });
      if (!ok.success) {
        setStatus('Authentication required');
        return;
      }
      const { aptosAccountAddress, salt } = await keylessLogin();
      const seed = generateSeed(32);
      const passwordKey = getBytes(keccakId(`password:${handle}:${salt}`));
      const enc = encryptSeed(seed, passwordKey);
      const encryptedSeedJson = JSON.stringify({
        ciphertext: Array.from(enc.ciphertext),
        nonce: Array.from(enc.nonce),
        hmac: Array.from(enc.hmac),
        kdf: { salt: Array.from(enc.kdf.salt), info: Array.from(enc.kdf.info), macInfo: Array.from(enc.kdf.macInfo) },
      });
      await saveLocal('encrypted_seed', encryptedSeedJson);
      const derived = await deriveAccountsFromSalt(salt);
      await createProfile({
        handle,
        aptos_account_address: aptosAccountAddress,
        aptos_salt: salt,
        evm_addresses: derived.evmAddresses,
        solana_address: derived.solanaAddress || '', // Provide empty string if undefined
      });
      try {
        await uploadBackup(aptosAccountAddress, encryptedSeedJson);
      } catch {}
      await setItem('user_handle', handle);
      navigation.replace('Profile');
    } catch (e: any) {
      setStatus(`Error: ${e?.message || 'Unknown error'}`);
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Choose a unique handle</Text>
      <TextInput
        placeholder="yourname"
        autoCapitalize="none"
        value={handle}
        onChangeText={setHandle}
        style={styles.input}
      />
      <Button title={loading ? 'Creating...' : 'Continue'} onPress={onSubmit} disabled={loading} />
      {loading && <ActivityIndicator style={styles.loader} />}
      {status ? <Text style={styles.status}>{status}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, justifyContent: 'center' },
  title: { fontSize: 20, marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 8 },
  loader: { marginTop: 8 },
  status: { marginTop: 8, color: '#666' },
});


