

export enum ItemType {
  SNEAKER = 'Sneaker',
  STREETWEAR = 'Streetwear',
  COLLECTIBLE = 'Collectible',
  TEXAS_MXRCH = 'TexasMxrch',
}

export interface InventoryItem {
  id: string;
  name:string;
  type: ItemType;
  brand?: string;
  size: string;
  purchasePrice: number;
  purchaseDate: string;
  sku: string;
  imageUrl?: string;
  warehouseId: string;
  tags?: string[];
}

export interface Warehouse {
  id: string;
  name: string;
}

export interface SneakerSearchResult {
  shoeName: string;
  styleID: string;
  brand: string;
  thumbnail: string;
}

export interface Sale {
  id: string; // Unique ID for the sale
  itemId: string; // ID of the sold inventory item
  itemName: string;
  itemImageUrl?: string;
  itemType: ItemType;
  itemBrand?: string;
  purchasePrice: number;
  purchaseDate: string;
  salePrice: number;
  saleDate: string;
  salePlatform: string;
  fees: number;
  shippingCost: number;
  profit: number;
  roi: number;
  daysInStock: number;
  warehouseId: string;
  sku: string;
  tags?: string[];
}

export interface Credential {
  id: string;
  siteName: string;
  username?: string;
  password?: string;
  notes: string;
  type: 'Login' | 'Manual';
}

export interface SkuInfo {
  id: string;
  sku: string;
  name: string;
  type: ItemType;
  brand?: string;
  imageUrl?: string;
}

export interface ManifestItem {
  itemId: string;
  salePrice: number;
}

export interface ShippingManifest {
  id: string;
  name: string;
  createdAt: string; // YYYY-MM-DD
  shippedAt?: string; // YYYY-MM-DD
  status: 'Draft' | 'Shipped';
  destinationWarehouseId?: string;
  destinationCustom?: string;
  items: ManifestItem[];
  trackingNumber?: string;
  trackingProvider?: string;
}

// FIX: Added missing Expenditure types to resolve import errors.
export enum ExpenditureCategory {
  SUPPLIES = 'Supplies',
  SHIPPING = 'Shipping',
  FEES = 'Fees',
  SOFTWARE = 'Software',
  MARKETING = 'Marketing',
  OTHER = 'Other',
}

export interface Expenditure {
  id: string;
  name: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category: ExpenditureCategory;
  notes?: string;
}


export interface Profile {
  id: string;
  name: string;
  inventory: InventoryItem[];
  warehouses: Warehouse[];
  sales: Sale[];
  credentials: Credential[];
  skuDatabase: SkuInfo[];
  theme: string;
  shippingManifests?: ShippingManifest[];
}

export interface AppData {
  profiles: Profile[];
  activeProfileId: string | null;
}