

import React, { useState, useMemo } from 'react';
import { InventoryItem, ItemType } from '../types';
import { XIcon, SearchIcon, PencilIcon, DollarSignIcon, ChevronDownIcon } from './Icons';
import { WarehouseWithStats } from './WarehouseManager';

interface WarehouseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  warehouse: WarehouseWithStats | null;
  items: InventoryItem[];
  onEditItem: (item: InventoryItem) => void;
  onSellItem: (item: InventoryItem) => void;
}

type SortKey = 'purchaseDate' | 'daysInStock' | 'purchasePrice' | 'name';
type SortDirection = 'asc' | 'desc';

const itemTypeColors: Record<ItemType, string> = {
    [ItemType.SNEAKER]: 'bg-blue-500',
    [ItemType.STREETWEAR]: 'bg-purple-500',
    [ItemType.COLLECTIBLE]: 'bg-amber-500',
    [ItemType.TEXAS_MXRCH]: 'bg-red-500',
};


const WarehouseDetailModal: React.FC<WarehouseDetailModalProps> = ({ isOpen, onClose, warehouse, items, onEditItem, onSellItem }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'purchaseDate', direction: 'desc' });
  
  const inventoryBreakdown = useMemo(() => {
    if (!items || items.length === 0) return [];
    
    // Add explicit type for the 'acc' parameter to ensure correct type inference.
    const breakdown = items.reduce((acc: Record<ItemType, { count: number, value: number }>, item) => {
      if (!acc[item.type]) {
        acc[item.type] = { count: 0, value: 0 };
      }
      acc[item.type].count += 1;
      acc[item.type].value += item.purchasePrice;
      return acc;
    }, {} as Record<ItemType, { count: number, value: number }>);

    const totalValue = warehouse?.totalValue || 1;

    // FIX: Use Object.keys and map to preserve type information, which can be lost with Object.entries.
    // This resolves issues with spreading 'data' and accessing 'data.value'.
    return (Object.keys(breakdown) as ItemType[])
      .map(type => {
        const data = breakdown[type];
        return {
          type,
          count: data.count,
          value: data.value,
          percentage: (data.value / totalValue) * 100,
        };
      })
      .sort((a, b) => b.value - a.value);

  }, [items, warehouse]);

  const brandBreakdown = useMemo(() => {
    if (!items || items.length === 0) return [];
    
    const breakdown = items.reduce((acc: Record<string, { count: number, value: number }>, item) => {
        const brand = item.brand || 'Unknown';
        if (!acc[brand]) {
            acc[brand] = { count: 0, value: 0 };
        }
        acc[brand].count += 1;
        acc[brand].value += item.purchasePrice;
        return acc;
    }, {} as Record<string, { count: number, value: number }>);

    const totalValue = warehouse?.totalValue || 1;

    return Object.keys(breakdown)
        .map(brand => {
            const data = breakdown[brand];
            return {
                brand,
                count: data.count,
                value: data.value,
                percentage: (data.value / totalValue) * 100,
            };
        })
        .sort((a, b) => b.value - a.value);

  }, [items, warehouse]);

  const sortedAndFilteredItems = useMemo(() => {
    if (!warehouse) return [];

    const itemsWithDays = items.map(item => ({
        ...item,
        daysInStock: Math.ceil(Math.abs(new Date().getTime() - new Date(item.purchaseDate).getTime()) / (1000 * 60 * 60 * 24))
    }));

    const filtered = itemsWithDays.filter(item => {
      if (!searchTerm.trim()) return true;
      const lowercasedTerm = searchTerm.toLowerCase();
      const tagMatch = item.tags && item.tags.some(tag => tag.toLowerCase().includes(lowercasedTerm));
      return (
        item.name.toLowerCase().includes(lowercasedTerm) ||
        (item.sku && item.sku.toLowerCase().includes(lowercasedTerm)) ||
        (item.brand && item.brand.toLowerCase().includes(lowercasedTerm)) ||
        tagMatch
      );
    });

    return filtered.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        if (aValue < bValue) {
            return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
            return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
    });

  }, [items, searchTerm, warehouse, sortConfig]);

  if (!isOpen || !warehouse) return null;
  
  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [key, direction] = e.target.value.split('-') as [SortKey, SortDirection];
    setSortConfig({ key, direction });
  };
  
  const handleEdit = (item: InventoryItem) => {
    onEditItem(item);
    onClose();
  };

  const handleSell = (item: InventoryItem) => {
    onSellItem(item);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-surface rounded-lg p-6 w-full max-w-5xl max-h-[90vh] flex flex-col relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-main">
          <XIcon />
        </button>
        
        <div className="flex-shrink-0">
          <h2 className="text-3xl font-bold text-text-main">{warehouse.name}</h2>
          <div className="grid grid-cols-3 gap-4 text-center my-4 p-4 bg-secondary rounded-lg">
              <div>
                  <p className="text-sm text-text-secondary">Items</p>
                  <p className="text-2xl font-semibold text-text-main">{warehouse.itemCount}</p>
              </div>
              <div>
                  <p className="text-sm text-text-secondary">Avg. Days Stocked</p>
                  <p className={`text-2xl font-semibold`}>{warehouse.avgDaysInStock.toFixed(0)}</p>
              </div>
              <div>
                  <p className="text-sm text-text-secondary">Stock Value</p>
                  <p className="text-2xl font-bold text-primary">${warehouse.totalValue.toFixed(2)}</p>
              </div>
          </div>
          
          <div className="bg-secondary p-4 rounded-lg mb-4">
              <h3 className="text-lg font-semibold mb-3">Inventory Breakdown</h3>
              <div className="space-y-2">
                  {inventoryBreakdown.map(({ type, count, value, percentage }) => (
                      <div key={type} className="grid grid-cols-12 items-center gap-4 text-sm">
                          <div className="col-span-3 font-medium">{type}</div>
                          <div className="col-span-6">
                              <div className="w-full bg-base rounded-full h-2.5">
                                  <div className={`${itemTypeColors[type]} h-2.5 rounded-full`} style={{ width: `${percentage}%` }}></div>
                              </div>
                          </div>
                          <div className="col-span-3 text-right">
                              <span className="font-semibold">{count}</span>
                              <span className="text-text-secondary"> items / </span>
                              <span className="font-semibold text-primary">${value.toFixed(2)}</span>
                          </div>
                      </div>
                  ))}
              </div>
          </div>

          <div className="bg-secondary p-4 rounded-lg mb-4">
              <h3 className="text-lg font-semibold mb-3">Brand Breakdown</h3>
              <div className="space-y-2">
                  {brandBreakdown.map(({ brand, count, value, percentage }) => (
                      <div key={brand} className="grid grid-cols-12 items-center gap-4 text-sm">
                          <div className="col-span-3 font-medium truncate" title={brand}>{brand}</div>
                          <div className="col-span-6">
                              <div className="w-full bg-base rounded-full h-2.5">
                                  <div className={`bg-primary h-2.5 rounded-full`} style={{ width: `${percentage}%` }}></div>
                              </div>
                          </div>
                          <div className="col-span-3 text-right">
                              <span className="font-semibold">{count}</span>
                              <span className="text-text-secondary"> items / </span>
                              <span className="font-semibold text-primary">${value.toFixed(2)}</span>
                          </div>
                      </div>
                  ))}
              </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="relative flex-grow">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-secondary">
                <SearchIcon />
              </span>
              <input
                type="text"
                placeholder="Search items in this warehouse..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2 pl-10"
              />
            </div>
            <div className="relative flex-shrink-0 w-full md:w-56">
                <select 
                    onChange={handleSortChange}
                    value={`${sortConfig.key}-${sortConfig.direction}`}
                    className="w-full appearance-none bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2 pr-8"
                >
                    <option value="purchaseDate-desc">Date Purchased (Newest)</option>
                    <option value="purchaseDate-asc">Date Purchased (Oldest)</option>
                    <option value="daysInStock-desc">Days Stocked (Highest)</option>
                    <option value="daysInStock-asc">Days Stocked (Lowest)</option>
                    <option value="purchasePrice-desc">Price (Highest)</option>
                    <option value="purchasePrice-asc">Price (Lowest)</option>
                    <option value="name-asc">Name (A-Z)</option>
                    <option value="name-desc">Name (Z-A)</option>
                </select>
                <ChevronDownIcon className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary pointer-events-none"/>
            </div>
          </div>
        </div>
        
        <div className="flex-grow overflow-y-auto pr-2">
          {sortedAndFilteredItems.length > 0 ? (
            <div className="space-y-3">
              {sortedAndFilteredItems.map(item => (
                  <div key={item.id} className="bg-secondary p-3 rounded-lg flex items-center gap-4">
                      <img src={item.imageUrl} alt={item.name} className="w-16 h-16 rounded-md object-cover bg-base flex-shrink-0" />
                      <div className="flex-grow overflow-hidden">
                          <p className="font-bold text-text-main truncate" title={item.name}>{item.name}</p>
                          <p className="text-sm text-text-secondary">SKU: {item.sku || 'N/A'}</p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs mt-1">
                              <span>Size: <span className="font-semibold">{item.size}</span></span>
                              <span>Cost: <span className="font-semibold">${item.purchasePrice.toFixed(2)}</span></span>
                              <span>Stocked: <span className="font-semibold">{item.daysInStock} days</span></span>
                          </div>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <button onClick={() => handleSell(item)} className="p-2 text-text-secondary hover:bg-subtle/20 hover:text-primary rounded-md" title="Mark as Sold"><DollarSignIcon /></button>
                        <button onClick={() => handleEdit(item)} className="p-2 text-text-secondary hover:bg-subtle/20 hover:text-primary rounded-md" title="Edit"><PencilIcon /></button>
                      </div>
                  </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-text-secondary">
                {items.length === 0 ? 'This warehouse is empty.' : 'No items match your search.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WarehouseDetailModal;