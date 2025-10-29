import React, { useState, useEffect, useMemo } from 'react';
import { InventoryItem } from '../types';
import { XIcon } from './Icons';
import Spinner from './Spinner';

export interface MassSaleData {
  salePrice: number;
  saleDate: string;
  salePlatform: string;
  fees: number;
  shippingCost: number;
}

interface MassSellModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (saleDetails: MassSaleData) => void;
  items: InventoryItem[];
}

const MassSellModal: React.FC<MassSellModalProps> = ({ isOpen, onClose, onConfirm, items }) => {
  const [saleDetails, setSaleDetails] = useState<MassSaleData>({
    salePrice: 0,
    saleDate: new Date().toISOString().split('T')[0],
    salePlatform: '',
    fees: 0,
    shippingCost: 0,
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsSaving(false);
      // Reset form
      setSaleDetails({
        salePrice: 0,
        saleDate: new Date().toISOString().split('T')[0],
        salePlatform: '',
        fees: 0,
        shippingCost: 0,
      });
    }
  }, [isOpen]);

  const totals = useMemo(() => {
    if (items.length === 0) return { purchase: 0, sale: 0, profit: 0 };
    const totalPurchasePrice = items.reduce((sum, item) => sum + item.purchasePrice, 0);
    const totalSalePrice = saleDetails.salePrice * items.length;
    const totalFees = saleDetails.fees * items.length;
    const totalShipping = saleDetails.shippingCost * items.length;
    const totalProfit = totalSalePrice - totalPurchasePrice - totalFees - totalShipping;
    return {
      purchase: totalPurchasePrice,
      sale: totalSalePrice,
      profit: totalProfit,
    };
  }, [items, saleDetails]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSaleDetails(prev => ({
      ...prev,
      [name]: name === 'saleDate' || name === 'salePlatform' ? value : parseFloat(value) || 0,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    onConfirm(saleDetails);
  };

  const inputStyles = "mt-1 block w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2";


  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-surface rounded-lg p-8 w-full max-w-2xl relative flex flex-col max-h-[90vh]">
        <button onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-main">
          <XIcon />
        </button>
        <h2 className="text-2xl font-bold mb-2 text-text-main">Mass Mark as Sold</h2>
        <p className="text-text-secondary mb-6">Record the sale for <span className="font-semibold text-text-main">{items.length} items</span>. The details below will be applied to each item.</p>

        <div className="flex-grow flex flex-col md:flex-row gap-8 overflow-y-hidden">
          <form onSubmit={handleSubmit} className="md:w-1/2 space-y-4 flex flex-col">
            <p className="text-sm text-text-secondary bg-base p-3 rounded-md">Enter the sale details for a <strong className="text-text-main">single item</strong>. The totals will be calculated for the entire batch.</p>
            <div>
              <label htmlFor="salePrice" className="block text-sm font-medium text-text-secondary">Sale Price (per item)*</label>
              <input type="number" step="0.01" name="salePrice" id="salePrice" value={saleDetails.salePrice} onChange={handleChange} className={inputStyles} required />
            </div>
            <div>
              <label htmlFor="saleDate" className="block text-sm font-medium text-text-secondary">Sale Date*</label>
              <input type="date" name="saleDate" id="saleDate" value={saleDetails.saleDate} onChange={e => setSaleDetails(p => ({...p, saleDate: e.target.value}))} className={inputStyles} required />
            </div>
            <div>
              <label htmlFor="salePlatform" className="block text-sm font-medium text-text-secondary">Sold Where*</label>
              <input type="text" name="salePlatform" id="salePlatform" placeholder="e.g., StockX, GOAT" value={saleDetails.salePlatform} onChange={e => setSaleDetails(p => ({...p, salePlatform: e.target.value}))} className={inputStyles} required />
            </div>
            <div>
              <label htmlFor="fees" className="block text-sm font-medium text-text-secondary">Platform Fees (per item)</label>
              <input type="number" step="0.01" name="fees" id="fees" value={saleDetails.fees} onChange={handleChange} className={inputStyles} />
            </div>
            <div>
              <label htmlFor="shippingCost" className="block text-sm font-medium text-text-secondary">Shipping Cost (per item)</label>
              <input type="number" step="0.01" name="shippingCost" id="shippingCost" value={saleDetails.shippingCost} onChange={handleChange} className={inputStyles} />
            </div>

            <div className="flex justify-end pt-4 mt-auto">
              <button type="button" onClick={onClose} className="bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md mr-2">Cancel</button>
              <button type="submit" disabled={isSaving} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md w-44 h-10 flex justify-center items-center">
                {isSaving ? <Spinner /> : `Confirm ${items.length} Sales`}
              </button>
            </div>
          </form>

          <div className="md:w-1/2 flex flex-col">
             <h3 className="text-lg font-semibold mb-3">Selected Items</h3>
             <div className="bg-secondary p-3 rounded-lg mb-4 flex-shrink-0 max-h-48 overflow-y-auto">
                 <ul className="text-sm space-y-1">
                     {items.map(item => <li key={item.id} className="truncate" title={item.name}>{item.name}</li>)}
                 </ul>
             </div>
             <div className="bg-secondary p-4 rounded-md mt-auto space-y-3">
                <h3 className="text-lg font-semibold text-center mb-2">Batch Sale Summary</h3>
                <div className="flex justify-between items-center text-sm">
                    <span className="text-text-secondary">Total Purchase Cost</span>
                    <span className="font-mono">${totals.purchase.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                    <span className="text-text-secondary">Total Sale Revenue</span>
                    <span className="font-mono">${totals.sale.toFixed(2)}</span>
                </div>
                <hr className="border-subtle/20"/>
                <div className="flex justify-between items-center">
                    <span className="font-semibold text-text-main">Total Net Profit</span>
                    <span className={`text-2xl font-bold ${totals.profit >= 0 ? 'text-primary' : 'text-red-500'}`}>
                        {totals.profit >= 0 ? '+' : ''}${totals.profit.toFixed(2)}
                    </span>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MassSellModal;