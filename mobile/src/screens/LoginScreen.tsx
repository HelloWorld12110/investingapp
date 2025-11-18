import React, { useState } from 'react';
import { View, Text, Button, StyleSheet, ActivityIndicator } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../navigation/AuthNavigator';
import { getItem } from '../utils/storage';
import { keylessLogin } from '../services/aptosService';
import Constants from 'expo-constants';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    const handle = await getItem('user_handle');
    if (handle) {
      navigation.replace('Profile');
    }
  };

  const onLogin = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!Constants.expoConfig?.extra?.EXPO_PUBLIC_GOOGLE_CLIENT_ID) {
        setError('Google Client ID not configured. Please check app.json');
        return;
      }
      // Basic backend health check before invoking keyless
      const apiBase = String(Constants.expoConfig?.extra?.API_BASE || 'http://localhost:4000');
      try {
        const ping = await fetch(`${apiBase}/api/health`);
        if (!ping.ok) throw new Error('Health not ok');
      } catch {
        setError('Backend unreachable. Ensure the profile API is running and API_BASE is correct.');
        return;
      }
      const result = await keylessLogin();
      if (result?.aptosAccountAddress) {
        navigation.replace('HandleSelection');
      }
    } catch (e: any) {
      setError(e?.message || 'Login failed. Please try again.');
      console.error('Login failed', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome</Text>
      <Text style={styles.subtitle}>Sign in to create your non-custodial investment profile</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      <Button title={loading ? 'Signing in...' : 'Sign in with Google'} onPress={onLogin} disabled={loading} />
      {loading && <ActivityIndicator style={styles.loader} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 24, marginBottom: 12, fontWeight: 'bold' },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 24, textAlign: 'center' },
  error: { color: '#ff3b30', marginBottom: 16, textAlign: 'center' },
  loader: { marginTop: 16 },
});


