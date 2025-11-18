import { ethers } from 'ethers';
import { PublicKey } from '@solana/web3.js';
import Constants from 'expo-constants';

export type DerivedAccounts = {
  evmAddresses: Record<string, string>; // key: chain name (base, ethereum, polygon, arbitrum)
  solanaAddress: string;
};

export async function deriveAccountsFromSalt(saltHex: string): Promise<DerivedAccounts> {
  // Normalize salt to 32-byte hex for deterministic derivations
  const clean = saltHex.replace(/^0x/, '').slice(0, 64).padEnd(64, '0');
  const salt32 = '0x' + clean;

  const extra = (Constants.expoConfig?.extra || {}) as any;
  const chainset = (extra.EVM_CHAINSET as string) === 'mainnet' ? 'mainnet' : 'testnet';
  const chainKey = chainset === 'mainnet' ? 'EVM_CHAINS_MAINNET' : 'EVM_CHAINS_TESTNET';
  const chains: Array<{ name: string; factoryAddress?: string; initCodeHash?: string; derivation?: 'smart' | 'eoa' }> = (extra[chainKey] as any[]) || [];

  const evmAddresses: Record<string, string> = {};
  for (const chain of chains) {
    const mode = chain.derivation === 'eoa' ? 'eoa' : 'smart';
    const hasSmartConfig = chain.factoryAddress && chain.initCodeHash && !/^0x0+$/.test(chain.initCodeHash);
    if (mode === 'smart' && hasSmartConfig) {
      // Predicted smart account via CREATE2
      evmAddresses[chain.name] = ethers.getCreate2Address(chain.factoryAddress!, salt32, chain.initCodeHash!);
    } else {
      // Deterministic EOA address derived from salt and chain name (no storage of private key here)
      const pk = ethers.id(`evm:${chain.name}:${clean}`);
      evmAddresses[chain.name] = new ethers.Wallet(pk).address;
    }
  }

  // Solana: PDA derived from program ID and salt
  const solanaProgramId = (extra.SOLANA_PROGRAM_ID as string) || '11111111111111111111111111111111';
  const seedBytes = ethers.getBytes('0x' + clean).slice(0, 32);
  const textSeed = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode('investingapp') : ethers.getBytes('0x' + Buffer.from('investingapp').toString('hex'))
  const [pda] = PublicKey.findProgramAddressSync([textSeed, seedBytes], new PublicKey(solanaProgramId));

  return { evmAddresses, solanaAddress: pda.toBase58() };
}

