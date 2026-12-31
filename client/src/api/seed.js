// Sample data for the mock API. None of these people or places are real.

export const TYPES = ['House', 'Apartment', 'Land', 'Commercial', 'Other'];
export const STATUSES = ['Available', 'Occupied', 'Sold', 'Under Maintenance'];

const CITIES = {
  Marlow: { count: 36, areas: ['Lakeside', 'Old Town', 'Station Quarter', 'Hillfoot'] },
  Eastbridge: { count: 31, areas: ['Docklands', 'Market Ward', 'Abbey Fields'] },
  Norwood: { count: 27, areas: ['Millbrook', 'The Orchards', 'Kingsway'] },
  Harborough: { count: 19, areas: ['Seafront', 'Cliff Road'] },
  'Castle Point': { count: 15, areas: ['Upper Town', 'Riverside'] },
};
const STREETS = ['Alder', 'Birch', 'Cedar', 'Elm', 'Hazel', 'Linden', 'Maple', 'Rowan', 'Willow', 'Yew', 'Juniper', 'Larch'];
const SUFFIX = {
  House: ['House', 'Cottage', 'Lodge', 'Villa'],
  Apartment: ['Court', 'Mansions', 'Heights'],
  Land: ['Plot', 'Field'],
  Commercial: ['Road Shop', 'Works', 'Arcade Unit'],
  Other: ['Garage', 'Store'],
};
const FIRST = ['Amira', 'Ben', 'Clara', 'Dev', 'Elena', 'Farid', 'Grace', 'Hugo', 'Ines', 'Jonas', 'Kavya', 'Luca', 'Mina', 'Noah', 'Olga', 'Pavel', 'Rosa', 'Sami'];
const LAST = ['Abbott', 'Bello', 'Castro', 'Dunne', 'Ekberg', 'Farrow', 'Gupta', 'Hale', 'Ito', 'Jansen', 'Kowal', 'Lind', 'Moreau'];

// The newest properties, written out so the lists look believable.
const NEWEST = [
  [142, 'Lake View House', 'Marlow', 'Lakeside', 'Helen Marsh', 'Available', 'House'],
  [141, 'Alder Court, Flat 12', 'Marlow', 'Old Town', 'Idris Cole', 'Occupied', 'Apartment'],
  [140, 'Fern Lodge', 'Norwood', 'Millbrook', 'Priya Nair', 'Occupied', 'House'],
  [139, 'Station Road Shop', 'Marlow', 'Station Quarter', 'Brightwell Estates', 'Under Maintenance', 'Commercial'],
  [138, 'Quay House, Flat 3', 'Eastbridge', 'Docklands', 'Owen Achterberg', 'Available', 'Apartment'],
  [136, 'Hillfoot Plot 7', 'Marlow', 'Hillfoot', 'Tomas Reyes', 'Available', 'Land'],
];
const SKIPPED = new Set([137, 129, 118, 104, 97, 88, 76, 63, 51, 44, 32, 27, 15, 8]); // deleted IDs are never reused

const day = 24 * 60 * 60 * 1000;
const START = Date.UTC(2026, 11, 30, 10, 0, 0);
const phone = (n) => `01632 960${String(100 + n).padStart(3, '0')}`;
const email = (name) => `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`;

function makeOwners() {
  const named = ['Helen Marsh', 'Idris Cole', 'Priya Nair', 'Brightwell Estates', 'Owen Achterberg', 'Tomas Reyes'];
  const names = [...named];
  for (let i = 0; names.length < 74; i += 1) {
    names.push(`${FIRST[i % FIRST.length]} ${LAST[(i + Math.floor(i / FIRST.length)) % LAST.length]}`);
  }
  return names.map((ownerName, i) => ({
    id: `own-${i + 1}`,
    ownerName,
    phone: phone(i),
    email: i === 4 ? '' : email(ownerName), // one owner has no email
    address: `${i + 2} ${STREETS[i % STREETS.length]} Street, Marlow`,
    notes: i === 0 ? 'Prefers a call after 5 pm.' : '',
    createdAt: new Date(START - (i + 40) * day).toISOString(),
    updatedAt: new Date(START - (i + 40) * day).toISOString(),
  }));
}

const media = (key, keys) =>
  keys.map((url, i) => ({
    id: `${key}-m${i + 1}`,
    kind: 'image',
    url,
    originalName: `${url}-${i + 1}.jpg`,
    mimeType: 'image/jpeg',
    size: 1_200_000 + i * 84_000,
    uploadedAt: new Date(START - i * day).toISOString(),
  }));

function makeProperties(owners) {
  const numbers = [];
  for (let n = 142; numbers.length < 128; n -= 1) if (!SKIPPED.has(n)) numbers.push(n);

  // Places and statuses left over after the named properties.
  const cities = Object.entries(CITIES).flatMap(([city, { count }]) =>
    Array(count - NEWEST.filter((p) => p[2] === city).length).fill(city));
  const statuses = STATUSES.flatMap((status, i) =>
    Array([41, 62, 14, 11][i] - NEWEST.filter((p) => p[5] === status).length).fill(status));
  // Spread them out instead of leaving each in one block.
  const mix = (list, step) => list.map((_, i) => list[(i * step) % list.length]);
  const restCities = mix(cities, 47);
  const restStatuses = mix(statuses, 53);
  let rest = 0;

  return numbers.map((number, index) => {
    const named = NEWEST.find((p) => p[0] === number);
    let name, city, area, owner, status, type;
    if (named) {
      [, name, city, area, , status, type] = named;
      owner = owners.find((o) => o.ownerName === named[4]);
    } else {
      city = restCities[rest];
      status = restStatuses[rest];
      rest += 1;
      area = CITIES[city].areas[number % CITIES[city].areas.length];
      type = TYPES[[0, 1, 0, 1, 2, 3, 0, 1, 4][number % 9]];
      owner = owners[6 + (number % 65)]; // the last few owners have no property
      name = `${STREETS[number % STREETS.length]} ${SUFFIX[type][number % SUFFIX[type].length]} ${1 + (number % 29)}`;
    }
    const propertyId = `PROP-${String(number).padStart(4, '0')}`;
    const picture = { House: 'house', Apartment: 'apartment', Land: 'land', Commercial: 'commercial', Other: 'garden' }[type];
    const land = type === 'Land';
    const noPhoto = number % 23 === 0;
    const items = noPhoto ? [] : media(propertyId, land ? [picture] : [picture, 'interior', 'garden']);
    if (number === 142) {
      for (const [n, url, originalName, size] of [[1, 'walkthrough', 'walk-through.webm', 112_321], [2, 'garden-tour', 'garden-tour.webm', 47_202]]) {
        items.push({ id: `${propertyId}-v${n}`, kind: 'video', url, originalName, mimeType: 'video/webm', size, uploadedAt: new Date(START).toISOString() });
      }
    }
    const createdAt = new Date(START - index * 2 * day).toISOString();
    return {
      propertyId,
      propertyName: name,
      ownerId: owner.id,
      propertyType: type,
      status,
      location: { city, area },
      address: number === 141
        ? 'Flat 12, Second Floor, Alder Court, 118 to 124 Upper Saint Bartholomew Street, Old Town Conservation Area, Marlow, MR1 4QT'
        : `${1 + (number % 90)} ${STREETS[(number + 3) % STREETS.length]} Road, ${area}, ${city}`,
      description: `${type === 'Other' ? 'Property' : type} in ${area}, ${city}. Sample description for the preview.`,
      specifications: {
        size: land ? 900 + number : 55 + (number % 14) * 12,
        sizeUnit: 'sq m',
        bedrooms: land || type === 'Commercial' || type === 'Other' ? null : 1 + (number % 4),
        bathrooms: land || type === 'Other' ? null : 1 + (number % 2),
        floors: land ? null : 1 + (number % 3),
        parking: land ? null : number % 3,
        yearBuilt: land ? null : 1930 + (number % 90),
        extra: number === 142 ? [{ label: 'Garden', value: 'South facing' }, { label: 'Heating', value: 'Gas' }] : [],
      },
      media: items,
      coverMediaId: items[0]?.id ?? null,
      createdAt,
      updatedAt: createdAt,
    };
  });
}

export function createSeed() {
  const owners = makeOwners();
  const properties = makeProperties(owners);
  const user = (id, username, password, role, isActive, age) =>
    ({ id, username, email: `${username}@example.com`, password, role, isActive, createdAt: new Date(START - age * day).toISOString() });
  return {
    owners,
    properties,
    // Demo accounts. They exist only in the mock, never in the real database.
    users: [
      user('usr-1', 'morgan', 'demo-pass-admin', 'admin', true, 200),
      user('usr-2', 'casey', 'demo-pass-user', 'user', true, 120),
      user('usr-3', 'riley', 'demo-pass-riley', 'user', false, 90),
    ],
    nextPropertyNumber: 143,
    nextId: 1000,
  };
}
