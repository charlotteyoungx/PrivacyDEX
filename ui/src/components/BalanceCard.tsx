import { useEffect, useMemo, useState } from 'react';
import { useAccount, useReadContract } from 'wagmi';

import {
  CONFIDENTIAL_ZAMA_ABI,
  CONFIDENTIAL_ZAMA_ADDRESS,
  CZAMA_DECIMALS
} from '../config/contracts';
import { useEthersSigner } from '../hooks/useEthersSigner';
import { useZamaInstance } from '../hooks/useZamaInstance';

type BalanceCardProps = {
  refreshKey: number;
};

const hasContracts = true;

const formatHandle = (handle?: string | bigint) => {
  if (!handle) return '—';
  const raw = handle.toString();
  return `${raw.slice(0, 10)}...${raw.slice(-6)}`;
};

export function BalanceCard({ refreshKey }: BalanceCardProps) {
  const { address } = useAccount();
  const signer = useEthersSigner();
  const { instance, isLoading: zamaLoading, error: zamaError } = useZamaInstance();

  const [decryptedBalance, setDecryptedBalance] = useState<number | null>(null);
  const [decryptedSupply, setDecryptedSupply] = useState<number | null>(null);
  const [decrypting, setDecrypting] = useState(false);
  const [decryptError, setDecryptError] = useState('');

  const {
    data: encryptedBalance,
    refetch: refetchBalance,
    isFetching: balanceLoading,
  } = useReadContract({
    address: hasContracts && address ? (CONFIDENTIAL_ZAMA_ADDRESS as `0x${string}`) : undefined,
    abi: CONFIDENTIAL_ZAMA_ABI,
    functionName: 'confidentialBalanceOf',
    args: address && hasContracts ? [address] : undefined,
    query: {
      enabled: !!address && hasContracts,
    },
  });

  const { data: encryptedSupply, refetch: refetchSupply } = useReadContract({
    address: hasContracts ? (CONFIDENTIAL_ZAMA_ADDRESS as `0x${string}`) : undefined,
    abi: CONFIDENTIAL_ZAMA_ABI,
    functionName: 'confidentialTotalSupply',
    query: {
      enabled: hasContracts,
    },
  });

  useEffect(() => {
    if (refreshKey > 0) {
      refetchBalance?.();
      refetchSupply?.();
      setDecryptedBalance(null);
    }
  }, [refreshKey, refetchBalance, refetchSupply]);

  const decryptValues = async () => {
    setDecryptError('');

    if (!hasContracts) {
      setDecryptError('Deployments missing for Sepolia.');
      return;
    }

    if (!instance || !address || !encryptedBalance) {
      setDecryptError('Connect a wallet and wait for the encryption service.');
      return;
    }

    const signerResult = await signer;
    if (!signerResult) {
      setDecryptError('Wallet not ready yet.');
      return;
    }

    setDecrypting(true);

    try {
      const keypair = instance.generateKeypair();
      const pairs = [
        {
          handle: encryptedBalance,
          contractAddress: CONFIDENTIAL_ZAMA_ADDRESS,
        },
      ];

      if (encryptedSupply) {
        pairs.push({
          handle: encryptedSupply,
          contractAddress: CONFIDENTIAL_ZAMA_ADDRESS,
        });
      }

      const startTimeStamp = Math.floor(Date.now() / 1000).toString();
      const durationDays = '10';
      const contractAddresses = [CONFIDENTIAL_ZAMA_ADDRESS];

      const eip712 = instance.createEIP712(keypair.publicKey, contractAddresses, startTimeStamp, durationDays);
      const signature = await signerResult.signTypedData(
        eip712.domain,
        { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
        eip712.message
      );

      const result = await instance.userDecrypt(
        pairs,
        keypair.privateKey,
        keypair.publicKey,
        signature.replace('0x', ''),
        contractAddresses,
        address,
        startTimeStamp,
        durationDays
      );

      const clearBalance = result[encryptedBalance as string];
      const clearSupply = encryptedSupply ? result[encryptedSupply as string] : undefined;

      if (clearBalance !== undefined) {
        setDecryptedBalance(Number(clearBalance) / CZAMA_DECIMALS);
      }

      if (clearSupply !== undefined) {
        setDecryptedSupply(Number(clearSupply) / CZAMA_DECIMALS);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to decrypt balance.';
      setDecryptError(message);
    } finally {
      setDecrypting(false);
    }
  };

  const ready = useMemo(() => !!address && hasContracts, [address]);

  return (
    <div className="card">
      <div className="card-head">
        <p className="eyebrow">Balances</p>
        <h3>Your cZama</h3>
      </div>

      <div className="field inline">
        <span className="label">Encrypted balance</span>
        <span className="value mono">{balanceLoading ? 'Loading...' : formatHandle(encryptedBalance as string)}</span>
      </div>

      <div className="field inline">
        <span className="label">Encrypted total supply</span>
        <span className="value mono">{formatHandle(encryptedSupply as string)}</span>
      </div>

      <button
        type="button"
        className="secondary"
        onClick={decryptValues}
        disabled={!ready || decrypting || zamaLoading}
      >
        {decrypting ? 'Decrypting...' : 'Decrypt my balance'}
      </button>

      {decryptedBalance !== null && (
        <div className="pill success">
          <div>
            <p className="pill-title">Clear balance</p>
            <p className="pill-value">{decryptedBalance.toLocaleString(undefined, { maximumFractionDigits: 4 })} cZama</p>
          </div>
          {decryptedSupply !== null && (
            <div>
              <p className="pill-title muted">Circulating supply</p>
              <p className="pill-value muted">
                {decryptedSupply.toLocaleString(undefined, { maximumFractionDigits: 2 })} cZama
              </p>
            </div>
          )}
        </div>
      )}

      {decryptError && <p className="status error">{decryptError}</p>}
      {!ready && <p className="status warning">Connect a wallet and configure Sepolia addresses to view balances.</p>}
      {zamaError && <p className="status warning">{zamaError}</p>}
    </div>
  );
}
