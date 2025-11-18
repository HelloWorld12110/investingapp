import { ethers } from 'ethers'
import { RPC_URL, ENTRY_POINT } from '../config/env'

export function getProvider() {
  return new ethers.JsonRpcProvider(RPC_URL)
}

export async function networkHealth() {
  const p = getProvider()
  const bn = await p.getBlockNumber()
  return { ok: bn > 0, entryPoint: ENTRY_POINT }
}

export function addressFromPrivateKey(pk: string) {
  return new ethers.Wallet(pk).address
}
