import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import Constants from 'expo-constants'
import { ethers } from 'ethers'

type ChainStatus = { name: string; rpcOk: boolean; factoryOk: boolean; initCodeHashOk: boolean }
type GeneralStatus = { name: string; ok: boolean }

export default function ConfigStatus() {
  const [statuses, setStatuses] = useState<ChainStatus[]>([])
  const [generalStatuses, setGeneralStatuses] = useState<GeneralStatus[]>([])

  useEffect(() => {
    check()
  }, [])

  async function check() {
    const extra: any = Constants.expoConfig?.extra || {}
    const chainset = (extra.EVM_CHAINSET as string) === 'mainnet' ? 'mainnet' : 'testnet'
    const chains: Array<{ name: string; factoryAddress?: string; initCodeHash?: string }> = (extra[chainset === 'mainnet' ? 'EVM_CHAINS_MAINNET' : 'EVM_CHAINS_TESTNET']) || []
    const rpcMap: Record<string, string> = extra.EVM_RPC_TESTNET || {}
    const out: ChainStatus[] = []
    for (const c of chains) {
      const rpc = rpcMap[c.name]
      let rpcOk = false
      try {
        if (rpc) {
          const p = new ethers.JsonRpcProvider(rpc)
          const bn = await p.getBlockNumber()
          rpcOk = bn > 0
        }
      } catch {}
      const factoryOk = !!c.factoryAddress && /^0x[0-9a-fA-F]{40}$/.test(c.factoryAddress)
      const initCodeHashOk = !!c.initCodeHash && /^0x[0-9a-fA-F]{64}$/.test(c.initCodeHash) && !/^0x0+$/.test(c.initCodeHash)
      out.push({ name: c.name, rpcOk, factoryOk, initCodeHashOk })
    }
    setStatuses(out)

    const general: GeneralStatus[] = [
      { name: 'Google Client ID', ok: !!extra.EXPO_PUBLIC_GOOGLE_CLIENT_ID || !!extra.GOOGLE_CLIENT_ID },
      { name: 'API_BASE', ok: typeof extra.API_BASE === 'string' && extra.API_BASE.length > 0 },
      { name: 'BACKUP_URL', ok: typeof extra.BACKUP_URL === 'string' && extra.BACKUP_URL.length > 0 },
      { name: 'ENTRY_POINT', ok: typeof extra.ENTRY_POINT === 'string' && /^0x[0-9a-fA-F]{40}$/.test(extra.ENTRY_POINT || '') },
      { name: 'APTOS_NETWORK', ok: ['mainnet', 'testnet', 'devnet'].includes(String(extra.APTOS_NETWORK || '').toLowerCase()) },
      { name: 'EVM_CHAINSET', ok: ['mainnet', 'testnet'].includes(String(extra.EVM_CHAINSET || '').toLowerCase()) },
    ]
    setGeneralStatuses(general)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Config Status</Text>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>General</Text>
        {generalStatuses.map((g) => (
          <View key={g.name} style={styles.row}>
            <Text style={styles.name}>{g.name}</Text>
            <Text style={[styles.badge, g.ok ? styles.ok : styles.err]}>{g.ok ? 'OK' : 'ERR'}</Text>
          </View>
        ))}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Chains</Text>
        {statuses.map((s) => (
          <View key={s.name} style={styles.row}>
            <Text style={styles.name}>{s.name}</Text>
            <Text style={[styles.badge, s.rpcOk ? styles.ok : styles.err]}>RPC {s.rpcOk ? 'OK' : 'ERR'}</Text>
            <Text style={[styles.badge, s.factoryOk ? styles.ok : styles.err]}>Factory {s.factoryOk ? 'OK' : 'ERR'}</Text>
            <Text style={[styles.badge, s.initCodeHashOk ? styles.ok : styles.err]}>InitCode {s.initCodeHashOk ? 'OK' : 'ERR'}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { marginTop: 12 },
  title: { fontSize: 14, color: '#666', marginBottom: 6 },
  section: { marginBottom: 8 },
  sectionTitle: { fontSize: 12, color: '#333', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 4, gap: 8 },
  name: { width: 140, fontSize: 12 },
  badge: { fontSize: 12, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  ok: { backgroundColor: '#e6ffed', color: '#116329' },
  err: { backgroundColor: '#ffeef0', color: '#b31d28' },
})
