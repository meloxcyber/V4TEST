import React, { useState, useMemo } from 'react';
import { Expenditure, ExpenditureCategory } from '../types';
import { PencilIcon, TrashIcon, PlusIcon, DollarSignIcon, SearchIcon } from './Icons';
import DateRangePicker from './DateRangePicker';

interface ExpendituresPageProps {
  expenditures: Expenditure[];
  onEdit: (expenditure: Expenditure) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

const Stat: React.FC<{ label: string, value: string | number }> = ({ label, value }) => (
    <div className="bg-secondary p-4 rounded-lg text-center">
        <p className="text-sm text-subtle">{label}</p>
        <p className="text-2xl font-bold text-primary">{value}</p>
    </div>
);

const ExpendituresPage: React.FC<ExpendituresPageProps> = ({ expenditures, onEdit, onDelete, onAdd }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExpenditureCategory | 'ALL'>('ALL');
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);

  const filteredExpenditures = useMemo(() => {
    return expenditures
      .filter(exp => {
        if (startDate && exp.date < startDate) return false;
        if (endDate && exp.date > endDate) return false;
        if (categoryFilter !== 'ALL' && exp.category !== categoryFilter) return false;
        if (!searchTerm.trim()) return true;
        
        const lowercasedTerm = searchTerm.toLowerCase();
        return (
          exp.name.toLowerCase().includes(lowercasedTerm) ||
          (exp.notes && exp.notes.toLowerCase().includes(lowercasedTerm))
        );
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenditures, searchTerm, categoryFilter, startDate, endDate]);

  const totalExpenditure = useMemo(() => {
      return filteredExpenditures.reduce((sum, exp) => sum + exp.amount, 0);
  }, [filteredExpenditures]);

  return (
    <div className="bg-surface p-6 rounded-lg shadow-lg">
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
        <div className="flex items-center gap-3">
            <DollarSignIcon />
            <h2 className="text-2xl font-bold">Expenditures</h2>
        </div>
        <button onClick={onAdd} className="flex items-center justify-center bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">
            <PlusIcon />
            <span className="ml-2">Add New Expenditure</span>
        </button>
      </div>
      
      <div className="space-y-6">
          <div className="bg-secondary p-4 rounded-lg">
             <h3 className="text-lg font-semibold mb-3">Filters</h3>
             <DateRangePicker 
                startDate={startDate}
                endDate={endDate}
                onDateChange={(start, end) => {
                    setStartDate(start);
                    setEndDate(end);
                }}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-subtle"><SearchIcon /></span>
                      <input type="text" placeholder="Search by name or notes..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2 pl-10" />
                  </div>
                   <div>
                       <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value as any)} className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2">
                           <option value="ALL">All Categories</option>
                           {Object.values(ExpenditureCategory).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                       </select>
                   </div>
              </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Stat label="Total Expenditures (Filtered)" value={`$${totalExpenditure.toFixed(2)}`} />
              <Stat label="# of Entries (Filtered)" value={filteredExpenditures.length} />
          </div>

          <div className="space-y-4">
              {filteredExpenditures.length > 0 ? (
                  filteredExpenditures.map(exp => (
                    <div key={exp.id} className="bg-secondary p-4 rounded-lg flex items-center gap-4">
                        <div className="flex-grow">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-sm text-subtle">{new Date(exp.date).toLocaleDateString()} • {exp.category}</p>
                                    <h4 className="text-lg font-semibold">{exp.name}</h4>
                                </div>
                                <p className="text-2xl font-bold text-red-400">-${exp.amount.toFixed(2)}</p>
                            </div>
                            {exp.notes && <p className="text-sm text-text-secondary mt-2 bg-base p-2 rounded-md">{exp.notes}</p>}
                        </div>
                        <div className="flex flex-col gap-3">
                            <button onClick={() => onEdit(exp)} className="text-subtle hover:text-primary" title="Edit"><PencilIcon /></button>
                            <button onClick={() => onDelete(exp.id)} className="text-subtle hover:text-red-500" title="Delete"><TrashIcon /></button>
                        </div>
                    </div>
                  ))
              ) : (
                  <div className="text-center py-16 px-6 bg-secondary rounded-lg">
                      <p className="text-text-secondary">
                          {expenditures.length === 0 ? 'You have not recorded any expenditures yet.' : 'No expenditures match your current filters.'}
                      </p>
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default ExpendituresPage;
