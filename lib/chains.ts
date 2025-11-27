import type { Chain } from 'wagmi/chains';

const defaultAmoyRpc =
  process.env.NEXT_PUBLIC_RPC_URL || 'https://rpc-amoy.polygon.technology';

export const polygonAmoy: Chain = {
  id: 80002,
  name: 'Polygon Amoy',
  network: 'polygon-amoy',
  nativeCurrency: {
    name: 'MATIC',
    symbol: 'MATIC',
    decimals: 18,
  },
  rpcUrls: {
    default: { http: [defaultAmoyRpc] },
    public: { http: [defaultAmoyRpc] },
  },
  blockExplorers: {
    default: {
      name: 'PolygonScan',
      url: 'https://amoy.polygonscan.com',
    },
  },
  testnet: true,
};

export const AMOY_CHAIN_ID_HEX = '0x13882';

