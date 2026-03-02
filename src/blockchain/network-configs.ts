export const NETWORK_CONFIGS = {
  'arbitrum-sepolia': {
    chainId: 421614,
    rpcUrl: 'https://sepolia-rollup.arbitrum.io/rpc',
    contracts: {
      friendCards: '0x220adf35bDFF274f28C210fcBbf148F558A50C3d',
      cyberCatEngine: '0x4748FEB6Fb3335476154df7da978A48769509eF1',
      skillMarketplace: '0xDb6cB85689e8397f419b9287d9F2DFd695944fCC',
      questPaymaster: '0x6EC34b8287DC04b5f90c79DcCDD46A4Ea2C2813d',
      anywhereDoorReceiver: '0xE113928371eE978C5535702ef07690e12F83277C',
    },
  },
  'creditcoin-testnet': {
    chainId: 102031,
    rpcUrl: 'https://rpc.cc3-testnet.creditcoin.network',
    contracts: {
      friendCards: '0xE7e62f8Ca5a51D6bE567091B9340A4287DcfeB75',
      cyberCatEngine: '0x4B9BB9d553faEA260f8d69CB7F9Dd7503b0D8c3b',
      skillMarketplace: '0x816ce40dfB131d111F855260F681b2F465575620',
      questPaymaster: '0x4F912a0dEaa24a67831bd933c8aA26b6ED272608',
      anywhereDoorReceiver: '', // Set after deployment
    },
  },
} as const;

export type NetworkName = keyof typeof NETWORK_CONFIGS;
