import React, { useState, useEffect } from 'react';
import { Expenditure, ExpenditureCategory } from '../types';
import { XIcon } from './Icons';

interface ExpenditureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (expenditure: Expenditure) => void;
  expenditureToEdit: Expenditure | null;
}

const getInitialState = (): Omit<Expenditure, 'id'> => ({
  name: '',
  amount: 0,
  date: new Date().toISOString().split('T')[0],
  category: ExpenditureCategory.OTHER,
  notes: '',
});

const ExpenditureModal: React.FC<ExpenditureModalProps> = ({ isOpen, onClose, onSave, expenditureToEdit }) => {
  const [entry, setEntry] = useState<Omit<Expenditure, 'id'>>(getInitialState());

  useEffect(() => {
    if (isOpen) {
        if (expenditureToEdit) {
            setEntry({ ...expenditureToEdit });
        } else {
            setEntry(getInitialState());
        }
    }
  }, [expenditureToEdit, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEntry(prev => ({ ...prev, [name]: name === 'amount' ? parseFloat(value) : value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalEntry: Expenditure = {
      ...entry,
      id: expenditureToEdit ? expenditureToEdit.id : new Date().toISOString(),
    };
    onSave(finalEntry);
    onClose();
  };
  
  const inputStyles = "mt-1 block w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-surface rounded-lg p-8 w-full max-w-lg relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-main">
          <XIcon />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-text-main">{expenditureToEdit ? 'Edit Expenditure' : 'Add New Expenditure'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
                <label htmlFor="name" className="block text-sm font-medium text-text-secondary">Expenditure Name*</label>
                <input type="text" name="name" id="name" value={entry.name} onChange={handleChange} className={inputStyles} required />
            </div>
             <div>
                <label htmlFor="amount" className="block text-sm font-medium text-text-secondary">Amount (USD)*</label>
                <input type="number" step="0.01" name="amount" id="amount" value={entry.amount} onChange={handleChange} className={inputStyles} required />
            </div>
          </div>
           <div>
            <label htmlFor="date" className="block text-sm font-medium text-text-secondary">Date*</label>
            <input type="date" name="date" id="date" value={entry.date} onChange={handleChange} className={inputStyles} required />
          </div>
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-text-secondary">Category*</label>
            <select name="category" id="category" value={entry.category} onChange={handleChange} className={inputStyles}>
              {Object.values(ExpenditureCategory).map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-text-secondary">Notes</label>
            <textarea name="notes" id="notes" value={entry.notes || ''} onChange={handleChange} rows={3} className={inputStyles}></textarea>
          </div>
          <div className="flex justify-end pt-4">
            <button type="button" onClick={onClose} className="bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md mr-2">Cancel</button>
            <button type="submit" className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">{expenditureToEdit ? 'Save Changes' : 'Add Expenditure'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ExpenditureModal;