import { sampleRef } from '@catalogue/content-dsl';
import type { ShopSamples } from '@shared/shop-samples';
import { BIKES } from './kits/bikes';

/** Browser fixtures only. The print shop and the bike workshop both work without a store. */
const shop: ShopSamples = {
  products: BIKES.map(({ handle, title, price, description }) => ({
    handle, title, description, price: String(price), currencyCode: 'USD',
    images: [{ assetId: sampleRef(`morrow-${handle}`) }]
  })),
  collections: [
    { handle: 'bikes', title: 'All bikes', image: { assetId: sampleRef('morrow-horizon') }, products: BIKES.map((bike) => bike.handle) },
    { handle: 'commuting', title: 'Commuting', image: { assetId: sampleRef('morrow-town') }, products: ['town', 'touring'] },
    { handle: 'long-rides', title: 'Long rides', image: { assetId: sampleRef('morrow-river-ride') }, products: ['touring', 'gravel'] }
  ]
};

/** Keep the destinations linked by Foldwell’s Home and service entries. The shared
 * footer covers five businesses, so it carries just the showcase navigation. */
export const VANTAGE_SHOWCASE = {
  shop,
  kitRoutes: ['/services/', '/guides/', '/quote/', '/privacy/'],
  footer: { tagline: '', contactHeading: '', contact: [] }
};
