

import React, { useRef, useState } from 'react';
import { InventoryItem, ItemType, Warehouse } from '../types';
import { UploadIcon, DownloadIcon, XIcon } from './Icons';
import { generateCustomSku } from '../utils';
import Spinner from './Spinner';

interface ImportExportProps {
  inventory: InventoryItem[];
  warehouses: Warehouse[];
  onImport: (items: InventoryItem[]) => void;
}

const ResultsModal: React.FC<{ status: any; onClose: () => void }> = ({ status, onClose }) => {
    if (!status.showResults) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
            <div className="bg-surface rounded-lg p-8 w-full max-w-2xl max-h-[80vh] flex flex-col">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold">Import Complete</h2>
                    <button onClick={onClose} className="text-subtle hover:text-white"><XIcon /></button>
                </div>
                <div className="bg-secondary p-4 rounded-lg mb-4 flex justify-around text-center">
                    <div>
                        <p className="text-subtle text-sm">SUCCESSFUL</p>
                        <p className="text-2xl font-bold text-primary">{status.successCount}</p>
                    </div>
                     <div>
                        <p className="text-subtle text-sm">FAILED</p>
                        <p className="text-2xl font-bold text-red-500">{status.errorCount}</p>
                    </div>
                </div>
                {status.errors.length > 0 && (
                    <div className="flex-grow overflow-y-auto">
                        <h3 className="text-lg font-semibold mb-2">Error Details</h3>
                        <ul className="bg-base p-3 rounded-md space-y-2 text-sm">
                           {status.errors.map((error: string, index: number) => (
                               <li key={index} className="text-red-400 font-mono border-b border-secondary pb-1">{error}</li>
                           ))}
                        </ul>
                    </div>
                )}
                 <div className="flex justify-end pt-4">
                    <button onClick={onClose} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};


const ImportExport: React.FC<ImportExportProps> = ({ inventory, warehouses, onImport }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
   const [importStatus, setImportStatus] = useState({
        inProgress: false,
        successCount: 0,
        errorCount: 0,
        errors: [] as string[],
        showResults: false,
    });

  const handleExport = () => {
    const warehouseMap = new Map(warehouses.map(w => [w.id, w.name]));
    const headers = ['id', 'name', 'type', 'brand', 'size', 'purchasePrice', 'purchaseDate', 'sku', 'warehouseName', 'tags', 'imageUrl'];
    const csvContent = [
      headers.join(','),
      ...inventory.map(item => [
        item.id,
        `"${item.name.replace(/"/g, '""')}"`,
        item.type,
        `"${(item.brand || '').replace(/"/g, '""')}"`,
        item.size,
        item.purchasePrice,
        item.purchaseDate,
        item.sku,
        warehouseMap.get(item.warehouseId) ?? '',
        `"${(item.tags || []).join(';')}"`,
        `"${item.imageUrl || ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `inventory_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const parseCsvRow = (rowStr: string): string[] => {
    const regex = /("([^"]|"")*"|[^,]*)(,|$)/g;
    const result: string[] = [];
    let match;
    while ((match = regex.exec(rowStr))) {
        let value = match[1];
        if (value.startsWith('"') && value.endsWith('"')) {
            value = value.slice(1, -1).replace(/""/g, '"');
        }
        result.push(value);
        if (match[3] === '') break;
    }
    return result;
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const warehouseMap = new Map(warehouses.map(w => [w.name.toLowerCase(), w.id]));
    const reader = new FileReader();

    reader.onloadstart = () => {
        setImportStatus({ inProgress: true, successCount: 0, errorCount: 0, errors: [], showResults: false });
    };

    const parseCurrency = (value: string | undefined): number | undefined => {
        if (typeof value !== 'string' || !value.trim()) {
            return undefined;
        }
        const cleanedValue = value.replace(/[^0-9.]/g, '');
        if (cleanedValue === '') {
            return undefined;
        }
        const num = parseFloat(cleanedValue);
        return isNaN(num) ? undefined : num;
    };

    reader.onload = (e) => {
        const text = e.target?.result as string;
        const rows = text.split(/[\r\n]+/).filter(row => row.trim() !== '');
        
        if (rows.length < 2) {
            setImportStatus({
                inProgress: false, successCount: 0, errorCount: 0,
                errors: ["CSV file is empty or contains only a header."],
                showResults: true,
            });
            return;
        }

        const headerRow = rows[0].split(',').map(h => h.trim());
        const headerMap: { [key: string]: number } = {};
        headerRow.forEach((header, index) => { headerMap[header] = index; });

        const requiredHeaders = ['name', 'warehouseName', 'purchasePrice'];
        const missingHeaders = requiredHeaders.filter(h => headerMap[h] === undefined);

        if (missingHeaders.length > 0) {
            setImportStatus({
                inProgress: false, successCount: 0, errorCount: rows.length - 1,
                errors: [`CSV is missing required columns: ${missingHeaders.join(', ')}`],
                showResults: true,
            });
            return;
        }

        const successfulItems: InventoryItem[] = [];
        const errors: string[] = [];
        const importedItemsForSkuContext: InventoryItem[] = [];

        rows.slice(1).forEach((rowStr, index) => {
            const rowIndex = index + 2;
            const row = parseCsvRow(rowStr);

            try {
                const warehouseName = row[headerMap['warehouseName']];
                const warehouseId = warehouseMap.get(warehouseName?.toLowerCase());
                if (!warehouseId) {
                    throw new Error(`Warehouse "${warehouseName}" not found. Please create it first.`);
                }

                const name = row[headerMap['name']];
                if (!name) throw new Error(`Item name is required.`);

                const typeStr = row[headerMap['type']];
                const type = Object.values(ItemType).includes(typeStr as ItemType) ? typeStr as ItemType : ItemType.SNEAKER;

                const purchasePriceStr = row[headerMap['purchasePrice']];
                const purchasePrice = parseCurrency(purchasePriceStr);
                if (purchasePrice === undefined) throw new Error(`Invalid or missing purchase price. Value: "${purchasePriceStr}"`);
                
                const purchaseDate = row[headerMap['purchaseDate']];
                if (purchaseDate && isNaN(new Date(purchaseDate).getTime())) {
                    throw new Error(`Invalid purchase date format. Use YYYY-MM-DD. Value: "${purchaseDate}"`);
                }

                const sku = row[headerMap['sku']]?.trim();

                const item: InventoryItem = {
                    id: row[headerMap['id']] || '',
                    name: name,
                    type: type,
                    brand: row[headerMap['brand']] || undefined,
                    size: row[headerMap['size']] || 'N/A',
                    purchasePrice: purchasePrice,
                    purchaseDate: purchaseDate || new Date().toISOString().split('T')[0],
                    sku: sku || generateCustomSku(name, type, [...inventory, ...importedItemsForSkuContext]),
                    imageUrl: row[headerMap['imageUrl']] || undefined,
                    warehouseId: warehouseId,
                    tags: row[headerMap['tags']] ? row[headerMap['tags']].split(';').filter(t => t.trim()) : []
                };
                successfulItems.push(item);
                importedItemsForSkuContext.push(item);
            } catch (error: unknown) {
                // FIX: Safely handle the 'error' variable of type 'unknown' by checking if it is an instance of Error.
                errors.push(`Row ${rowIndex}: ${error instanceof Error ? error.message : String(error)}`);
            }
        });

        if (successfulItems.length > 0) {
            onImport(successfulItems);
        }

        setImportStatus({
            inProgress: false,
            successCount: successfulItems.length,
            errorCount: errors.length,
            errors,
            showResults: true,
        });
    };
    
    reader.onerror = () => {
        setImportStatus({
            inProgress: false, successCount: 0, errorCount: 0,
            errors: ["Failed to read the file."],
            showResults: true,
        });
    };

    reader.readAsText(file);

    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };

  return (
    <>
      <div className="bg-surface p-6 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-6">Import / Export Inventory</h2>
        <div className="flex gap-4">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importStatus.inProgress}
            className="flex items-center justify-center w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 px-4 rounded-md disabled:bg-gray-500 disabled:cursor-not-allowed"
          >
            {importStatus.inProgress ? <Spinner /> : <UploadIcon />}
            <span className="ml-2">{importStatus.inProgress ? 'Importing...' : 'Import from CSV'}</span>
          </button>
          <input type="file" ref={fileInputRef} onChange={handleImport} accept=".csv" className="hidden" />
          <button
            onClick={handleExport}
            disabled={importStatus.inProgress}
            className="flex items-center justify-center w-full bg-secondary hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-md disabled:bg-gray-500"
          >
            <DownloadIcon />
            Export to CSV
          </button>
        </div>
        <div className="mt-6 text-text-secondary text-sm bg-secondary p-4 rounded-md space-y-2">
            <h4 className="font-semibold text-text-main mb-2">CSV Import Instructions</h4>
            <p><strong>Best Practice:</strong> Export your current inventory to get a CSV template. Fill it out and re-import.</p>
            <p><strong>Updating Items:</strong> The system will update existing items by matching the `id`. If an `id` is not found, it will try to match using `sku` and `size` combined. Items that don't match will be added as new.</p>
            <p><strong>Required Columns:</strong> `name`, `warehouseName`, `purchasePrice`.</p>
            <p><strong>Formatting:</strong> Tags should be semicolon-separated (e.g., "tag1;tag2"). Dates should be in `YYYY-MM-DD` format.</p>
        </div>
      </div>
      <ResultsModal status={importStatus} onClose={() => setImportStatus(prev => ({ ...prev, showResults: false }))} />
    </>
  );
};

export default ImportExport;