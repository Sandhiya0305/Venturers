import { MenuItem, Table, Order, InventoryItem, StaffMember, User } from '../types';

export const INITIAL_USERS: User[] = [
  {
    id: 'usr_admin',
    name: 'Eleanor Vance',
    email: 'admin@restoserve.com',
    role: 'admin',
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'usr_manager',
    name: 'Sophia Lin',
    email: 'manager@restoserve.com',
    role: 'manager',
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'usr_kitchen',
    name: 'Chef Dave Ross & Kitchen Crew',
    email: 'kitchen@restoserve.com',
    role: 'kitchen',
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'usr_waiter',
    name: 'Elena Rostova',
    email: 'waiter@restoserve.com',
    role: 'waiter',
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  }
];

export const INITIAL_MENU: MenuItem[] = [
  {
    id: 'm1',
    name: 'Truffle Burrata Crostini',
    category: 'Starters',
    price: 420.0,
    description: 'Fresh Puglia burrata served on toasted sourdough, brushed with white truffle oil, slow-roasted cherry tomatoes & fresh basil pesto.',
    image: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb16431?w=600&auto=format&fit=crop&q=80',
    dietary: 'veg',
    spiciness: 0,
    isAvailable: true,
    prepTimeMinutes: 10,
    calories: 420,
    allergens: ['Dairy', 'Gluten', 'Nuts'],
    rating: 4.9,
    popular: true
  },
  {
    id: 'm2',
    name: 'Crispy Calamari Fritti',
    category: 'Starters',
    price: 480.0,
    description: 'Wild-caught calamari lightly dusted in seasoned semolina, served with smoked paprika aioli and charred lemon wedges.',
    image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600&auto=format&fit=crop&q=80',
    dietary: 'non-veg',
    spiciness: 1,
    isAvailable: true,
    prepTimeMinutes: 12,
    calories: 380,
    allergens: ['Seafood', 'Gluten'],
    rating: 4.7
  },
  {
    id: 'm3',
    name: 'A5 Wagyu Ribeye Steak (8oz)',
    category: 'Main Course',
    price: 2450.0,
    description: 'Miyazaki A5 Wagyu ribeye seared over white oak binchotan, paired with truffle bone marrow jus & roasted wild mushrooms.',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
    dietary: 'non-veg',
    spiciness: 0,
    isAvailable: true,
    prepTimeMinutes: 20,
    calories: 780,
    allergens: [],
    rating: 5.0,
    popular: true
  },
  {
    id: 'm4',
    name: 'Pan-Seared Chilean Sea Bass',
    category: 'Main Course',
    price: 1850.0,
    description: 'Miso-glazed Chilean sea bass over saffron risotto, braised baby bok choy and lemony beurre blanc emulsion.',
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600&auto=format&fit=crop&q=80',
    dietary: 'non-veg',
    spiciness: 0,
    isAvailable: true,
    prepTimeMinutes: 18,
    calories: 560,
    allergens: ['Fish', 'Dairy'],
    rating: 4.8
  },
  {
    id: 'm5',
    name: 'Truffle & Wild Mushroom Tartufata Pizza',
    category: 'Wood-fired Pizza',
    price: 750.0,
    description: 'Neapolitan sourdough crust, black truffle cream, Fior di Latte mozzarella, cremini & porcini mushrooms, finished with fresh thyme.',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop&q=80',
    dietary: 'veg',
    spiciness: 0,
    isAvailable: true,
    prepTimeMinutes: 14,
    calories: 690,
    allergens: ['Dairy', 'Gluten'],
    rating: 4.9,
    popular: true
  },
  {
    id: 'm6',
    name: 'Spicy Calabrian Diavola Pizza',
    category: 'Wood-fired Pizza',
    price: 680.0,
    description: 'San Marzano tomato base, fresh mozzarella, spicy Calabrian nduja sausage, hot salami, hot honey drizzle & fresh basil.',
    image: 'https://images.unsplash.com/photo-1604382355076-af4b0eb60143?w=600&auto=format&fit=crop&q=80',
    dietary: 'non-veg',
    spiciness: 2,
    isAvailable: true,
    prepTimeMinutes: 15,
    calories: 730,
    allergens: ['Dairy', 'Gluten'],
    rating: 4.8
  },
  {
    id: 'm7',
    name: 'Handcrafted Lobster & Saffron Fettuccine',
    category: 'Pastas & Bowls',
    price: 1250.0,
    description: 'Fresh squid ink pasta tossed with butter-poached Maine lobster tail, saffron cream, heirloom cherry tomatoes & chervil.',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80',
    dietary: 'non-veg',
    spiciness: 0,
    isAvailable: true,
    prepTimeMinutes: 16,
    calories: 640,
    allergens: ['Shellfish', 'Gluten', 'Dairy'],
    rating: 4.9
  },
  {
    id: 'm8',
    name: 'Plant-Based Wild Mushroom Risotto',
    category: 'Pastas & Bowls',
    price: 580.0,
    description: 'Carnaroli rice cooked in aromatic vegetable broth, roasted chanterelles, nutritional yeast emulsion, topped with crispy sage.',
    image: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?w=600&auto=format&fit=crop&q=80',
    dietary: 'vegan',
    spiciness: 0,
    isAvailable: true,
    prepTimeMinutes: 15,
    calories: 450,
    allergens: [],
    rating: 4.7
  },
  {
    id: 'm9',
    name: 'Smoked Vanilla Bean Tiramisu',
    category: 'Desserts',
    price: 380.0,
    description: 'House-baked savoiardi soaked in single-origin Ethiopian espresso & dark rum, layered with whipped mascarpone & Valrhona cocoa.',
    image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&auto=format&fit=crop&q=80',
    dietary: 'veg',
    spiciness: 0,
    isAvailable: true,
    prepTimeMinutes: 5,
    calories: 390,
    allergens: ['Dairy', 'Gluten', 'Eggs'],
    rating: 4.9
  },
  {
    id: 'm10',
    name: 'Signature Smoked Old Fashioned',
    category: 'Artisanal Beverages',
    price: 650.0,
    description: 'Aged Japanese whisky, Demerara syrup, Angostura bitters infused with smoked hickory wood chips, served over a clear crystal ice sphere.',
    image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=600&auto=format&fit=crop&q=80',
    dietary: 'vegan',
    spiciness: 0,
    isAvailable: true,
    prepTimeMinutes: 6,
    calories: 180,
    allergens: [],
    rating: 5.0,
    popular: true
  }
];

export const INITIAL_TABLES: Table[] = [
  { id: 'tbl_1', tableNumber: 'T01', capacity: 2, section: 'Main Dining', status: 'occupied', currentOrderId: 'ord_101', activeCustomerCount: 2 },
  { id: 'tbl_2', tableNumber: 'T02', capacity: 4, section: 'Main Dining', status: 'occupied', currentOrderId: 'ord_102', activeCustomerCount: 3 },
  { id: 'tbl_3', tableNumber: 'T03', capacity: 4, section: 'Main Dining', status: 'available' },
  { id: 'tbl_4', tableNumber: 'T04', capacity: 2, section: 'Patio Terrace', status: 'available' },
  { id: 'tbl_5', tableNumber: 'T05', capacity: 6, section: 'Patio Terrace', status: 'occupied', currentOrderId: 'ord_103', activeCustomerCount: 5 },
  { id: 'tbl_6', tableNumber: 'T06', capacity: 8, section: 'VIP Lounge', status: 'reserved' },
  { id: 'tbl_7', tableNumber: 'T07', capacity: 4, section: 'VIP Lounge', status: 'available' },
  { id: 'tbl_8', tableNumber: 'T08', capacity: 2, section: 'Bar Section', status: 'needs_cleaning' }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord_101',
    tableId: 'tbl_1',
    tableNumber: 'T01',
    items: [
      { id: 'oi1', menuItemId: 'm1', name: 'Truffle Burrata Crostini', price: 420.0, quantity: 1, status: 'served' },
      { id: 'oi2', menuItemId: 'm3', name: 'A5 Wagyu Ribeye Steak (8oz)', price: 2450.0, quantity: 1, specialRequest: 'Medium Rare', status: 'cooking' },
      { id: 'oi3', menuItemId: 'm10', name: 'Signature Smoked Old Fashioned', price: 650.0, quantity: 2, status: 'served' }
    ],
    subtotal: 4170.0,
    taxAmount: 417.0,
    totalAmount: 4587.0,
    status: 'cooking',
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    isPaid: false
  },
  {
    id: 'ord_102',
    tableId: 'tbl_2',
    tableNumber: 'T02',
    items: [
      { id: 'oi4', menuItemId: 'm5', name: 'Truffle & Wild Mushroom Tartufata Pizza', price: 750.0, quantity: 2, status: 'ready' },
      { id: 'oi5', menuItemId: 'm2', name: 'Crispy Calamari Fritti', price: 480.0, quantity: 1, status: 'ready' }
    ],
    subtotal: 1980.0,
    taxAmount: 198.0,
    totalAmount: 2178.0,
    status: 'ready',
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    isPaid: false
  },
  {
    id: 'ord_103',
    tableId: 'tbl_5',
    tableNumber: 'T05',
    items: [
      { id: 'oi6', menuItemId: 'm4', name: 'Pan-Seared Chilean Sea Bass', price: 1850.0, quantity: 2, status: 'pending' },
      { id: 'oi7', menuItemId: 'm7', name: 'Handcrafted Lobster & Saffron Fettuccine', price: 1250.0, quantity: 1, status: 'pending' },
      { id: 'oi8', menuItemId: 'm9', name: 'Smoked Vanilla Bean Tiramisu', price: 380.0, quantity: 2, status: 'pending' }
    ],
    subtotal: 5710.0,
    taxAmount: 571.0,
    totalAmount: 6281.0,
    status: 'pending',
    createdAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    isPaid: false
  }
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  { id: 'inv1', name: 'A5 Wagyu Beef Cuts', category: 'Meat & Dairy', quantity: 8.5, unit: 'kg', minThreshold: 5.0, costPerUnit: 120.0, lastRestocked: '2026-07-24' },
  { id: 'inv2', name: 'Puglia Burrata Cheese', category: 'Meat & Dairy', quantity: 14, unit: 'units', minThreshold: 10, costPerUnit: 4.50, lastRestocked: '2026-07-25' },
  { id: 'inv3', name: 'White Truffle Oil', category: 'Spices & Oils', quantity: 2.1, unit: 'liters', minThreshold: 1.0, costPerUnit: 85.0, lastRestocked: '2026-07-20' },
  { id: 'inv4', name: 'Wild Japanese Sea Bass', category: 'Meat & Dairy', quantity: 4.0, unit: 'kg', minThreshold: 6.0, costPerUnit: 38.0, lastRestocked: '2026-07-23' },
  { id: 'inv5', name: 'San Marzano Tomatoes', category: 'Produce', quantity: 45, unit: 'packs', minThreshold: 20, costPerUnit: 3.20, lastRestocked: '2026-07-25' },
  { id: 'inv6', name: 'Japanese Whisky (Yamazaki 12)', category: 'Beverages', quantity: 3, unit: 'units', minThreshold: 2, costPerUnit: 140.0, lastRestocked: '2026-07-18' }
];

export const INITIAL_STAFF: StaffMember[] = [
  { id: 'stf1', name: 'Chef Dave Ross & Kitchen Crew', role: 'kitchen', email: 'kitchen@restoserve.com', phone: '+1 555-0192', status: 'active', ordersHandledToday: 38, efficiencyRating: 96, shift: 'Morning', avatar: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=150&auto=format&fit=crop&q=80' },
  { id: 'stf2', name: 'Elena Rostova', role: 'waiter', email: 'waiter@restoserve.com', phone: '+1 555-0184', status: 'active', ordersHandledToday: 24, efficiencyRating: 94, shift: 'Morning', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
  { id: 'stf3', name: 'Liam Miller', role: 'waiter', email: 'liam@restoserve.com', phone: '+1 555-0177', status: 'on_break', ordersHandledToday: 18, efficiencyRating: 89, shift: 'Evening', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
  { id: 'stf4', name: 'Eleanor Vance (General Manager)', role: 'admin', email: 'admin@restoserve.com', phone: '+1 555-0100', status: 'active', ordersHandledToday: 52, efficiencyRating: 99, shift: 'Morning', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80' }
];

export const INITIAL_REVIEWS = [
  {
    id: 'rev_1',
    tableNumber: 'T01',
    customerName: 'Aarav Mehta',
    serviceRating: 5,
    ambienceRating: 5,
    staffRating: 5,
    foodRating: 5,
    overallRating: 5.0,
    comments: 'The A5 Wagyu Ribeye was seared to perfection! Elena served us attentively and the digital table QR ordering was seamless.',
    createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString()
  },
  {
    id: 'rev_2',
    tableNumber: 'T02',
    customerName: 'Priya Sharma',
    serviceRating: 4,
    ambienceRating: 5,
    staffRating: 4,
    foodRating: 5,
    overallRating: 4.5,
    comments: 'Wood-fired Truffle Pizza was mouthwatering. Loved the warm luxury ambient lighting. Water request was fulfilled quickly!',
    createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString()
  },
  {
    id: 'rev_3',
    tableNumber: 'T05',
    customerName: 'Rohan Verma',
    serviceRating: 5,
    ambienceRating: 4,
    staffRating: 5,
    foodRating: 4,
    overallRating: 4.5,
    comments: 'Great atmosphere on the Patio Terrace. Sea bass was fresh and tender.',
    createdAt: new Date(Date.now() - 150 * 60 * 1000).toISOString()
  }
];
