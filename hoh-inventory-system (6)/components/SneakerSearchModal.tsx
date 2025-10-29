
import React, { useState } from 'react';
import { SneakerSearchResult } from '../types';
import { searchSneakers } from '../services/sneakerDBService';
import { XIcon } from './Icons';
import Spinner from './Spinner';

interface SneakerSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSneaker: (sneaker: SneakerSearchResult) => void;
}

const SneakerSearchModal: React.FC<SneakerSearchModalProps> = ({ isOpen, onClose, onSelectSneaker }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SneakerSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsLoading(true);
    setError(null);
    setResults([]);
    
    try {
      const data = await searchSneakers(query);
      if (data.length === 0) {
          setError("No results found on StockX. Try a different search term.");
      } else {
          setResults(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };
  
  const handleSelect = (sneaker: SneakerSearchResult) => {
    onSelectSneaker(sneaker);
    handleClose();
  };
  
  const handleClose = () => {
    setQuery('');
    setResults([]);
    setError(null);
    setIsLoading(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-[60]" onClick={handleClose}>
      <div className="bg-surface rounded-lg shadow-xl w-full max-w-4xl h-full max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center p-4 border-b border-secondary">
          <h2 className="text-xl font-semibold">Search StockX</h2>
          <button onClick={handleClose} className="text-subtle hover:text-white"><XIcon/></button>
        </div>
        
        <div className="p-4 flex-grow flex flex-col overflow-hidden">
          <div className="flex gap-2 mb-4 flex-shrink-0">
            <input 
              type="text" 
              value={query} 
              onChange={e => setQuery(e.target.value)} 
              onKeyPress={handleKeyPress}
              placeholder="e.g., Air Jordan 1 High Chicago" 
              className="flex-grow w-full px-4 py-2 bg-secondary border-secondary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button onClick={handleSearch} disabled={isLoading} className="bg-primary hover:bg-primary-hover text-white font-semibold px-6 py-2 rounded-lg flex items-center justify-center w-28">
              {isLoading ? <Spinner /> : 'Search'}
            </button>
          </div>
          
          <div className="flex-grow overflow-y-auto">
            {error && <div className="p-4 mb-4 text-sm text-red-400 bg-red-900 bg-opacity-30 rounded-lg">{error}</div>}
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {results.map(sneaker => (
                <div key={sneaker.styleID + sneaker.shoeName} className="bg-secondary rounded-lg border border-gray-700 overflow-hidden flex flex-col group">
                  <div className="relative w-full aspect-square bg-base">
                    <img 
                      src={sneaker.thumbnail} 
                      alt={sneaker.shoeName} 
                      className="w-full h-full object-contain p-2"
                      onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/400x400/1e1e1e/a7a7a7?text=${sneaker.shoeName.split(' ').join('+')}` }}
                    />
                  </div>
                  <div className="p-3 flex-grow flex flex-col">
                    <h3 className="font-semibold text-sm truncate flex-grow text-text-main" title={sneaker.shoeName}>{sneaker.shoeName}</h3>
                    <p className="text-gray-400 text-xs mt-1">SKU: {sneaker.styleID || 'N/A'}</p>
                  </div>
                  <button 
                    onClick={() => handleSelect(sneaker)}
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

export default SneakerSearchModal;
