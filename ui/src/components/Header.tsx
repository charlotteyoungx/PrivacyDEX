import { ConnectButton } from '@rainbow-me/rainbowkit';
import '../styles/Header.css';

export function Header() {
  return (
    <header className="header">
      <div className="header-container">
        <div className="logo-mark">cZ</div>
        <div>
          <p className="eyebrow">PrivacyDEX</p>
          <h1 className="title">Confidential swaps powered by Zama</h1>
        </div>
        <ConnectButton />
      </div>
    </header>
  );
}
