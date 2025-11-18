import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../navigation/AuthNavigator';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import Constants from 'expo-constants';
import { getProfile } from '../services/profileService';
import * as SecureStore from 'expo-secure-store';
import { networkHealth } from '../services/accountService';
import ConfigStatus from '../components/ConfigStatus';

type Props = NativeStackScreenProps<AuthStackParamList, 'Profile'>;

type ProfileData = {
  handle: string;
  aptos_account_address: string;
  evm_addresses: Record<string, string>;
  solana_address: string;
};

export default function ProfileScreen({ navigation }: Props) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [health, setHealth] = useState<{ ok: boolean; entryPoint: string } | null>(null);

  useEffect(() => {
    loadProfile();
    checkHealth();
  }, []);

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await SecureStore.deleteItemAsync('user_handle');
            await SecureStore.deleteItemAsync('aptos_salt');
            await SecureStore.deleteItemAsync('aptos_address');
            await SecureStore.deleteItemAsync('evm_private_key');
            await SecureStore.deleteItemAsync('solana_secret_key');
            await SecureStore.deleteItemAsync('encrypted_seed');
            navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
          },
        },
      ]
    );
  };

  const loadProfile = async () => {
    try {
      const handle = await SecureStore.getItemAsync('user_handle');
      if (handle) {
        const data = await getProfile(handle);
        setProfile(data);
      }
    } catch (e) {
      console.error('Failed to load profile:', e);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const AddressCard = ({ label, address, chain }: { label: string; address: string; chain: string }) => (
    <View style={styles.addressCard}>
      <Text style={styles.chainLabel}>{chain}</Text>
      <Text style={styles.addressLabel}>{label}</Text>
      <View style={styles.addressRow}>
        <Text style={styles.address} numberOfLines={1} ellipsizeMode="middle">
          {address}
        </Text>
        <TouchableOpacity
          style={styles.copyButton}
          onPress={() => copyToClipboard(address, label)}
        >
          <Text style={styles.copyText}>{copied === label ? '✓' : 'Copy'}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.qrContainer}>
        <QRCode value={address} size={120} />
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.center}>
        <Text>No profile found</Text>
      </View>
    );
  }

  const extraChains: Array<{ name: string }> = (Constants.expoConfig?.extra as any)?.EVM_CHAINS || [];
  const evmList = Object.entries(profile.evm_addresses || {});

  const checkHealth = async () => {
    try {
      const h = await networkHealth();
      setHealth(h);
    } catch {}
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.handle}>@{profile.handle}</Text>
        {health && (
          <View style={styles.healthRow}>
            <Text style={styles.healthText}>{health.ok ? 'Network OK' : 'Network Unavailable'}</Text>
            <Text style={styles.healthText}>EntryPoint {health.entryPoint}</Text>
          </View>
        )}
        <ConfigStatus />
      </View>
      <AddressCard
        label="Aptos Account"
        address={profile.aptos_account_address}
        chain="APTOS"
      />
      {evmList.length === 0 ? (
        <AddressCard label="EVM Address" address="-" chain="EVM" />
      ) : (
        evmList.map(([chainName, addr]) => (
          <AddressCard key={chainName} label={`EVM (${chainName})`} address={addr} chain={chainName.toUpperCase()} />
        ))
      )}
      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 24, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  handle: { fontSize: 24, fontWeight: 'bold' },
  healthRow: { marginTop: 8 },
  healthText: { fontSize: 12, color: '#666' },
  addressCard: {
    margin: 16,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chainLabel: { fontSize: 12, color: '#666', marginBottom: 4 },
  addressLabel: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  address: { flex: 1, fontSize: 14, fontFamily: 'monospace', marginRight: 8 },
  copyButton: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#007AFF', borderRadius: 4 },
  copyText: { color: '#fff', fontSize: 12 },
  qrContainer: { alignItems: 'center', marginTop: 8 },
  signOutButton: {
    margin: 16,
    padding: 16,
    backgroundColor: '#ff3b30',
    borderRadius: 8,
    alignItems: 'center',
  },
  signOutText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
