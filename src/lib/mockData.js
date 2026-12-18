export const DATA_VERSION = 1

export const DEMO_BUYER_ID = 'buyer-demo'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Phase 1 seed data — exactly 8 listings:
 *  - Maize from Narok (2)
 *  - Beans from Meru (2)
 *  - Green Grams from Meru (2)
 *  - Pishori Rice from Mwea (2)
 *
 * Timestamps are relative to "now" so every listing falls inside the 7-day
 * window used for the price-vs-average calculation.
 */
export function createSeedData(now = Date.now()) {
  const daysAgo = (days) => new Date(now - days * DAY_MS).toISOString()

  const sellers = [
    {
      id: 'seller-narok-1',
      phone: '+254712100101',
      role: 'seller',
      shop_name: 'Sankale Grain Farm',
      location: 'Narok',
      rating_avg: 4.8,
      rating_count: 24,
    },
    {
      id: 'seller-narok-2',
      phone: '+254712100102',
      role: 'seller',
      shop_name: 'Mama Naserian Cereals',
      location: 'Narok',
      rating_avg: 4.5,
      rating_count: 12,
    },
    {
      id: 'seller-meru-1',
      phone: '+254712100103',
      role: 'seller',
      shop_name: 'Mwangi Highlands Farm',
      location: 'Meru',
      rating_avg: 4.7,
      rating_count: 31,
    },
    {
      id: 'seller-meru-2',
      phone: '+254712100104',
      role: 'seller',
      shop_name: 'Ntugi Beans Cooperative',
      location: 'Meru',
      rating_avg: 4.3,
      rating_count: 18,
    },
    {
      id: 'seller-mwea-1',
      phone: '+254712100105',
      role: 'seller',
      shop_name: 'Mwea Pishori Growers',
      location: 'Mwea',
      rating_avg: 4.9,
      rating_count: 42,
    },
    {
      id: 'seller-mwea-2',
      phone: '+254712100106',
      role: 'seller',
      shop_name: 'Kangai Rice Mill',
      location: 'Mwea',
      rating_avg: 4.4,
      rating_count: 15,
    },
  ]

  const buyer = {
    id: DEMO_BUYER_ID,
    phone: '+254712345678',
    role: 'buyer',
    shop_name: 'Nyeri Corner Shop (Demo)',
    location: 'Nyeri',
    rating_avg: 0,
    rating_count: 0,
  }

  const listings = [
    {
      id: 'listing-maize-narok-1',
      seller_id: 'seller-narok-1',
      grain_type: 'maize',
      quantity_kg: 1200,
      price_per_kg: 52,
      location: 'Narok',
      status: 'active',
      created_at: daysAgo(1.2),
    },
    {
      id: 'listing-maize-narok-2',
      seller_id: 'seller-narok-2',
      grain_type: 'maize',
      quantity_kg: 650,
      price_per_kg: 49,
      location: 'Narok',
      status: 'active',
      created_at: daysAgo(3.4),
    },
    {
      id: 'listing-beans-meru-1',
      seller_id: 'seller-meru-1',
      grain_type: 'beans',
      quantity_kg: 500,
      price_per_kg: 120,
      location: 'Meru',
      status: 'active',
      created_at: daysAgo(0.8),
    },
    {
      id: 'listing-beans-meru-2',
      seller_id: 'seller-meru-2',
      grain_type: 'beans',
      quantity_kg: 380,
      price_per_kg: 115,
      location: 'Meru',
      status: 'active',
      created_at: daysAgo(4.2),
    },
    {
      id: 'listing-green-grams-meru-1',
      seller_id: 'seller-meru-1',
      grain_type: 'green_grams',
      quantity_kg: 420,
      price_per_kg: 140,
      location: 'Meru',
      status: 'active',
      created_at: daysAgo(2.1),
    },
    {
      id: 'listing-green-grams-meru-2',
      seller_id: 'seller-meru-2',
      grain_type: 'green_grams',
      quantity_kg: 260,
      price_per_kg: 132,
      location: 'Meru',
      status: 'active',
      created_at: daysAgo(5.4),
    },
    {
      id: 'listing-rice-mwea-1',
      seller_id: 'seller-mwea-1',
      grain_type: 'rice',
      quantity_kg: 800,
      price_per_kg: 185,
      location: 'Mwea',
      status: 'active',
      created_at: daysAgo(1.6),
    },
    {
      id: 'listing-rice-mwea-2',
      seller_id: 'seller-mwea-2',
      grain_type: 'rice',
      quantity_kg: 1000,
      price_per_kg: 178,
      location: 'Mwea',
      status: 'active',
      created_at: daysAgo(6.1),
    },
  ]

  return {
    version: DATA_VERSION,
    profiles: [buyer, ...sellers],
    listings,
    orders: [],
    ratings: [],
  }
}
