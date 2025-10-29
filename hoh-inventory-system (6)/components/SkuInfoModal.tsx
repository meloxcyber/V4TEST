import React, { useState, useEffect } from 'react';
import { SkuInfo, ItemType, InventoryItem } from '../types';
import { XIcon, SparklesIcon } from './Icons';
import { generateCustomSku } from '../utils';

interface SkuInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (skuInfo: SkuInfo) => void;
  skuToEdit: SkuInfo | null;
  inventory: InventoryItem[];
}

const SkuInfoModal: React.FC<SkuInfoModalProps> = ({ isOpen, onClose, onSave, skuToEdit, inventory }) => {
  const [entry, setEntry] = useState<Omit<SkuInfo, 'id'>>({
    sku: '',
    name: '',
    type: ItemType.SNEAKER,
    brand: '',
    imageUrl: '',
  });

  useEffect(() => {
    if (skuToEdit) {
      setEntry({ ...skuToEdit });
    } else {
      setEntry({
        sku: '',
        name: '',
        type: ItemType.SNEAKER,
        brand: '',
        imageUrl: '',
      });
    }
  }, [skuToEdit, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEntry(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry.sku || !entry.name) {
      alert("SKU and Product Name are required.");
      return;
    }
    const finalEntry: SkuInfo = {
      ...entry,
      id: skuToEdit ? skuToEdit.id : `sku-${new Date().toISOString()}`,
    };
    onSave(finalEntry);
    onClose();
  };
  
  const handleGenerateSku = () => {
      if (!entry.name.trim()) {
          alert("Please enter a product name first to generate a SKU.");
          return;
      }
      const newSku = generateCustomSku(entry.name, entry.type, inventory);
      setEntry(prev => ({ ...prev, sku: newSku }));
  };

  const inputStyles = "mt-1 block w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-surface rounded-lg p-8 w-full max-w-lg relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-main">
          <XIcon />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-text-main">{skuToEdit ? 'Edit SKU Info' : 'Add New SKU Info'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="sku" className="block text-sm font-medium text-text-secondary">SKU / Style Code*</label>
            <div className="mt-1 flex items-center gap-2">
                <input type="text" name="sku" id="sku" value={entry.sku} onChange={handleChange} className={inputStyles} required />
                <button 
                  type="button" 
                  title="Generate Custom SKU" 
                  onClick={handleGenerateSku}
                  disabled={!entry.name.trim()}
                  className="flex-shrink-0 p-2.5 bg-secondary hover:bg-subtle/50 text-text-main font-bold rounded-md disabled:bg-gray-700 disabled:cursor-not-allowed disabled:text-text-secondary h-10"
                >
                    <SparklesIcon />
                </button>
            </div>
          </div>
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-text-secondary">Product Name*</label>
            <input type="text" name="name" id="name" value={entry.name} onChange={handleChange} className={inputStyles} required />
          </div>
          <div>
            <label htmlFor="brand" className="block text-sm font-medium text-text-secondary">Brand</label>
            <input type="text" name="brand" id="brand" value={entry.brand ?? ''} onChange={handleChange} className={inputStyles} />
          </div>
          <div>
            <label htmlFor="type" className="block text-sm font-medium text-text-secondary">Type*</label>
            <select name="type" id="type" value={entry.type} onChange={handleChange} className={inputStyles}>
              {Object.values(ItemType).map(type => <option key={type} value={type}>{type}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="imageUrl" className="block text-sm font-medium text-text-secondary">Image URL</label>
            <input type="text" name="imageUrl" id="imageUrl" value={entry.imageUrl ?? ''} onChange={handleChange} className={inputStyles} placeholder="https://..." />
          </div>
          <div className="flex justify-end pt-4">
            <button type="button" onClick={onClose} className="bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md mr-2">Cancel</button>
            <button type="submit" className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">{skuToEdit ? 'Save Changes' : 'Add SKU'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SkuInfoModal;