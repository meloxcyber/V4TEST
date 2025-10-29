import React, { useState, useEffect, useMemo } from 'react';
import { InventoryItem, Warehouse, ShippingManifest, ManifestItem } from '../types';
import { XIcon, SearchIcon, PlusIcon, TrashIcon } from './Icons';

interface CreateManifestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (manifest: ShippingManifest) => void;
  inventory: InventoryItem[];
  warehouses: Warehouse[];
  manifestToEdit: ShippingManifest | null;
}

const CreateManifestModal: React.FC<CreateManifestModalProps> = ({ isOpen, onClose, onSave, inventory, warehouses, manifestToEdit }) => {
  const [name, setName] = useState('');
  const [destinationType, setDestinationType] = useState('warehouse');
  const [destinationWarehouseId, setDestinationWarehouseId] = useState('');
  const [destinationCustom, setDestinationCustom] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingProvider, setTrackingProvider] = useState('UPS');
  const [manifestItemsData, setManifestItemsData] = useState<Map<string, number>>(new Map());
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (manifestToEdit) {
        setName(manifestToEdit.name);
        setTrackingNumber(manifestToEdit.trackingNumber || '');
        setTrackingProvider(manifestToEdit.trackingProvider || 'UPS');
        setManifestItemsData(new Map(manifestToEdit.items.map(item => [item.itemId, item.salePrice])));
        if (manifestToEdit.destinationWarehouseId) {
          setDestinationType('warehouse');
          setDestinationWarehouseId(manifestToEdit.destinationWarehouseId);
          setDestinationCustom('');
        } else {
          setDestinationType('custom');
          setDestinationWarehouseId('');
          setDestinationCustom(manifestToEdit.destinationCustom || '');
        }
      } else {
        // Reset form for new manifest
        setName('');
        setDestinationType('warehouse');
        setDestinationWarehouseId(warehouses.length > 0 ? warehouses[0].id : '');
        setDestinationCustom('');
        setManifestItemsData(new Map());
        setSearchTerm('');
        setTrackingNumber('');
        setTrackingProvider('UPS');
      }
    }
  }, [isOpen, manifestToEdit, warehouses]);

  const availableInventory = useMemo(() => {
    const lowercasedTerm = searchTerm.toLowerCase();
    return inventory.filter(item => {
        if (!searchTerm.trim()) return true;
        return item.name.toLowerCase().includes(lowercasedTerm) ||
               item.sku.toLowerCase().includes(lowercasedTerm) ||
               (item.brand && item.brand.toLowerCase().includes(lowercasedTerm));
    });
  }, [inventory, searchTerm]);

  const manifestItems = useMemo(() => {
    return inventory.filter(item => manifestItemsData.has(item.id));
  }, [inventory, manifestItemsData]);
  
  const handleToggleItem = (itemId: string) => {
    setManifestItemsData(prev => {
      const newMap = new Map(prev);
      if (newMap.has(itemId)) {
        newMap.delete(itemId);
      } else {
        newMap.set(itemId, 0); // Default sale price to 0
      }
      return newMap;
    });
  };

  const handlePriceChange = (itemId: string, price: number) => {
    setManifestItemsData(prev => {
        const newMap = new Map(prev);
        newMap.set(itemId, price);
        return newMap;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please provide a name for the manifest.');
      return;
    }
    if (manifestItemsData.size === 0) {
      alert('Please add at least one item to the manifest.');
      return;
    }

    const manifestData: ShippingManifest = {
      id: manifestToEdit ? manifestToEdit.id : `manifest-${Date.now()}`,
      name,
      createdAt: manifestToEdit ? manifestToEdit.createdAt : new Date().toISOString().split('T')[0],
      status: manifestToEdit ? manifestToEdit.status : 'Draft',
      items: Array.from(manifestItemsData.entries()).map(([itemId, salePrice]) => ({ itemId, salePrice })),
      destinationWarehouseId: destinationType === 'warehouse' ? destinationWarehouseId : undefined,
      destinationCustom: destinationType === 'custom' ? destinationCustom : undefined,
      trackingNumber: trackingNumber.trim() || undefined,
      trackingProvider: trackingNumber.trim() ? trackingProvider : undefined,
    };
    onSave(manifestData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-surface rounded-lg p-6 w-full max-w-6xl max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-4 flex-shrink-0">
          <h2 className="text-2xl font-bold">{manifestToEdit ? 'Edit Manifest' : 'Create New Manifest'}</h2>
          <button onClick={onClose} className="text-text-secondary hover:text-text-main"><XIcon /></button>
        </div>
        
        <form onSubmit={handleSubmit} className="flex-grow flex flex-col gap-4 overflow-hidden">
           <div className="flex flex-col gap-4 flex-shrink-0">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1">
                  <label htmlFor="name" className="block text-sm font-medium text-text-secondary">Manifest Name*</label>
                  <input type="text" id="name" value={name} onChange={e => setName(e.target.value)} className="mt-1 block w-full bg-base border-subtle/50 rounded-md p-2" required />
                </div>
                <div>
                  <label htmlFor="destinationType" className="block text-sm font-medium text-text-secondary">Destination Type</label>
                  <select id="destinationType" value={destinationType} onChange={e => setDestinationType(e.target.value)} className="mt-1 block w-full bg-base border-subtle/50 rounded-md p-2">
                    <option value="warehouse">Internal Warehouse</option>
                    <option value="custom">External / Custom</option>
                  </select>
                </div>
                <div>
                  {destinationType === 'warehouse' ? (
                    <>
                      <label htmlFor="destinationWarehouseId" className="block text-sm font-medium text-text-secondary">Destination Warehouse*</label>
                      <select id="destinationWarehouseId" value={destinationWarehouseId} onChange={e => setDestinationWarehouseId(e.target.value)} className="mt-1 block w-full bg-base border-subtle/50 rounded-md p-2" required>
                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                      </select>
                    </>
                  ) : (
                    <>
                      <label htmlFor="destinationCustom" className="block text-sm font-medium text-text-secondary">Custom Destination*</label>
                      <input type="text" id="destinationCustom" value={destinationCustom} onChange={e => setDestinationCustom(e.target.value)} className="mt-1 block w-full bg-base border-subtle/50 rounded-md p-2" required />
                    </>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                      <label htmlFor="trackingNumber" className="block text-sm font-medium text-text-secondary">Tracking Number</label>
                      <input type="text" id="trackingNumber" value={trackingNumber} onChange={e => setTrackingNumber(e.target.value)} placeholder="Optional tracking number..." className="mt-1 block w-full bg-base border-subtle/50 rounded-md p-2" />
                  </div>
                  <div>
                      <label htmlFor="trackingProvider" className="block text-sm font-medium text-text-secondary">Shipping Provider</label>
                      <select id="trackingProvider" value={trackingProvider} onChange={e => setTrackingProvider(e.target.value)} className="mt-1 block w-full bg-base border-subtle/50 rounded-md p-2">
                          <option>UPS</option>
                          <option>USPS</option>
                          <option>FedEx</option>
                          <option>DHL</option>
                          <option>Other</option>
                      </select>
                  </div>
              </div>
            </div>
          
          <div className="flex-grow grid grid-cols-1 lg:grid-cols-2 gap-4 overflow-hidden">
            {/* Available Inventory */}
            <div className="bg-secondary p-4 rounded-lg flex flex-col overflow-hidden">
                <div className="relative mb-3 flex-shrink-0">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-secondary"><SearchIcon /></span>
                  <input type="text" placeholder="Search inventory..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full bg-base border-subtle/50 rounded-md p-2 pl-10" />
                </div>
                <div className="flex-grow overflow-y-auto pr-2">
                    <div className="space-y-2">
                        {availableInventory.map(item => (
                            <div key={item.id} className="bg-base p-2 rounded-md flex items-center gap-3">
                                <input type="checkbox" checked={manifestItemsData.has(item.id)} onChange={() => handleToggleItem(item.id)} className="h-4 w-4 rounded bg-secondary border-subtle text-primary focus:ring-primary focus:ring-offset-secondary flex-shrink-0" />
                                <img src={item.imageUrl} alt={item.name} className="w-12 h-12 rounded-md object-cover" />
                                <div className="flex-grow overflow-hidden">
                                    <p className="font-semibold text-sm truncate">{item.name}</p>
                                    <p className="text-xs text-text-secondary">Size: {item.size} • Cost: ${item.purchasePrice.toFixed(2)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            
            {/* Manifest Items */}
            <div className="bg-secondary p-4 rounded-lg flex flex-col overflow-hidden">
                <h3 className="text-lg font-semibold mb-3 flex-shrink-0">Items in Manifest ({manifestItemsData.size})</h3>
                <div className="flex-grow overflow-y-auto pr-2">
                    <div className="space-y-2">
                        {manifestItems.map(item => (
                             <div key={item.id} className="bg-base p-2 rounded-md flex items-center gap-3">
                                <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded-md object-cover" />
                                <div className="flex-grow overflow-hidden">
                                    <p className="font-semibold text-sm truncate">{item.name}</p>
                                    <p className="text-xs text-text-secondary">Size: {item.size} • SKU: {item.sku}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <label htmlFor={`price-${item.id}`} className="text-sm text-text-secondary">$</label>
                                    <input 
                                        type="number" 
                                        id={`price-${item.id}`} 
                                        value={manifestItemsData.get(item.id) ?? 0}
                                        onChange={(e) => handlePriceChange(item.id, parseFloat(e.target.value) || 0)}
                                        className="w-24 bg-secondary border-subtle/50 rounded-md p-1"
                                        placeholder="Sale Price"
                                    />
                                </div>
                                <button type="button" onClick={() => handleToggleItem(item.id)} className="text-red-500 hover:text-red-400 p-1 flex-shrink-0"><TrashIcon /></button>
                            </div>
                        ))}
                         {manifestItems.length === 0 && <p className="text-center text-sm text-subtle pt-8">Select items from the left to add them here.</p>}
                    </div>
                </div>
            </div>
          </div>
          
          <div className="flex justify-end gap-2 pt-4 flex-shrink-0">
            <button type="button" onClick={onClose} className="bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md">Cancel</button>
            <button type="submit" className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">
              {manifestToEdit ? 'Save Changes' : 'Save as Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateManifestModal;