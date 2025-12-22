import { useMemo, useState } from 'react';
import { useAccount, useReadContract } from 'wagmi';
import { parseEther } from 'viem';
import { Contract } from 'ethers';

import {
  CZAMA_DECIMALS,
  CZAMA_RATE_PER_ETH,
  CZAMA_SWAP_ABI,
  CZAMA_SWAP_ADDRESS
} from '../config/contracts';
import { useEthersSigner } from '../hooks/useEthersSigner';

type SwapCardProps = {
  onSwapComplete?: () => void;
};

const hasContracts = true;

const formatCzama = (value?: bigint) => {
  if (!value) return '0';
  const whole = Number(value / BigInt(CZAMA_DECIMALS));
  const fraction = Number(value % BigInt(CZAMA_DECIMALS)) / CZAMA_DECIMALS;
  return (whole + fraction).toLocaleString(undefined, { maximumFractionDigits: 4 });
};

export function SwapCard({ onSwapComplete }: SwapCardProps) {
  const { address, isConnecting } = useAccount();
  const signer = useEthersSigner();
  const [ethAmount, setEthAmount] = useState('0.1');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [isSwapping, setIsSwapping] = useState(false);

  const weiAmount = useMemo(() => {
    try {
      return parseEther(ethAmount || '0');
    } catch (err) {
      return 0n;
    }
  }, [ethAmount]);

  const { data: previewAmount, refetch: refetchPreview } = useReadContract({
    address: hasContracts && weiAmount > 0n ? (CZAMA_SWAP_ADDRESS as `0x${string}`) : undefined,
    abi: CZAMA_SWAP_ABI,
    functionName: 'previewCZamaAmount',
    args: hasContracts && weiAmount > 0n ? [weiAmount] : undefined,
    query: {
      enabled: hasContracts && weiAmount > 0n,
    },
  });

  const executeSwap = async () => {
    setError('');
    setStatus('');

    if (!hasContracts) {
      setError('Missing deployed contract addresses for Sepolia.');
      return;
    }

    if (!address) {
      setError('Connect a wallet to start swapping.');
      return;
    }

    if (weiAmount <= 0n) {
      setError('Enter a valid ETH amount.');
      return;
    }

    const signerResult = await signer;
    if (!signerResult) {
      setError('Wallet not ready yet.');
      return;
    }

    setIsSwapping(true);
    setStatus('Sending transaction...');

    try {
      const contract = new Contract(CZAMA_SWAP_ADDRESS, CZAMA_SWAP_ABI, signerResult);
      const tx = await contract.swap(address, { value: weiAmount });
      setStatus('Waiting for confirmation...');
      await tx.wait();
      setStatus('Swap confirmed on-chain.');
      onSwapComplete?.();
      await refetchPreview();
    } catch (swapError) {
      const message = swapError instanceof Error ? swapError.message : 'Swap failed';
      setError(message);
    } finally {
      setIsSwapping(false);
    }
  };

  const ratePreview = useMemo(() => {
    if (previewAmount && previewAmount > 0n) {
      return formatCzama(previewAmount);
    }
    if (weiAmount > 0n) {
      const rough = (Number(weiAmount) / 1e18) * Number(CZAMA_RATE_PER_ETH);
      return rough.toLocaleString(undefined, { maximumFractionDigits: 4 });
    }
    return '0';
  }, [previewAmount, weiAmount]);

  return (
    <div className="card">
      <div className="card-head">
        <p className="eyebrow">Swap</p>
        <h3>ETH → cZama</h3>
      </div>

      <div className="field">
        <div className="field-label">
          <span>ETH to spend</span>
          <span className="muted">1 ETH = {CZAMA_RATE_PER_ETH.toString()} cZama</span>
        </div>
        <input
          type="number"
          min="0"
          step="0.01"
          value={ethAmount}
          onChange={(e) => setEthAmount(e.target.value)}
          className="input"
          placeholder="0.0"
        />
      </div>

      <div className="field inline">
        <span className="label">You receive</span>
        <span className="value">{ratePreview} cZama</span>
      </div>

      <button
        type="button"
        className="primary"
        onClick={executeSwap}
        disabled={!address || isSwapping || !hasContracts || isConnecting}
      >
        {isSwapping ? 'Swapping...' : 'Swap now'}
      </button>

      {status && <p className="status success">{status}</p>}
      {error && <p className="status error">{error}</p>}
      {!hasContracts && (
        <p className="status warning">Deploy the contracts to Sepolia and update addresses to enable swaps.</p>
      )}
    </div>
  );
}
