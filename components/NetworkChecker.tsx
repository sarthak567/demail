'use client';

import { useEffect, useState } from 'react';
import { useNetwork } from 'wagmi';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import { polygonAmoy, AMOY_CHAIN_ID_HEX } from '@/lib/chains';

export function NetworkChecker() {
  const { chain } = useNetwork();
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    if (chain && chain.id !== polygonAmoy.id) {
      setShowWarning(true);
    } else {
      setShowWarning(false);
    }
  }, [chain]);

  const handleSwitchNetwork = async () => {
    if (window.ethereum) {
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: AMOY_CHAIN_ID_HEX }],
        });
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
                  rpcUrls: [polygonAmoy.rpcUrls.default.http[0]],
                  blockExplorerUrls: ['https://amoy.polygonscan.com/'],
                },
              ],
            });
          } catch (addError) {
            console.error('Failed to add Polygon Amoy network:', addError);
          }
        }
      }
    }
  };

  if (!showWarning) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -100 }}
        className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-yellow-500 to-orange-500 text-white p-4 shadow-lg"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
            <div>
              <p className="font-semibold">Wrong Network Detected</p>
              <p className="text-sm opacity-90">
                DeMailX only works on Polygon Amoy Testnet. Please switch networks.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm">
              <WifiOff className="w-4 h-4" />
              <span>Current: {chain?.name || 'Unknown'}</span>
            </div>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSwitchNetwork}
              className="bg-white text-orange-600 px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 transition-colors flex items-center space-x-2"
            >
              <Wifi className="w-4 h-4" />
              <span>Switch to Polygon Amoy</span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
