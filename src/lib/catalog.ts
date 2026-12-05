export const categories = ['DeFi & Liquidity', 'Developer Tools', 'On-Chain Social & Games', 'Creator Pages', 'Other'] as const;
export type Category = typeof categories[number];
export type Entry = { name: string; category: Category; coordinate: string; pitch: string; source?: string; local?: true; address?: string; signer?: string; signature?: string; signedMessage?: string; discoveredBlock?: string; sharedObservedBlock?: string; metadataSource?: {path:string;sha256:string;block:string} };
export const catalog: Entry[] = [
  { name: 'Forgeout', category: 'Developer Tools', coordinate: '6.2.272.tape', pitch: 'Circuit optimization and equivalence checking for TapeOut builders.', source: 'https://github.com/davieslennox0/tapeout-forge' },
  { name: 'Fusebox', category: 'Developer Tools', coordinate: '15.2.272.tape', pitch: 'Circuit-based spending rules for autonomous agent wallets.', source: 'https://github.com/0xdopewilly/fusebox' },
  { name: 'TapeRelay Chat', category: 'On-Chain Social & Games', coordinate: '1388.2.265.tape', pitch: 'A chat demo for the TapeRelay file and messaging network.', source: 'https://www.taperelay.com/' },
  { name: 'ProofDrop', category: 'On-Chain Social & Games', coordinate: '1.2.413.tape', pitch: 'Verifiable giveaways with circuit-based draws and an on-chain proof page.', source: 'https://github.com/PhiBao/proofdrop' },
  { name: 'TapeID', category: 'DeFi & Liquidity', coordinate: '1.2.245.tape', pitch: 'A circuit tokenization interface published through DeWEB.', source: 'https://github.com/JogJohgoeg/tapeid' },
  { name: 'Tape Pool', category: 'DeFi & Liquidity', coordinate: '1.2.382.tape', pitch: 'A lending pool for TapeOut miners with circuit-based policies.', source: 'https://github.com/TapePool/TapePool-Dapp/' },
  { name: 'PeekBox', category: 'On-Chain Social & Games', coordinate: '1.2.339.tape', pitch: 'An ad-supported prize-box app on X Layer.', source: 'https://tape4fun.com/en/ecosystem.html' },
  { name: 'SnapVault', category: 'Creator Pages', coordinate: '10.2.6.tape', pitch: 'A creator platform for encrypted content and paid access.', source: 'https://tape4fun.com/en/ecosystem.html' },
  { name: 'TapeXCafé', category: 'On-Chain Social & Games', coordinate: '1.2.357.tape', pitch: 'A browser café-management game prototype.', source: 'https://tape4fun.com/en/ecosystem.html' },
  { name: 'YouTape', category: 'Creator Pages', coordinate: '1.2.416.tape', pitch: 'A toolkit for publishing and browsing film catalogs through DeWEB.', source: 'https://tape4fun.com/en/ecosystem.html' },
  { name: 'Dolphin Radar', category: 'Developer Tools', coordinate: '11.2.4.tape', pitch: 'TapeOut risk monitoring and alert dashboard.', source: 'https://tape4fun.com/en/ecosystem.html' },
  { name: 'SafeRouter Receipt Desk', category: 'Developer Tools', coordinate: '2.2.409.tape', pitch: 'Inspect signed AI service quotes and billing receipts.', source: 'https://tape4fun.com/en/ecosystem.html' },
];
