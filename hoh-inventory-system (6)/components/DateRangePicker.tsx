import React from 'react';

interface DateRangePickerProps {
  startDate: string | null;
  endDate: string | null;
  onDateChange: (start: string | null, end: string | null) => void;
}

const DateRangePicker: React.FC<DateRangePickerProps> = ({ startDate, endDate, onDateChange }) => {
  
  const setPreset = (preset: '7d' | '30d' | 'this_month' | 'last_month' | 'this_year') => {
    const end = new Date();
    let start = new Date();

    switch (preset) {
      case '7d':
        start.setDate(end.getDate() - 6);
        break;
      case '30d':
        start.setDate(end.getDate() - 29);
        break;
      case 'this_month':
        start = new Date(end.getFullYear(), end.getMonth(), 1);
        break;
      case 'last_month':
        start = new Date(end.getFullYear(), end.getMonth() - 1, 1);
        end.setDate(0); // Sets to the last day of the previous month
        break;
      case 'this_year':
         start = new Date(end.getFullYear(), 0, 1);
        break;
    }
    
    onDateChange(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onDateChange(e.target.value || null, endDate);
  };
  
  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onDateChange(startDate, e.target.value || null);
  };
  
  const clearDates = () => {
    onDateChange(null, null);
  };

  return (
    <div className="bg-secondary p-4 rounded-lg flex flex-col xl:flex-row items-center gap-4">
        <div className="flex-grow flex flex-col sm:flex-row items-center gap-4 w-full xl:w-auto">
            <div className="w-full">
                <label htmlFor="startDate" className="block text-xs font-medium text-subtle mb-1">Start Date</label>
                <input
                    type="date"
                    id="startDate"
                    value={startDate || ''}
                    onChange={handleStartDateChange}
                    className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2"
                />
            </div>
            <div className="w-full">
                <label htmlFor="endDate" className="block text-xs font-medium text-subtle mb-1">End Date</label>
                <input
                    type="date"
                    id="endDate"
                    value={endDate || ''}
                    onChange={handleEndDateChange}
                    className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2"
                />
            </div>
        </div>
        <div className="flex-shrink-0 flex flex-wrap justify-center gap-2">
            <button onClick={() => setPreset('7d')} className="px-3 py-1 rounded-md text-xs font-medium bg-base text-subtle hover:bg-gray-600">7D</button>
            <button onClick={() => setPreset('30d')} className="px-3 py-1 rounded-md text-xs font-medium bg-base text-subtle hover:bg-gray-600">30D</button>
            <button onClick={() => setPreset('this_month')} className="px-3 py-1 rounded-md text-xs font-medium bg-base text-subtle hover:bg-gray-600">This Month</button>
            <button onClick={() => setPreset('last_month')} className="px-3 py-1 rounded-md text-xs font-medium bg-base text-subtle hover:bg-gray-600">Last Month</button>
            <button onClick={() => setPreset('this_year')} className="px-3 py-1 rounded-md text-xs font-medium bg-base text-subtle hover:bg-gray-600">This Year</button>
            <button onClick={clearDates} className="px-3 py-1 rounded-md text-xs font-medium bg-base text-subtle hover:bg-gray-600">All Time</button>
        </div>
    </div>
  );
};

export default DateRangePicker;
