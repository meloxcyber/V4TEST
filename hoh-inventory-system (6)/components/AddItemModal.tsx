
import React, { useState, useEffect, useRef } from 'react';
import { InventoryItem, ItemType, Warehouse, SneakerSearchResult, SkuInfo } from '../types';
import { XIcon, SparklesIcon, XCircleIcon, SearchIcon, PhotoIcon, ServerIcon } from './Icons';
import Spinner from './Spinner';
import SneakerSearchModal from './SneakerSearchModal';
import SkuSearchModal from './SkuSearchModal';
import { generateCustomSku } from '../utils';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: InventoryItem, options: { quantity: number; sizes?: string[] }) => void;
  warehouses: Warehouse[];
  itemToEdit: InventoryItem | null;
  skuDatabase: SkuInfo[];
  inventory: InventoryItem[];
}

const getInitialItemState = (warehouses: Warehouse[]): Omit<InventoryItem, 'id'> => ({
  name: '',
  type: ItemType.SNEAKER,
  brand: '',
  size: '',
  purchasePrice: 0,
  purchaseDate: new Date().toISOString().split('T')[0],
  warehouseId: warehouses.length > 0 ? warehouses[0].id : '',
  imageUrl: undefined,
  sku: '',
  tags: [],
});


const AddItemModal: React.FC<AddItemModalProps> = ({ isOpen, onClose, onSave, warehouses, itemToEdit, skuDatabase, inventory }) => {
  const [item, setItem] = useState<Omit<InventoryItem, 'id' | 'sku'> & { id?: string, sku: string }>(getInitialItemState(warehouses));
  const [sizes, setSizes] = useState<string[]>([]);
  const [sizeInput, setSizeInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isSkuSearchModalOpen, setIsSkuSearchModalOpen] = useState(false);
  const [localImagePreview, setLocalImagePreview] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (itemToEdit) {
      setItem({ ...itemToEdit, tags: itemToEdit.tags || [] });
    } else {
      setItem(getInitialItemState(warehouses));
    }
    setSizes([]);
    setSizeInput('');
    setIsSaving(false);
    setTagInput('');
    setLocalImagePreview(null);
  }, [itemToEdit, warehouses, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setItem(prev => ({ ...prev, [name]: ['purchasePrice'].includes(name) ? parseFloat(value) : value }));
  };
  
  const handleClearForm = () => {
    setItem(getInitialItemState(warehouses));
    setLocalImagePreview(null);
    setTagInput('');
    setSizes([]);
    setSizeInput('');
  };

  const addTag = (tag: string) => {
    const newTag = tag.trim();
    if (newTag && !item.tags?.includes(newTag)) {
      setItem(prev => ({...prev, tags: [...(prev.tags || []), newTag]}));
    }
    setTagInput('');
  };

  const removeTag = (tagToRemove: string) => {
    setItem(prev => ({...prev, tags: prev.tags?.filter(tag => tag !== tagToRemove)}));
  };

  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const handleSizeInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const newSizes = sizeInput.split(',').map(s => s.trim()).filter(s => s);
      if (newSizes.length > 0) {
        setSizes(prev => [...prev, ...newSizes]);
      }
      setSizeInput('');
    }
  };

  const removeSize = (indexToRemove: number) => {
    setSizes(prev => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleImageFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setLocalImagePreview(dataUrl);
    };
    reader.readAsDataURL(file);
  };
  
  const handleSneakerSelect = async (sneaker: SneakerSearchResult) => {
    // Set basic info immediately for responsiveness
    setItem(prev => ({
        ...prev,
        name: sneaker.shoeName,
        sku: sneaker.styleID,
        imageUrl: sneaker.thumbnail,
        brand: sneaker.brand,
    }));
    setLocalImagePreview(null);
    setIsSearchModalOpen(false);
  };

  const handleSkuSelect = (skuInfo: SkuInfo) => {
    setItem(prev => ({
      ...prev,
      name: skuInfo.name,
      type: skuInfo.type,
      brand: skuInfo.brand,
      sku: skuInfo.sku,
      imageUrl: skuInfo.imageUrl,
    }));
    setLocalImagePreview(null);
    setIsSkuSearchModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item.warehouseId && warehouses.length > 0) {
      alert("Please select a warehouse.");
      return;
    }
    
    setIsSaving(true);
    const finalImageUrl = localImagePreview || item.imageUrl;
    
    const finalItemData: InventoryItem = {
      id: itemToEdit ? itemToEdit.id : '',
      name: item.name,
      type: item.type,
      brand: item.brand,
      size: item.size, // Used for editing, ignored for multi-add
      purchasePrice: item.purchasePrice,
      purchaseDate: item.purchaseDate,
      warehouseId: item.warehouseId,
      sku: item.sku,
      imageUrl: finalImageUrl,
      tags: item.tags || [],
    };

    if (itemToEdit) {
      onSave(finalItemData, { quantity: 1 });
    } else {
      if (sizes.length === 0) {
        alert("Please add at least one size.");
        setIsSaving(false);
        return;
      }
      if (!item.sku || !item.sku.trim()) {
        alert("SKU is required. Please enter or generate a SKU.");
        setIsSaving(false);
        return;
      }
      onSave(finalItemData, { quantity: sizes.length, sizes: sizes });
    }

    onClose();
  };
  
  const handleSkuBlur = () => {
    const sku = item.sku?.trim().toLowerCase();
    if (!sku) return;

    if (!item.name.trim()) {
        const matchedSkuInfo = skuDatabase
            .filter(s => sku.startsWith(s.sku.toLowerCase()))
            .sort((a, b) => b.sku.length - a.sku.length)[0];

        if (matchedSkuInfo) {
            setItem(prev => ({
                ...prev,
                name: matchedSkuInfo.name,
                type: matchedSkuInfo.type,
                imageUrl: matchedSkuInfo.imageUrl,
                brand: matchedSkuInfo.brand
            }));
            setLocalImagePreview(null);
        }
    }
  };
  
  const handleGenerateSku = () => {
      if (!item.name.trim()) {
          alert("Please enter an item name first to generate a SKU.");
          return;
      }
      const newSku = generateCustomSku(item.name, item.type, inventory);
      setItem(prev => ({ ...prev, sku: newSku }));
  };

  const currentImageUrl = localImagePreview || item.imageUrl;
  const inputStyles = "mt-1 block w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2";

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
        <div className="bg-surface rounded-lg p-8 w-full max-w-4xl max-h-[90vh] overflow-y-auto relative">
          <button onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-main">
            <XIcon />
          </button>
          <h2 className="text-3xl font-bold mb-6 text-text-main">{itemToEdit ? 'Edit Item' : 'Add New Item'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
             <div className="flex flex-col md:flex-row gap-8">
                {/* Image Uploader */}
                <div className="w-full md:w-1/3 flex-shrink-0">
                    <div className="relative aspect-square w-full bg-base rounded-lg flex items-center justify-center overflow-hidden border border-subtle/20">
                        {currentImageUrl ? (
                            <img src={currentImageUrl} alt="Item Preview" className="w-full h-full object-cover" />
                        ) : (
                           <div className="text-center text-text-secondary">
                                <PhotoIcon />
                                <p className="mt-2 text-sm">No Image</p>
                           </div>
                        )}
                    </div>
                    <button type="button" onClick={() => imageInputRef.current?.click()} disabled={isSaving} className="mt-4 w-full flex items-center justify-center bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md disabled:bg-gray-500 h-10">
                       <PhotoIcon /> <span className="ml-2">{currentImageUrl ? 'Change Image' : 'Upload Image'}</span>
                    </button>
                    <input type="file" ref={imageInputRef} onChange={handleImageFileSelected} accept="image/*" capture="environment" className="hidden" />
                </div>

                {/* Form Fields */}
                <div className="flex-grow space-y-4">
                    <div className="flex flex-col sm:flex-row items-end gap-2">
                      <div className="flex-grow w-full">
                        <label htmlFor="name" className="block text-sm font-medium text-text-secondary">Item Name*</label>
                        <input type="text" name="name" id="name" value={item.name} onChange={handleChange} className={inputStyles} required />
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto flex-shrink-0">
                          { !itemToEdit && (
                            <button type="button" title="Clear Form" onClick={handleClearForm} disabled={isSaving} className="flex-1 sm:flex-none flex items-center justify-center p-2.5 bg-secondary hover:bg-subtle/50 text-text-main font-bold rounded-md disabled:bg-gray-500 h-10">
                                <XCircleIcon />
                            </button>
                          )}
                          <button type="button" onClick={() => setIsSkuSearchModalOpen(true)} disabled={isSaving} className="flex-1 sm:flex-none flex items-center justify-center bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md disabled:bg-gray-500 h-10">
                            <ServerIcon className="h-5 w-5" />
                            <span className="ml-2 hidden sm:inline">Search DB</span>
                          </button>
                          <button type="button" onClick={() => setIsSearchModalOpen(true)} disabled={isSaving} className="flex-1 sm:flex-none flex items-center justify-center bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md disabled:bg-gray-500 h-10">
                            <SearchIcon />
                            <span className="ml-2 hidden sm:inline">StockX</span>
                          </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="type" className="block text-sm font-medium text-text-secondary">Type*</label>
                        <select name="type" id="type" value={item.type} onChange={handleChange} className={inputStyles}>
                          {Object.values(ItemType).map(type => <option key={type} value={type}>{type}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="brand" className="block text-sm font-medium text-text-secondary">Brand</label>
                        <input type="text" name="brand" id="brand" value={item.brand || ''} onChange={handleChange} placeholder="e.g., Nike, Supreme" className={inputStyles} />
                      </div>
                       <div className="md:col-span-2">
                        <label htmlFor="sku" className="block text-sm font-medium text-text-secondary">SKU / Style Code*</label>
                        <div className="mt-1 flex items-center gap-2">
                          <input type="text" name="sku" id="sku" value={item.sku} onChange={handleChange} onBlur={handleSkuBlur} className={inputStyles} required />
                          <button 
                            type="button" 
                            title="Generate Custom SKU" 
                            onClick={handleGenerateSku}
                            disabled={!item.name.trim()}
                            className="flex-shrink-0 p-2.5 bg-secondary hover:bg-subtle/50 text-text-main font-bold rounded-md disabled:bg-gray-700 disabled:cursor-not-allowed disabled:text-text-secondary h-10"
                          >
                              <SparklesIcon />
                          </button>
                        </div>
                      </div>
                      
                      {!itemToEdit ? (
                        <div className="md:col-span-2">
                          <label htmlFor="sizes" className="block text-sm font-medium text-text-secondary">Sizes (comma-separated)*</label>
                           <input 
                              type="text" 
                              id="sizes"
                              value={sizeInput}
                              onChange={e => setSizeInput(e.target.value)}
                              onKeyDown={handleSizeInputKeyDown}
                              placeholder="e.g., 9, 9.5, 10, 10"
                              className={inputStyles}
                          />
                          <div className="flex flex-wrap gap-2 mt-2 min-h-[24px]">
                              {sizes.map((size, index) => (
                                  <span key={`${size}-${index}`} className="flex items-center gap-x-1 bg-primary bg-opacity-20 text-primary text-xs font-medium px-2 py-1 rounded-full">
                                      {size}
                                      <button type="button" onClick={() => removeSize(index)} className="text-primary hover:text-white">
                                          &times;
                                      </button>
                                  </span>
                              ))}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label htmlFor="size" className="block text-sm font-medium text-text-secondary">Size*</label>
                          <input type="text" name="size" id="size" value={item.size} onChange={handleChange} className={inputStyles} required />
                        </div>
                      )}

                      <div>
                        <label htmlFor="purchasePrice" className="block text-sm font-medium text-text-secondary">Purchase Price (USD)*</label>
                        <input type="number" step="0.01" name="purchasePrice" id="purchasePrice" value={item.purchasePrice} onChange={handleChange} className={inputStyles} required />
                      </div>
                      <div>
                        <label htmlFor="purchaseDate" className="block text-sm font-medium text-text-secondary">Purchase Date*</label>
                        <input type="date" name="purchaseDate" id="purchaseDate" value={item.purchaseDate} onChange={handleChange} className={inputStyles} required />
                      </div>
                       <div>
                          <label htmlFor="warehouseId" className="block text-sm font-medium text-text-secondary">Warehouse*</label>
                          <select name="warehouseId" id="warehouseId" value={item.warehouseId} onChange={handleChange} className={inputStyles} required disabled={warehouses.length === 0}>
                            {warehouses.length > 0 ? warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>) : <option>Please create a warehouse first</option>}
                          </select>
                      </div>
                    </div>
                 </div>
              </div>

              <div className="md:col-span-2">
                  <label htmlFor="tags" className="block text-sm font-medium text-text-secondary">Tags</label>
                  <div className="mt-1">
                      <input 
                          type="text" 
                          id="tags"
                          value={tagInput}
                          onChange={e => setTagInput(e.target.value)}
                          onKeyDown={handleTagInputKeyDown}
                          placeholder="Type a tag and press Enter..."
                          className={inputStyles}
                      />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                      {item.tags?.map(tag => (
                          <span key={tag} className="flex items-center gap-x-1 bg-primary bg-opacity-20 text-primary text-xs font-medium px-2 py-1 rounded-full">
                              {tag}
                              <button type="button" onClick={() => removeTag(tag)} className="text-primary hover:text-white">
                                  &times;
                              </button>
                          </span>
                      ))}
                  </div>
              </div>

            <div className="flex justify-end pt-4">
              <button type="button" onClick={onClose} className="bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md mr-2">Cancel</button>
              <button type="submit" disabled={isSaving} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md w-36 h-10 flex justify-center items-center">
                {isSaving ? <Spinner /> : (itemToEdit ? 'Save Changes' : `Add ${sizes.length} Item${sizes.length !== 1 ? 's' : ''}`)}
              </button>
            </div>
          </form>
        </div>
      </div>
      <SneakerSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelectSneaker={handleSneakerSelect}
      />
      <SkuSearchModal
        isOpen={isSkuSearchModalOpen}
        onClose={() => setIsSkuSearchModalOpen(false)}
        onSelectSku={handleSkuSelect}
        skuDatabase={skuDatabase}
      />
    </>
  );
};

export default AddItemModal;