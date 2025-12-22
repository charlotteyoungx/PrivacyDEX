import { useState } from 'react';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';

import { BalanceCard } from './components/BalanceCard';
import { Header } from './components/Header';
import { SwapCard } from './components/SwapCard';
import { config } from './config/wagmi';
import './App.css';

const queryClient = new QueryClient();

function App() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider locale="en">
          <div className="page">
            <Header />
            <main className="content">
              <section className="hero">
                <div>
                  <p className="eyebrow">Encrypted settlement</p>
                  <h2 className="headline">Swap ETH into cZama and keep your balances private</h2>
                  <p className="subhead">
                    cZama is fully confidential thanks to fhEVM. Mint it with ETH, verify encrypted balances, and decrypt
                    them on-demand with your keys.
                  </p>
                  <div className="pills">
                    <span className="pill">1 ETH → 1000 cZama</span>
                    <span className="pill ghost">Reads via viem, writes via ethers</span>
                    <span className="pill ghost">Network: Sepolia</span>
                  </div>
                </div>
              </section>

              <div className="grid two">
                <SwapCard onSwapComplete={() => setRefreshKey((value) => value + 1)} />
                <BalanceCard refreshKey={refreshKey} />
              </div>

              <div className="info-grid">
                <div className="card muted">
                  <p className="eyebrow">Zero-knowledge UX</p>
                  <h4>Encrypted handles everywhere</h4>
                  <p className="muted-text">
                    Balances stay encrypted on-chain. We surface the ciphertext so you always know what was returned,
                    then let you decrypt locally through the Zama relayer.
                  </p>
                </div>
                <div className="card muted">
                  <p className="eyebrow">Deployment</p>
                  <h4>Use Sepolia only</h4>
                  <p className="muted-text">
                    The interface is locked to Sepolia. Once the swap and token are deployed, drop the live addresses
                    into <code className="mono">ui/src/config/contracts.ts</code> to go live.
                  </p>
                </div>
                <div className="card muted">
                  <p className="eyebrow">Decrypt controls</p>
                  <h4>Wallet-signed access</h4>
                  <p className="muted-text">
                    Decryption requests require an EIP-712 signature. Nothing is stored in localStorage; everything
                    flows through the fhEVM relayer with your consent.
                  </p>
                </div>
              </div>
            </main>
          </div>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default App;
