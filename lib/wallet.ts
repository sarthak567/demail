import { createConfig, configureChains } from 'wagmi';
import { publicProvider } from 'wagmi/providers/public';
import { jsonRpcProvider } from 'wagmi/providers/jsonRpc';
import { MetaMaskConnector } from 'wagmi/connectors/metaMask';
import { WalletConnectConnector } from 'wagmi/connectors/walletConnect';
import { InjectedConnector } from 'wagmi/connectors/injected';
import { polygonAmoy, AMOY_CHAIN_ID_HEX } from '@/lib/chains';

const amoyRpcUrl = polygonAmoy.rpcUrls.default.http[0];

// Configure chains and providers (Polygon Amoy testnet only)
const { chains, publicClient, webSocketPublicClient } = configureChains(
  [polygonAmoy],
  [
    jsonRpcProvider({
      rpc: (chain) => {
        if (chain.id === polygonAmoy.id) {
          return { http: amoyRpcUrl };
        }
        return null;
      },
    }),
    publicProvider(),
  ]
);

// Create wagmi config
export const wagmiConfig = createConfig({
  autoConnect: true,
  connectors: [
    new MetaMaskConnector({
      chains,
      options: {
        shimDisconnect: true,
      },
    }),
    new InjectedConnector({
      chains,
      options: {
        name: 'OKX Wallet',
        shimDisconnect: true,
      },
    }),
    new WalletConnectConnector({
      chains,
      options: {
        projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '',
        metadata: {
          name: 'DeMailX',
          description: 'Decentralized Email System',
          url: 'https://demailx.com',
          icons: ['https://demailx.com/icon.png'],
        },
      },
    }),
  ],
  publicClient,
  webSocketPublicClient,
});

export { chains };

// Wallet connection utilities
export class WalletService {
  private static instance: WalletService;

  public static getInstance(): WalletService {
    if (!WalletService.instance) {
      WalletService.instance = new WalletService();
    }
    return WalletService.instance;
  }

  /**
   * Check if MetaMask is installed
   */
  isMetaMaskInstalled(): boolean {
    return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
  }

  /**
   * Check if OKX Wallet is installed
   */
  isOKXInstalled(): boolean {
    return typeof window !== 'undefined' && typeof window.okxwallet !== 'undefined';
  }

  /**
   * Get available wallets
   */
  getAvailableWallets(): Array<{
    name: string;
    id: string;
    icon: string;
    installed: boolean;
    downloadUrl?: string;
  }> {
    return [
      {
        name: 'MetaMask',
        id: 'metamask',
        icon: '/icons/metamask.svg',
        installed: this.isMetaMaskInstalled(),
        downloadUrl: 'https://metamask.io/download/',
      },
      {
        name: 'OKX Wallet',
        id: 'okx',
        icon: '/icons/okx.svg',
        installed: this.isOKXInstalled(),
        downloadUrl: 'https://www.okx.com/web3',
      },
      {
        name: 'WalletConnect',
        id: 'walletconnect',
        icon: '/icons/walletconnect.svg',
        installed: true, // Always available
      },
    ];
  }

  /**
   * Switch to Polygon Amoy testnet (primary network for DeMailX)
   */
  async switchToAmoy(): Promise<boolean> {
    if (!window.ethereum) return false;

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: AMOY_CHAIN_ID_HEX }],
      });
      return true;
    } catch (switchError: any) {
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: AMOY_CHAIN_ID_HEX,
                chainName: 'Polygon Amoy',
                nativeCurrency: {
                  name: 'MATIC',
                  symbol: 'MATIC',
                  decimals: 18,
                },
                rpcUrls: [amoyRpcUrl],
                blockExplorerUrls: ['https://amoy.polygonscan.com/'],
              },
            ],
          });
          return true;
        } catch (addError) {
          console.error('Failed to add Polygon Amoy network:', addError);
          return false;
        }
      }
      console.error('Failed to switch to Polygon Amoy network:', switchError);
      return false;
    }
  }


  /**
   * Get network name from chain ID
   */
  getNetworkName(chainId: number): string {
    const networks: { [key: number]: string } = {
      1: 'Ethereum Mainnet',
      137: 'Polygon Mainnet',
      80002: 'Polygon Amoy',
      1337: 'Localhost',
    };
    return networks[chainId] || 'Unknown Network';
  }

  /**
   * Check if current network is supported (Polygon Amoy testnet only)
   */
  isSupportedNetwork(chainId: number): boolean {
    return [80002, 1337].includes(chainId);
  }

  /**
   * Format wallet address for display
   */
  formatAddress(address: string, length: number = 4): string {
    if (!address) return '';
    return `${address.slice(0, 2 + length)}...${address.slice(-length)}`;
  }

  /**
   * Get wallet balance in MATIC
   */
  async getBalance(address: string, provider: any): Promise<string> {
    try {
      const balance = await provider.getBalance(address);
      return (parseFloat(balance.toString()) / 1e18).toFixed(4);
    } catch (error) {
      console.error('Failed to get balance:', error);
      return '0.0000';
    }
  }

  /**
   * Sign message with wallet
   */
  async signMessage(message: string, signer: any): Promise<string> {
    try {
      return await signer.signMessage(message);
    } catch (error) {
      console.error('Failed to sign message:', error);
      throw new Error('Failed to sign message');
    }
  }

  /**
   * Verify signed message
   */
  async verifyMessage(message: string, signature: string, address: string): Promise<boolean> {
    try {
      const { ethers } = await import('ethers');
      const recoveredAddress = ethers.verifyMessage(message, signature);
      return recoveredAddress.toLowerCase() === address.toLowerCase();
    } catch (error) {
      console.error('Failed to verify message:', error);
      return false;
    }
  }

  /**
   * Request account access (legacy method)
   */
  async requestAccounts(): Promise<string[]> {
    if (!window.ethereum) throw new Error('No wallet found');

    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });
      return accounts;
    } catch (error) {
      console.error('Failed to request accounts:', error);
      throw new Error('Failed to connect wallet');
    }
  }

  /**
   * Get current accounts
   */
  async getAccounts(): Promise<string[]> {
    if (!window.ethereum) return [];

    try {
      const accounts = await window.ethereum.request({
        method: 'eth_accounts',
      });
      return accounts;
    } catch (error) {
      console.error('Failed to get accounts:', error);
      return [];
    }
  }

  /**
   * Listen for account changes
   */
  onAccountsChanged(callback: (accounts: string[]) => void): void {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', callback);
    }
  }

  /**
   * Listen for chain changes
   */
  onChainChanged(callback: (chainId: string) => void): void {
    if (window.ethereum) {
      window.ethereum.on('chainChanged', callback);
    }
  }

  /**
   * Remove wallet event listeners
   */
  removeListeners(): void {
    if (window.ethereum) {
      window.ethereum.removeAllListeners('accountsChanged');
      window.ethereum.removeAllListeners('chainChanged');
    }
  }

  /**
   * Check if wallet is connected
   */
  async isConnected(): Promise<boolean> {
    const accounts = await this.getAccounts();
    return accounts.length > 0;
  }

  /**
   * Disconnect wallet (clear local state)
   */
  disconnect(): void {
    // Clear any local storage or state
    if (typeof window !== 'undefined') {
      localStorage.removeItem('wagmi.connected');
      localStorage.removeItem('wagmi.wallet');
    }
  }
}

// Global wallet interface extensions
declare global {
  interface Window {
    ethereum?: any;
    okxwallet?: any;
  }
}
