import React, { useState, useMemo } from 'react';
import { SkuInfo, ItemType } from '../types';
import { PencilIcon, TrashIcon, PlusIcon, ServerIcon, SearchIcon } from './Icons';
import SkuDatabaseImportExport from './SkuDatabaseImportExport';

interface SkuDatabasePageProps {
  skuDatabase: SkuInfo[];
  onEdit: (skuInfo: SkuInfo) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
  onImport: (items: SkuInfo[]) => void;
}

const SkuDatabasePage: React.FC<SkuDatabasePageProps> = ({ skuDatabase, onEdit, onDelete, onAdd, onImport }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ItemType>('ALL');

  const filteredSkus = useMemo(() => {
    return skuDatabase
      .filter(sku => typeFilter === 'ALL' || sku.type === typeFilter)
      .filter(sku => {
        if (!searchTerm.trim()) return true;
        const lowercasedTerm = searchTerm.toLowerCase();
        return (
          sku.name.toLowerCase().includes(lowercasedTerm) ||
          sku.sku.toLowerCase().includes(lowercasedTerm)
        );
      });
  }, [skuDatabase, searchTerm, typeFilter]);

  return (
    <div className="bg-surface p-6 rounded-lg shadow-lg">
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
        <div className="flex items-center gap-3">
            <ServerIcon className="h-6 w-6 text-text-secondary" />
            <h2 className="text-2xl font-bold">SKU Database</h2>
        </div>
        <button onClick={onAdd} className="flex items-center justify-center bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">
            <PlusIcon />
            <span className="ml-2">Add New SKU</span>
        </button>
      </div>
      <p className="text-subtle mb-6 max-w-3xl">This database automatically learns by saving SKU information when you add new items to your inventory. You can also manage entries manually here. When you add a new item, entering a known SKU will auto-fill the item's details.</p>
      
      <SkuDatabaseImportExport skuDatabase={skuDatabase} onImport={onImport} />

       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="md:col-span-1 relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-secondary">
              <SearchIcon />
            </span>
            <input
              type="text"
              placeholder="Search by name or SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2 pl-10"
            />
        </div>
        <div>
          <select 
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value as 'ALL' | ItemType)}
            className="w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2"
          >
            <option value="ALL">All Types</option>
            {Object.values(ItemType).map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>


      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="border-b border-subtle/20">
            <tr>
              <th className="p-3">Product Name</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Brand</th>
              <th className="p-3">Type</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredSkus.length > 0 ? (
              filteredSkus.map(skuInfo => (
                <tr key={skuInfo.id} className="border-b border-subtle/20 hover:bg-secondary">
                  <td className="p-3 flex items-center">
                    <img src={skuInfo.imageUrl} alt={skuInfo.name} className="w-12 h-12 rounded-md mr-4 object-cover bg-base flex-shrink-0" />
                    <span className="font-semibold">{skuInfo.name}</span>
                  </td>
                  <td className="p-3 font-mono text-text-secondary">{skuInfo.sku}</td>
                  <td className="p-3">{skuInfo.brand || 'N/A'}</td>
                  <td className="p-3">{skuInfo.type}</td>
                  <td className="p-3">
                    <div className="flex gap-4">
                      <button onClick={() => onEdit(skuInfo)} className="text-text-secondary hover:text-primary" title="Edit"><PencilIcon /></button>
                      <button onClick={() => onDelete(skuInfo.id)} className="text-text-secondary hover:text-red-500" title="Delete"><TrashIcon /></button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="text-center p-8 text-text-secondary">
                  {skuDatabase.length === 0
                    ? 'Your SKU database is empty. Add a new item to automatically populate it.'
                    : 'No SKUs match your current filters.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SkuDatabasePage;