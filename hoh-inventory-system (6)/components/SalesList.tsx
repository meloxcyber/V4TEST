

import React, { useState, useMemo, useRef } from 'react';
import { Sale, Warehouse, ItemType } from '../types';
import { DownloadIcon, SearchIcon, UploadIcon, XIcon, TrashIcon } from './Icons';
import Spinner from './Spinner';
import DateRangePicker from './DateRangePicker';

declare const jspdf: any;

const Stat: React.FC<{ label: string; value: string | number; valueColor?: string; isPrimary?: boolean }> = ({ label, value, valueColor = 'text-text-main', isPrimary = false }) => (
    <div>
        <p className={`text-xs ${isPrimary ? 'sm:text-sm' : ''} text-text-secondary uppercase tracking-wider`}>{label}</p>
        <p className={`font-semibold ${isPrimary ? 'text-xl sm:text-2xl' : ''} ${valueColor}`}>{value}</p>
    </div>
);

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


const SaleCard: React.FC<{ sale: Sale; warehouseName: string; onDelete: () => void; }> = ({ sale, warehouseName, onDelete }) => {
    const profitColor = sale.profit >= 0 ? 'text-primary' : 'text-red-500';
    return (
        <div className="bg-surface p-4 rounded-lg flex flex-col sm:flex-row items-start gap-4 transition-shadow hover:shadow-xl relative group border border-surface hover:border-subtle/50">
             <button onClick={onDelete} className="absolute top-4 right-4 text-text-secondary hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity z-10" title="Delete Sale Record">
                <TrashIcon />
            </button>
            <img src={sale.itemImageUrl} alt={sale.itemName} className="w-full sm:w-32 h-32 rounded-md object-cover bg-base flex-shrink-0" />
            <div className="flex-grow w-full">
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-lg font-bold text-text-main">{sale.itemName}</h3>
                        <p className="text-sm text-text-secondary">{sale.itemBrand ? `${sale.itemBrand} • ` : ''}{sale.itemType} {sale.sku && `• SKU: ${sale.sku}`}</p>
                    </div>
                    <div className="text-right mr-8">
                         <Stat label="Net Profit" value={`${sale.profit >= 0 ? '+' : ''}$${sale.profit.toFixed(2)}`} valueColor={profitColor} isPrimary />
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 mt-4 pt-4 border-t border-subtle/20">
                    <Stat label="Sale Price" value={`$${sale.salePrice.toFixed(2)}`} />
                    <Stat label="Cost" value={`$${sale.purchasePrice.toFixed(2)}`} />
                    <Stat label="Fees & Ship" value={`$${(sale.fees + sale.shippingCost).toFixed(2)}`} />
                    <Stat label="ROI" value={`${isFinite(sale.roi) ? `${sale.roi.toFixed(1)}%` : '∞%'}`} valueColor={profitColor}/>
                    <Stat label="Days Stocked" value={`${sale.daysInStock} days`} />
                </div>
                 <div className="flex flex-wrap text-xs text-text-secondary gap-x-4 gap-y-1 mt-3 pt-3 border-t border-subtle/10">
                    <span>Sold on: <strong className="text-text-main">{new Date(sale.saleDate).toLocaleDateString()}</strong></span>
                    <span>Sold via: <strong className="text-text-main">{sale.salePlatform}</strong></span>
                    <span>Warehouse: <strong className="text-text-main">{warehouseName}</strong></span>
                </div>
            </div>
        </div>
    );
};


const SalesList: React.FC<{ sales: Sale[], warehouses: Warehouse[], onImportSales: (sales: Sale[]) => void; onDeleteSale: (saleId: string) => void; }> = ({ sales, warehouses, onImportSales, onDeleteSale }) => {
  const warehouseMap = new Map(warehouses.map(w => [w.id, w.name]));
  const [searchTerm, setSearchTerm] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState({
      inProgress: false,
      successCount: 0,
      errorCount: 0,
      errors: [] as string[],
      showResults: false,
  });


  const filteredSales = useMemo(() => {
    return sales
      .filter(sale => {
        // Use timezone-independent string comparison for YYYY-MM-DD format.
        // This makes the filter inclusive of the start and end dates.
        if (startDate && sale.saleDate < startDate) return false;
        if (endDate && sale.saleDate > endDate) return false;
        return true;
      })
      .filter(sale => warehouseFilter === 'ALL' || sale.warehouseId === warehouseFilter)
      .filter(sale => typeFilter === 'ALL' || sale.itemType === typeFilter)
      .filter(sale => {
        if (!searchTerm.trim()) return true;
        const lowercasedTerm = searchTerm.toLowerCase();
        return (
          sale.itemName.toLowerCase().includes(lowercasedTerm) ||
          (sale.sku && sale.sku.toLowerCase().includes(lowercasedTerm)) ||
          (sale.itemBrand && sale.itemBrand.toLowerCase().includes(lowercasedTerm))
        );
      });
  }, [sales, searchTerm, warehouseFilter, typeFilter, startDate, endDate]);

  const handleExportPDF = () => {
    if (typeof jspdf === 'undefined' || typeof jspdf.jsPDF === 'undefined') {
        alert('PDF library is not loaded. Please refresh the page and try again.');
        return;
    }
    const { jsPDF } = jspdf;
    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text("HOH Inventory Sales Report", 14, 22);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 28);

    const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.salePrice, 0);
    const totalProfit = filteredSales.reduce((sum, sale) => sum + sale.profit, 0);
    const salesCount = filteredSales.length;
    const finiteRoiSales = filteredSales.filter(s => isFinite(s.roi));
    const avgRoi = finiteRoiSales.length > 0
        ? finiteRoiSales.reduce((sum, s) => sum + s.roi, 0) / finiteRoiSales.length
        : 0;

    doc.setFontSize(12);
    doc.text("Summary (based on current filters)", 14, 40);
    doc.setFontSize(10);
    doc.text(`Total Sales: ${salesCount}`, 14, 46);
    doc.text(`Total Revenue: $${totalRevenue.toFixed(2)}`, 14, 52);
    doc.text(`Total Profit: $${totalProfit.toFixed(2)}`, 14, 58);
    doc.text(`Average ROI: ${avgRoi.toFixed(1)}%`, 14, 64);
    
    const tableColumn = ["Date", "Item", "Brand", "SKU", "Sold Via", "Purchase", "Sale", "Fees/Ship", "Profit", "ROI"];
    const tableRows = filteredSales.map(sale => [
        new Date(sale.saleDate).toLocaleDateString(),
        sale.itemName,
        sale.itemBrand || 'N/A',
        sale.sku || 'N/A',
        sale.salePlatform,
        `$${sale.purchasePrice.toFixed(2)}`,
        `$${sale.salePrice.toFixed(2)}`,
        `$${(sale.fees + sale.shippingCost).toFixed(2)}`,
        `$${sale.profit.toFixed(2)}`,
        `${isFinite(sale.roi) ? sale.roi.toFixed(1) : '∞'}%`
    ]);

    (doc as any).autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 70,
        theme: 'grid',
        headStyles: { fillColor: [34, 197, 94] },
        styles: { font: 'helvetica', fontSize: 8 },
        columnStyles: { 0: { cellWidth: 18 }, 1: { cellWidth: 'auto' } },
        didParseCell: (data: any) => {
            if (data.section === 'body' && data.column.index === 8) { // Profit column
                if (data.cell.raw.toString().includes('-')) {
                    data.cell.styles.textColor = '#e53e3e';
                } else {
                    data.cell.styles.textColor = '#1DB954';
                }
            }
        }
    });

    doc.save(`HOH_Sales_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleExportCSV = () => {
    const warehouseMap = new Map(warehouses.map(w => [w.id, w.name]));
    const headers = ['id', 'itemId', 'itemName', 'itemType', 'itemBrand', 'sku', 'purchasePrice', 'purchaseDate', 'salePrice', 'saleDate', 'salePlatform', 'fees', 'shippingCost', 'profit', 'roi', 'daysInStock', 'warehouseName', 'itemImageUrl', 'tags'];
    const csvContent = [
      headers.join(','),
      ...filteredSales.map(sale => [
        sale.id,
        sale.itemId,
        `"${sale.itemName.replace(/"/g, '""')}"`,
        sale.itemType,
        sale.itemBrand || '',
        sale.sku,
        sale.purchasePrice,
        sale.purchaseDate,
        sale.salePrice,
        sale.saleDate,
        `"${(sale.salePlatform || '').replace(/"/g, '""')}"`,
        sale.fees,
        sale.shippingCost,
        sale.profit,
        sale.roi,
        sale.daysInStock,
        warehouseMap.get(sale.warehouseId) ?? '',
        `"${sale.itemImageUrl || ''}"`,
        `"${(sale.tags || []).join(';')}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `sales_export_${new Date().toISOString().split('T')[0]}.csv`);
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
            setImportStatus({ inProgress: false, successCount: 0, errorCount: 0, errors: ["CSV file is empty or contains only a header."], showResults: true });
            return;
        }

        const headerRow = rows[0].split(',').map(h => h.trim());
        const headerMap: { [key: string]: number } = {};
        headerRow.forEach((header, index) => { headerMap[header] = index; });

        const requiredHeaders = ['itemName', 'itemType', 'purchasePrice', 'purchaseDate', 'salePrice', 'saleDate', 'salePlatform', 'warehouseName'];
        const missingHeaders = requiredHeaders.filter(h => headerMap[h] === undefined);

        if (missingHeaders.length > 0) {
            setImportStatus({ inProgress: false, successCount: 0, errorCount: rows.length - 1, errors: [`CSV is missing required columns: ${missingHeaders.join(', ')}`], showResults: true });
            return;
        }

        const successfulSales: Sale[] = [];
        const errors: string[] = [];
        
        rows.slice(1).forEach((rowStr, index) => {
            const rowIndex = index + 2;
            const row = parseCsvRow(rowStr);

            try {
                const warehouseName = row[headerMap['warehouseName']];
                const warehouseId = warehouseMap.get(warehouseName?.toLowerCase());
                if (!warehouseId) throw new Error(`Warehouse "${warehouseName}" not found. Please create it first.`);

                const itemName = row[headerMap['itemName']];
                if (!itemName) throw new Error(`Item name is required.`);

                const itemTypeStr = row[headerMap['itemType']];
                const itemType = Object.values(ItemType).includes(itemTypeStr as ItemType) ? itemTypeStr as ItemType : undefined;
                if (!itemType) throw new Error(`Invalid ItemType: "${itemTypeStr}". Must be one of: ${Object.values(ItemType).join(', ')}`);
                
                const purchasePriceStr = row[headerMap['purchasePrice']];
                const purchasePrice = parseCurrency(purchasePriceStr);
                if (purchasePrice === undefined) throw new Error(`Invalid or missing purchase price. Value: "${purchasePriceStr}"`);
                
                const salePriceStr = row[headerMap['salePrice']];
                const salePrice = parseCurrency(salePriceStr);
                if (salePrice === undefined) throw new Error(`Invalid or missing sale price. Value: "${salePriceStr}"`);

                const purchaseDate = row[headerMap['purchaseDate']];
                if (!purchaseDate || isNaN(new Date(purchaseDate).getTime())) throw new Error(`Invalid or missing purchase date. Use YYYY-MM-DD. Value: "${purchaseDate}"`);

                const saleDate = row[headerMap['saleDate']];
                if (!saleDate || isNaN(new Date(saleDate).getTime())) throw new Error(`Invalid or missing sale date. Use YYYY-MM-DD. Value: "${saleDate}"`);
                
                const fees = parseCurrency(row[headerMap['fees']]) ?? 0;
                const shippingCost = parseCurrency(row[headerMap['shippingCost']]) ?? 0;
                
                const purchaseDateObj = new Date(purchaseDate);
                const saleDateObj = new Date(saleDate);
                const diffTime = saleDateObj.getTime() - purchaseDateObj.getTime();
                const daysInStock = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                const profit = salePrice - purchasePrice - fees - shippingCost;
                const roi = purchasePrice > 0 ? (profit / purchasePrice) * 100 : Infinity;

                const sale: Sale = {
                    id: `imported-${Date.now()}-${Math.random()}`,
                    itemId: `imported-item-${Date.now()}-${Math.random()}`,
                    itemName,
                    itemType,
                    itemBrand: row[headerMap['itemBrand']] || '',
                    purchasePrice,
                    purchaseDate,
                    salePrice,
                    saleDate,
                    fees,
                    shippingCost,
                    profit,
                    roi,
                    daysInStock,
                    warehouseId,
                    sku: row[headerMap['sku']] || '',
                    itemImageUrl: row[headerMap['itemImageUrl']] || `https://picsum.photos/seed/${encodeURIComponent(row[headerMap['sku']] || itemName)}/400/400`,
                    salePlatform: row[headerMap['salePlatform']] || 'N/A',
                    tags: row[headerMap['tags']] ? row[headerMap['tags']].split(';').filter(t => t.trim()) : [],
                };
                successfulSales.push(sale);
            } catch (error: unknown) {
                // FIX: Safely handle the 'error' variable of type 'unknown' by checking if it is an instance of Error.
                errors.push(`Row ${rowIndex}: ${error instanceof Error ? error.message : String(error)}`);
            }
        });

        if (successfulSales.length > 0) {
            onImportSales(successfulSales);
        }

        setImportStatus({ inProgress: false, successCount: successfulSales.length, errorCount: errors.length, errors, showResults: true });
    };
    
    reader.onerror = () => {
        setImportStatus({ inProgress: false, successCount: 0, errorCount: 0, errors: ["Failed to read the file."], showResults: true });
    };

    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };


  return (
    <>
    <div className="bg-surface p-6 rounded-lg shadow-lg">
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
        <h2 className="text-3xl font-bold">Sales History</h2>
        <div className="flex items-center gap-4">
             <button
                onClick={() => fileInputRef.current?.click()}
                disabled={importStatus.inProgress}
                className="flex items-center justify-center bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md disabled:bg-gray-500 disabled:cursor-not-allowed"
             >
                 {importStatus.inProgress ? <Spinner /> : <UploadIcon />}
                 <span className="ml-2">{importStatus.inProgress ? 'Importing...' : 'Import CSV'}</span>
             </button>
             <input type="file" ref={fileInputRef} onChange={handleImport} accept=".csv" className="hidden" />

            <button onClick={handleExportCSV} className="flex items-center justify-center bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md">
                <DownloadIcon />
                <span className="ml-2">Export CSV</span>
            </button>
            <button onClick={handleExportPDF} className="flex items-center justify-center bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md">
                <DownloadIcon />
                <span className="ml-2">Export PDF</span>
            </button>
        </div>
      </div>
        <div className="mb-6 text-text-secondary text-sm bg-secondary p-4 rounded-md">
          <h4 className="font-semibold text-text-main mb-2">CSV Format Instructions</h4>
          <p><strong>Import:</strong> Your CSV file must contain a header row. Required columns are `itemName`, `itemType`, `purchasePrice`, `purchaseDate`, `salePrice`, `saleDate`, `salePlatform`, `warehouseName`. Optional columns are `itemBrand`, `sku`, `fees`, `shippingCost`, `itemImageUrl`, `tags`.</p>
          <p className="mt-2"><strong>Export:</strong> Generates a CSV file of your current sales history (respecting filters) with all supported columns.</p>
        </div>
      
      <div className="space-y-6">
        <div>
            <div className="space-y-4">
              <DateRangePicker 
                  startDate={startDate}
                  endDate={endDate}
                  onDateChange={(start, end) => {
                      setStartDate(start);
                      setEndDate(end);
                  }}
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1 relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-secondary">
                      <SearchIcon />
                    </span>
                    <input
                      type="text"
                      placeholder="Search by name, SKU, or brand..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2 pl-10"
                    />
                </div>
                <div>
                  <select 
                    value={warehouseFilter}
                    onChange={e => setWarehouseFilter(e.target.value)}
                    className="w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2"
                  >
                    <option value="ALL">All Warehouses</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div>
                  <select 
                    value={typeFilter}
                    onChange={e => setTypeFilter(e.target.value)}
                    className="w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2"
                  >
                    <option value="ALL">All Types</option>
                    {Object.values(ItemType).map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
        </div>

        <div className="space-y-4">
          {filteredSales.length > 0 ? (
            filteredSales.map(sale => (
              <SaleCard key={sale.id} sale={sale} warehouseName={warehouseMap.get(sale.warehouseId) ?? 'Unknown'} onDelete={() => onDeleteSale(sale.id)} />
            ))
          ) : (
            <div className="text-center py-16 px-6 bg-secondary rounded-lg">
              <p className="text-text-secondary">
                {sales.length === 0
                  ? 'You have not recorded any sales yet.'
                  : 'No sales match your current filters.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
    <ResultsModal status={importStatus} onClose={() => setImportStatus(prev => ({ ...prev, showResults: false }))} />
    </>
  );
};

export default SalesList;