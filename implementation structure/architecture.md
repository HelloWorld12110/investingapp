Self-Custodial Crypto App — Architecture

Approach chosen: Encrypted deterministic EVM keys derived from Aptos Keyless identity, with Keyless-
backed recovery and optional encrypted cloud backup. This document is written for product and
engineering stakeholders who need a clear, copy-ready architecture and implementation checklist. Technical
details are explained in plain language.

Contents
Goals & constraints
High-level architecture diagram
Component descriptions
Detailed flows (onboarding, deposit, trade, withdraw, recovery)
Sequence diagrams (Mermaid) and flowcharts
Data & storage model
Relayer / keeper responsibilities
Security & threat model
Operational checklist
Implementation milestones & rollout plan
Appendix: sample message formats, API endpoints, and checklist for audits

 Goals & constraints
Primary goal: Give users a seamless, gasless-feel experience to buy/sell crypto (USDC native) across
chains while keeping the product self-custodial — users control keys, but do not have to manage
seed phrases.
Key constraints:
No raw private keys stored in plaintext by the server.
Fast UX for onboarding: social logins (Google/Apple) via Aptos Keyless.
Deterministic EVM keys generated from Aptos Keyless salt so deposit addresses are reproducible.
Encrypted backups to support device recovery without the server holding usable keys.
Use Circle CCTP for native USDC bridging where possible

High-level architecture diagram (textual)
User app (mobile) — runs Keyless login, generates deterministic EVM key locally, encrypts key,
stores encrypted blob locally and optionally uploads encrypted backup to your server.
Backend services
Auth & Keyless integration: validate Keyless tokens/attestations; orchestrate backup retrieval on
login.
Keeper/Relayer fleet: monitor deposits, perform CCTP bridging, execute swaps on destination
chains.
Paymaster / Bundler: pay gas on behalf of users for EVM smart-wallet interactions when needed.
Swap engine / Pricing: off-chain aggregator for best price across chains and DEXes.
Monitoring & Risk: alerts, throttles, emergency freeze.
Blockchains
Aptos (native USDC & Keyless identity)
EVM chains (Arbitrum, Optimism, Ethereum L1, etc.)
Third parties
Circle CCTP
DEX aggregators / individual DEX contracts
OIDC providers used by Keyless (Google/Apple)



 Component descriptions
Mobile App (iOS / Android)
Keyless login module: Implements Aptos Keyless SDK flows for account creation and login.
Deterministic key derivation: Uses the Keyless salt + app-specific derivation path to produce one or
more EVM private keys on-device.
Local encryption & secure storage: Encrypt the derived EVM private key with a device key (Secure
Enclave / Keystore) and an optional user PIN.
Encrypted backup uploader: Uploads only the encrypted key blob to your backend (blob is not
usable without the Keyless attestation and device secrets).
Transaction UI & signing: When the user approves an action, the app uses the decrypted private
key to sign messages/transactions.
Backend services
Auth & Recovery Service
Verifies Aptos Keyless tokens and issues short-lived session tokens for the app.
Provides encrypted backup blob on demand to authenticated clients.
Keeper / Relayer Service
Watches deposit addresses on supported chains.
On deposit detection, uses CCTP or bridging logic to move USDC to Aptos-native USDC.
Executes cross-chain transfers and coordinates swaps when user initiates trades (bridge → swap →
optionally bridge back).
Swap Engine / Aggregator
Queries DEXes on destination chains for best price and routes.
Performs simulation and returns expected price + slippage to user for confirmation.
Paymaster / Bundler
Sponsors gas for specific user-initiated EVM transactions (if using smart-wallets / ERC-4337) or funds
relayer transactions when using user-signed transactions.
Monitoring & Risk
Monitors transaction statuses, unusual patterns, front-running, and keeps emergency stop
capability.

Storage & DB
Minimal sensitive data storage: store Keyless account identifiers, encrypted blobs, non-sensitive
metadata, deposit addresses mapping, transaction logs, keeper state.
DO NOT store plaintext private keys on servers


 Detailed flows (plain-language)
Flow A — User Onboarding (first device)
User opens the app and taps "Sign up".
App calls Aptos Keyless SDK (choose Google/Apple sign-in) — Keyless creates an Aptos account and
returns a salt or jws token.
App computes EVM private key using deterministic derivation: EVM_key = KDF(salt, app_id,
chain_id) (this happens on the device only).
App encrypts the EVM_key using device secure storage and optional PIN; writes encrypted blob to
local storage.
App uploads encrypted blob to backend as a backup, along with Keyless account identifier (the
server never sees the decrypted key).
App shows user their wallet UI — balances will be initially empty until a deposit.
Flow B — Deposit USDC (any chain)
Backend precomputes or derives deterministic deposit addresses (EVM addresses) for each user on
supported EVM chains.
User sends USDC to any of those deposit addresses or to Aptos native USDC address.
Keeper detects deposit on-chain and triggers bridging to Aptos via CCTP for EVM→Aptos flows. If
deposit was to Aptos already, nothing to bridge.
User's balance in the app updates to show USDC available on Aptos.
Flow C — Trade (user wants to buy UNI with best price on Arbitrum)
User opens trade UI, requests to buy UNI for X USDC.
Swap engine queries DEXes across supported chains and finds Arbitrum gives best price.
App shows price + estimated bridge time and requests confirmation.
On confirm, backend instructs keeper: bridge user's USDC from Aptos → Arbitrum via CCTP.
Once Arbitrum USDC arrives, keeper executes swap on chosen DEX to buy UNI.
Resulting UNI can either be kept on Arbitrum smart-wallet address or bridged back to Aptos
(depending on UX choice). App updates balances accordingly.
Flow D — Withdraw to external wallet / fiat
User requests withdraw to external EVM address or to fiat on-ramp.
If withdraw to EVM address, keeper moves tokens (bridge if needed) and sends to the external
address; user must confirm via app.
For fiat, integrate KYC on-ramps and transfer USDC to payment processor (observe compliance
rules).

Flow E — Device loss / Recovery
User installs app on a new device and selects "Restore".
User logs in with Keyless (Google/Apple) — Keyless proves identity to the backend.
Backend authorizes and returns encrypted key blob for that Keyless account.
App decrypts blob using secure channel (may need user PIN or OTP) and restores EVM private key.
Wallet is restored and can transact.


Sequence diagrams and flowcharts

Sequence diagram: Onboarding & Recovery (Mermaid)
sequenceDiagram
participant User
participant MobileApp
participant Keyless
participant Backend
User->>MobileApp: Tap Sign Up
MobileApp->>Keyless: OIDC flow (Google/Apple)
Keyless-->>MobileApp: Keyless attestation + salt
MobileApp->>MobileApp: Derive EVM key locally
MobileApp->>MobileApp: Encrypt key in secure storage
MobileApp->>Backend: Upload encrypted backup blob + Keyless ID
Backend-->>MobileApp: Acknowledge

Sequence diagram: Deposit & Consolidation
sequenceDiagram
participant User
participant ChainA as EVM
participant Keeper
participant Aptos
User->>ChainA: Send USDC to deposit address
ChainA-->>Keeper: Detects deposit (event)
Keeper->>CircleCCTP: Initiate CCTP transfer to Aptos
CircleCCTP-->>Aptos: USDC minted on Aptos (native)
Keeper->>Backend: Notify deposit complete
Backend-->>MobileApp: Update user balance
Flowchart: Trade (high-level)
flowchart TD
A[User requests trade: USDC -> UNI] --> B{Find best chain & DEX}
B -->|Arbitrum best| C[Bridge USDC Aptos -> Arbitrum]
C --> D[Execute swap on Arbitrum DEX]
D --> E{Return UNI}
E -->|Keep on Arbitrum| F[Update balance]
E -->|Bridge back to Aptos| G[Bridge UNI -> Aptos]
G --> F

Data & storage model (what you store & what you don't)
You store: - Keyless account identifiers / user profile (not private keys). - Mapping: user_id → deterministic
deposit addresses (on-chain addresses derived from key derivation scheme). - Encrypted key backup blobs
(ciphertext only) associated with Keyless ID. - Transaction logs, swap receipts, keeper job states, monitoring
telemetry.
You must never store (server-side): - Plaintext EVM private keys or unencrypted key material. -
Unencrypted user recovery phrases.
Backup blob content (encrypted): - EVM private key(s) (binary), derivation metadata (app_id, chain ids),
versioning and timestamp, HMAC for integrity.

7) Relayer / keeper responsibilities (detailed)
Deposit watcher: scan supported chains for incoming deposits to user addresses. When found,
validate token contract and amount.
CCTP bridge operator: call Circle CCTP flows to move native USDC into Aptos or out to EVM when
requested.
Swap executor: execute swap transactions on destination chains using DEX aggregator contracts;
sign transactions using keeper hot-wallets (these are separate from user wallets).
Gas sponsor coordinator: when user-signed actions require on-chain submission, coordinate
paymaster funding or relay signed transactions.
Risk checks: verify transaction sanity, maximum slippage thresholds, per-user rate limits, and detect
anomalous behavior.


8) Security & threat model (practical)
Threats & mitigations - Stolen OIDC account (user side): encourage/enforce MFA with OIDC providers;
allow optional recovery code printed/held offline by user. - Server compromise (encrypted backups):
backups are ciphertext; without Keyless attestation + device secrets they should be unusable. Rotate
encryption schema & perform regular pen tests. - Keeper compromise: limit keeper privileges, segregate
keys used by keepers with strict access controls, monitor tx patterns, and have multi-sig critical actions. -
Bridge & CCTP risks: rely on Circle docs and audited contracts; keep emergency freeze capability and cap per-job amounts initially. - Replay / double-spend during bridging: include nonce/timestamps, wait for
required finality on source chain.
Audit & testing - Audit client encryption code, backup upload/restore flows, keeper bridge logic, and any smart contract code (if using smart wallets/paymasters in later phases).


 Operational checklist (pre-launch)
Implement KYC/AML for fiat rails.
Setup monitoring dashboards (chain watchers, keeper throughput, error rates).
Quarterly key rotation for keeper hot wallets; hardware wallets for multisig where applicable.
Pre-fund liquidity pools or temporary lending to reduce user wait times for bridging (optional;
requires capital).
Emergency pause mechanism in keeper and backend.


10) Implementation milestones & rollout plan
Phase 0 — Prototype (4–6 weeks) - Build a minimal mobile app: Keyless login + deterministic key
derivation + local encryption. - Backend: store encrypted blob + mapping for deposit addresses; simple
deposit watcher for one EVM chain + Aptos. - Keeper: proof-of-concept to move USDC from EVM to Aptos via
CCTP for testnet.
Phase 1 — MVP (2–3 months) - Add swap engine with one production DEX on Arbitrum. - Add paymaster/
gasless flow for common operations. - Add encrypted backup and recovery flows. - Internal security audit.
Phase 2 — Production & scale (3–6 months) - Add more chains, DEX aggregation, robust relayer fleet, rate
limiting, monitoring, and external audit. - Consider MPC or cross-chain attestation R&D as long-term
replacement for backup-based recovery.

 Appendix: sample message formats & API endpoints (example)
API: POST /api/backup/upload — uploads encrypted backup blob - Body: { keyless_id: string,
encrypted_blob: base64, blob_version: int, timestamp: iso }
API: GET /api/backup/download?keyless_id=... — returns encrypted blob (requires Keyless token
attached)
Keeper webhook callback: POST /api/keeper/notify with payload: `{ user_id, chain, tx_hash,
amount, token, status }
•
•
•
•
•
6
Closing notes
This document is intentionally practical and implementation-oriented while avoiding low-level cryptographic
plumbing. It is ready for copy into a product specification or to hand off to your engineering team. If you
want, I can now:
Convert the Mermaid diagrams to PNG/SVG flowcharts for embedding in a pitch deck.
Produce a one-page investor-friendly diagram + TL;DR.
Expand the appendix with exact call sequences for Circle CCTP and sample keeper pseudocode.
Tell me which you want next.
