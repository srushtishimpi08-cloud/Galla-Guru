import type {
  AgentExecutionEvent,
  DeliveryOrder,
  ExpenseEntry,
  GrowthMission,
  InventoryItem,
  KhataAccount,
  Language,
  NeighborhoodIntel,
  OrderChatMessage,
  ParsedStockDraftItem,
  ShopNote,
  ShopProfile,
  ShopState,
  ShopType,
  Supplier,
  UpiAppType,
  UpiTransaction,
} from '../types/shop.ts';

interface SeedCatalogItem {
  name: string;
  category: string;
  unit: InventoryItem['unit'];
  size?: string;
  batchNumber?: string;
  expiryDate?: string;
  quantity: number;
  reorderLevel: number;
  costPrice: number;
  sellingPrice: number;
  supplierName: string;
}

interface SeedSupplier {
  name: string;
  businessName: string;
  phone: string;
  itemsSupplied: string[];
  typicalDeliveryTime: string;
  connectionStatus: 'Invited' | 'Connected' | 'Offline';
  warehouseAddress?: string;
  latOffset?: number;
  lngOffset?: number;
}

export interface StarterChecklistItem {
  name: string;
  category: string;
  defaultQty: number;
  unit: InventoryItem['unit'];
  reorderLevel: number;
  costPrice: number;
  sellingPrice: number;
  size?: string;
}

export const STARTER_ITEMS_BY_SHOP_TYPE: Record<ShopType, StarterChecklistItem[]> = {
  kirana: [
    { name: 'Wheat (गेहूं)', category: 'Grains', defaultQty: 50, unit: 'kg', reorderLevel: 20, costPrice: 32, sellingPrice: 40 },
    { name: 'Basmati Rice', category: 'Grains', defaultQty: 30, unit: 'kg', reorderLevel: 15, costPrice: 82, sellingPrice: 105 },
    { name: 'Sugar (चीनी)', category: 'Staples', defaultQty: 40, unit: 'kg', reorderLevel: 15, costPrice: 42, sellingPrice: 48 },
    { name: 'Sunflower Oil 1L', category: 'Oils', defaultQty: 24, unit: 'litre', reorderLevel: 10, costPrice: 132, sellingPrice: 155 },
    { name: 'Tata Salt 1kg', category: 'Staples', defaultQty: 35, unit: 'packet', reorderLevel: 12, costPrice: 24, sellingPrice: 28 },
    { name: 'Bath Soap', category: 'Personal Care', defaultQty: 30, unit: 'pcs', reorderLevel: 15, costPrice: 28, sellingPrice: 36 },
    { name: 'Shampoo Bottle', category: 'Personal Care', defaultQty: 12, unit: 'pcs', reorderLevel: 6, costPrice: 145, sellingPrice: 180 },
    { name: 'Biscuits Pack', category: 'Snacks', defaultQty: 40, unit: 'packet', reorderLevel: 15, costPrice: 18, sellingPrice: 25 },
    { name: 'Tea Powder 250g', category: 'Beverages', defaultQty: 20, unit: 'packet', reorderLevel: 8, costPrice: 115, sellingPrice: 140 },
    { name: 'Coffee Jar 100g', category: 'Beverages', defaultQty: 10, unit: 'pcs', reorderLevel: 5, costPrice: 190, sellingPrice: 235 },
    { name: 'Fresh Milk 500ml', category: 'Dairy', defaultQty: 25, unit: 'packet', reorderLevel: 10, costPrice: 26, sellingPrice: 30 },
    { name: 'Detergent Powder 1kg', category: 'Home Care', defaultQty: 18, unit: 'packet', reorderLevel: 10, costPrice: 118, sellingPrice: 138 },
  ],
  clothing: [
    { name: 'Cotton Shirts', category: 'Menswear', defaultQty: 25, unit: 'pcs', size: 'L', reorderLevel: 8, costPrice: 420, sellingPrice: 699 },
    { name: 'Denim Jeans', category: 'Casuals', defaultQty: 30, unit: 'pcs', size: '32', reorderLevel: 10, costPrice: 550, sellingPrice: 899 },
    { name: 'Formal Trousers', category: 'Menswear', defaultQty: 20, unit: 'pcs', size: '32', reorderLevel: 8, costPrice: 400, sellingPrice: 650 },
    { name: 'Festive Kurtas', category: 'Ethnic', defaultQty: 18, unit: 'pcs', size: 'M', reorderLevel: 6, costPrice: 480, sellingPrice: 799 },
    { name: 'Cotton & Silk Sarees', category: 'Sarees', defaultQty: 16, unit: 'pcs', reorderLevel: 6, costPrice: 750, sellingPrice: 1250 },
  ],
  medical: [
    { name: 'Paracetamol 500mg', category: 'Fever & Pain', defaultQty: 40, unit: 'strip', reorderLevel: 15, costPrice: 18, sellingPrice: 28 },
    { name: 'Cough Syrup 100ml', category: 'Cold & Cough', defaultQty: 24, unit: 'pcs', reorderLevel: 10, costPrice: 68, sellingPrice: 98 },
    { name: 'Vitamin D3 Strip', category: 'Supplements', defaultQty: 20, unit: 'strip', reorderLevel: 8, costPrice: 92, sellingPrice: 135 },
    { name: 'ORS Sachet Box', category: 'Hydration', defaultQty: 12, unit: 'box', reorderLevel: 5, costPrice: 140, sellingPrice: 200 },
    { name: 'Antiseptic Liquid', category: 'First Aid', defaultQty: 18, unit: 'pcs', reorderLevel: 6, costPrice: 82, sellingPrice: 115 },
    { name: 'Digital Thermometer', category: 'Devices', defaultQty: 10, unit: 'pcs', reorderLevel: 4, costPrice: 145, sellingPrice: 240 },
  ],
  electronics: [
    { name: 'Type-C Fast Cable', category: 'Accessories', defaultQty: 25, unit: 'pcs', reorderLevel: 10, costPrice: 110, sellingPrice: 220 },
    { name: '20W Power Adapter', category: 'Chargers', defaultQty: 18, unit: 'pcs', reorderLevel: 6, costPrice: 320, sellingPrice: 550 },
    { name: 'Wired Earphones', category: 'Audio', defaultQty: 15, unit: 'pcs', reorderLevel: 6, costPrice: 140, sellingPrice: 280 },
    { name: 'LED Bulb 9W', category: 'Lighting', defaultQty: 40, unit: 'pcs', reorderLevel: 15, costPrice: 58, sellingPrice: 95 },
    { name: 'Extension Board 4-Pin', category: 'Electrical', defaultQty: 12, unit: 'pcs', reorderLevel: 5, costPrice: 210, sellingPrice: 350 },
  ],
  other: [
    { name: 'A4 Notebook Pack', category: 'Stationery', defaultQty: 24, unit: 'packet', reorderLevel: 10, costPrice: 180, sellingPrice: 250 },
    { name: 'Ball Pen Box', category: 'Stationery', defaultQty: 20, unit: 'box', reorderLevel: 8, costPrice: 95, sellingPrice: 150 },
    { name: 'Gift Wrapping Roll', category: 'Packaging', defaultQty: 18, unit: 'pcs', reorderLevel: 8, costPrice: 35, sellingPrice: 60 },
    { name: 'Adhesive Tape', category: 'Supplies', defaultQty: 30, unit: 'pcs', reorderLevel: 10, costPrice: 24, sellingPrice: 40 },
  ],
};

export function starterToDraftItem(item: StarterChecklistItem, supplierName = ''): ParsedStockDraftItem {
  return {
    id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: item.name,
    category: item.category,
    quantity: item.defaultQty,
    unit: item.unit,
    size: item.size,
    reorderLevel: item.reorderLevel,
    costPrice: item.costPrice,
    sellingPrice: item.sellingPrice,
    supplierName,
  };
}

const CATALOG_BY_TYPE: Record<
  ShopType,
  { items: SeedCatalogItem[]; suppliers: SeedSupplier[]; defaultShopName: string }
> = {
  kirana: {
    defaultShopName: 'Aarav Kirana & General Store',
    suppliers: [
      {
        name: 'Ramesh Gupta',
        businessName: 'Gupta Wholesale',
        phone: '9811445566',
        itemsSupplied: ['Wheat (गेहूं)', 'Basmati Rice', 'Toor Dal'],
        typicalDeliveryTime: '2 days',
        connectionStatus: 'Connected',
        warehouseAddress: 'Market Yard APMC Gate 2, Pune',
        latOffset: 0.014,
        lngOffset: 0.018,
      },
      {
        name: 'Suresh Sharma',
        businessName: 'Sharma Traders',
        phone: '9820112233',
        itemsSupplied: ['Surf Excel 1kg', 'Lifebuoy Soap', 'Parle-G Family Pack'],
        typicalDeliveryTime: 'Next day',
        connectionStatus: 'Connected',
        warehouseAddress: 'Timber Market Lane 4, Pune',
        latOffset: -0.011,
        lngOffset: 0.009,
      },
      {
        name: 'Kiran Patel',
        businessName: 'Patel Dairy & Oil',
        phone: '9898776655',
        itemsSupplied: ['Sunflower Oil 1L', 'Amul Butter 500g', 'Fresh Milk'],
        typicalDeliveryTime: 'Same day',
        connectionStatus: 'Connected',
        warehouseAddress: 'Gultekdi Industrial Estate, Pune',
        latOffset: 0.008,
        lngOffset: -0.013,
      },
      {
        name: 'Vikram Jain',
        businessName: 'Jain Sugar & Masala',
        phone: '9823001122',
        itemsSupplied: ['Sugar (चीनी)', 'Tata Salt 1kg', 'Turmeric Powder'],
        typicalDeliveryTime: '2 days',
        connectionStatus: 'Invited',
        warehouseAddress: 'Bhavani Peth Wholesale Hub',
        latOffset: -0.007,
        lngOffset: -0.015,
      },
      {
        name: 'Neha Agarwal',
        businessName: 'Agarwal Tea & Beverages',
        phone: '9810223344',
        itemsSupplied: ['Red Label Tea 250g', 'Nescafe Coffee', 'Cold Drinks'],
        typicalDeliveryTime: '3 days',
        connectionStatus: 'Connected',
        warehouseAddress: 'Hadapsar Logistics Park',
        latOffset: 0.019,
        lngOffset: 0.022,
      },
      {
        name: 'Deepak Verma',
        businessName: 'Verma FMCG Distributors',
        phone: '9871556677',
        itemsSupplied: ['Clinic Plus Shampoo', 'Colgate Toothpaste', 'Dettol Liquid'],
        typicalDeliveryTime: '2 days',
        connectionStatus: 'Invited',
        warehouseAddress: 'Swargate Godown Complex',
        latOffset: -0.015,
        lngOffset: 0.004,
      },
      {
        name: 'Manoj Kulkarni',
        businessName: 'Kulkarni Snacks & Bakery',
        phone: '9822998877',
        itemsSupplied: ['Parle-G Family Pack', 'Good Day Biscuits', 'Namkeen Mix'],
        typicalDeliveryTime: 'Next day',
        connectionStatus: 'Connected',
        warehouseAddress: 'Kothrud Depot Road',
        latOffset: 0.006,
        lngOffset: -0.021,
      },
      {
        name: 'Ashok Bansal',
        businessName: 'Bansal Pulses & Flour',
        phone: '9818334455',
        itemsSupplied: ['Chana Dal', 'Besan 1kg', 'Wheat (गेहूं)', 'Basmati Rice'],
        typicalDeliveryTime: 'Next day',
        connectionStatus: 'Connected',
        warehouseAddress: 'Nana Peth Grain Mandi',
        latOffset: 0.012,
        lngOffset: 0.007,
      },
    ],
    items: [
      { name: 'Basmati Rice', category: 'Grains', unit: 'kg', batchNumber: 'GR-2411', expiryDate: '2027-08-30', quantity: 12, reorderLevel: 20, costPrice: 82, sellingPrice: 105, supplierName: 'Gupta Wholesale' },
      { name: 'Wheat (गेहूं)', category: 'Grains', unit: 'kg', batchNumber: 'WH-2412', expiryDate: '2027-06-15', quantity: 18, reorderLevel: 30, costPrice: 32, sellingPrice: 40, supplierName: 'Gupta Wholesale' },
      { name: 'Surf Excel 1kg', category: 'Home Care', unit: 'packet', batchNumber: 'SE-882', expiryDate: '2028-01-20', quantity: 6, reorderLevel: 12, costPrice: 118, sellingPrice: 138, supplierName: 'Sharma Traders' },
      { name: 'Lifebuoy Soap', category: 'Personal Care', unit: 'pcs', batchNumber: 'LB-409', expiryDate: '2027-11-10', quantity: 3, reorderLevel: 15, costPrice: 28, sellingPrice: 36, supplierName: 'Sharma Traders' },
      { name: 'Toor Dal', category: 'Pulses', unit: 'kg', batchNumber: 'TD-112', expiryDate: '2027-05-01', quantity: 42, reorderLevel: 15, costPrice: 130, sellingPrice: 160, supplierName: 'Gupta Wholesale' },
      { name: 'Sunflower Oil 1L', category: 'Oils', unit: 'litre', batchNumber: 'SO-704', expiryDate: '2027-03-18', quantity: 0, reorderLevel: 10, costPrice: 132, sellingPrice: 155, supplierName: 'Patel Dairy & Oil' },
      { name: 'Amul Butter 500g', category: 'Dairy', unit: 'pcs', batchNumber: 'AM-319', expiryDate: '2027-01-25', quantity: 18, reorderLevel: 8, costPrice: 255, sellingPrice: 285, supplierName: 'Patel Dairy & Oil' },
      { name: 'Parle-G Family Pack', category: 'Snacks', unit: 'packet', batchNumber: 'PG-501', expiryDate: '2027-04-12', quantity: 36, reorderLevel: 15, costPrice: 68, sellingPrice: 80, supplierName: 'Kulkarni Snacks & Bakery' },
      { name: 'Sugar (चीनी)', category: 'Staples', unit: 'kg', batchNumber: 'SG-910', expiryDate: '2028-02-28', quantity: 34, reorderLevel: 15, costPrice: 41, sellingPrice: 48, supplierName: 'Jain Sugar & Masala' },
      { name: 'Red Label Tea 250g', category: 'Beverages', unit: 'packet', batchNumber: 'RL-214', expiryDate: '2027-09-05', quantity: 9, reorderLevel: 10, costPrice: 120, sellingPrice: 145, supplierName: 'Agarwal Tea & Beverages' },
      { name: 'Clinic Plus Shampoo', category: 'Personal Care', unit: 'pcs', batchNumber: 'CP-618', expiryDate: '2028-03-10', quantity: 14, reorderLevel: 8, costPrice: 145, sellingPrice: 180, supplierName: 'Verma FMCG Distributors' },
      { name: 'Tata Salt 1kg', category: 'Staples', unit: 'packet', batchNumber: 'TS-990', expiryDate: '2028-12-01', quantity: 40, reorderLevel: 15, costPrice: 24, sellingPrice: 28, supplierName: 'Jain Sugar & Masala' },
    ],
  },
  clothing: {
    defaultShopName: 'Nehru Bazaar Vastra Kendra',
    suppliers: [
      { name: 'Arun Verma', businessName: 'Verma Textiles', phone: '9822334455', itemsSupplied: ['Cotton Saree', 'Festive Kurta'], typicalDeliveryTime: '3 days', connectionStatus: 'Connected', warehouseAddress: 'Ring Road Textile Market', latOffset: 0.012, lngOffset: 0.01 },
      { name: 'Hitesh Shah', businessName: 'Surat Loom House', phone: '9876112233', itemsSupplied: ['Banarasi Silk Saree', 'Dupatta Set'], typicalDeliveryTime: '4 days', connectionStatus: 'Connected', warehouseAddress: 'Laxmi Road Wholesale Arcade', latOffset: -0.01, lngOffset: 0.014 },
      { name: 'Prakash Kothari', businessName: 'Kothari Apparels', phone: '9810998877', itemsSupplied: ['Denim Jeans', 'Formal Trousers'], typicalDeliveryTime: '2 days', connectionStatus: 'Connected', warehouseAddress: 'Camp Garment Hub', latOffset: 0.008, lngOffset: -0.012 },
    ],
    items: [
      { name: 'Cotton Saree', category: 'Sarees', unit: 'pcs', batchNumber: 'CS-26A', quantity: 4, reorderLevel: 10, costPrice: 520, sellingPrice: 850, supplierName: 'Verma Textiles' },
      { name: 'Banarasi Silk Saree', category: 'Sarees', unit: 'pcs', batchNumber: 'BS-11B', quantity: 14, reorderLevel: 6, costPrice: 1650, sellingPrice: 2450, supplierName: 'Surat Loom House' },
      { name: 'Festive Kurta', category: 'Menswear', unit: 'pcs', size: 'L', batchNumber: 'FK-90L', quantity: 26, reorderLevel: 10, costPrice: 480, sellingPrice: 799, supplierName: 'Verma Textiles' },
      { name: 'Denim Jeans', category: 'Casuals', unit: 'pcs', size: '32', batchNumber: 'DJ-32X', quantity: 0, reorderLevel: 8, costPrice: 620, sellingPrice: 999, supplierName: 'Kothari Apparels' },
      { name: 'Formal Trousers', category: 'Menswear', unit: 'pcs', size: '32', batchNumber: 'FT-32M', quantity: 20, reorderLevel: 8, costPrice: 450, sellingPrice: 750, supplierName: 'Kothari Apparels' },
      { name: 'Dupatta Set', category: 'Accessories', unit: 'pcs', batchNumber: 'DP-108', quantity: 22, reorderLevel: 8, costPrice: 190, sellingPrice: 320, supplierName: 'Surat Loom House' },
    ],
  },
  medical: {
    defaultShopName: 'Jeevan Jyoti Medical Store',
    suppliers: [
      { name: 'Sandeep Mehta', businessName: 'Metro Pharma Dist.', phone: '9823445566', itemsSupplied: ['Paracetamol 500mg', 'Vitamin D3 Strip', 'ORS Sachet Box'], typicalDeliveryTime: 'Same day', connectionStatus: 'Connected', warehouseAddress: 'Sadashiv Peth Pharma Hub', latOffset: 0.009, lngOffset: 0.011 },
      { name: 'Ritu Saxena', businessName: 'MedCare Agencies', phone: '9812334477', itemsSupplied: ['Cough Syrup 100ml', 'Digital Thermometer'], typicalDeliveryTime: 'Next day', connectionStatus: 'Connected', warehouseAddress: 'Deccan Medical Wing', latOffset: -0.008, lngOffset: 0.007 },
      { name: 'Kamal Desai', businessName: 'CarePlus Surgical', phone: '9890112244', itemsSupplied: ['Cotton Bandage Roll', 'Antiseptic Liquid'], typicalDeliveryTime: '2 days', connectionStatus: 'Invited', warehouseAddress: 'Shivajinagar Surgical Depot', latOffset: 0.014, lngOffset: -0.009 },
    ],
    items: [
      { name: 'Paracetamol 500mg', category: 'Fever & Pain', unit: 'strip', batchNumber: 'PCM-441', expiryDate: '2027-07-30', quantity: 8, reorderLevel: 20, costPrice: 18, sellingPrice: 28, supplierName: 'Metro Pharma Dist.' },
      { name: 'Cough Syrup 100ml', category: 'Cold & Cough', unit: 'pcs', batchNumber: 'CSY-192', expiryDate: '2027-04-15', quantity: 24, reorderLevel: 10, costPrice: 68, sellingPrice: 98, supplierName: 'MedCare Agencies' },
      { name: 'Vitamin D3 Strip', category: 'Supplements', unit: 'strip', batchNumber: 'VD3-880', expiryDate: '2027-10-01', quantity: 3, reorderLevel: 12, costPrice: 92, sellingPrice: 135, supplierName: 'Metro Pharma Dist.' },
      { name: 'ORS Sachet Box', category: 'Hydration', unit: 'box', batchNumber: 'ORS-312', expiryDate: '2027-05-20', quantity: 0, reorderLevel: 8, costPrice: 140, sellingPrice: 200, supplierName: 'Metro Pharma Dist.' },
      { name: 'Digital Thermometer', category: 'Devices', unit: 'pcs', batchNumber: 'DT-771', quantity: 11, reorderLevel: 5, costPrice: 145, sellingPrice: 240, supplierName: 'MedCare Agencies' },
      { name: 'Antiseptic Liquid', category: 'First Aid', unit: 'pcs', batchNumber: 'AL-503', expiryDate: '2028-01-12', quantity: 19, reorderLevel: 8, costPrice: 82, sellingPrice: 115, supplierName: 'CarePlus Surgical' },
    ],
  },
  electronics: {
    defaultShopName: 'Surya Mobile & Electronics',
    suppliers: [
      { name: 'Nikhil Malhotra', businessName: 'Spark Tech Wholesale', phone: '9821223344', itemsSupplied: ['Type-C Fast Cable', '20W Power Adapter'], typicalDeliveryTime: '2 days', connectionStatus: 'Connected', warehouseAddress: 'Tilak Road Electronics Plaza', latOffset: 0.011, lngOffset: 0.012 },
      { name: 'Farhan Ali', businessName: 'Apex Gadgets Hub', phone: '9819887766', itemsSupplied: ['Wired Earphones', 'LED Bulb 9W'], typicalDeliveryTime: 'Next day', connectionStatus: 'Connected', warehouseAddress: 'FC Road Tech Hub', latOffset: -0.009, lngOffset: 0.005 },
      { name: 'Gaurav Bhatia', businessName: 'PowerGrid Traders', phone: '9892445566', itemsSupplied: ['Extension Board 4-Pin', 'AA Battery Pack'], typicalDeliveryTime: '3 days', connectionStatus: 'Invited', warehouseAddress: 'Pimpri Industrial Depot', latOffset: 0.018, lngOffset: -0.015 },
    ],
    items: [
      { name: 'Type-C Fast Cable', category: 'Accessories', unit: 'pcs', batchNumber: 'TC-901', quantity: 5, reorderLevel: 15, costPrice: 110, sellingPrice: 220, supplierName: 'Spark Tech Wholesale' },
      { name: '20W Power Adapter', category: 'Chargers', unit: 'pcs', batchNumber: 'PA-220', quantity: 18, reorderLevel: 8, costPrice: 320, sellingPrice: 550, supplierName: 'Spark Tech Wholesale' },
      { name: 'Wired Earphones', category: 'Audio', unit: 'pcs', batchNumber: 'WE-410', quantity: 0, reorderLevel: 10, costPrice: 140, sellingPrice: 280, supplierName: 'Apex Gadgets Hub' },
      { name: 'LED Bulb 9W', category: 'Lighting', unit: 'pcs', batchNumber: 'LB-990', quantity: 42, reorderLevel: 15, costPrice: 58, sellingPrice: 95, supplierName: 'Apex Gadgets Hub' },
      { name: 'Extension Board 4-Pin', category: 'Electrical', unit: 'pcs', batchNumber: 'EB-415', quantity: 12, reorderLevel: 6, costPrice: 210, sellingPrice: 350, supplierName: 'PowerGrid Traders' },
      { name: 'AA Battery Pack', category: 'Power', unit: 'packet', batchNumber: 'AA-701', expiryDate: '2029-01-01', quantity: 7, reorderLevel: 12, costPrice: 65, sellingPrice: 110, supplierName: 'PowerGrid Traders' },
    ],
  },
  other: {
    defaultShopName: 'Nandan General & Stationery',
    suppliers: [
      { name: 'Sagar Shah', businessName: 'Navneet Wholesale', phone: '9820556677', itemsSupplied: ['A4 Notebook Pack', 'Ball Pen Box'], typicalDeliveryTime: '2 days', connectionStatus: 'Connected', warehouseAddress: 'Appa Balwant Chowk Depot', latOffset: 0.008, lngOffset: 0.009 },
      { name: 'Rohan Joshi', businessName: 'City Utility Traders', phone: '9811778899', itemsSupplied: ['Gift Wrapping Roll', 'Adhesive Tape'], typicalDeliveryTime: 'Next day', connectionStatus: 'Invited', warehouseAddress: 'Budhwar Peth Market', latOffset: -0.007, lngOffset: 0.008 },
    ],
    items: [
      { name: 'A4 Notebook Pack', category: 'Stationery', unit: 'packet', batchNumber: 'NB-301', quantity: 6, reorderLevel: 15, costPrice: 180, sellingPrice: 250, supplierName: 'Navneet Wholesale' },
      { name: 'Ball Pen Box', category: 'Stationery', unit: 'box', batchNumber: 'BP-112', quantity: 22, reorderLevel: 10, costPrice: 95, sellingPrice: 150, supplierName: 'Navneet Wholesale' },
      { name: 'Gift Wrapping Roll', category: 'Packaging', unit: 'pcs', batchNumber: 'GW-402', quantity: 0, reorderLevel: 10, costPrice: 35, sellingPrice: 60, supplierName: 'City Utility Traders' },
      { name: 'Adhesive Tape', category: 'Supplies', unit: 'pcs', batchNumber: 'AT-120', quantity: 28, reorderLevel: 12, costPrice: 24, sellingPrice: 40, supplierName: 'City Utility Traders' },
    ],
  },
};

const FAKE_CUSTOMERS = [
  'Rohan Deshmukh',
  'Priya Nair',
  'Amit Kulkarni',
  'Sunita Yadav',
  'Vikram Joshi',
  'Meena Verma',
  'Karan Malhotra',
  'Pooja Patil',
  'Suresh Iyer',
  'Anjali Gupta',
  'Nitin Pawar',
  'Kavita Sharma',
  'Deepak Tiwari',
  'Sneha Kulkarni',
  'Walk-in Customer',
];

const UPI_APPS: UpiAppType[] = ['PhonePe', 'GPay', 'Paytm', 'BHIM', 'Cash'];

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function addDaysIso(base: Date, deltaDays: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createSeededShopState(
  partialShop?: Partial<ShopProfile>,
  languageOverride?: Language,
  customInventory?: InventoryItem[],
  customSuppliers?: Supplier[]
): ShopState {
  const now = new Date();
  const shopType: ShopType = partialShop?.shopType || 'kirana';
  const catalog = CATALOG_BY_TYPE[shopType];
  const lang: Language = languageOverride || partialShop?.language || 'en';
  const nowIso = now.toISOString();
  const shopId = partialShop?.id || 'demo_shop_1';
  const baseLat = partialShop?.lat ?? 18.5204;
  const baseLng = partialShop?.lng ?? 73.8567;

  const shop: ShopProfile = {
    id: shopId,
    ownerUid: partialShop?.ownerUid,
    ownerName: partialShop?.ownerName || 'Rajesh Kulkarni',
    ownerPhone: partialShop?.ownerPhone || '9876543210',
    shopName: partialShop?.shopName || catalog.defaultShopName,
    address: partialShop?.address || 'Shop 14, Station Road Market, Pune',
    shopPhone: partialShop?.shopPhone || '9876543210',
    placeId: partialShop?.placeId || '',
    lat: baseLat,
    lng: baseLng,
    radiusMeters: partialShop?.radiusMeters ?? 500,
    shopType,
    language: lang,
    mfaEnabled: partialShop?.mfaEnabled ?? false,
    syncVersion: 1,
    createdAt: partialShop?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  const inventory: InventoryItem[] =
    customInventory && customInventory.length > 0
      ? customInventory
      : catalog.items.map((item, idx) => ({
          id: `inv_${shopType}_${idx + 1}`,
          ...item,
          syncVersion: 1,
          updatedAt: nowIso,
        }));

  const suppliers: Supplier[] =
    customSuppliers && customSuppliers.length > 0
      ? customSuppliers.map((s, idx) => ({
          ...s,
          inviteToken: s.inviteToken || `inv_${shopId}_${idx + 1}_${s.id.slice(-4)}`,
          lat: s.lat ?? baseLat + 0.01 * ((idx % 3) - 1),
          lng: s.lng ?? baseLng + 0.012 * ((idx % 2) === 0 ? 1 : -1),
          radiusMeters: s.radiusMeters ?? 5000,
        }))
      : catalog.suppliers.map((sup, idx) => ({
          id: `sup_${shopType}_${idx + 1}`,
          name: sup.businessName,
          businessName: `${sup.businessName} (${sup.name})`,
          phone: sup.phone,
          itemsSupplied: sup.itemsSupplied,
          typicalDeliveryTime: sup.typicalDeliveryTime,
          inviteToken: `gg_sup_${shopType}_${idx + 1}`,
          connectionStatus: sup.connectionStatus,
          connectedAt: sup.connectionStatus === 'Connected' ? nowIso : undefined,
          warehouseAddress: sup.warehouseAddress || 'APMC Wholesale Market',
          lat: baseLat + (sup.latOffset ?? 0.01),
          lng: baseLng + (sup.lngOffset ?? 0.01),
          radiusMeters: 5000,
        }));

  const rand = seededRandom(shopType.charCodeAt(0) * 101 + 42);
  const transactions: UpiTransaction[] = [];

  for (let dayOffset = 89; dayOffset >= 0; dayOffset--) {
    const dayDate = new Date(now);
    dayDate.setDate(now.getDate() - dayOffset);
    const dow = dayDate.getDay();
    const isWeekend = dow === 0 || dow === 6;
    const txCount = isWeekend ? 7 + Math.floor(rand() * 5) : 4 + Math.floor(rand() * 5);

    for (let t = 0; t < txCount; t++) {
      const isEvening = rand() > 0.34;
      const hour = isEvening ? 18 + Math.floor(rand() * 4) : 9 + Math.floor(rand() * 4);
      const minute = Math.floor(rand() * 60);
      const txTime = new Date(dayDate);
      txTime.setHours(Math.min(hour, now.getHours()), minute, 0, 0);
      if (dayOffset === 0 && txTime.getTime() > now.getTime()) {
        txTime.setHours(Math.max(8, now.getHours() - 1), minute, 0, 0);
      }

      const item = inventory[Math.floor(rand() * inventory.length)];
      const qtyMultiplier = 1 + Math.floor(rand() * 3);
      const basePrice = item.sellingPrice > 0 ? item.sellingPrice : 65;
      const amount = Math.max(25, Math.round(basePrice * qtyMultiplier + (rand() * 40 - 15)));
      const custIdx = Math.floor(rand() * FAKE_CUSTOMERS.length);
      const customerName = FAKE_CUSTOMERS[custIdx];
      const appIdx = Math.min(UPI_APPS.length - 1, Math.floor(rand() * 4.3));

      transactions.push({
        id: `tx_${dayOffset}_${t}_${Math.floor(rand() * 9999)}`,
        timestamp: txTime.toISOString(),
        amount,
        customerName,
        customerId: customerName === 'Walk-in Customer' ? `walkin_${dayOffset}_${t}` : `cust_${custIdx}`,
        upiApp: UPI_APPS[appIdx],
        itemSummary: `${item.name} x${qtyMultiplier}`,
        source: 'demo',
      });
    }
  }

  transactions.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const expenses: ExpenseEntry[] = [];
  for (let m = 0; m < 3; m++) {
    const monthDate = new Date(now);
    monthDate.setMonth(now.getMonth() - m);
    monthDate.setDate(5);
    const dStr = addDaysIso(monthDate, 0);
    expenses.push(
      { id: `exp_rent_${m}`, date: dStr, category: 'Rent', amount: 14000, note: 'Monthly shop rent' },
      { id: `exp_elec_${m}`, date: addDaysIso(monthDate, 4), category: 'Electricity', amount: 2650, note: 'Electricity bill' },
      { id: `exp_staff_${m}`, date: addDaysIso(monthDate, 6), category: 'Staff', amount: 11500, note: 'Helper salary' }
    );
  }

  for (let w = 0; w < 10; w++) {
    const dStr = addDaysIso(now, -w * 8 - 2);
    const sup = suppliers[w % suppliers.length];
    expenses.push({
      id: `exp_sup_${w}`,
      date: dStr,
      category: 'Supplier',
      amount: 6500 + Math.round(rand() * 5500),
      note: `Stock payment — ${sup.name}`,
    });
  }

  const firstItem = inventory[0];
  const secondItem = inventory[1] || inventory[0];
  const thirdItem = inventory[2] || inventory[0];
  const fourthItem = inventory[3] || inventory[0];
  const fifthItem = inventory[5] || inventory[0];
  const sup0 = suppliers[0];
  const sup1 = suppliers[Math.min(1, suppliers.length - 1)];
  const sup2 = suppliers[Math.min(2, suppliers.length - 1)];
  const backupSup = suppliers[suppliers.length - 1] || sup1;

  const deliveries: DeliveryOrder[] = [
    {
      id: 'del_delayed_1',
      supplierId: sup0.id,
      supplierName: sup0.name,
      itemName: secondItem.name,
      quantity: 50,
      unit: secondItem.unit,
      amount: Math.round((secondItem.costPrice || 32) * 50),
      originalDate: addDaysIso(now, 1),
      expectedDate: addDaysIso(now, 4),
      status: 'Delayed',
      reason: 'truck breakdown',
      stockoutRiskDuringDelay: {
        daysOfStockLeft: 2.2,
        gapDays: 1.8,
        currentStock: secondItem.quantity,
        unit: secondItem.unit,
        substituteSuggestion: `Split 25 ${secondItem.unit} emergency PO to ${backupSup.name} (${backupSup.typicalDeliveryTime || 'Next day'}).`,
        alternateSupplierId: backupSup.id,
        alternateSupplierName: backupSup.name,
      },
      updatedBy: 'supplier',
      updatedAt: nowIso,
    },
    {
      id: 'del_today_1',
      supplierId: sup1.id,
      supplierName: sup1.name,
      itemName: thirdItem.name,
      quantity: 24,
      unit: thirdItem.unit,
      amount: Math.round((thirdItem.costPrice || 118) * 24),
      expectedDate: addDaysIso(now, 0),
      status: 'OutForDelivery',
      dispatchedInvoice: {
        invoiceNo: 'INV-ST-2094',
        dispatchedAt: nowIso,
        autoPushedToInventory: true,
        batchNumber: 'SE-914',
        expiryDate: '2028-04-01',
        totalAmount: Math.round((thirdItem.costPrice || 118) * 24),
        lineItems: [
          {
            itemName: thirdItem.name,
            quantity: 24,
            unit: thirdItem.unit,
            unitCost: thirdItem.costPrice || 118,
            batchNumber: 'SE-914',
            expiryDate: '2028-04-01',
          },
        ],
      },
      updatedBy: 'supplier',
      updatedAt: nowIso,
    },
    {
      id: 'del_overdue_1',
      supplierId: sup2.id,
      supplierName: sup2.name,
      itemName: fifthItem.name,
      quantity: 20,
      unit: fifthItem.unit,
      amount: Math.round((fifthItem.costPrice || 132) * 20),
      expectedDate: addDaysIso(now, -2),
      status: 'Pending',
      autoDraftedByAgent: true,
      updatedAt: nowIso,
    },
    {
      id: 'del_counter_1',
      supplierId: sup1.id,
      supplierName: sup1.name,
      itemName: fourthItem.name,
      quantity: 30,
      unit: fourthItem.unit,
      amount: Math.round((fourthItem.costPrice || 28) * 30),
      expectedDate: addDaysIso(now, 1),
      proposedDate: addDaysIso(now, 2),
      proposedQuantity: 20,
      proposedAmount: Math.round((fourthItem.costPrice || 28) * 20),
      proposalNote: 'Only 20 pcs available today; remaining 10 next batch.',
      status: 'CounterProposed',
      updatedBy: 'supplier',
      updatedAt: nowIso,
    },
    {
      id: 'del_confirmed_1',
      supplierId: sup0.id,
      supplierName: sup0.name,
      itemName: firstItem.name,
      quantity: 30,
      unit: firstItem.unit,
      amount: Math.round((firstItem.costPrice || 82) * 30),
      originalDate: addDaysIso(now, 3),
      expectedDate: addDaysIso(now, 0),
      status: 'Dispatched',
      updatedBy: 'supplier',
      updatedAt: nowIso,
    },
    {
      id: 'del_pending_1',
      supplierId: sup1.id,
      supplierName: sup1.name,
      itemName: fourthItem.name,
      quantity: 25,
      unit: fourthItem.unit,
      amount: Math.round((fourthItem.costPrice || 28) * 25),
      expectedDate: addDaysIso(now, 1),
      status: 'Pending',
      autoDraftedByAgent: true,
      updatedAt: nowIso,
    },
    {
      id: 'del_done_1',
      supplierId: sup0.id,
      supplierName: sup0.name,
      itemName: firstItem.name,
      quantity: 25,
      unit: firstItem.unit,
      amount: Math.round((firstItem.costPrice || 82) * 25),
      expectedDate: addDaysIso(now, -5),
      receivedQuantity: 25,
      status: 'Delivered',
      updatedAt: nowIso,
    },
  ];

  // Auto-mark incomingQty on thirdItem from del_today_1's auto-pushed digital invoice
  if (inventory[2]) {
    inventory[2] = {
      ...inventory[2],
      incomingQty: 24,
      incomingInvoiceRef: 'INV-ST-2094',
      incomingOrderId: 'del_today_1',
    };
  }

  const orderMessages: OrderChatMessage[] = [
    {
      id: 'chat_seed_1',
      orderId: 'del_delayed_1',
      shopId,
      supplierId: sup0.id,
      senderRole: 'supplier',
      senderName: sup0.name,
      text: `Truck had a minor breakdown near highway toll. Delivery shifted to ${addDaysIso(now, 4)}.`,
      timestamp: new Date(now.getTime() - 45 * 60 * 1000).toISOString(),
      readByShopkeeper: false,
      readBySupplier: true,
    },
    {
      id: 'chat_seed_2',
      orderId: 'del_today_1',
      shopId,
      supplierId: sup1.id,
      senderRole: 'supplier',
      senderName: sup1.name,
      text: 'Invoice INV-ST-2094 auto-pushed to your inventory. Tempo is Out for Delivery.',
      timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
      readByShopkeeper: true,
      readBySupplier: true,
    },
  ];

  const khataAccounts: KhataAccount[] = [
    {
      id: 'kh_1',
      customerName: 'Rohan Deshmukh',
      customerPhone: '9822110044',
      balanceDue: 1480,
      daysOverdue: 11,
      lastPurchaseItem: `${firstItem.name} & ${fifthItem.name}`,
      upiPayLink: `upi://pay?pa=gallaguru@upi&pn=${encodeURIComponent(shop.shopName)}&am=1480&cu=INR`,
    },
    {
      id: 'kh_2',
      customerName: 'Sunita Yadav',
      customerPhone: '9890223311',
      balanceDue: 860,
      daysOverdue: 7,
      lastPurchaseItem: `${thirdItem.name} & Tea`,
      upiPayLink: `upi://pay?pa=gallaguru@upi&pn=${encodeURIComponent(shop.shopName)}&am=860&cu=INR`,
    },
    {
      id: 'kh_3',
      customerName: 'Amit Kulkarni',
      customerPhone: '9811992200',
      balanceDue: 2150,
      daysOverdue: 16,
      lastPurchaseItem: 'Monthly household groceries',
      upiPayLink: `upi://pay?pa=gallaguru@upi&pn=${encodeURIComponent(shop.shopName)}&am=2150&cu=INR`,
    },
  ];

  const neighborhoodIntel: NeighborhoodIntel = {
    analyzedAt: nowIso,
    radiusMeters: shop.radiusMeters || 500,
    neighborhoodType: 'Mixed Residential + Student PG & Office Corridor',
    summary: `Within ${shop.radiusMeters || 500}m of ${shop.shopName}, high evening footfall (6–9 PM) comes from nearby hostels, coaching centers, and transit commuters.`,
    footfallPeakNote: 'Peak UPI velocity spikes between 6:30 PM – 9:00 PM on weekdays and weekends.',
    localPois: [
      { name: 'Station Road Coaching & PG Cluster', category: 'Student Hostels / PGs' },
      { name: 'Central Bus & Rail Commuter Stop', category: 'Transit Hub' },
      { name: 'City Commercial Arcade', category: 'Offices & Clinics' },
    ],
    skuGaps:
      shopType === 'kirana'
        ? [
            {
              itemName: 'Ready-to-Eat Cup Noodles (Pack)',
              category: 'Instant Meals',
              unit: 'packet',
              suggestedQty: 30,
              costPrice: 38,
              sellingPrice: 50,
              reason: 'High evening hostel/PG demand during 7–10 PM rush',
              preferredSupplier: sup1.name,
            },
            {
              itemName: 'Cold Coffee & Tetra Pack 200ml',
              category: 'Beverages',
              unit: 'pcs',
              suggestedQty: 36,
              costPrice: 28,
              sellingPrice: 40,
              reason: 'Afternoon commuter & office break impulse demand',
              preferredSupplier: suppliers[Math.min(4, suppliers.length - 1)].name,
            },
          ]
        : [
            {
              itemName: 'Fast-Moving Travel Pack',
              category: 'Impulse',
              unit: 'pcs',
              suggestedQty: 20,
              costPrice: 65,
              sellingPrice: 99,
              reason: 'High transit commuter footfall around pinned location',
              preferredSupplier: sup0.name,
            },
          ],
  };

  const totalKhataOverdue = khataAccounts.reduce((sum, acc) => sum + acc.balanceDue, 0);

  const growthMissions: GrowthMission[] = [
    {
      id: 'mis_1',
      type: 'add_local_sku_po',
      title: `Stock ${neighborhoodIntel.skuGaps[0].itemName} for Nearby Hostels`,
      insight: neighborhoodIntel.skuGaps[0].reason,
      actionLabel: `Add ${neighborhoodIntel.skuGaps[0].suggestedQty} ${neighborhoodIntel.skuGaps[0].unit} to ${neighborhoodIntel.skuGaps[0].preferredSupplier} PO`,
      payload: { skuGapIndex: 0 },
    },
    {
      id: 'mis_2',
      type: 'peak_hour_promo',
      title: 'Evening 7–9 PM Slow-Mover Bundle Promo',
      insight: 'Combine slow-moving staples with high-velocity evening tea/snacks during your busiest UPI window.',
      actionLabel: 'Generate Shelf Talker & WhatsApp Offer',
      promoCard: {
        headline: `${shop.shopName} Evening Value Combo (6 PM – 9 PM)`,
        offerText: `Buy ${inventory[Math.min(7, inventory.length - 1)].name} + ${inventory[Math.min(9, inventory.length - 1)].name} & get ₹15 instant UPI cashback!`,
        whatsappCopy: `Namaste! Aaj shaam 6 se 9 baje tak ${shop.shopName} par special Evening Combo offer: ${inventory[Math.min(7, inventory.length - 1)].name} + ${inventory[Math.min(9, inventory.length - 1)].name} par ₹15 seedha discount. Jaldi aayein!`,
        validHours: '6:00 PM – 9:00 PM Daily',
      },
    },
    {
      id: 'mis_3',
      type: 'khatabook_recovery',
      title: `Recover ₹${totalKhataOverdue.toLocaleString('en-IN')} Overdue Khata Credit`,
      insight: `${khataAccounts.length} neighborhood accounts are overdue 7–16 days. Send polite UPI payment links in 1 tap.`,
      actionLabel: 'Queue UPI Payment Reminders',
    },
  ];

  const agentEvents: AgentExecutionEvent[] = [
    {
      id: 'age_1',
      agentName: 'AutonomousReorderAgent',
      title: `Auto-drafted PO for ${fourthItem.name} (25 ${fourthItem.unit})`,
      detail: `Burn rate predicts stockout in ~2 days. Queued directly to ${sup1.name}.`,
      timestamp: new Date(now.getTime() - 35 * 60 * 1000).toISOString(),
      status: 'queued',
      targetRole: 'both',
      orderId: 'del_pending_1',
    },
    {
      id: 'age_2',
      agentName: 'SupplyChainSyncAgent',
      title: `Delay Risk Computed: ${secondItem.name} (${sup0.name})`,
      detail: `2.2d stock left vs 4d delay. Backup split suggested via ${backupSup.name}.`,
      timestamp: new Date(now.getTime() - 44 * 60 * 1000).toISOString(),
      status: 'alert',
      targetRole: 'shopkeeper',
      orderId: 'del_delayed_1',
    },
    {
      id: 'age_3',
      agentName: 'SupplyChainSyncAgent',
      title: `Invoice INV-ST-2094 auto-pushed to Inventory`,
      detail: `${sup1.name} dispatched 24 ${thirdItem.unit} of ${thirdItem.name} (Batch SE-914).`,
      timestamp: new Date(now.getTime() - 120 * 60 * 1000).toISOString(),
      status: 'executed',
      targetRole: 'both',
      orderId: 'del_today_1',
    },
  ];

  const notes: ShopNote[] = [
    {
      id: 'note_sample_1',
      rawText: `${sup1.name} ka ${thirdItem.name} aaj subah aayega`,
      title: `${sup1.name} — ${thirdItem.name} delivery expected`,
      type: 'delivery',
      supplierId: sup1.id,
      supplierName: sup1.name,
      itemName: thirdItem.name,
      date: addDaysIso(now, 0),
      time: '10:30',
      reminderTime: '09:00',
      dayBeforeHeadsUp: true,
      linkedDeliveryId: 'del_today_1',
      done: false,
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'note_sample_2',
      rawText: `${sup0.name} la udya payment ₹4,500 karaych ahe`,
      title: `Payment to ${sup0.name} (₹4,500)`,
      type: 'payment',
      supplierId: sup0.id,
      supplierName: sup0.name,
      date: addDaysIso(now, 1),
      reminderTime: '09:00',
      dayBeforeHeadsUp: false,
      done: false,
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'note_sample_3',
      rawText: `${fourthItem.name} kal order karna hai (${sup1.name})`,
      title: `Order ${fourthItem.name}`,
      type: 'order',
      supplierId: sup1.id,
      supplierName: sup1.name,
      itemName: fourthItem.name,
      date: addDaysIso(now, 2),
      reminderTime: '09:00',
      dayBeforeHeadsUp: false,
      done: false,
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  return {
    shop,
    inventory,
    transactions,
    expenses,
    suppliers,
    deliveries,
    orderMessages,
    dismissedAlertKeys: [],
    notes,
    khataAccounts,
    neighborhoodIntel,
    growthMissions,
    agentEvents,
    isSampleData: true,
  };
}

/**
 * Creates a clean, real-data-only shop state for genuine onboarding completions.
 * Never fabricates historical UPI transactions, expenses, deliveries, or khata entries.
 */
export function createCleanShopState(
  partialShop: Partial<ShopProfile>,
  languageOverride?: Language,
  customInventory: InventoryItem[] = [],
  customSuppliers: Supplier[] = []
): ShopState {
  const nowIso = new Date().toISOString();
  const shopType: ShopType = partialShop.shopType || 'kirana';
  const lang: Language = languageOverride || partialShop.language || 'en';
  const shopId = partialShop.id || `shop_${Date.now()}`;
  const baseLat = partialShop.lat ?? 18.5204;
  const baseLng = partialShop.lng ?? 73.8567;

  const shop: ShopProfile = {
    id: shopId,
    ownerUid: partialShop.ownerUid,
    ownerName: partialShop.ownerName || 'Shopkeeper',
    ownerPhone: partialShop.ownerPhone || '9876543210',
    shopName: partialShop.shopName || 'My Shop',
    address: partialShop.address || 'Market Road',
    shopPhone: partialShop.shopPhone || partialShop.ownerPhone || '',
    placeId: partialShop.placeId || '',
    lat: baseLat,
    lng: baseLng,
    radiusMeters: partialShop.radiusMeters ?? 500,
    shopType,
    language: lang,
    mfaEnabled: partialShop.mfaEnabled ?? false,
    syncVersion: 1,
    createdAt: partialShop.createdAt || nowIso,
    updatedAt: nowIso,
  };

  const suppliers: Supplier[] = customSuppliers.map((s, idx) => ({
    ...s,
    inviteToken: s.inviteToken || `inv_${shopId}_${idx + 1}_${s.id.slice(-4)}`,
    lat: s.lat ?? baseLat,
    lng: s.lng ?? baseLng,
    radiusMeters: s.radiusMeters ?? 5000,
  }));

  return {
    shop,
    inventory: customInventory,
    transactions: [],
    expenses: [],
    suppliers,
    deliveries: [],
    orderMessages: [],
    dismissedAlertKeys: [],
    notes: [],
    khataAccounts: [],
    growthMissions: [],
    agentEvents: [],
    isSampleData: false,
  };
}

