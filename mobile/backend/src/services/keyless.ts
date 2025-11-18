import { OAuth2Client } from 'google-auth-library';
import { createHash } from 'crypto';
import { Aptos, AptosConfig, Network, EphemeralKeyPair } from '@aptos-labs/ts-sdk';

const aptosNetworkStr = process.env.APTOS_NETWORK;
const aptosNetwork = aptosNetworkStr === 'mainnet' ? Network.MAINNET : Network.TESTNET;
const aptos = new Aptos(new AptosConfig({ network: aptosNetwork }));

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';

export type KeylessResult = {
  aptosAccountAddress: string;
  salt: string;
};

export async function createKeylessAccount(idToken: string): Promise<KeylessResult> {
  // Verify Google ID token
  const client = new OAuth2Client(GOOGLE_CLIENT_ID);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  if (!payload?.sub || !payload?.email) {
    throw new Error('Invalid Google ID token payload');
  }

  // Generate ephemeral keypair for this session
  const ephemeralKeyPair = EphemeralKeyPair.generate();

  // Derive Aptos Keyless account using SDK helper (fetches pepper and proof)
  const keylessAccount = await aptos.deriveKeylessAccount({
    jwt: idToken,
    ephemeralKeyPair,
  });

  // Derive 32-byte salt from Google user id (payload.sub) using SHA-256
  const address = keylessAccount.accountAddress.toString();
  const salt = createHash('sha256').update(String(payload.sub)).digest('hex');

  return {
    aptosAccountAddress: address,
    salt,
  };
}

