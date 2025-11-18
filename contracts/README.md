Contracts (ERC-4337 Testnet/Mainnet)

Overview
- This folder contains audited ERC-4337 components via `@account-abstraction/contracts`: `SimpleAccount` and `SimpleAccountFactory`, alongside a minimal generic `AccountFactory`.
- Use `SimpleAccountFactory` to deterministically predict and deploy 4337 smart accounts via CREATE2 with the canonical `EntryPoint`.

Requirements
- Node.js 18+
- An RPC provider (Infura/Alchemy/etc.) for: Ethereum Sepolia, Base Sepolia, Polygon Amoy, Arbitrum Sepolia.
- A funded deployer private key for testnets.
- The `EntryPoint` address per network (set `ENTRY_POINT` in `.env`).

Setup
1) Copy `.env.example` to `.env` and fill:
   - `SEPOLIA_RPC_URL`, `BASE_SEPOLIA_RPC_URL`, `POLYGON_AMOY_RPC_URL`, `ARBITRUM_SEPOLIA_RPC_URL`
   - `DEPLOYER_PK` (0x-hex private key)
   - `OWNER_ADDRESS` (address that will own `SimpleSmartAccount`)
2) Install and build:
   - `npm install`
   - `npm run build`

Deploy SimpleAccountFactory (per chain)
- Set `ENTRY_POINT` in `.env` (canonical v0.6 `EntryPoint` is commonly `0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789` across many networks; verify per chain).
- Example: `npx hardhat run scripts/deploySimpleAccountFactory.ts --network base-sepolia`
- Repeat for: `sepolia`, `polygon-amoy`, `arbitrum-sepolia`
- Record the printed `SimpleAccountFactory` address for each chain.

Compute initCodeHash (4337)
- `ENTRY_POINT` determines the constructor argument for `SimpleAccount`.
- Run: `npx hardhat run scripts/computeInitCodeHash.ts`
- Record the printed `initCodeHash`.

Predict Smart Account Address (off-chain)
- Given: `factoryAddress` (SimpleAccountFactory), `initCodeHash` (SimpleAccount entrypoint), and a 32-byte `salt`.
- Formula (in app): `getCreate2Address(factory, salt, initCodeHash)`.
- `salt` should be a keccak256 of user-specific data (we use the app salt derived from Keyless auth).

Security Notes
- Factories are stateless and do not custody funds.
- CREATE2 addresses are deterministic: given factory + salt + initCodeHash, anyone can deploy to the predicted address with the same initCode.
- `SimpleAccountFactory` uses `SimpleAccount` and sets the owner via an initializer after deployment. Transactions are validated by the `EntryPoint` (ERC-4337).
- For advanced setups (session keys/plugins), you can use Kernel or Safe with 4337 modules later without changing the CREATE2 prediction approach.

Mainnet
- The same code works on mainnet. Provide mainnet RPC URLs and deploy to Base/Ethereum/Polygon/Arbitrum mainnets.
- Then set `EVM_CHAINSET` to `mainnet` in `mobile/app.json` and fill the `EVM_CHAINS_MAINNET` values.