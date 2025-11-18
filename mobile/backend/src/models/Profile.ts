import mongoose from 'mongoose';

const ProfileSchema = new mongoose.Schema(
  {
    handle: { type: String, unique: true, index: true, required: true },
    aptos_account_address: { type: String, required: true },
    aptos_salt: { type: String, required: true },
    evm_addresses: { type: Map, of: String, required: true },
    solana_address: { type: String, required: false },
  },
  { timestamps: true }
);

export type ProfileDoc = mongoose.InferSchemaType<typeof ProfileSchema> & { _id: mongoose.Types.ObjectId };

export const Profile = mongoose.model('Profile', ProfileSchema);
