import React, { useState } from 'react';
import { InventoryItem, Warehouse, ItemType } from '../types';
import { TrashIcon, SearchIcon, XIcon } from './Icons';

interface BulkDeletePageProps {
  inventory: InventoryItem[];
  warehouses: Warehouse[];
  onDelete: (itemIds: string[]) => void;
}

const BulkDeletePage: React.FC<BulkDeletePageProps> = ({ inventory, warehouses, onDelete }) => {
    const [warehouseFilter, setWarehouseFilter] = useState('ALL');
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [dateFromFilter, setDateFromFilter] = useState('');
    const [dateToFilter, setDateToFilter] = useState('');
    const [tagFilter, setTagFilter] = useState('');
    
    const [foundItems, setFoundItems] = useState<InventoryItem[] | null>(null);

    const handleFindItems = () => {
        const filtered = inventory.filter(item => {
            if (warehouseFilter !== 'ALL' && item.warehouseId !== warehouseFilter) return false;
            if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
            
            const tag = tagFilter.trim().toLowerCase();
            if (tag && !(item.tags || []).some(t => t.toLowerCase().includes(tag))) return false;

            if (dateFromFilter) {
                try {
                    if (new Date(item.purchaseDate) < new Date(dateFromFilter)) return false;
                } catch (e) { /* ignore invalid date */ }
            }
            if (dateToFilter) {
                try {
                    if (new Date(item.purchaseDate) > new Date(dateToFilter)) return false;
                } catch (e) { /* ignore invalid date */ }
            }

            return true;
        });
        setFoundItems(filtered);
    };

    const handleDelete = () => {
        if (!foundItems || foundItems.length === 0) return;
        const idsToDelete = foundItems.map(item => item.id);
        onDelete(idsToDelete);
        setFoundItems(null);
        clearFilters(false); // Keep filters, just clear results
    };
    
    const clearFilters = (clearResults = true) => {
        setWarehouseFilter('ALL');
        setTypeFilter('ALL');
        setDateFromFilter('');
        setDateToFilter('');
        setTagFilter('');
        if (clearResults) {
            setFoundItems(null);
        }
    };

    const renderResults = () => {
        if (foundItems === null) {
            return null;
        }

        return (
            <div className="mt-8">
                <div className="bg-secondary p-4 rounded-t-lg">
                     <h3 className="text-lg font-semibold">
                        Found {foundItems.length} item(s) matching your criteria.
                    </h3>
                    <p className="text-sm text-subtle">Review the items below before deleting them permanently.</p>
                </div>

                {foundItems.length > 0 ? (
                    <div className="max-h-96 overflow-y-auto border-x border-b border-secondary rounded-b-lg">
                        <table className="w-full text-left">
                            <thead className="bg-base sticky top-0">
                                <tr>
                                    <th className="p-3">Item</th>
                                    <th className="p-3">SKU</th>
                                    <th className="p-3">Warehouse</th>
                                </tr>
                            </thead>
                            <tbody className="bg-secondary">
                                {foundItems.map(item => (
                                    <tr key={item.id} className="border-t border-base">
                                        <td className="p-3 flex items-center gap-4">
                                            <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded-md object-cover bg-base flex-shrink-0" />
                                            <span className="font-semibold">{item.name}</span>
                                        </td>
                                        <td className="p-3 font-mono text-sm text-subtle">{item.sku}</td>
                                        <td className="p-3 text-sm text-subtle">{warehouses.find(w => w.id === item.warehouseId)?.name || 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center p-8 text-text-secondary bg-secondary rounded-b-lg">
                        No items found matching your search criteria.
                    </div>
                )}
                
                {foundItems.length > 0 && (
                     <div className="mt-6 text-center">
                        <button 
                            onClick={handleDelete}
                            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-md text-lg mx-auto"
                        >
                            <TrashIcon />
                            Delete {foundItems.length} Item(s) Permanently
                        </button>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="bg-surface p-6 rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-2">Bulk Item Deletion</h2>
            <div className="bg-red-900 bg-opacity-30 border border-red-500 text-red-300 p-4 rounded-lg mb-6">
                <p><strong>Warning:</strong> This is a powerful tool for permanently removing multiple items from your inventory. Please review your selections carefully before deleting, as this action is irreversible.</p>
            </div>

            <div className="bg-secondary p-6 rounded-lg">
                <h3 className="text-lg font-semibold mb-4">1. Select Deletion Criteria</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-subtle mb-1">Warehouse</label>
                        <select value={warehouseFilter} onChange={e => setWarehouseFilter(e.target.value)} className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2">
                            <option value="ALL">Any Warehouse</option>
                            {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-subtle mb-1">Item Type</label>
                        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2">
                            <option value="ALL">Any Type</option>
                            {Object.values(ItemType).map(type => <option key={type} value={type}>{type}</option>)}
                        </select>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-subtle mb-1">Contains Tag</label>
                        <input type="text" value={tagFilter} onChange={e => setTagFilter(e.target.value)} placeholder="e.g., hold, trade" className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2"/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-subtle mb-1">Purchase Date From</label>
                        <input type="date" value={dateFromFilter} onChange={e => setDateFromFilter(e.target.value)} className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2"/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-subtle mb-1">Purchase Date To</label>
                        <input type="date" value={dateToFilter} onChange={e => setDateToFilter(e.target.value)} className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2"/>
                    </div>
                </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-4">
                <button 
                    onClick={handleFindItems} 
                    className="flex-grow flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-bold py-3 px-4 rounded-md text-base"
                >
                    <SearchIcon />
                    Find Matching Items
                </button>
                 <button 
                    onClick={() => clearFilters()} 
                    className="flex-shrink-0 flex items-center justify-center gap-2 bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-4 rounded-md"
                >
                    <XIcon />
                    Clear Filters & Results
                </button>
            </div>
            
            {renderResults()}
        </div>
    );
};

export default BulkDeletePage;