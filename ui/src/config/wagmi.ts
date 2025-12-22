import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { createStorage, noopStorage } from 'wagmi';
import { sepolia } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'PrivacyDEX',
  projectId: 'a3f1bc6d93fa4a0e8975da44f9b6d2fe',
  chains: [sepolia],
  storage: createStorage({ storage: noopStorage }),
  ssr: false,
});
