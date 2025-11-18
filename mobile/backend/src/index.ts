import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { z } from 'zod';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { Profile } from './models/Profile';
import { Backup } from './models/Backup';
import { createKeylessAccount } from './services/keyless';
import { getCreate2Address, keccak256 } from 'ethers';

dotenv.config();

const app = express();

const ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:19006';
app.use(cors({ origin: ORIGIN.split(',').map((s) => s.trim()), credentials: false }));
app.use(helmet());
app.use(express.json());

const limiter = rateLimit({ windowMs: 60_000, max: 60 });
app.use(limiter);

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || '';
const FACTORY_SEPOLIA = process.env.FACTORY_SEPOLIA || '';
const FACTORY_BASE_SEPOLIA = process.env.FACTORY_BASE_SEPOLIA || '';
const FACTORY_ARBITRUM_SEPOLIA = process.env.FACTORY_ARBITRUM_SEPOLIA || '';
const ENTRY_POINT = process.env.ENTRY_POINT || '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789';
const INIT_CODE_HASH = process.env.INIT_CODE_HASH || '';

async function start() {
  if (!MONGO_URI) {
    console.warn('MONGO_URI not set. Profiles will not persist.');
  } else {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
  }

  const createProfileSchema = z.object({
    handle: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
    aptos_account_address: z.string().min(3),
    aptos_salt: z.string().min(10),
    evm_addresses: z.record(z.string(), z.string().min(3)),
    solana_address: z.string().min(3).optional(),
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.get('/api/config/factories', (_req, res) => {
    res.json({
      factories: {
        sepolia: FACTORY_SEPOLIA,
        base_sepolia: FACTORY_BASE_SEPOLIA,
        arbitrum_sepolia: FACTORY_ARBITRUM_SEPOLIA,
      },
      entryPoint: ENTRY_POINT,
      initCodeHash: INIT_CODE_HASH,
    });
  });

  app.get('/api/config/google', (_req, res) => {
    res.json({ clientId: process.env.GOOGLE_CLIENT_ID || '' });
  });

  // Create Aptos Keyless account from Google ID token
  app.post('/api/keyless/login', async (req, res) => {
    try {
      const body = z.object({ idToken: z.string().min(10) }).parse(req.body);
      const result = await createKeylessAccount(body.idToken);
      res.json({
        aptosAccountAddress: result.aptosAccountAddress,
        salt: result.salt,
      });
    } catch (e: any) {
      console.error('Keyless login error:', e);
      res.status(400).json({ error: 'keyless_failed', detail: e?.message || 'Unknown error' });
    }
  });

  // Predict EVM smart account addresses server-side via CREATE2 using provided 32-byte salt
  function padBytes32(hex: string): string {
    const normalized = hex.startsWith('0x') ? hex.slice(2) : hex;
    return '0x' + normalized.padStart(64, '0');
  }

  app.get('/api/evm/predict/:salt', (req, res) => {
    try {
      const saltHex = String(req.params.salt);
      const salt = padBytes32(saltHex);
      const predictions: Record<string, string> = {};
      if (FACTORY_SEPOLIA && INIT_CODE_HASH) predictions.sepolia = getCreate2Address(FACTORY_SEPOLIA, salt, INIT_CODE_HASH);
      if (FACTORY_BASE_SEPOLIA && INIT_CODE_HASH) predictions.base_sepolia = getCreate2Address(FACTORY_BASE_SEPOLIA, salt, INIT_CODE_HASH);
      if (FACTORY_ARBITRUM_SEPOLIA && INIT_CODE_HASH) predictions.arbitrum_sepolia = getCreate2Address(FACTORY_ARBITRUM_SEPOLIA, salt, INIT_CODE_HASH);
      res.json({ predictions, entryPoint: ENTRY_POINT });
    } catch (e: any) {
      res.status(400).json({ error: e?.message || 'predict_failed' });
    }
  });

  // Predict using Aptos address by hashing to a 32-byte salt
  app.get('/api/evm/predict/by-address/:address', (req, res) => {
    try {
      const { address } = req.params;
      const saltHex = keccak256(Buffer.from(address.startsWith('0x') ? address.slice(2) : address, 'hex'));
      const salt = saltHex.startsWith('0x') ? saltHex.slice(2) : saltHex;
      const predictions: Record<string, string> = {};
      const paddedSalt = padBytes32(salt);
      if (FACTORY_SEPOLIA && INIT_CODE_HASH) predictions.sepolia = getCreate2Address(FACTORY_SEPOLIA, paddedSalt, INIT_CODE_HASH);
      if (FACTORY_BASE_SEPOLIA && INIT_CODE_HASH) predictions.base_sepolia = getCreate2Address(FACTORY_BASE_SEPOLIA, paddedSalt, INIT_CODE_HASH);
      if (FACTORY_ARBITRUM_SEPOLIA && INIT_CODE_HASH) predictions.arbitrum_sepolia = getCreate2Address(FACTORY_ARBITRUM_SEPOLIA, paddedSalt, INIT_CODE_HASH);
      res.json({ salt: paddedSalt, predictions, entryPoint: ENTRY_POINT });
    } catch (e: any) {
      res.status(400).json({ error: e?.message || 'predict_failed' });
    }
  });

  app.get('/api/profile/check-handle/:handle', async (req, res) => {
    const { handle } = req.params;
    if (!/^\w{3,20}$/.test(handle)) return res.status(400).json({ available: false, reason: 'invalid' });
    const exists = await Profile.findOne({ handle: handle.toLowerCase() }).lean();
    res.json({ available: !exists });
  });

  app.post('/api/profile/create', async (req, res) => {
    const parsed = createProfileSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const data = parsed.data;
    const handleKey = data.handle.toLowerCase();

    const exists = await Profile.findOne({ handle: handleKey }).lean();
    if (exists) return res.status(409).json({ error: 'handle_taken' });

    await Profile.create({ ...data, handle: handleKey });
    res.json({ ok: true });
  });

  app.get('/api/profile/:handle', async (req, res) => {
    const { handle } = req.params;
    const data = await Profile.findOne({ handle: handle.toLowerCase() }).lean();
    if (!data) return res.status(404).json({ error: 'not_found' });
    res.json(data);
  });

  app.get('/api/profile/by-address/:address', async (req, res) => {
    const { address } = req.params;
    const data = await Profile.findOne({ aptos_account_address: address }).lean();
    if (!data) return res.status(404).json({ error: 'not_found' });
    res.json(data);
  });

  app.listen(PORT, () => {
    console.log(`Profile API listening on :${PORT}`);
  });
}

start().catch((e) => {
  console.error(e);
  process.exit(1);
});
  app.put('/backup/:userId', async (req, res) => {
    try {
      const auth = req.headers.authorization || ''
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
      if (!token) return res.status(401).json({ error: 'missing_auth' })
      const client = new (require('google-auth-library').OAuth2Client)(process.env.GOOGLE_CLIENT_ID || '')
      await client.verifyIdToken({ idToken: token, audience: process.env.GOOGLE_CLIENT_ID || '' })
      const userId = String(req.params.userId)
      const bodyStr = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
      const buf = Buffer.from(bodyStr, 'utf8')
      if (MONGO_URI) {
        await (Backup as any).updateOne({ userId }, { blob: buf }, { upsert: true })
      }
      res.json({ ok: true })
    } catch (e: any) {
      res.status(400).json({ error: e?.message || 'backup_put_failed' })
    }
  })

  app.get('/backup/:userId', async (req, res) => {
    try {
      const auth = req.headers.authorization || ''
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
      if (!token) return res.status(401).json({ error: 'missing_auth' })
      const client = new (require('google-auth-library').OAuth2Client)(process.env.GOOGLE_CLIENT_ID || '')
      await client.verifyIdToken({ idToken: token, audience: process.env.GOOGLE_CLIENT_ID || '' })
      const userId = String(req.params.userId)
      if (MONGO_URI) {
        const doc = await (Backup as any).findOne({ userId }).lean()
        if (!doc) return res.status(404).send('not_found')
        return res.type('application/json').send(doc.blob)
      }
      res.status(404).send('not_found')
    } catch (e: any) {
      res.status(400).json({ error: e?.message || 'backup_get_failed' })
    }
  })
