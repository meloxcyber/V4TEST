import React, { useState, useEffect } from 'react';
import { InventoryItem, Sale } from '../types';
import { XIcon } from './Icons';

interface MarkAsSoldModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (sale: Omit<Sale, 'id'>) => void;
  item: InventoryItem | null;
}

const MarkAsSoldModal: React.FC<MarkAsSoldModalProps> = ({ isOpen, onClose, onConfirm, item }) => {
  const [salePrice, setSalePrice] = useState(0);
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split('T')[0]);
  const [salePlatform, setSalePlatform] = useState('');
  const [fees, setFees] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [profit, setProfit] = useState(0);
  const [roi, setRoi] = useState(0);

  useEffect(() => {
    if (item) {
      setSalePrice(0);
      setFees(0);
      setShippingCost(0);
      setSalePlatform('');
      setSaleDate(new Date().toISOString().split('T')[0]);
    }
  }, [item]);

  useEffect(() => {
    if (item) {
      const calculatedProfit = salePrice - item.purchasePrice - fees - shippingCost;
      const calculatedRoi = item.purchasePrice > 0 ? (calculatedProfit / item.purchasePrice) * 100 : Infinity;
      setProfit(calculatedProfit);
      setRoi(calculatedRoi);
    }
  }, [salePrice, fees, shippingCost, item]);

  if (!isOpen || !item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const purchaseDateObj = new Date(item.purchaseDate);
    const saleDateObj = new Date(saleDate);
    const diffTime = saleDateObj.getTime() - purchaseDateObj.getTime();
    const daysInStock = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

    const newSale: Omit<Sale, 'id'> = {
      itemId: item.id,
      itemName: item.name,
      itemImageUrl: item.imageUrl,
      itemType: item.type,
      itemBrand: item.brand,
      purchasePrice: item.purchasePrice,
      purchaseDate: item.purchaseDate,
      salePrice,
      saleDate,
      salePlatform,
      fees,
      shippingCost,
      profit,
      roi,
      daysInStock,
      warehouseId: item.warehouseId,
      sku: item.sku,
      tags: item.tags || [],
    };
    onConfirm(newSale);
  };
  
  const inputStyles = "mt-1 block w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-surface rounded-lg p-8 w-full max-w-lg relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-main">
          <XIcon />
        </button>
        <h2 className="text-2xl font-bold mb-2 text-text-main">Mark as Sold</h2>
        <p className="text-text-secondary mb-6">Record the sale for: <span className="font-semibold text-text-main">{item.name}</span></p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="salePrice" className="block text-sm font-medium text-text-secondary">Sale Price (USD)*</label>
              <input type="number" step="0.01" name="salePrice" id="salePrice" value={salePrice} onChange={e => setSalePrice(parseFloat(e.target.value) || 0)} className={inputStyles} required />
            </div>
            <div>
              <label htmlFor="saleDate" className="block text-sm font-medium text-text-secondary">Sale Date*</label>
              <input type="date" name="saleDate" id="saleDate" value={saleDate} onChange={e => setSaleDate(e.target.value)} className={inputStyles} required />
            </div>
             <div className="md:col-span-2">
              <label htmlFor="salePlatform" className="block text-sm font-medium text-text-secondary">Sold Where*</label>
              <input type="text" name="salePlatform" id="salePlatform" placeholder="e.g., StockX, GOAT, eBay" value={salePlatform} onChange={e => setSalePlatform(e.target.value)} className={inputStyles} required />
            </div>
            <div>
              <label htmlFor="fees" className="block text-sm font-medium text-text-secondary">Platform Fees (USD)</label>
              <input type="number" step="0.01" name="fees" id="fees" value={fees} onChange={e => setFees(parseFloat(e.target.value) || 0)} className={inputStyles} />
            </div>
             <div>
              <label htmlFor="shippingCost" className="block text-sm font-medium text-text-secondary">Shipping Cost (USD)</label>
              <input type="number" step="0.01" name="shippingCost" id="shippingCost" value={shippingCost} onChange={e => setShippingCost(parseFloat(e.target.value) || 0)} className={inputStyles} />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-secondary p-4 rounded-md mt-6">
            <div className="flex justify-between items-center">
                <span className="font-medium text-text-secondary">Calculated Profit</span>
                <span className={`text-xl font-bold ${profit >= 0 ? 'text-primary' : 'text-red-500'}`}>
                    {profit >= 0 ? '+' : ''}${profit.toFixed(2)}
                </span>
            </div>
            <div className="flex justify-between items-center">
                <span className="font-medium text-text-secondary">ROI</span>
                <span className={`text-xl font-bold ${profit >= 0 ? 'text-primary' : 'text-red-500'}`}>
                    {isFinite(roi) ? `${roi.toFixed(1)}%` : '∞%'}
                </span>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button type="button" onClick={onClose} className="bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md mr-2">Cancel</button>
            <button type="submit" className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">Confirm Sale</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MarkAsSoldModal;