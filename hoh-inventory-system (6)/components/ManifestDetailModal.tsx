

import React from 'react';
import { ShippingManifest, InventoryItem, Warehouse } from '../types';
import { XIcon, PencilIcon, TrashIcon, TruckIcon } from './Icons';
import { getTrackingUrl } from '../utils';

declare const jspdf: any;

interface ManifestDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  manifest: ShippingManifest | null;
  inventory: InventoryItem[];
  warehouses: Warehouse[];
  onDelete: (id: string) => void;
  onMarkAsShipped: (manifest: ShippingManifest) => void;
  onEdit: (manifest: ShippingManifest) => void;
}

const ManifestDetailModal: React.FC<ManifestDetailModalProps> = ({ isOpen, onClose, manifest, inventory, warehouses, onDelete, onMarkAsShipped, onEdit }) => {
  const itemsInManifest = React.useMemo(() => {
    if (!manifest) return [];
    const itemMap = new Map(inventory.map(i => [i.id, i]));
    // FIX: Correctly type the initial value for the reduce function to ensure type safety for the accumulator.
    return manifest.items.reduce((acc, manifestItem) => {
      const inventoryItem = itemMap.get(manifestItem.itemId);
      if (inventoryItem) {
        acc.push({ ...inventoryItem, salePrice: manifestItem.salePrice });
      }
      return acc;
    }, [] as (InventoryItem & { salePrice: number })[]);
  }, [manifest, inventory]);

  const totalCostValue = React.useMemo(() => {
    return itemsInManifest.reduce((sum, item) => sum + item.purchasePrice, 0);
  }, [itemsInManifest]);

  const totalSaleValue = React.useMemo(() => {
    return itemsInManifest.reduce((sum, item) => sum + item.salePrice, 0);
  }, [itemsInManifest]);

  const destination = React.useMemo(() => {
    if (!manifest) return '';
    if (manifest.destinationWarehouseId) {
      return warehouses.find(w => w.id === manifest.destinationWarehouseId)?.name || 'Unknown Warehouse';
    }
    return manifest.destinationCustom || 'External Destination';
  }, [manifest, warehouses]);

  const handlePrint = () => {
    if (!manifest) return;
    if (typeof jspdf === 'undefined' || typeof jspdf.jsPDF === 'undefined') {
        alert('PDF library is not loaded. Please refresh the page and try again.');
        return;
    }
    const { jsPDF } = jspdf;
    const doc = new jsPDF();
    
    doc.setFontSize(22);
    doc.text(manifest.name, 14, 22);
    doc.setFontSize(12);
    doc.text(`Destination: ${destination}`, 14, 30);
    doc.text(`Total Items: ${itemsInManifest.length}`, 14, 36);
    doc.text(`Total Sale Value: $${totalSaleValue.toFixed(2)}`, 14, 42);

    const tableColumn = ["Product Name", "Size", "SKU", "Sale Price"];
    const tableRows = itemsInManifest.map(item => [
      item.name,
      item.size,
      item.sku,
      `$${item.salePrice.toFixed(2)}`
    ]);

    (doc as any).autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 50,
      theme: 'grid',
      headStyles: { fillColor: [34, 197, 94] },
    });
    
    doc.save(`${manifest.name.replace(/\s+/g, '_')}_${manifest.createdAt}.pdf`);
  };

  if (!isOpen || !manifest) return null;
  
  const trackingUrl = manifest.trackingNumber && manifest.trackingProvider ? getTrackingUrl(manifest.trackingProvider, manifest.trackingNumber) : null;


  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-surface rounded-lg p-6 w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-start mb-4 flex-shrink-0">
          <div>
            <h2 className="text-2xl font-bold">{manifest.name}</h2>
            <p className="text-sm text-subtle">
              Created: {new Date(manifest.createdAt).toLocaleDateString()} | Status: {manifest.status}
            </p>
          </div>
          <button onClick={onClose} className="text-text-secondary hover:text-text-main"><XIcon /></button>
        </div>

        <div className="flex-shrink-0">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center mb-4 p-4 bg-secondary rounded-lg">
                <div>
                    <p className="text-xs text-subtle">Destination</p>
                    <p className="font-semibold truncate">{destination}</p>
                </div>
                <div>
                    <p className="text-xs text-subtle">Total Items</p>
                    <p className="font-semibold">{itemsInManifest.length}</p>
                </div>
                <div>
                    <p className="text-xs text-subtle">Total Cost Value</p>
                    <p className="font-bold text-text-main">${totalCostValue.toFixed(2)}</p>
                </div>
                <div>
                    <p className="text-xs text-subtle">Total Sale Value</p>
                    <p className="font-bold text-primary">${totalSaleValue.toFixed(2)}</p>
                </div>
            </div>
            {trackingUrl && (
                <div className="bg-secondary p-3 rounded-lg mb-4">
                    <h4 className="text-sm font-medium text-subtle">Tracking Information</h4>
                    <div className="flex items-center gap-2 mt-1">
                        <TruckIcon className="w-5 h-5 text-primary" />
                        <a href={trackingUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline truncate">
                            {manifest.trackingProvider}: {manifest.trackingNumber}
                        </a>
                    </div>
                </div>
            )}
        </div>


        <div className="flex-grow overflow-y-auto pr-2">
          <table className="w-full text-left">
            <thead className="border-b-2 border-secondary sticky top-0 bg-surface">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Size</th>
                <th className="p-3">SKU</th>
                <th className="p-3 text-right">Sale Price</th>
              </tr>
            </thead>
            <tbody>
              {itemsInManifest.map(item => (
                <tr key={item.id} className="border-b border-secondary">
                  <td className="p-3 flex items-center gap-3">
                    <img src={item.imageUrl} alt={item.name} className="w-12 h-12 rounded-md object-cover bg-base" />
                    <span className="font-semibold">{item.name}</span>
                  </td>
                  <td className="p-3">{item.size}</td>
                  <td className="p-3 font-mono text-sm text-subtle">{item.sku}</td>
                  <td className="p-3 text-right font-semibold text-primary">${item.salePrice.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-center pt-4 mt-4 border-t border-secondary flex-shrink-0 gap-4">
          <div>
            <button onClick={() => onDelete(manifest.id)} className="flex items-center gap-2 text-sm text-red-500 hover:text-red-400 font-semibold">
              <TrashIcon /> Delete Manifest
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handlePrint} className="bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md">
              Print PDF
            </button>
            {manifest.status === 'Draft' && (
              <>
                <button onClick={() => onEdit(manifest)} className="bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md flex items-center gap-2">
                  <PencilIcon /> Edit
                </button>
                <button onClick={() => onMarkAsShipped(manifest)} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md flex items-center gap-2">
                  <TruckIcon /> Mark as Shipped
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManifestDetailModal;