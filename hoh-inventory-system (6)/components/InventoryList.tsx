import React, { useState, useMemo, useRef, useEffect } from 'react';
import { InventoryItem, Warehouse, ItemType } from '../types';
import { PencilIcon, TrashIcon, DollarSignIcon, SearchIcon, XIcon, ChevronDownIcon } from './Icons';

interface InventoryListProps {
  inventory: InventoryItem[];
  warehouses: Warehouse[];
  onEdit: (item: InventoryItem) => void;
  onSell: (item: InventoryItem) => void;
  onMassSell: (items: InventoryItem[]) => void;
  onDeleteItems: (itemIds: string[]) => void;
}

const InventoryList: React.FC<InventoryListProps> = ({ inventory, warehouses, onEdit, onSell, onMassSell, onDeleteItems }) => {
  const warehouseMap = new Map(warehouses.map(w => [w.id, w.name]));
  const [searchTerm, setSearchTerm] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setIsActionsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [actionsMenuRef]);

  const parsedSearch = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const prefixes = ['sku:', 'name:', 'brand:', 'tag:'];
    for (const prefix of prefixes) {
        if (term.startsWith(prefix)) {
            return {
                field: prefix.slice(0, -1) as 'sku' | 'name' | 'brand' | 'tag',
                value: term.substring(prefix.length).trim(),
            };
        }
    }
    return { field: 'all' as const, value: term };
  }, [searchTerm]);

  const filteredInventory = useMemo(() => {
    return inventory
      .map(item => {
          const purchaseDate = new Date(item.purchaseDate);
          const now = new Date();
          const diffTime = Math.abs(now.getTime() - purchaseDate.getTime());
          const daysInStock = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          return {...item, daysInStock};
      })
      .filter(item => warehouseFilter === 'ALL' || item.warehouseId === warehouseFilter)
      .filter(item => typeFilter === 'ALL' || item.type === typeFilter)
      .filter(item => {
        if (!parsedSearch.value) return true;

        switch (parsedSearch.field) {
            case 'sku':
                return item.sku.toLowerCase().includes(parsedSearch.value);
            case 'name':
                return item.name.toLowerCase().includes(parsedSearch.value);
            case 'brand':
                return item.brand?.toLowerCase().includes(parsedSearch.value) ?? false;
            case 'tag':
                return item.tags?.some(tag => tag.toLowerCase().includes(parsedSearch.value)) ?? false;
            case 'all':
            default:
                const tagMatch = item.tags?.some(tag => tag.toLowerCase().includes(parsedSearch.value));
                return (
                  item.name.toLowerCase().includes(parsedSearch.value) ||
                  item.sku.toLowerCase().includes(parsedSearch.value) ||
                  (item.brand && item.brand.toLowerCase().includes(parsedSearch.value)) ||
                  !!tagMatch
                );
        }
      });
  }, [inventory, parsedSearch, warehouseFilter, typeFilter]);
  
  const getDaysInStockColor = (days: number) => {
    if (days >= 90) return 'text-red-500 font-bold';
    if (days >= 60) return 'text-orange-400';
    if (days >= 30) return 'text-yellow-400';
    return 'text-text-main';
  };

  const handleSelectOne = (itemId: string) => {
    setSelectedItemIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const allFilteredIds = new Set(filteredInventory.map(item => item.id));
      setSelectedItemIds(allFilteredIds);
    } else {
      setSelectedItemIds(new Set());
    }
  };
  
  const handleMassSellClick = () => {
    const selectedItems = inventory.filter(item => selectedItemIds.has(item.id));
    onMassSell(selectedItems);
    setSelectedItemIds(new Set()); // Clear selection after initiating action
    setIsActionsMenuOpen(false);
  };

  const handleMassDeleteClick = () => {
    const ids = Array.from(selectedItemIds);
    onDeleteItems(ids);
    setSelectedItemIds(new Set()); // Clear selection after initiating action
    setIsActionsMenuOpen(false);
  };

  const isAllSelected = filteredInventory.length > 0 && selectedItemIds.size === filteredInventory.length;

  const inputStyles = "w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2";

  return (
    <div className="space-y-6">
      <div>
          <h2 className="text-3xl font-bold mb-4">Inventory</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="md:col-span-1 relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-secondary">
                  <SearchIcon />
                </span>
                <input
                  type="text"
                  placeholder="Search... (e.g., name:Yeezy, sku:GW1229)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`${inputStyles} pl-10`}
                />
            </div>
            <div>
              <select 
                value={warehouseFilter}
                onChange={e => setWarehouseFilter(e.target.value)}
                className={inputStyles}
              >
                <option value="ALL">All Warehouses</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <select 
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
                className={inputStyles}
              >
                <option value="ALL">All Types</option>
                {Object.values(ItemType).map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>
      </div>

      <div className="space-y-4">
        {filteredInventory.length > 0 ? (
            <>
                <div className="flex items-center justify-between p-2">
                    <div className="flex items-center gap-3">
                        <input
                            type="checkbox"
                            checked={isAllSelected}
                            onChange={handleSelectAll}
                            disabled={filteredInventory.length === 0}
                            className="h-4 w-4 rounded bg-secondary border-subtle text-primary focus:ring-primary focus:ring-offset-secondary disabled:cursor-not-allowed disabled:border-gray-700"
                            id="select-all-checkbox"
                        />
                        <label htmlFor="select-all-checkbox" className="text-sm text-text-secondary cursor-pointer">
                            Select all ({filteredInventory.length} items)
                        </label>
                    </div>
                </div>
                {filteredInventory.map(item => (
                    <div key={item.id} className={`bg-surface p-4 rounded-lg flex items-start gap-4 transition-all border ${selectedItemIds.has(item.id) ? 'border-primary' : 'border-surface hover:border-subtle/50'}`}>
                        <input
                            type="checkbox"
                            checked={selectedItemIds.has(item.id)}
                            onChange={() => handleSelectOne(item.id)}
                            className="mt-1 h-4 w-4 rounded bg-secondary border-subtle text-primary focus:ring-primary focus:ring-offset-secondary"
                        />
                        <img src={item.imageUrl} alt={item.name} className="w-20 h-20 sm:w-24 sm:h-24 rounded-md object-cover bg-base flex-shrink-0" />
                        <div className="flex-grow">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-bold text-text-main text-lg">{item.name}</p>
                                    <p className="text-sm text-text-secondary">{item.brand ? `${item.brand} • ` : ''}SKU: {item.sku || 'N/A'}</p>
                                </div>
                                <div className="hidden sm:flex items-center gap-4">
                                    <button onClick={() => onSell(item)} className="text-text-secondary hover:text-primary" title="Mark as Sold"><DollarSignIcon /></button>
                                    <button onClick={() => onEdit(item)} className="text-text-secondary hover:text-primary" title="Edit"><PencilIcon /></button>
                                    <button onClick={() => onDeleteItems([item.id])} className="text-text-secondary hover:text-red-500" title="Delete"><TrashIcon /></button>
                                </div>
                            </div>
                            <div className="mt-3 pt-3 border-t border-subtle/20 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                                <div><p className="text-xs text-text-secondary uppercase tracking-wider">Size</p><p className="font-medium text-text-main">{item.size}</p></div>
                                <div><p className="text-xs text-text-secondary uppercase tracking-wider">Cost</p><p className="font-medium text-text-main">${item.purchasePrice.toFixed(2)}</p></div>
                                <div><p className="text-xs text-text-secondary uppercase tracking-wider">Stocked</p><p className={`font-medium ${getDaysInStockColor(item.daysInStock)}`}>{item.daysInStock} days</p></div>
                                <div><p className="text-xs text-text-secondary uppercase tracking-wider">Warehouse</p><p className="font-medium text-text-main truncate" title={warehouseMap.get(item.warehouseId)}>{warehouseMap.get(item.warehouseId) ?? 'Unknown'}</p></div>
                            </div>
                            {item.tags && item.tags.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {item.tags.map(tag => (
                                        <span key={tag} className="bg-primary bg-opacity-20 text-primary text-xs font-medium px-2 py-0.5 rounded-full">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </>
        ) : (
             <div className="text-center py-16 px-6 bg-surface rounded-lg">
                <p className="text-text-secondary">
                    {inventory.length === 0
                    ? 'Your inventory is empty. Click the green + button to add an item.'
                    : 'No items match your current filters.'}
                </p>
            </div>
        )}
      </div>
      
      {selectedItemIds.size > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-surface p-3 rounded-lg shadow-2xl flex items-center gap-4 z-30 border border-subtle/20">
          <p className="text-sm font-medium text-text-main">{selectedItemIds.size} item{selectedItemIds.size > 1 ? 's' : ''} selected</p>
          <div className="relative" ref={actionsMenuRef}>
            <button
              onClick={() => setIsActionsMenuOpen(!isActionsMenuOpen)}
              className="flex items-center gap-1 bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md text-sm"
            >
              Actions
              <ChevronDownIcon />
            </button>
            {isActionsMenuOpen && (
              <div className="absolute bottom-full mb-2 w-56 origin-bottom bg-secondary rounded-md shadow-lg z-50 ring-1 ring-black ring-opacity-5">
                <div className="py-1" role="menu" aria-orientation="vertical">
                  <a
                    href="#"
                    onClick={(e) => { e.preventDefault(); handleMassSellClick(); }}
                    className="flex items-center gap-3 px-4 py-2 text-sm text-text-secondary hover:bg-subtle/20"
                    role="menuitem"
                  >
                    <DollarSignIcon />
                    Mark as Sold
                  </a>
                  <a
                    href="#"
                    onClick={(e) => { e.preventDefault(); handleMassDeleteClick(); }}
                    className="flex items-center gap-3 px-4 py-2 text-sm text-red-400 hover:bg-red-900/30"
                    role="menuitem"
                  >
                    <TrashIcon />
                    Delete Item(s)
                  </a>
                </div>
              </div>
            )}
          </div>
          <button onClick={() => setSelectedItemIds(new Set())} className="text-text-secondary hover:text-text-main" title="Clear selection">
            <XIcon />
          </button>
        </div>
      )}
    </div>
  );
};

export default InventoryList;