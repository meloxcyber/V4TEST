

import React from 'react';
import { ShippingManifest } from '../types';
import { PlusIcon, TruckIcon } from './Icons';

interface ShippingPageProps {
  manifests: ShippingManifest[];
  onOpenCreate: (manifest?: ShippingManifest) => void;
  onOpenDetail: (manifest: ShippingManifest) => void;
}

const ShippingPage: React.FC<ShippingPageProps> = ({ manifests, onOpenCreate, onOpenDetail }) => {

  const getStatusChip = (status: 'Draft' | 'Shipped') => {
    switch (status) {
      case 'Draft':
        return <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-yellow-500 bg-opacity-20 text-yellow-400">Draft</span>;
      case 'Shipped':
        return <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary bg-opacity-20 text-primary">Shipped</span>;
    }
  };
  
  const sortedManifests = [...manifests].sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="bg-surface p-6 rounded-lg shadow-lg">
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
        <div className="flex items-center gap-3">
          <TruckIcon className="h-8 w-8 text-primary" />
          <h2 className="text-3xl font-bold">Shipping Manifests</h2>
        </div>
        <button onClick={() => onOpenCreate()} className="flex items-center justify-center bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">
          <PlusIcon />
          <span className="ml-2">Create New Manifest</span>
        </button>
      </div>
      <p className="text-subtle mb-6 max-w-3xl">Group items together to create printable shipping manifests for warehouse transfers or external shipments. Marking a transfer as 'Shipped' will automatically update inventory locations.</p>

      <div className="space-y-4">
        {sortedManifests.length > 0 ? (
          sortedManifests.map(manifest => (
            <button 
              key={manifest.id}
              onClick={() => onOpenDetail(manifest)}
              className="w-full text-left bg-secondary p-4 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:ring-2 hover:ring-primary focus:outline-none focus:ring-2 focus:ring-primary transition-all"
            >
              <div className="flex-grow">
                <h3 className="font-bold text-lg text-text-main">{manifest.name}</h3>
                <p className="text-sm text-text-secondary">Created on {new Date(manifest.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="flex items-center gap-4 sm:gap-8">
                <div className="text-center">
                    <p className="text-xs text-subtle">Items</p>
                    {/* FIX: Use the correct 'items' property instead of the deprecated 'itemIds'. */}
                    <p className="font-semibold text-xl">{manifest.items.length}</p>
                </div>
                {getStatusChip(manifest.status)}
              </div>
            </button>
          ))
        ) : (
          <div className="text-center py-16 px-6 bg-secondary rounded-lg">
            <p className="text-text-secondary">No manifests created yet.</p>
            <p className="text-subtle mt-2 text-sm">Click "Create New Manifest" to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShippingPage;