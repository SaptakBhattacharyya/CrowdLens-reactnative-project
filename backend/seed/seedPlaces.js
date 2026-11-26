require('dotenv').config();

const connectDB = require('../config/db');
const Place = require('../models/Place');

const INITIAL_PLACES = [
  {
    name: 'Third Wave Coffee',
    category: 'cafe',
    description: 'Popular specialty cafe with indoor work tables and street-facing seating.',
    address: '100 Feet Road, Indiranagar, Bengaluru',
    location: { type: 'Point', coordinates: [77.6409, 12.9788] },
  },
  {
    name: 'Araku Coffee Roasters',
    category: 'cafe',
    description: 'Spacious two-floor cafe known for quiet weekday seating.',
    address: '12th Main Road, HAL 2nd Stage, Indiranagar',
    location: { type: 'Point', coordinates: [77.6382, 12.9708] },
  },
  {
    name: 'Central State Library',
    category: 'library',
    description: 'Public reference library with reading rooms and exam prep hall.',
    address: 'Cubbon Park Road, Shanthala Nagar, Bengaluru',
    location: { type: 'Point', coordinates: [77.5929, 12.9766] },
  },
  {
    name: 'Cult.fit Indiranagar Studio',
    category: 'gym',
    description: 'Strength and conditioning studio with evening peak group sessions.',
    address: '100 Feet Road, Doopanahalli, Indiranagar',
    location: { type: 'Point', coordinates: [77.6416, 12.9742] },
  },
  {
    name: 'PowerFit Gym & Turf',
    category: 'gym',
    description: 'Neighborhood strength gym with free weights and turf lane.',
    address: '80 Feet Road, Indiranagar, Bengaluru',
    location: { type: 'Point', coordinates: [77.6462, 12.9799] },
  },
  {
    name: 'Indiranagar Metro Station',
    category: 'transit',
    description: 'Purple Line metro station serving eastern commuter corridors.',
    address: 'CMH Road, Indiranagar, Bengaluru',
    location: { type: 'Point', coordinates: [77.6386, 12.9783] },
  },
  {
    name: 'MTR 1924 Indiranagar',
    category: 'restaurant',
    description: 'Classic South Indian tiffin and lunch dining hall.',
    address: '100 Feet Road, Indiranagar, Bengaluru',
    location: { type: 'Point', coordinates: [77.6407, 12.9765] },
  },
  {
    name: 'Garuda Mall',
    category: 'shopping_mall',
    description: 'Multi-level shopping center, cinema, and food court.',
    address: 'Magrath Road, Ashok Nagar, Bengaluru',
    location: { type: 'Point', coordinates: [77.6096, 12.9702] },
  },
  {
    name: 'Manipal Hospital OPD',
    category: 'hospital',
    description: 'Outpatient consultation wing and diagnostic reception.',
    address: 'HAL Old Airport Road, Kodihalli, Bengaluru',
    location: { type: 'Point', coordinates: [77.6489, 12.9583] },
  },
  {
    name: 'Indian Institute Campus Gate',
    category: 'education',
    description: 'Main campus visitor desk and academic block courtyard.',
    address: 'CV Raman Road, Malleshwaram, Bengaluru',
    location: { type: 'Point', coordinates: [77.5671, 13.0219] },
  },
  {
    name: 'Cubbon Park Central Lawn',
    category: 'other',
    description: 'Open public green space for walking, cycling, and reading.',
    address: 'Kasturba Road, Sampangi Rama Nagar, Bengaluru',
    location: { type: 'Point', coordinates: [77.5929, 12.9763] },
  },
];

async function runSeed() {
  await connectDB();
  await Place.syncIndexes();

  let inserted = 0;
  for (const item of INITIAL_PLACES) {
    const exists = await Place.findOne({ name: item.name, address: item.address });
    if (!exists) {
      await Place.create(item);
      inserted += 1;
    }
  }

  console.log(`Seed complete. Added ${inserted} new places.`);
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
