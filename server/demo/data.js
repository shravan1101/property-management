// Made-up records for trying the app: npm run demo
// Every name is invented, the emails can't receive mail and the phone numbers
// don't exist. Dates are counted back from the day the demo is filled. The
// pictures in media/ are the site's own drawings (design/assets) in other colours.

export const DEMO_PASSWORD = 'demo-pass-123';

export const users = [
  { username: 'demo-admin', role: 'admin', isActive: true, note: 'can change everything' },
  { username: 'demo-user', role: 'user', isActive: true, note: 'can only look' },
  { username: 'demo-former', role: 'user', isActive: false, note: 'deactivated, so its login is refused' },
].map((user) => ({ ...user, email: `${user.username}@example.com`, password: DEMO_PASSWORD }));

const person = (ownerName, address, notes = '') => ({ ownerName, address, notes });

// Phone numbers and emails are added from the position in the list.
export const owners = [
  person('Asha Demello', '4 Palm Court, Miramar, Panaji, Goa', 'Prefers a call after 5 pm.'),
  person('Rohan Sample', '12 Hill View, Altinho, Panaji, Goa'),
  person('Coastline Demo Estates', '2nd floor, Market Chambers, Mapusa, Goa', 'A company. Ask for the lettings desk, and quote the property ID on every invoice.'),
  person('Meera Testwala', '8 Temple Road, Fatorda, Margao, Goa'),
  person('Vikram Placeholder', '21 Station Road, Vasco da Gama, Goa', 'Keys are held at the office.'),
  person('Lena Fernandes-Demo', '3 Church Square, Calangute, Goa'),
  person('Sunil Examplekar', '17 Spice Garden Lane, Ponda, Goa'),
  person('Nisha Mockford', '5 Creek Side, Arambol, Goa', 'Lives abroad from June to September. Email is best.'),
  person('Joel D’Sample', '40 Old Bridge Road, Mapusa, Goa'),
  person('Green Acre Test Holdings', 'Plot 9, Industrial Estate, Verna, Goa', 'A company that owns land only.'),
  person('Priya Trialkar', '11 Lake Road, Margao, Goa'),
  person('Omkar Dummy', '6 Fort View, Sinquerim, Goa'),
  person('Tara Showcase', '29 Beach Lane, Colva, Goa'),
  person('Kabir Pretend', '14 Ferry Road, Panaji, Goa', 'Selling everything this year.'),
  person('Zoya Nothing-Yet', '1 New Colony, Ponda, Goa', 'Owns no property, so this owner can be deleted.'),
].map((owner, i) => ({
  ...owner,
  phone: `00000 ${String(i + 1).padStart(5, '0')}`,
  // Some owners have no email, as in real life.
  email: i % 4 === 3 ? '' : `owner${i + 1}@example.com`,
}));

const LAKH = 1e5;
const CRORE = 1e7;
const LONG_NAME = 'The Old Customs Warehouse and Harbour Master’s Residence with Detached Boathouse, Walled Garden and Shared Private Jetty on the South Bank';
const LONG_TEXT = `${'Two-storey house built around a central courtyard. The ground floor has the kitchen, dining room and a guest room with its own entrance. Upstairs are three bedrooms, each opening on to the balcony that runs along the front. '.repeat(3).trim()}

The roof was retiled in 2021 and the wiring was replaced a year later. Water comes from the mains and from a well in the garden, which has not run dry in the last ten years.

Please give the tenants a day’s notice before a visit. The side gate sticks in the rains and needs a firm push.`;

// Listed oldest first, so the newest has the highest ID. Owners are numbered from 1.
const home = (bedrooms, bathrooms, floors, size, yearBuilt, parking = 1) => ({ bedrooms, bathrooms, floors, size, sizeUnit: 'sq m', yearBuilt, parking });
const plot = (size, sizeUnit = 'sq m') => ({ size, sizeUnit });
const shop = (size, parking = null) => ({ size, sizeUnit: 'sq ft', floors: 1, parking });

const list = [
  // daysAgo, name, type, status, owner, city, area, price, specifications, media, description, extra details
  [212, 'Fontainhas Corner House', 'House', 'Occupied', 1, 'Panaji', 'Fontainhas', 2.4 * CRORE, home(4, 3, 2, 210, 1936), ['house-1.webp', 'interior-1.webp', 'interior-2.jpg'], 'Restored town house on a quiet corner.', [['Heritage rules', 'Front wall colour must stay the same']]],
  [205, 'Miramar Sea Breeze, Flat 3', 'Apartment', 'Available', 1, 'Panaji', 'Miramar', 95 * LAKH, home(2, 2, 1, 88, 2009), ['apartment-1.webp', 'interior-3.webp'], 'Third floor flat, five minutes from the beach.'],
  [198, 'Altinho Hilltop Bungalow', 'House', 'Sold', 2, 'Panaji', 'Altinho', 3.75 * CRORE, home(5, 4, 2, 320, 1978, 3), ['house-2.jpg'], 'Large bungalow with a view over the river.'],
  [190, 'Mapusa Market Shop 14', 'Commercial', 'Occupied', 3, 'Mapusa', 'Market Area', 48 * LAKH, shop(420), ['shop-1.webp'], 'Busy on Fridays, when the weekly market is held.'],
  [184, 'Mapusa Market Shop 15', 'Commercial', 'Available', 3, 'Mapusa', 'Market Area', 52 * LAKH, shop(460), ['shop-2.jpg'], 'Next door to Shop 14. The two can be joined.'],
  [177, 'Khorlim Garden Villa', 'Villa', 'Available', 9, 'Mapusa', 'Khorlim', 1.85 * CRORE, home(3, 3, 2, 190, 2014, 2), ['garden-1.webp', 'house-3.webp', 'interior-1.webp'], 'Villa with a well-kept garden and a covered car port.'],
  [171, 'Fatorda Stadium View, Flat 7B', 'Apartment', 'Occupied', 4, 'Margao', 'Fatorda', 62.5 * LAKH, home(2, 1, 1, 74, 2012), ['apartment-2.png'], 'Loud on match days.'],
  [165, 'Borda Family House', 'House', 'Under Maintenance', 4, 'Margao', 'Borda', 1.1 * CRORE, home(3, 2, 2, 150, 1991), ['house-4.webp'], 'The bathrooms are being replaced.'],
  [158, 'Verna Industrial Plot 9', 'Land', 'Available', 10, 'Verna', 'Industrial Estate', 4.2 * CRORE, plot(5200), ['land-1.webp'], 'Level plot with road access on two sides.', [['Zoning', 'Industrial'], ['Power', 'Three phase at the boundary']]],
  [151, 'Ponda Spice Farmhouse', 'Farmhouse', 'Occupied', 7, 'Ponda', 'Savoi Verem', 1.45 * CRORE, home(4, 2, 1, 230, 1985, 4), ['garden-2.webp', 'land-2.webp'], 'Farmhouse with a small spice plantation.', [['Trees', 'Pepper, nutmeg and areca']]],
  [144, 'Calangute Beach Studio', 'Apartment', 'Available', 6, 'Calangute', 'Gaurawaddo', 38 * LAKH, home(1, 1, 1, 36, 2016, null), ['apartment-3.webp', 'interior-2.jpg'], 'Compact studio, often used for short stays.'],
  [138, 'Calangute High Street Café', 'Commercial', 'Occupied', 6, 'Calangute', 'Umtawaddo', 1.3 * CRORE, shop(980, 4), ['shop-2.jpg', 'interior-3.webp'], 'Café with a licensed kitchen and outdoor seating.'],
  [131, 'Girkarwada Beach Cottage', 'House', 'Available', 8, 'Arambol', 'Girkarwada', 72 * LAKH, home(2, 1, 1, 68, 2003), ['garden-1.webp'], 'Small cottage behind the dunes.'],
  [125, 'Arambol Cliff Plot', 'Land', 'On hold', 8, 'Arambol', 'Khalchawada', 88 * LAKH, plot(900), ['land-2.webp'], 'Waiting for the boundary survey.'],
  [119, 'Baina Harbour Flat 12', 'Apartment', 'Occupied', 5, 'Vasco da Gama', 'Baina', 44 * LAKH, home(2, 1, 1, 70, 1999), ['apartment-1.webp'], 'Close to the port and the bus stand.'],
  [113, 'Chicalim Ridge House', 'House', 'Sold', 5, 'Vasco da Gama', 'Chicalim', 1.62 * CRORE, home(4, 3, 2, 205, 2007, 2), ['house-3.webp'], 'Sold with all fittings.'],
  [108, 'Colva Lane Guest House', 'Commercial', 'Under Maintenance', 13, 'Colva', '', 2.1 * CRORE, { ...home(9, 9, 3, 410, 2001, 6) }, ['apartment-2.png', 'interior-1.webp'], 'Nine rooms. Closed until the lift is repaired.'],
  [102, 'Sinquerim Fort Villa', 'Villa', 'Occupied', 12, 'Sinquerim', 'Fort Road', 6.8 * CRORE, home(5, 5, 2, 460, 2018, 4), ['house-2.jpg', 'garden-2.webp', 'interior-1.webp', 'interior-2.jpg', 'interior-3.webp', 'garden-1.webp', 'house-1.webp', 'land-1.webp'], 'Eight photos, to try the gallery and the photo viewer.', [['Pool', '12 m, serviced monthly']]],
  [97, 'Navelim Row House 4', 'House', 'Available', 11, 'Margao', 'Navelim', 79 * LAKH, home(3, 2, 2, 120, 2011), ['house-4.webp', 'interior-3.webp'], 'End of the row, with windows on three sides.'],
  [92, 'Navelim Row House 5', 'House', 'Occupied', 11, 'Margao', 'Navelim', 76 * LAKH, home(3, 2, 2, 118, 2011), ['house-1.webp'], 'Middle of the row.'],
  [87, 'Campal Riverside Apartment', 'Apartment', 'Reserved', 14, 'Panaji', 'Campal', 1.28 * CRORE, home(3, 2, 1, 132, 2015, 2), ['apartment-3.webp'], 'A buyer has paid a deposit.'],
  [82, 'Ferry Road Workshop', 'Commercial', 'Available', 14, 'Panaji', 'Ribandar', 67 * LAKH, shop(1250, 3), [], 'No photos yet.'],
  [77, 'Ponda Town Flat 2A', 'Apartment', 'Available', 7, 'Ponda', 'Khadpabandh', 41.5 * LAKH, home(2, 1, 1, 66, 2006), ['apartment-1.webp'], 'Second floor, no lift.'],
  [72, 'Khadpabandh Corner Plot', 'Land', 'Sold', 10, 'Ponda', 'Khadpabandh', 58 * LAKH, plot(640), ['land-1.webp'], 'Corner plot with water and power at the road.'],
  [67, LONG_NAME, 'House', 'Available', 2, 'Panaji', 'Ribandar', 12.5 * CRORE, home(7, 6, 3, 880, 1894, 8), ['house-3.webp', 'interior-2.jpg'], 'The longest name in the demo, to check that it fits everywhere.'],
  [62, 'Courtyard House, Saligao', 'House', 'Occupied', 9, 'Saligao', 'Mollembhat', 1.95 * CRORE, home(4, 3, 2, 240, 1962, 2), ['house-2.jpg', 'interior-1.webp', 'garden-2.webp'], LONG_TEXT, [['Well', 'In the garden, 9 m deep'], ['Roof', 'Retiled in 2021'], ['Notice', 'One day before a visit']]],
  [57, 'Verna Warehouse Unit C', 'Warehouse', 'Occupied', 3, 'Verna', 'Industrial Estate', 2.9 * CRORE, { size: 14000, sizeUnit: 'sq ft', floors: 1, parking: 10, yearBuilt: 2017 }, ['shop-1.webp'], 'Loading bay for two lorries.'],
  [52, 'Arambol Palm Grove Hut', 'House', 'Available', 8, 'Arambol', 'Girkarwada', 9.5 * LAKH, home(1, 1, 1, 22, 2019, null), ['garden-1.webp'], 'The cheapest home in the demo.'],
  [47, 'Mapusa Feira Alta Flat 1', 'Apartment', 'Occupied', 3, 'Mapusa', 'Feira Alta', 46 * LAKH, home(2, 2, 1, 78, 2010), ['apartment-2.png'], 'Ground floor, step-free entrance.'],
  [43, 'Mapusa Feira Alta Flat 2', 'Apartment', 'Available', 3, 'Mapusa', 'Feira Alta', 46 * LAKH, home(2, 2, 1, 78, 2010), ['apartment-2.png', 'interior-3.webp'], 'The same price and size as Flat 1.'],
  [38, 'Paddy Field, Saligao', 'Land', 'Available', 10, 'Saligao', '', null, plot(1.2, 'acres'), ['land-2.webp'], 'The price has not been agreed.'],
  [33, 'Calangute Sunset Penthouse', 'Apartment', 'Available', 6, 'Calangute', 'Gaurawaddo', 3.1 * CRORE, home(3, 3, 2, 198, 2021, 2), ['apartment-3.webp', 'interior-1.webp', 'tour.mp4'], 'Top floor with a roof terrace. Has a video tour.'],
  [28, 'Old Bakery, Margao', 'Commercial', 'Reserved', 4, 'Margao', 'Old Market', null, shop(760, 1), ['shop-1.webp'], 'Reserved, and the price is private.'],
  [24, 'Feira Alta Garden House', 'House', 'Occupied', 13, 'Mapusa', 'Feira Alta', 1.15 * CRORE, home(3, 2, 2, 145, 2000), ['house-4.webp', 'garden-1.webp'], 'Let until the end of the year.'],
  [19, 'Baina Harbour Flat 20', 'Apartment', 'Under Maintenance', 5, 'Vasco da Gama', 'Baina', 43 * LAKH, home(2, 1, 1, 70, 1999), [], 'Being repainted, so there are no photos.'],
  [15, 'Savoi Verem Orchard', 'Land', 'Available', 7, 'Ponda', 'Savoi Verem', 1.05 * CRORE, plot(2.5, 'acres'), ['land-1.webp', 'garden-2.webp'], 'Cashew and mango trees.'],
  [11, 'Miramar Sea Breeze, Flat 9', 'Apartment', 'Available', 1, 'Panaji', 'Miramar', 1.02 * CRORE, home(3, 2, 1, 110, 2009), ['apartment-1.webp', 'interior-2.jpg'], 'Top floor, with the better view.'],
  [7, 'Sinquerim Staff Quarters', 'House', 'Occupied', 12, 'Sinquerim', 'Fort Road', 34 * LAKH, home(2, 1, 1, 52, 2018, null), ['house-1.webp'], 'Belongs with the Fort Villa.'],
  [3, 'Khorlim Lake Plot', 'Land', 'Available', 9, 'Mapusa', 'Khorlim', 64 * LAKH, plot(720), ['land-2.webp'], 'Faces the lake. Building permission is in place.'],
  [1, 'Lakeside Villa, Margao', 'Villa', 'Available', 11, 'Margao', 'Navelim', 2.65 * CRORE, home(4, 4, 2, 275, 2023, 2), ['garden-2.webp', 'house-3.webp', 'interior-3.webp', 'tour.mp4'], 'The newest property. Has a video tour.', [['Solar', '5 kW on the roof']]],
];

export const properties = list.map(([daysAgo, propertyName, propertyType, status, owner, city, area, price, specifications, media, description, extra = []], i) => ({
  daysAgo,
  ownerName: owners[owner - 1].ownerName,
  media,
  details: {
    propertyName,
    propertyType,
    status,
    location: { city, area },
    address: `${i + 1} Demo Street, ${[area, city].filter(Boolean).join(', ')}, Goa`,
    price: price === null ? null : Math.round(price),
    description,
    specifications: { ...specifications, extra: extra.map(([label, value]) => ({ label, value })) },
  },
}));
