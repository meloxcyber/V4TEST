
import React, { useState, useMemo } from 'react';
import { Warehouse, InventoryItem, Sale } from '../types';
import { PlusIcon, TrashIcon, CubeIcon, SearchIcon, InformationCircleIcon } from './Icons';
import WarehouseDetailModal from './WarehouseDetailModal';

// Define the shape of the warehouse object with calculated stats
export interface WarehouseWithStats extends Warehouse {
  itemCount: number;
  totalValue: number;
  avgDaysInStock: number;
  projectedProfit: number;
}

interface WarehouseManagerProps {
  inventory: InventoryItem[];
  warehouses: Warehouse[];
  sales: Sale[];
  onAddWarehouse: (name: string) => void;
  onDeleteWarehouse: (id: string) => void;
  onEditItem: (item: InventoryItem) => void;
  onSellItem: (item: InventoryItem) => void;
}

const InfoTooltip: React.FC<{ text: string }> = ({ text }) => (
    <div className="relative group">
        <InformationCircleIcon className="w-4 h-4 text-subtle cursor-pointer" />
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 p-2 text-xs bg-base text-text-main rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 border border-subtle/20">
            {text}
        </div>
    </div>
);


const WarehouseManager: React.FC<WarehouseManagerProps> = ({ inventory, warehouses, sales, onAddWarehouse, onDeleteWarehouse, onEditItem, onSellItem }) => {
  const [newWarehouseName, setNewWarehouseName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseWithStats | null>(null);

  const handleAddWarehouse = (e: React.FormEvent) => {
    e.preventDefault();
    if (newWarehouseName.trim()) {
      onAddWarehouse(newWarehouseName.trim());
      setNewWarehouseName('');
    }
  };
  
  const warehousesWithStats: WarehouseWithStats[] = useMemo(() => {
    const now = new Date();
    return warehouses
      .map(warehouse => {
        const itemsInWarehouse = inventory.filter(item => item.warehouseId === warehouse.id);
        const totalValue = itemsInWarehouse.reduce((sum, item) => sum + item.purchasePrice, 0);
        
        const salesInWarehouse = sales.filter(sale => sale.warehouseId === warehouse.id);
        const validRoiSales = salesInWarehouse.filter(s => isFinite(s.roi));
        const avgRoi = validRoiSales.length > 0 
            ? validRoiSales.reduce((sum, s) => sum + s.roi, 0) / validRoiSales.length 
            : 0;
        const projectedProfit = totalValue * (avgRoi / 100);

        let avgDaysInStock = 0;
        if (itemsInWarehouse.length > 0) {
            const totalDaysInStock = itemsInWarehouse.reduce((sum, item) => {
                const purchaseDate = new Date(item.purchaseDate);
                const diffTime = Math.abs(now.getTime() - purchaseDate.getTime());
                const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return sum + days;
            }, 0);
            avgDaysInStock = totalDaysInStock / itemsInWarehouse.length;
        }

        return {
          ...warehouse,
          itemCount: itemsInWarehouse.length,
          totalValue,
          avgDaysInStock,
          projectedProfit,
        };
      });
  }, [warehouses, inventory, sales]);

  const filteredWarehouses = useMemo(() => {
    return warehousesWithStats.filter(warehouse => warehouse.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [warehousesWithStats, searchTerm]);

  const itemsInSelectedWarehouse = useMemo(() => {
    if (!selectedWarehouse) return [];
    return inventory.filter(item => item.warehouseId === selectedWarehouse.id);
  }, [inventory, selectedWarehouse]);
  
  const getDaysInStockColor = (days: number) => {
    if (days >= 90) return 'text-red-500';
    if (days >= 60) return 'text-orange-400';
    if (days >= 30) return 'text-yellow-400';
    return 'text-text-main';
  };


  return (
    <>
      <div className="bg-surface p-6 rounded-lg shadow-lg">
        <div className="flex items-center gap-3 mb-6">
          <CubeIcon className="h-8 w-8 text-primary" />
          <h2 className="text-3xl font-bold">Manage Warehouses</h2>
        </div>

        <form onSubmit={handleAddWarehouse} className="flex gap-4 mb-6">
          <input
            type="text"
            value={newWarehouseName}
            onChange={(e) => setNewWarehouseName(e.target.value)}
            placeholder="New warehouse name"
            className="flex-grow bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2"
          />
          <button type="submit" className="flex items-center justify-center bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">
            <PlusIcon />
            <span className="ml-2">Add</span>
          </button>
        </form>
        
        <div className="relative mb-6">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-secondary">
              <SearchIcon />
          </span>
          <input
              type="text"
              placeholder="Search warehouses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2 pl-10"
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredWarehouses.length > 0 ? (
            filteredWarehouses.map(warehouse => (
              <button 
                key={warehouse.id} 
                onClick={() => setSelectedWarehouse(warehouse)}
                className="bg-secondary rounded-lg shadow-md text-left w-full hover:ring-2 hover:ring-primary focus:outline-none focus:ring-2 focus:ring-primary transition-all duration-150 overflow-hidden flex flex-col"
              >
                {/* Header with name and delete button */}
                <div className="p-4 flex justify-between items-start border-b border-subtle/20">
                  <h3 className="text-xl font-bold text-text-main pr-2">{warehouse.name}</h3>
                  <button 
                    onClick={(e) => { e.stopPropagation(); onDeleteWarehouse(warehouse.id); }} 
                    className="text-text-secondary hover:text-red-500 p-1 rounded-full hover:bg-base z-10 flex-shrink-0" 
                    title="Delete Warehouse"
                  >
                    <TrashIcon />
                  </button>
                </div>

                {/* Main content with key stat */}
                <div className="p-4">
                  <p className="text-sm text-text-secondary">Total Stock Value</p>
                  <p className="text-3xl font-bold text-primary">${warehouse.totalValue.toFixed(2)}</p>
                </div>
                
                <div className="px-4 pb-4 mt-auto">
                    <div className="flex items-center gap-2">
                        <p className="text-sm text-text-secondary">Projected Profit</p>
                        <InfoTooltip text="Calculated based on this warehouse's historical average ROI applied to the current stock value." />
                    </div>
                    <p className="text-2xl font-bold text-green-400">${warehouse.projectedProfit.toFixed(2)}</p>
                </div>

                {/* Footer with secondary stats */}
                <div className="grid grid-cols-2 gap-px bg-base/50">
                  <div className="bg-secondary p-3 text-center">
                    <p className="text-xs text-text-secondary">Item Count</p>
                    <p className="text-lg font-semibold text-text-main">{warehouse.itemCount}</p>
                  </div>
                  <div className="bg-secondary p-3 text-center">
                    <p className="text-xs text-text-secondary">Avg. Days Stocked</p>
                    <p className={`text-lg font-semibold ${getDaysInStockColor(warehouse.avgDaysInStock)}`}>
                      {warehouse.avgDaysInStock.toFixed(0)}
                    </p>
                  </div>
                </div>
              </button>
            ))
          ) : (
             <div className="col-span-full text-center py-12 bg-secondary rounded-lg">
                  <p className="text-text-secondary">
                      {warehouses.length === 0 ? 'No warehouses created yet. Add one to get started.' : 'No warehouses match your search.'}
                  </p>
              </div>
          )}
        </div>
      </div>
      <WarehouseDetailModal
        isOpen={!!selectedWarehouse}
        onClose={() => setSelectedWarehouse(null)}
        warehouse={selectedWarehouse}
        items={itemsInSelectedWarehouse}
        onEditItem={onEditItem}
        onSellItem={onSellItem}
      />
    </>
  );
};

export default WarehouseManager;