
import React, { useState, useMemo } from 'react';
import { SkuInfo } from '../types';
import { XIcon } from './Icons';

interface SkuSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSku: (sku: SkuInfo) => void;
  skuDatabase: SkuInfo[];
}

const SkuSearchModal: React.FC<SkuSearchModalProps> = ({ isOpen, onClose, onSelectSku, skuDatabase }) => {
  const [query, setQuery] = useState('');

  const filteredResults = useMemo(() => {
    if (!query.trim()) {
      return skuDatabase;
    }
    const lowercasedQuery = query.toLowerCase();
    return skuDatabase.filter(item =>
      item.name.toLowerCase().includes(lowercasedQuery) ||
      item.sku.toLowerCase().includes(lowercasedQuery)
    );
  }, [query, skuDatabase]);


  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
    }
  };

  const handleSelect = (sku: SkuInfo) => {
    onSelectSku(sku);
    handleClose();
  };

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-[60]" onClick={handleClose}>
      <div className="bg-surface rounded-lg shadow-xl w-full max-w-4xl h-full max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center p-4 border-b border-secondary">
          <h2 className="text-xl font-semibold">Search Local Database</h2>
          <button onClick={handleClose} className="text-subtle hover:text-white"><XIcon/></button>
        </div>
        
        <div className="p-4 flex-grow flex flex-col overflow-hidden">
          <div className="flex gap-2 mb-4 flex-shrink-0">
            <input 
              type="text" 
              value={query} 
              onChange={e => setQuery(e.target.value)} 
              onKeyPress={handleKeyPress}
              placeholder="Search by name or SKU..." 
              className="flex-grow w-full px-4 py-2 bg-secondary border-secondary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              autoFocus
            />
          </div>

          <div className="flex-grow overflow-y-auto">
            {filteredResults.length === 0 && (
                <div className="p-4 text-center text-subtle">
                    {query.trim() ? "No results found in your database." : "Type to start searching your database."}
                </div>
            )}
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredResults.map(sku => (
                <div key={sku.id} className="bg-secondary rounded-lg border border-gray-700 overflow-hidden flex flex-col group">
                  <div className="relative w-full aspect-square bg-base">
                    <img 
                      src={sku.imageUrl} 
                      alt={sku.name} 
                      className="w-full h-full object-contain p-2"
                      onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/400x400/1e1e1e/a7a7a7?text=${sku.name.split(' ').join('+')}` }}
                    />
                  </div>
                  <div className="p-3 flex-grow flex flex-col">
                    <h3 className="font-semibold text-sm truncate flex-grow text-text-main" title={sku.name}>{sku.name}</h3>
                    <p className="text-gray-400 text-xs mt-1">SKU: {sku.sku || 'N/A'}</p>
                  </div>
                  <button 
                    onClick={() => handleSelect(sku)}
                    className="w-full bg-primary bg-opacity-0 group-hover:bg-opacity-100 text-white font-semibold py-2 transition-all duration-200"
                  >
                    Select
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SkuSearchModal;
