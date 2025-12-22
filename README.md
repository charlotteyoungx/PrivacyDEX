# PrivacyDEX

PrivacyDEX is a fixed-rate ETH → cZama swap powered by Zama FHEVM. Users receive confidential cZama balances on-chain
and can decrypt their own balances on demand without exposing values publicly.

## Table of Contents

- Overview
- Problem Statement
- Solution
- Advantages
- Key Features
- Tech Stack
- Architecture
- Contract Details
- Frontend Details
- Repository Structure
- Setup and Usage
- Tasks and Tests
- Deployment
- Frontend Configuration
- Limitations
- Future Roadmap
- License

## Overview

PrivacyDEX offers a clean on-chain path to convert ETH into cZama at a fixed 1 ETH = 1000 cZama rate while keeping
balances encrypted. The contracts run on Sepolia using Zama's FHEVM tooling, and the UI provides both encrypted views and
explicit user-controlled decryption.

## Problem Statement

Typical token swaps and balance views reveal user holdings and activity in plaintext. This creates privacy risks for
individual users and reduces confidentiality for the whole system. We want a simple, auditable swap experience while
keeping balances hidden by default.

## Solution

PrivacyDEX combines a fixed-rate swap contract with a confidential ERC-7984 token. The contract mints encrypted balances,
and the frontend integrates Zama's relayer-based decryption flow so users can view their own balances only when they
choose to decrypt.

## Advantages

- Privacy by default: balances are stored and queried as encrypted values.
- Deterministic pricing: a fixed 1 ETH = 1000 cZama exchange rate.
- On-demand disclosure: users explicitly sign an EIP-712 request to decrypt.
- Minimal UX friction: no complex order books or liquidity provisioning.
- Auditable flow: swap logic is small, deterministic, and easy to review.
- Clear separation of concerns between swap logic and confidential token logic.

## Key Features

- Fixed-rate swap contract that mints encrypted cZama on payment.
- Confidential token with encrypted balances and total supply.
- Reentrancy protection and owner-only ETH withdrawal.
- Frontend preview of expected cZama output via on-chain read.
- Decrypt button that reveals clear balances via the Zama relayer.
- RainbowKit wallet onboarding on Sepolia.

## Tech Stack

**Smart Contracts**
- Solidity 0.8.27
- Zama FHEVM libraries (`@fhevm/solidity`)
- ERC-7984 confidential token (`confidential-contracts-v91`)
- OpenZeppelin Ownable + ReentrancyGuard

**Tooling**
- Hardhat + hardhat-deploy
- TypeChain (ethers v6 types)
- Chai + Mocha tests
- Gas reporter + coverage

**Frontend**
- React + Vite + TypeScript
- viem for contract reads
- ethers v6 for contract writes
- wagmi + RainbowKit for wallet UX

## Architecture

1. **User sends ETH** to the swap contract.
2. **Swap contract** calculates cZama output at a fixed rate and mints encrypted tokens.
3. **Confidential token** stores balances as encrypted `euint64`.
4. **Frontend reads** encrypted balances using viem.
5. **Frontend decrypts** by creating a signed EIP-712 request and using the Zama relayer.

## Contract Details

### `ConfidentialZama`

- Confidential ERC-7984 token named `cZama` with symbol `cZAMA`.
- Encrypted balances and total supply.
- Owner assigns the minter (the swap contract).
- `mintTo` mints encrypted balances only from the authorized minter.

### `CZamaSwap`

- Fixed rate: `1 ETH = 1000 cZama`.
- Uses 6 decimal places for cZama base units.
- `swap(receiver)` mints encrypted tokens to the receiver (defaults to sender).
- `previewCZamaAmount` provides a pure rate preview.
- Owner can withdraw collected ETH.

## Frontend Details

- Reads encrypted balances and total supply from `ConfidentialZama`.
- Uses viem for read-only queries and ethers for transactions.
- Provides a "Decrypt my balance" action that signs a Zama relayer request.
- Only Sepolia is configured; the UI does not target local chains.
- Contract addresses and ABIs are stored in TypeScript (`ui/src/config/contracts.ts`).

## Repository Structure

```
contracts/            Smart contracts (CZamaSwap + ConfidentialZama)
deploy/               Hardhat deploy script
deployments/          Deployment artifacts (including Sepolia ABIs)
tasks/                Hardhat tasks (swap preview, swap, decrypt)
test/                 Contract tests
types/                TypeChain output
ui/                   React + Vite frontend
docs/                 Zama reference docs used by the project
```

## Setup and Usage

### Prerequisites

- Node.js 20+
- npm

### Install dependencies

```bash
npm install
cd ui
npm install
```

### Compile and test

```bash
npm run compile
npm run test
```

## Tasks and Tests

Run local tasks after deploying to a local node:

```bash
npx hardhat task:swap-preview --eth 0.1
npx hardhat task:swap --eth 0.1 --receiver 0xYourAddress
npx hardhat task:decrypt-czama --user 0xYourAddress
```

## Deployment

### Local node deployment

1. Start a local node (Hardhat or Anvil) on `http://localhost:8545`.
2. Deploy to the local node:

```bash
npx hardhat deploy --network anvil
```

### Sepolia deployment

Deployment uses a private key and Infura key configured via `.env` (Hardhat only).

```bash
npx hardhat deploy --network sepolia
```

Optional verification:

```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

## Frontend Configuration

1. Copy the ABI and deployed addresses from `deployments/sepolia/ConfidentialZama.json` and
   `deployments/sepolia/CZamaSwap.json`.
2. Paste them into `ui/src/config/contracts.ts`.
3. Start the UI:

```bash
cd ui
npm run dev
```

## Limitations

- Fixed exchange rate; no price discovery.
- cZama is minted on swap and not redeemable for ETH in the current design.
- Frontend requires Sepolia and the Zama relayer for decryption.

## Future Roadmap

- Add redemption flow for cZama → ETH at the same fixed rate.
- Integrate a safer admin console for withdrawals and minter rotations.
- Add more detailed swap analytics and history (still privacy-preserving).
- Improve UI with richer onboarding and error transparency.
- Extend to additional confidential assets beyond cZama.
- Add production-grade monitoring and alerting for swap contract events.

## License

BSD-3-Clause-Clear. See `LICENSE`.
