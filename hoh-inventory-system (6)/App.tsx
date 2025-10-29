

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AppData, Profile, InventoryItem, Warehouse, ItemType, Sale, Credential, SkuInfo, ShippingManifest } from './types';
import AddItemModal from './components/AddItemModal';
import InventoryList from './components/InventoryList';
import WarehouseManager from './components/WarehouseManager';
import Dashboard from './components/Dashboard';
import ReportsPage from './components/ReportsPage';
import ImportExport from './components/ImportExport';
import { PlusIcon, CubeIcon } from './components/Icons';
import MarkAsSoldModal from './components/MarkAsSoldModal';
import MassSellModal, { MassSaleData } from './components/MassSellModal';
import SalesList from './components/SalesList';
import CredentialsPage from './components/CredentialsPage';
import CredentialModal from './components/CredentialModal';
import ProfileSwitcher from './components/ProfileSwitcher';
import WelcomeScreen from './components/WelcomeScreen';
import SkuDatabasePage from './components/SkuDatabasePage';
import SkuInfoModal from './components/SkuInfoModal';
import { generateSkuBase, findNextSkuNumber, generateCustomSku, hexToRgb } from './utils';
import ConfirmationModal from './components/ConfirmationModal';
import Toast from './components/Toast';
import { themes } from './themes';
import ThemeChanger from './components/ThemeChanger';
import ShippingPage from './components/ShippingPage';
import CreateManifestModal from './components/CreateManifestModal';
import ManifestDetailModal from './components/ManifestDetailModal';
import { subscribeToInventory, addInventoryItems, updateInventoryItems, deleteInventoryItems } from './firebase.js';


type Page = 'dashboard' | 'reports' | 'inventory' | 'sales' | 'shipping' | 'warehouses' | 'import-export' | 'credentials' | 'sku-database';

const APP_DATA_KEY = 'HOH_Inventory_System_Data';

const createDefaultManual = (): Credential => ({
    id: 'manual-1',
    type: 'Manual',
    siteName: 'How to use this App',
    notes: 'Welcome to the HOH Inventory System! Here is a quick guide...\n\n1. Add warehouses first from the "Warehouses" page.\n2. Add items to your inventory using the global "Add New Item" button.\n3. Use the AI features in the Add Item modal to fetch market data or identify sneakers from an image.\n4. Mark items as sold from the inventory list to track your sales and profits.\n5. View your performance in the "Dashboard" and "Reports" sections.\n6. Use the "Manuals/Passwords" section to store important logins and notes.',
    username: '',
    password: ''
});

const createNewProfile = (name: string): Profile => ({
  id: new Date().toISOString(),
  name,
  inventory: [],
  warehouses: [],
  sales: [],
  credentials: [createDefaultManual()],
  skuDatabase: [],
  shippingManifests: [],
  theme: 'hohGreen',
});


const App = () => {
  const [appData, setAppData] = useState<AppData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [isMassSellModalOpen, setIsMassSellModalOpen] = useState(false);
  const [isCredentialModalOpen, setIsCredentialModalOpen] = useState(false);
  const [isSkuModalOpen, setIsSkuModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [itemIdsToDelete, setItemIdsToDelete] = useState<string[]>([]);
  const [isConfirmDeleteSaleOpen, setIsConfirmDeleteSaleOpen] = useState(false);
  const [saleIdToDelete, setSaleIdToDelete] = useState<string | null>(null);
  const [isConfirmDeleteManifestOpen, setIsConfirmDeleteManifestOpen] = useState(false);
  const [manifestIdToDelete, setManifestIdToDelete] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  
  const [itemToEdit, setItemToEdit] = useState<InventoryItem | null>(null);
  const [itemToSell, setItemToSell] = useState<InventoryItem | null>(null);
  const [itemsToMassSell, setItemsToMassSell] = useState<InventoryItem[]>([]);
  const [credentialToEdit, setCredentialToEdit] = useState<Credential | null>(null);
  const [skuToEdit, setSkuToEdit] = useState<SkuInfo | null>(null);

  // Shipping Manifest State
  const [isCreateManifestOpen, setIsCreateManifestOpen] = useState(false);
  const [isManifestDetailOpen, setIsManifestDetailOpen] = useState(false);
  const [manifestToView, setManifestToView] = useState<ShippingManifest | null>(null);
  const [manifestToEdit, setManifestToEdit] = useState<ShippingManifest | null>(null);


  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  useEffect(() => {
    // Load data from localStorage on initial render
    const savedData = localStorage.getItem(APP_DATA_KEY);
    let loadedData: AppData;
    if (savedData) {
      loadedData = JSON.parse(savedData);
    } else {
      loadedData = { profiles: [], activeProfileId: null };
    }
    
    // One-time data migration for missing fields
    let dataWasModified = false;
    const migratedProfiles = loadedData.profiles.map(profile => {
        let migratedProfile = { ...profile };

        if (typeof migratedProfile.theme === 'undefined') { dataWasModified = true; migratedProfile.theme = 'hohGreen'; }
        
        // Migration for shipping manifests
        if (typeof migratedProfile.shippingManifests === 'undefined') { 
            dataWasModified = true; 
            migratedProfile.shippingManifests = []; 
        } else {
            // Check if manifests need migration from itemIds to items
            const manifestsNeedMigration = migratedProfile.shippingManifests?.some((m: any) => m.itemIds && !m.items);
            if (manifestsNeedMigration) {
                dataWasModified = true;
                migratedProfile.shippingManifests = migratedProfile.shippingManifests!.map((m: any) => {
                    if (m.itemIds && !m.items) {
                        return {
                            ...m,
                            items: m.itemIds.map((id: string) => ({ itemId: id, salePrice: 0 })), // default salePrice to 0
                            itemIds: undefined,
                        };
                    }
                    return m;
                });
            }
        }


        const migratedInventory = (migratedProfile.inventory || []).map(item => {
            let migratedItem = { ...item };
            if (!item.sku) { dataWasModified = true; migratedItem.sku = generateCustomSku(item.name, item.type, migratedProfile.inventory); }
            if (typeof item.brand === 'undefined') { dataWasModified = true; migratedItem.brand = ''; }
            return migratedItem;
        });
        migratedProfile.inventory = migratedInventory;

        const migratedSales = (migratedProfile.sales || []).map(sale => {
            let migratedSale = { ...sale };
            if (!sale.sku) { dataWasModified = true; migratedSale.sku = generateCustomSku(sale.itemName, sale.itemType, []); }
            if (typeof sale.itemBrand === 'undefined') { dataWasModified = true; migratedSale.itemBrand = ''; }
            if (typeof sale.tags === 'undefined') { dataWasModified = true; migratedSale.tags = []; }
            return migratedSale;
        });
        migratedProfile.sales = migratedSales;

        return migratedProfile;
    });

    if (dataWasModified) {
        console.log("Data migration: Missing fields added to profiles.");
        const updatedData = { ...loadedData, profiles: migratedProfiles };
        setAppData(updatedData);
        localStorage.setItem(APP_DATA_KEY, JSON.stringify(updatedData));
    } else {
        setAppData(loadedData);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    // Save data to localStorage whenever it changes, inventory is now handled by Firebase
    if (appData && !isLoading) {
      const dataToSave = {
          ...appData,
          profiles: appData.profiles.map(p => {
              const { inventory, ...rest } = p;
              // We keep other profile data in localStorage, but inventory is from Firebase
              return rest;
          })
      };
      // We don't save inventory in localStorage anymore, but we can if we want a cache
      // For simplicity, let's just save the rest
      localStorage.setItem(APP_DATA_KEY, JSON.stringify(appData));
    }
  }, [appData, isLoading]);
  
  const activeProfile = useMemo(() => {
    if (!appData || !appData.activeProfileId) return null;
    return appData.profiles.find(p => p.id === appData.activeProfileId) || null;
  }, [appData]);

  useEffect(() => {
    if (activeProfile?.theme) {
      const theme = themes[activeProfile.theme] || themes.hohGreen;
      const root = document.documentElement;
      Object.entries(theme.colors).forEach(([name, colorValue]) => {
        const rgb = hexToRgb(colorValue);
        if (rgb) {
          root.style.setProperty(`--color-${name}`, `${rgb.r} ${rgb.g} ${rgb.b}`);
        }
      });
    }
  }, [activeProfile?.theme]);
  
  // Firebase subscription for inventory
  useEffect(() => {
    if (activeProfile) {
        const unsubscribe = subscribeToInventory(activeProfile.id, (inventoryItems: InventoryItem[]) => {
            updateActiveProfile(profile => ({
                ...profile,
                inventory: inventoryItems
            }));
        });
        return () => unsubscribe();
    }
  }, [activeProfile?.id]);


  const updateActiveProfile = useCallback((updater: (profile: Profile) => Profile) => {
    setAppData(prevData => {
      if (!prevData || !prevData.activeProfileId) {
        return prevData;
      }
      return {
        ...prevData,
        profiles: prevData.profiles.map(p =>
          p.id === prevData.activeProfileId ? updater(p) : p
        ),
      };
    });
  }, []);

  // Profile Handlers
  const handleSelectProfile = (id: string) => {
    setAppData(prev => prev ? { ...prev, activeProfileId: id } : null);
    setCurrentPage('dashboard');
  };

  const handleAddProfile = (name: string) => {
    const newProfile = createNewProfile(name);
    setAppData(prev => {
        const updatedProfiles = prev ? [...prev.profiles, newProfile] : [newProfile];
        return {
            profiles: updatedProfiles,
            activeProfileId: newProfile.id,
        };
    });
    setCurrentPage('dashboard');
  };

  const handleThemeChange = (themeName: string) => {
    updateActiveProfile(profile => ({
      ...profile,
      theme: themeName,
    }));
  };

  const handleSaveItem = async (itemData: InventoryItem, options: { quantity: number; sizes?: string[] }) => {
    if (!activeProfile) return;

    if (itemToEdit) {
      // --- EDIT LOGIC ---
      const finalItemData = { ...itemData, id: itemToEdit.id };
      await updateInventoryItems(activeProfile.id, [finalItemData]);
      
      // Update related sales and SKU DB in local state
      updateActiveProfile(profile => {
        const updatedSales = profile.sales.map(sale => {
            if (sale.sku === finalItemData.sku) {
              return { ...sale, itemName: finalItemData.name, itemType: finalItemData.type, itemImageUrl: finalItemData.imageUrl, itemBrand: finalItemData.brand };
            }
            return sale;
        });

        const updatedSkuDatabase = [...(profile.skuDatabase || [])];
        const canonicalSku = finalItemData.sku;
        if (canonicalSku && canonicalSku.trim() && canonicalSku.toLowerCase() !== 'n/a') {
          const skuDbIndex = updatedSkuDatabase.findIndex(s => s.sku.toLowerCase() === canonicalSku.toLowerCase());
          const newSkuDbEntry: SkuInfo = {
            id: skuDbIndex > -1 ? updatedSkuDatabase[skuDbIndex].id : `sku-${Date.now()}-${Math.random()}`,
            sku: canonicalSku,
            name: finalItemData.name,
            type: finalItemData.type,
            brand: finalItemData.brand,
            imageUrl: finalItemData.imageUrl,
          };
          if (skuDbIndex > -1) {
            updatedSkuDatabase[skuDbIndex] = newSkuDbEntry;
          } else {
            updatedSkuDatabase.push(newSkuDbEntry);
          }
        }
        return { ...profile, sales: updatedSales, skuDatabase: updatedSkuDatabase };
      });

      setToast({ message: 'Item updated successfully.', type: 'success' });

    } else {
      // --- ADD NEW ITEMS LOGIC ---
      const { sizes } = options;
      if (!sizes || sizes.length === 0) return;
      
      const newItems: Omit<InventoryItem, 'id'>[] = [];
      const hasProvidedSku = itemData.sku && itemData.sku.trim() !== '';
        
      let skuBase: string | null = null;
      let nextSkuNum = 0;
        
      if (!hasProvidedSku) {
          skuBase = generateSkuBase(itemData.name, itemData.type);
          nextSkuNum = findNextSkuNumber(skuBase, activeProfile.inventory);
      }
      
      sizes.forEach((size, index) => {
        let finalSku: string;
        if (hasProvidedSku) {
          finalSku = itemData.sku;
        } else {
          const paddedNum = String(nextSkuNum + index).padStart(3, '0');
          finalSku = `${skuBase!}-${paddedNum}`;
        }
        const { id, ...itemPayload } = itemData;
        newItems.push({
          ...itemPayload,
          size: size,
          sku: finalSku,
        });
      });
        
      await addInventoryItems(activeProfile.id, newItems);

      // --- SKU DATABASE LEARNING (Local State) ---
      updateActiveProfile(profile => {
          let updatedSkuDatabase = [...(profile.skuDatabase || [])];
          if (hasProvidedSku) {
            const skuExists = updatedSkuDatabase.some(s => s.sku.toLowerCase() === itemData.sku.toLowerCase());
            if (!skuExists) {
              updatedSkuDatabase.push({
                id: `sku-${Date.now()}-${Math.random()}`,
                sku: itemData.sku,
                name: itemData.name,
                type: itemData.type,
                brand: itemData.brand,
                imageUrl: itemData.imageUrl
              });
            }
          }
          return { ...profile, skuDatabase: updatedSkuDatabase };
      });
    }

    setItemToEdit(null);
  };
  
  const handleEditItem = (item: InventoryItem) => {
    setItemToEdit(item);
    setIsModalOpen(true);
  };

  const handleDeleteItems = (itemIds: string[]) => {
    if (itemIds.length === 0) return;
    setItemIdsToDelete(itemIds);
    setIsConfirmModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!activeProfile) return;
    const count = itemIdsToDelete.length;
    await deleteInventoryItems(activeProfile.id, itemIdsToDelete);
    
    setIsConfirmModalOpen(false);
    setItemIdsToDelete([]);
    setToast({ message: `${count} item${count > 1 ? 's' : ''} deleted successfully.`, type: 'success' });
  };


  const handleOpenSellModal = (item: InventoryItem) => {
    setItemToSell(item);
    setIsSellModalOpen(true);
  };

  const handleConfirmSale = async (saleData: Omit<Sale, 'id'>) => {
    if (!activeProfile) return;
    const newSale: Sale = { ...saleData, id: new Date().toISOString() };
    
    await deleteInventoryItems(activeProfile.id, [saleData.itemId]);

    updateActiveProfile(profile => ({
      ...profile,
      sales: [newSale, ...profile.sales],
    }));
    setIsSellModalOpen(false);
    setItemToSell(null);
  };

  const handleDeleteSale = (saleId: string) => {
    setSaleIdToDelete(saleId);
    setIsConfirmDeleteSaleOpen(true);
  };

  const handleConfirmDeleteSale = () => {
    if (!saleIdToDelete) return;
    updateActiveProfile(profile => ({
        ...profile,
        sales: profile.sales.filter(s => s.id !== saleIdToDelete)
    }));
    setIsConfirmDeleteSaleOpen(false);
    setSaleIdToDelete(null);
    setToast({ message: `Sale record deleted successfully.`, type: 'success' });
  };


  const handleOpenMassSellModal = (items: InventoryItem[]) => {
    if (items.length === 0) return;
    setItemsToMassSell(items);
    setIsMassSellModalOpen(true);
  };

  const handleConfirmMassSale = async (saleDetails: MassSaleData) => {
    if (!activeProfile) return;
    const newSales: Sale[] = itemsToMassSell.map(item => {
        const profit = saleDetails.salePrice - item.purchasePrice - saleDetails.fees - saleDetails.shippingCost;
        const roi = item.purchasePrice > 0 ? (profit / item.purchasePrice) * 100 : Infinity;
        
        const purchaseDateObj = new Date(item.purchaseDate);
        const saleDateObj = new Date(saleDetails.saleDate);
        const diffTime = saleDateObj.getTime() - purchaseDateObj.getTime();
        const daysInStock = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

        return {
            id: `${new Date().toISOString()}-${item.id}`,
            itemId: item.id,
            itemName: item.name,
            itemImageUrl: item.imageUrl,
            itemType: item.type,
            itemBrand: item.brand,
            purchasePrice: item.purchasePrice,
            purchaseDate: item.purchaseDate,
            salePrice: saleDetails.salePrice,
            saleDate: saleDetails.saleDate,
            salePlatform: saleDetails.salePlatform,
            fees: saleDetails.fees,
            shippingCost: saleDetails.shippingCost,
            profit,
            roi,
            daysInStock,
            warehouseId: item.warehouseId,
            sku: item.sku,
            tags: item.tags || [],
        };
    });

    const soldItemIds = new Set(itemsToMassSell.map(item => item.id));
    await deleteInventoryItems(activeProfile.id, Array.from(soldItemIds));

    updateActiveProfile(profile => ({
        ...profile,
        sales: [...newSales, ...profile.sales].sort((a, b) => new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime()),
    }));

    setIsMassSellModalOpen(false);
    setItemsToMassSell([]);
  };

  const handleAddWarehouse = (name: string) => {
    const newWarehouse: Warehouse = { id: new Date().toISOString(), name };
    updateActiveProfile(profile => ({
        ...profile,
        warehouses: [...profile.warehouses, newWarehouse]
    }));
  };

  const handleDeleteWarehouse = (id: string) => {
    if (activeProfile?.inventory.some(item => item.warehouseId === id)) {
        alert("Cannot delete a warehouse that contains inventory items.");
        return;
    }
     if (activeProfile?.sales.some(sale => sale.warehouseId === id)) {
        alert("Cannot delete a warehouse associated with past sales.");
        return;
    }
    if(window.confirm('Are you sure you want to delete this warehouse?')) {
        updateActiveProfile(profile => ({
            ...profile,
            warehouses: profile.warehouses.filter(w => w.id !== id)
        }));
    }
  };

  const handleImport = async (items: InventoryItem[]) => {
    if (!activeProfile || items.length === 0) return;

    const inventoryIdMap: Map<string, InventoryItem> = new Map(activeProfile.inventory.map(i => [i.id, i]));
    const inventorySkuSizeMap: Map<string, InventoryItem> = new Map(activeProfile.inventory.map(i => [`${i.sku?.toLowerCase()}-${i.size?.toLowerCase()}`, i]));

    const itemsToUpdate: InventoryItem[] = [];
    const itemsToAdd: Omit<InventoryItem, 'id'>[] = [];
    const processedIds = new Set<string>();

    items.forEach(importedItem => {
        let existingItem: InventoryItem | undefined;

        if (importedItem.id && inventoryIdMap.has(importedItem.id)) {
            existingItem = inventoryIdMap.get(importedItem.id);
        } 
        else if (importedItem.sku && importedItem.size) {
            const key = `${importedItem.sku.toLowerCase()}-${importedItem.size.toLowerCase()}`;
            const potentialMatch = inventorySkuSizeMap.get(key);
            if (potentialMatch && !processedIds.has(potentialMatch.id)) {
                 existingItem = potentialMatch;
            }
        }

        if (existingItem) {
            if (processedIds.has(existingItem.id)) return;
            itemsToUpdate.push({ ...existingItem, ...importedItem, id: existingItem.id });
            processedIds.add(existingItem.id);
        } else {
            const { id, ...rest } = importedItem;
            itemsToAdd.push({
                ...rest,
                imageUrl: importedItem.imageUrl || `https://picsum.photos/seed/${encodeURIComponent(importedItem.sku || importedItem.name)}/400/400`
            });
        }
    });

    if (itemsToAdd.length > 0) {
      await addInventoryItems(activeProfile.id, itemsToAdd);
    }
    if (itemsToUpdate.length > 0) {
      await updateInventoryItems(activeProfile.id, itemsToUpdate);
    }
    
    // Update local state for SKU database
    updateActiveProfile(p => {
        let updatedSkuDatabase = [...(p.skuDatabase || [])];
        const skuDbMap = new Map(updatedSkuDatabase.map(s => [s.sku.toLowerCase(), s]));

        items.forEach(item => {
            if (item.sku && item.type !== ItemType.COLLECTIBLE) {
                const skuKey = item.sku.toLowerCase();
                if (!skuDbMap.has(skuKey)) {
                    skuDbMap.set(skuKey, {
                        id: `sku-${Date.now()}-${Math.random()}`,
                        sku: item.sku,
                        name: item.name,
                        type: item.type,
                        brand: item.brand,
                        imageUrl: item.imageUrl,
                    });
                }
            }
        });

        return {
            ...p,
            skuDatabase: Array.from(skuDbMap.values())
        };
    });
  };
  
  const handleImportSales = (newSales: Sale[]) => {
    updateActiveProfile(profile => {
      if (!profile || newSales.length === 0) {
        return profile;
      }
      
      const updatedSales = [...profile.sales, ...newSales].sort((a, b) => new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime());
      
      return {
        ...profile,
        sales: updatedSales,
      };
    });
  };

  const handleSaveCredential = (credential: Credential) => {
    updateActiveProfile(p => {
        const existing = p.credentials.find(c => c.id === credential.id);
        if (existing) {
            return { ...p, credentials: p.credentials.map(c => c.id === credential.id ? credential : c) };
        }
        return { ...p, credentials: [...p.credentials, credential] };
    });
    setCredentialToEdit(null);
  };

  const handleEditCredential = (credential: Credential) => {
    setCredentialToEdit(credential);
    setIsCredentialModalOpen(true);
  };

  const handleDeleteCredential = (id: string) => {
    if (window.confirm('Are you sure you want to delete this entry? This action cannot be undone.')) {
        updateActiveProfile(p => ({
            ...p,
            credentials: p.credentials.filter(c => c.id !== id)
        }));
    }
  };

  const handleSaveSkuInfo = (skuInfo: SkuInfo) => {
    updateActiveProfile(p => {
        const skuDb = p.skuDatabase || [];
        const existing = skuDb.find(s => s.id === skuInfo.id);
        if (existing) {
            return { ...p, skuDatabase: skuDb.map(s => s.id === skuInfo.id ? skuInfo : s) };
        }
        return { ...p, skuDatabase: [...skuDb, skuInfo] };
    });
    setSkuToEdit(null);
  };

  const handleEditSkuInfo = (skuInfo: SkuInfo) => {
    setSkuToEdit(skuInfo);
    setIsSkuModalOpen(true);
  };

  const handleDeleteSkuInfo = (id: string) => {
    if (window.confirm('Are you sure you want to delete this SKU from the database? This will not affect existing inventory items.')) {
        updateActiveProfile(p => ({
            ...p,
            skuDatabase: (p.skuDatabase || []).filter(s => s.id !== id)
        }));
    }
  };
  
  const handleImportSkuDatabase = (importedSkus: SkuInfo[]) => {
    updateActiveProfile(p => {
        const skuDb = p.skuDatabase || [];
        const existingSkuMap: Map<string, SkuInfo> = new Map(skuDb.map(s => [s.sku.toLowerCase(), s]));

        for (const importedSku of importedSkus) {
            const key = importedSku.sku.toLowerCase();
            const existing = existingSkuMap.get(key);
            if (existing) {
                existingSkuMap.set(key, { ...existing, ...importedSku, id: existing.id });
            } else {
                existingSkuMap.set(key, importedSku);
            }
        }

        const updatedSkuDatabase = Array.from(existingSkuMap.values());
        return { ...p, skuDatabase: updatedSkuDatabase };
    });
  };
  
  // --- Shipping Manifest Handlers ---
  const handleSaveManifest = (manifest: ShippingManifest) => {
    updateActiveProfile(p => {
      const manifests = p.shippingManifests || [];
      const existingIndex = manifests.findIndex(m => m.id === manifest.id);
      if (existingIndex > -1) {
        const newManifests = [...manifests];
        newManifests[existingIndex] = manifest;
        return { ...p, shippingManifests: newManifests };
      }
      return { ...p, shippingManifests: [...manifests, manifest] };
    });
    setManifestToEdit(null);
    setIsCreateManifestOpen(false);
    setToast({ message: 'Manifest saved as a draft.', type: 'success' });
  };
  
  const handleDeleteManifest = (id: string) => {
    setManifestIdToDelete(id);
    setIsConfirmDeleteManifestOpen(true);
  };

  const handleConfirmDeleteManifest = () => {
    if (!manifestIdToDelete) return;
    updateActiveProfile(p => ({
      ...p,
      shippingManifests: (p.shippingManifests || []).filter(m => m.id !== manifestIdToDelete),
    }));
    setToast({ message: 'Manifest deleted.', type: 'success' });
    setIsConfirmDeleteManifestOpen(false);
    setManifestIdToDelete(null);
    setIsManifestDetailOpen(false);
    setManifestToView(null);
  };

  const handleMarkManifestAsShipped = (manifest: ShippingManifest) => {
    if (manifest.status === 'Shipped') return;
    
    updateActiveProfile(p => {
      // 1. Update manifest status
      const updatedManifest = { ...manifest, status: 'Shipped' as 'Shipped', shippedAt: new Date().toISOString().split('T')[0] };
      const updatedManifests = (p.shippingManifests || []).map(m => m.id === manifest.id ? updatedManifest : m);
      
      // 2. Update inventory items if it's an internal warehouse transfer
      let updatedInventory = p.inventory;
      if (updatedManifest.destinationWarehouseId) {
        const itemIdsToMove = new Set(manifest.items.map(item => item.itemId));
        updatedInventory = p.inventory.map(item => {
          if (itemIdsToMove.has(item.id)) {
            return { ...item, warehouseId: updatedManifest.destinationWarehouseId! };
          }
          return item;
        });
      }
      // Since inventory is in firebase, we need to call firebase update
      if (updatedManifest.destinationWarehouseId) {
          const itemsToMove = p.inventory
              .filter(item => manifest.items.some(mi => mi.itemId === item.id))
              .map(item => ({ ...item, warehouseId: updatedManifest.destinationWarehouseId! }));
          if (itemsToMove.length > 0) {
              updateInventoryItems(p.id, itemsToMove);
          }
      }

      return { ...p, shippingManifests: updatedManifests, inventory: updatedInventory };
    });

    setToast({ message: `Manifest "${manifest.name}" marked as shipped.`, type: 'success' });
    setIsManifestDetailOpen(false);
    setManifestToView(null);
  };

  const openManifestDetail = (manifest: ShippingManifest) => {
    setManifestToView(manifest);
    setIsManifestDetailOpen(true);
  };
  
  const openCreateManifest = (manifest?: ShippingManifest) => {
    setManifestToEdit(manifest || null);
    setIsCreateManifestOpen(true);
  };

  const NavButton: React.FC<{page: Page, label: string}> = ({ page, label }) => (
    <button
      onClick={() => setCurrentPage(page)}
      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${currentPage === page ? 'bg-primary text-white' : 'text-text-secondary hover:bg-secondary hover:text-text-main'}`}
    >
      {label}
    </button>
  );

  const renderPage = () => {
    if (!activeProfile) return null;
    switch (currentPage) {
      case 'inventory':
        return <InventoryList 
            inventory={activeProfile.inventory} 
            warehouses={activeProfile.warehouses} 
            onEdit={handleEditItem} 
            onSell={handleOpenSellModal} 
            onMassSell={handleOpenMassSellModal}
            onDeleteItems={handleDeleteItems}
        />;
      case 'sales':
        return <SalesList 
            sales={activeProfile.sales} 
            warehouses={activeProfile.warehouses} 
            onImportSales={handleImportSales}
            onDeleteSale={handleDeleteSale}
        />;
      case 'shipping':
        return <ShippingPage
            manifests={activeProfile.shippingManifests || []}
            onOpenCreate={openCreateManifest}
            onOpenDetail={openManifestDetail}
        />;
      case 'warehouses':
        return <WarehouseManager 
            inventory={activeProfile.inventory} 
            warehouses={activeProfile.warehouses} 
            sales={activeProfile.sales}
            onAddWarehouse={handleAddWarehouse} 
            onDeleteWarehouse={handleDeleteWarehouse}
            onEditItem={handleEditItem}
            onSellItem={handleOpenSellModal}
        />;
      case 'import-export':
        return <ImportExport inventory={activeProfile.inventory} warehouses={activeProfile.warehouses} onImport={handleImport} />;
      case 'credentials':
        return <CredentialsPage credentials={activeProfile.credentials} onEdit={handleEditCredential} onDelete={handleDeleteCredential} onAdd={() => { setCredentialToEdit(null); setIsCredentialModalOpen(true); }} />;
      case 'sku-database':
        return <SkuDatabasePage 
            skuDatabase={activeProfile.skuDatabase || []} 
            onEdit={handleEditSkuInfo} 
            onDelete={handleDeleteSkuInfo} 
            onAdd={() => { setSkuToEdit(null); setIsSkuModalOpen(true); }}
            onImport={handleImportSkuDatabase}
        />;
      case 'reports':
        return <ReportsPage inventory={activeProfile.inventory} sales={activeProfile.sales} warehouses={activeProfile.warehouses} />;
      case 'dashboard':
      default:
        return <Dashboard inventory={activeProfile.inventory} sales={activeProfile.sales} warehouses={activeProfile.warehouses} />;
    }
  };

  if (isLoading || !appData) {
    return <div className="min-h-screen bg-base flex items-center justify-center text-white">Loading...</div>;
  }

  if (!activeProfile) {
    return <WelcomeScreen profiles={appData.profiles} onSelectProfile={handleSelectProfile} onCreateProfile={handleAddProfile} />;
  }


  return (
    <div className="min-h-screen bg-base font-sans">
      <header className="bg-surface/80 backdrop-blur-sm p-3 flex justify-between items-center border-b border-subtle/20 sticky top-0 z-40">
        <div className="flex items-center gap-3">
            <CubeIcon className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold text-text-main">HOH inventory system</h1>
        </div>
        <nav className="hidden lg:flex items-center space-x-1 bg-base p-1 rounded-lg">
           <NavButton page="dashboard" label="Dashboard" />
           <NavButton page="reports" label="Reports" />
           <NavButton page="inventory" label="Inventory" />
           <NavButton page="sales" label="Sales" />
           <NavButton page="shipping" label="Shipping" />
           <NavButton page="credentials" label="Manuals/Passwords" />
           <NavButton page="sku-database" label="SKU Database" />
           <NavButton page="warehouses" label="Warehouses" />
           <NavButton page="import-export" label="Import/Export" />
        </nav>
        <div className="flex items-center gap-2">
            <ThemeChanger 
                themes={themes}
                activeTheme={activeProfile.theme}
                onChangeTheme={handleThemeChange}
            />
            <ProfileSwitcher 
                profiles={appData.profiles} 
                activeProfile={activeProfile}
                onSelectProfile={handleSelectProfile}
                onAddProfile={handleAddProfile}
            />
        </div>
      </header>
      
      <main className="p-4 sm:p-6 lg:p-8">
        {renderPage()}
      </main>

       <button
        onClick={() => { setItemToEdit(null); setIsModalOpen(true); }}
        className="fixed bottom-8 right-8 bg-primary hover:bg-primary-hover text-white rounded-full p-4 shadow-lg transition-transform hover:scale-110 z-30"
        aria-label="Add New Item"
      >
        <PlusIcon />
      </button>

      <AddItemModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveItem}
        warehouses={activeProfile.warehouses}
        itemToEdit={itemToEdit}
        skuDatabase={activeProfile.skuDatabase || []}
        inventory={activeProfile.inventory || []}
      />
      <MarkAsSoldModal 
        isOpen={isSellModalOpen}
        onClose={() => setIsSellModalOpen(false)}
        onConfirm={handleConfirmSale}
        item={itemToSell}
      />
      <MassSellModal
        isOpen={isMassSellModalOpen}
        onClose={() => setIsMassSellModalOpen(false)}
        onConfirm={handleConfirmMassSale}
        items={itemsToMassSell}
      />
      <CredentialModal
        isOpen={isCredentialModalOpen}
        onClose={() => setIsCredentialModalOpen(false)}
        onSave={handleSaveCredential}
        credentialToEdit={credentialToEdit}
      />
      <SkuInfoModal
        isOpen={isSkuModalOpen}
        onClose={() => setIsSkuModalOpen(false)}
        onSave={handleSaveSkuInfo}
        skuToEdit={skuToEdit}
        inventory={activeProfile.inventory || []}
      />
      {isCreateManifestOpen && (
        <CreateManifestModal
          isOpen={isCreateManifestOpen}
          onClose={() => { setIsCreateManifestOpen(false); setManifestToEdit(null); }}
          onSave={handleSaveManifest}
          inventory={activeProfile.inventory}
          warehouses={activeProfile.warehouses}
          manifestToEdit={manifestToEdit}
        />
      )}
      {manifestToView && (
        <ManifestDetailModal
          isOpen={isManifestDetailOpen}
          onClose={() => { setIsManifestDetailOpen(false); setManifestToView(null); }}
          manifest={manifestToView}
          inventory={activeProfile.inventory}
          warehouses={activeProfile.warehouses}
          onDelete={handleDeleteManifest}
          onMarkAsShipped={handleMarkManifestAsShipped}
          onEdit={openCreateManifest}
        />
      )}
      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Confirm Deletion"
        message={
          <p>
            Are you sure you want to permanently delete{' '}
            <strong>{itemIdsToDelete.length} item{itemIdsToDelete.length > 1 ? 's' : ''}</strong>?
            This action cannot be undone.
          </p>
        }
        confirmText="Delete"
        isDestructive
      />
       <ConfirmationModal
        isOpen={isConfirmDeleteSaleOpen}
        onClose={() => setIsConfirmDeleteSaleOpen(false)}
        onConfirm={handleConfirmDeleteSale}
        title="Confirm Sale Deletion"
        message={
          <p>
            Are you sure you want to permanently delete this sale record? 
            This action cannot be undone and will not restock the item.
          </p>
        }
        confirmText="Delete Sale"
        isDestructive
      />
      <ConfirmationModal
        isOpen={isConfirmDeleteManifestOpen}
        onClose={() => setIsConfirmDeleteManifestOpen(false)}
        onConfirm={handleConfirmDeleteManifest}
        title="Confirm Manifest Deletion"
        message={
          <p>
            Are you sure you want to permanently delete this manifest?
            This action cannot be undone.
          </p>
        }
        confirmText="Delete Manifest"
        isDestructive
      />
      {toast && (
        <Toast 
            message={toast.message} 
            type={toast.type}
            onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default App;