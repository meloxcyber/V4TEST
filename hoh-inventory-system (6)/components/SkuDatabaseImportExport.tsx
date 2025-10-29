import React, { useRef, useState } from 'react';
import { SkuInfo, ItemType } from '../types';
import { UploadIcon, DownloadIcon, XIcon } from './Icons';
import Spinner from './Spinner';

interface SkuDatabaseImportExportProps {
  skuDatabase: SkuInfo[];
  onImport: (items: SkuInfo[]) => void;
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


const SkuDatabaseImportExport: React.FC<SkuDatabaseImportExportProps> = ({ skuDatabase, onImport }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState({
      inProgress: false,
      successCount: 0,
      errorCount: 0,
      errors: [] as string[],
      showResults: false,
  });

  const handleExport = () => {
    const headers = ['id', 'sku', 'name', 'type', 'brand', 'imageUrl'];
    const csvContent = [
      headers.join(','),
      ...skuDatabase.map(item => [
        item.id,
        `"${item.sku.replace(/"/g, '""')}"`,
        `"${item.name.replace(/"/g, '""')}"`,
        item.type,
        `"${item.brand || ''}"`,
        `"${item.imageUrl || ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `sku_database_export_${new Date().toISOString().split('T')[0]}.csv`);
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

    const reader = new FileReader();
    
    reader.onloadstart = () => {
        setImportStatus({ inProgress: true, successCount: 0, errorCount: 0, errors: [], showResults: false });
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

        const requiredHeaders = ['sku', 'name', 'type'];
        const missingHeaders = requiredHeaders.filter(h => headerMap[h] === undefined);

        if (missingHeaders.length > 0) {
            setImportStatus({
                inProgress: false, successCount: 0, errorCount: rows.length - 1,
                errors: [`CSV is missing required columns: ${missingHeaders.join(', ')}`],
                showResults: true,
            });
            return;
        }

        const successfulItems: SkuInfo[] = [];
        const errors: string[] = [];
        
        rows.slice(1).forEach((rowStr, index) => {
            const rowIndex = index + 2;
            const row = parseCsvRow(rowStr);

            try {
                const sku = row[headerMap['sku']];
                if (!sku) throw new Error(`SKU is required.`);

                const name = row[headerMap['name']];
                if (!name) throw new Error(`Name is required.`);

                const typeStr = row[headerMap['type']];
                const type = Object.values(ItemType).includes(typeStr as ItemType) ? typeStr as ItemType : undefined;
                if (!type) throw new Error(`Invalid ItemType: "${typeStr}". Must be one of ${Object.values(ItemType).join(', ')}.`);
                
                const item: SkuInfo = {
                    id: row[headerMap['id']] || `imported-${Date.now()}-${Math.random()}`,
                    sku: sku.trim(),
                    name: name.trim(),
                    type: type,
                    brand: row[headerMap['brand']] || undefined,
                    imageUrl: row[headerMap['imageUrl']] || undefined,
                };
                successfulItems.push(item);
            } catch (error) {
                errors.push(`Row ${rowIndex}: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
      <div className="bg-secondary p-4 rounded-lg mb-6">
        <h3 className="text-lg font-semibold mb-3">Import / Export for Bulk Editing</h3>
        <div className="flex gap-4">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importStatus.inProgress}
            className="flex items-center justify-center w-full bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md disabled:bg-gray-500 disabled:cursor-not-allowed"
          >
            {importStatus.inProgress ? <Spinner /> : <UploadIcon />}
            <span className="ml-2">{importStatus.inProgress ? 'Importing...' : 'Import from CSV'}</span>
          </button>
          <input type="file" ref={fileInputRef} onChange={handleImport} accept=".csv" className="hidden" />
          <button
            onClick={handleExport}
            disabled={importStatus.inProgress}
            className="flex items-center justify-center w-full bg-base hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md disabled:bg-gray-500"
          >
            <DownloadIcon />
            Export to CSV
          </button>
        </div>
         <div className="mt-4 text-text-secondary text-xs bg-base p-3 rounded-md">
          <h4 className="font-semibold text-text-main mb-1">CSV Format Instructions</h4>
          <p>
            <strong>Import:</strong> To bulk edit, export your data, modify the CSV, and re-import it. If a SKU in your file matches an existing SKU, the entry will be updated.
            Required columns are `sku`, `name`, and `type`. Optional columns: `id`, `brand`, `imageUrl`.
          </p>
          <p className="mt-1"><strong>Export:</strong> Generates a CSV file of your current SKU database, ready for editing.</p>
        </div>
      </div>
      <ResultsModal status={importStatus} onClose={() => setImportStatus(prev => ({ ...prev, showResults: false }))} />
    </>
  );
};

export default SkuDatabaseImportExport;