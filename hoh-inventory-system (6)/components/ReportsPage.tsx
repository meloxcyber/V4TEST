

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Sale, InventoryItem, ItemType, Warehouse } from '../types';
import { InformationCircleIcon, DollarSignIcon, ArrowUpIcon, CubeIcon, ChartBarIcon, SparklesIcon } from './Icons';
import DateRangePicker from './DateRangePicker';
import { getSalesInsights, SalesInsights } from '../services/geminiService';
import Spinner from './Spinner';

// --- Reusable Components ---

const InfoTooltip: React.FC<{ text: string }> = ({ text }) => (
    <div className="relative group">
        <InformationCircleIcon className="w-4 h-4 text-subtle cursor-pointer" />
        <div className="absolute bottom-full right-0 mb-2 w-64 p-3 text-xs bg-base text-text-main rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 border border-subtle/20">
            {text}
        </div>
    </div>
);

const StatCard: React.FC<{ title: string; value: string | number; explanation: string; icon: React.ReactNode, valueColor?: string }> = ({ title, value, explanation, icon, valueColor }) => (
  <div className="bg-surface p-5 rounded-lg transition-all hover:shadow-lg hover:-translate-y-1">
    <div className="flex justify-between items-start">
        <div className="bg-secondary p-3 rounded-lg flex items-center justify-center">
            {icon}
        </div>
        <InfoTooltip text={explanation} />
    </div>
    <div className="mt-4">
        <h3 className="text-subtle text-sm font-medium uppercase">{title}</h3>
        <p className={`text-4xl font-bold mt-1 ${valueColor || 'text-text-main'}`}>{value}</p>
    </div>
  </div>
);


const DonutChart: React.FC<{ data: { name: string; value: number }[] }> = ({ data }) => {
    const total = data.reduce((sum, d) => sum + d.value, 0);
    if (total === 0) return <div className="h-48 flex items-center justify-center text-subtle">No profit data</div>;

    const colors = ['#22C55E', '#8B5CF6', '#F59E0B', '#3B82F6', '#EF4444'];
    let cumulative = 0;
    const segments = data.map((d, i) => {
        const percentage = d.value / total;
        const segment = { ...d, percentage, color: colors[i % colors.length], startAngle: (cumulative / total) * 360 };
        cumulative += d.value;
        return segment;
    });

    const getArcPath = (startAngle: number, percentage: number) => {
        const x = (angle: number) => 50 + 40 * Math.cos(angle * Math.PI / 180);
        const y = (angle: number) => 50 + 40 * Math.sin(angle * Math.PI / 180);
        const endAngle = startAngle + percentage * 360;
        const largeArcFlag = percentage > 0.5 ? 1 : 0;
        return `M ${x(startAngle)} ${y(startAngle)} A 40 40 0 ${largeArcFlag} 1 ${x(endAngle)} ${y(endAngle)}`;
    };

    return (
        <div className="flex flex-col md:flex-row items-center gap-6">
            <svg viewBox="0 0 100 100" className="w-48 h-48 flex-shrink-0">
                {segments.map(s => (
                    <path key={s.name} d={getArcPath(s.startAngle, s.percentage)} stroke={s.color} strokeWidth="15" fill="none" />
                ))}
            </svg>
            <ul className="space-y-2 text-sm w-full">
                {segments.map(s => (
                    <li key={s.name} className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }}></div>
                            <span>{s.name}</span>
                        </div>
                        <div className="font-semibold text-text-main">${s.value.toFixed(2)} <span className="text-subtle">({(s.percentage * 100).toFixed(1)}%)</span></div>
                    </li>
                ))}
            </ul>
        </div>
    );
};


const LeaderboardList: React.FC<{ title: string; items: { name: string; value: number, subValue?: string }[] }> = ({ title, items }) => (
    <div className="bg-surface p-6 rounded-lg h-full">
        <h3 className="text-xl font-semibold mb-4 text-text-main">{title}</h3>
        <ul className="space-y-4">
            {items.length > 0 ? items.map((item, index) => (
                <li key={item.name + index} className="flex items-center gap-4 text-sm">
                    <span className="font-bold text-subtle w-5 text-center">{index + 1}</span>
                    <div className="flex-grow">
                        <div className="flex justify-between mb-1">
                            <span className="font-medium text-text-secondary truncate pr-2" title={item.name}>{item.name}</span>
                            <span className="font-semibold text-text-main">${item.value.toFixed(2)}</span>
                        </div>
                         <div className="w-full bg-secondary rounded-full h-1.5">
                            <div className="bg-primary h-1.5 rounded-full" style={{ width: `${(item.value / (items[0].value || 1)) * 100}%` }}></div>
                        </div>
                    </div>
                </li>
            )) : <p className="text-sm text-subtle text-center py-8">No data available for this period.</p>}
        </ul>
    </div>
);


const PerformanceTimelineChart: React.FC<{ data: any[] }> = ({ data }) => {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const svgRef = useRef<SVGSVGElement>(null);

    const padding = { top: 30, right: 20, bottom: 40, left: 60 };
    const width = 800;
    const height = 400;

    const allValues = data.flatMap(d => [d.revenue, d.cogs]);
    const yMax = Math.max(...allValues, 0);
    const yMin = 0;
    
    // Add some padding to the y-axis range
    const yRange = yMax - yMin;
    const yAxisMax = yMax + yRange * 0.1;
    const yAxisMin = yMin - yRange * 0.1;
    const finalYRange = yAxisMax - yAxisMin;

    const xScale = (index: number) => padding.left + (index / (data.length - 1)) * (width - padding.left - padding.right);
    const yScale = (value: number) => height - padding.bottom - ((value - yAxisMin) / (finalYRange || 1)) * (height - padding.top - padding.bottom);

    const numYAxisTicks = 6;
    const yAxisTicks = Array.from({ length: numYAxisTicks + 1 }, (_, i) => {
        const value = yAxisMin + (finalYRange / numYAxisTicks) * i;
        return { value, y: yScale(value) };
    });

    const xAxisTicks = data.filter((_, i) => data.length <= 12 || i % Math.floor(data.length / 10) === 0);

    if (data.length === 0) {
        return <div className="w-full h-[400px] flex items-center justify-center text-subtle">No data for this period</div>;
    }

    const hoveredData = hoveredIndex !== null ? data[hoveredIndex] : null;

    return (
      <div className="relative">
        <div className="flex items-center gap-x-6 gap-y-2 mb-4 flex-wrap">
            <div className="flex items-center gap-2 text-sm"><div className="w-3 h-3 rounded-sm bg-primary/70"></div><span>Gross Profit</span></div>
            <div className="flex items-center gap-2 text-sm"><div className="w-3 h-3 rounded-sm bg-secondary"></div><span>Cost of Goods</span></div>
        </div>
        <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
            {/* Grid lines & Y-axis */}
            {yAxisTicks.map(tick => (
                <g key={tick.value}>
                    <line x1={padding.left} y1={tick.y} x2={width - padding.right} y2={tick.y} stroke="var(--color-secondary)" strokeWidth="0.5" />
                    <text x={padding.left - 8} y={tick.y} textAnchor="end" alignmentBaseline="middle" fill="var(--color-subtle)" fontSize="10">${tick.value.toLocaleString(undefined, { notation: 'compact' })}</text>
                </g>
            ))}

            {/* X-axis */}
            {xAxisTicks.map((d) => {
                const index = data.indexOf(d);
                return <text key={index} x={xScale(index)} y={height - padding.bottom + 15} textAnchor="middle" fill="var(--color-subtle)" fontSize="10">{d.label}</text>
            })}
            
            {/* Zero Line */}
            <line x1={padding.left} y1={yScale(0)} x2={width - padding.right} y2={yScale(0)} stroke="var(--color-subtle)" strokeWidth="1" strokeDasharray="2" />

            {/* Bars */}
            {data.map((d, i) => {
                const barWidth = (width - padding.left - padding.right) / (data.length * 1.5);
                const x = xScale(i) - barWidth / 2;
                return (
                    <g key={i}>
                        {/* COGS Bar */}
                        <rect x={x} y={yScale(d.cogs)} width={barWidth} height={yScale(0) - yScale(d.cogs)} fill="var(--color-secondary)" />
                        {/* Gross Profit Bar */}
                        <rect x={x} y={yScale(d.revenue)} width={barWidth} height={yScale(d.cogs) - yScale(d.revenue)} fill="rgba(var(--color-primary), 0.7)" />
                    </g>
                )
            })}
            
            {/* Hover targets & points */}
            {data.map((d, i) => {
                const barWidth = (width - padding.left - padding.right) / data.length;
                return (
                  <g key={i}>
                    <rect 
                        x={xScale(i) - barWidth / 2} 
                        y={0} 
                        width={barWidth} 
                        height={height}
                        fill="transparent"
                        onMouseEnter={() => setHoveredIndex(i)}
                        onMouseLeave={() => setHoveredIndex(null)}
                    />
                  </g>
                )
            })}
        </svg>

        {hoveredData && svgRef.current && (
            <div 
              className="absolute bg-base p-3 rounded-lg shadow-lg text-xs pointer-events-none border border-subtle/20"
              style={{
                left: `${(xScale(hoveredIndex!) / width) * 100}%`,
                top: `${(yScale(hoveredData.revenue) / height) * 100}%`,
                transform: `translateX(-50%) translateY(-110%)`
              }}
            >
              <p className="font-bold text-base mb-2">{hoveredData.label}</p>
              <table className="w-full">
                <tbody>
                  <tr className="border-b border-secondary"><td className="py-1 pr-2 text-subtle">Revenue</td><td className="text-right font-semibold">${hoveredData.revenue.toFixed(2)}</td></tr>
                  <tr className="border-b border-secondary"><td className="py-1 pr-2 text-subtle">Costs (COGS)</td><td className="text-right font-semibold">-${hoveredData.cogs.toFixed(2)}</td></tr>
                  <tr><td className="pt-1 pr-2 font-bold text-primary">Gross Profit</td><td className={`text-right font-bold ${hoveredData.grossProfit >= 0 ? 'text-primary' : 'text-red-500'}`}>${hoveredData.grossProfit.toFixed(2)}</td></tr>
                </tbody>
              </table>
            </div>
        )}
      </div>
    );
};


// --- Main Reports Component ---

const ReportsPage: React.FC<{ sales: Sale[]; inventory: InventoryItem[]; warehouses: Warehouse[] }> = ({ sales, inventory, warehouses }) => {
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  
  useEffect(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 29);
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  }, []);
  
  // State for AI Insights
  const [insights, setInsights] = useState<SalesInsights | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleGenerateInsights = async () => {
    setIsAiLoading(true);
    setAiError(null);
    setInsights(null);

    try {
      const result = await getSalesInsights(sales, inventory);
      setInsights(result);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const renderAiContent = () => {
    if (isAiLoading) {
      return (
        <div className="text-center py-12">
          <div className="flex justify-center items-center gap-4">
             <Spinner />
             <p className="text-text-secondary">Analyzing your sales and inventory data...</p>
          </div>
          <p className="text-sm text-subtle mt-4">This may take a moment. Gemini is looking for trends, fast/slow movers, and recommendations.</p>
        </div>
      );
    }
    
    if (aiError) {
       return (
        <div className="text-center py-12 bg-red-900 bg-opacity-20 border border-red-500 rounded-lg p-6">
          <h3 className="font-semibold text-red-400">Analysis Failed</h3>
          <p className="text-red-300 mt-2">{aiError}</p>
          <button onClick={handleGenerateInsights} className="mt-4 bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">
            Retry
          </button>
        </div>
      );
    }

    if (insights) {
      return (
        <div className="space-y-8 animate-fade-in">
          <style>{`
            @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
            .animate-fade-in { animation: fade-in 0.5s ease-out forwards; }
          `}</style>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-secondary p-6 rounded-lg">
              <h3 className="font-semibold text-lg mb-3 text-text-main">📈 Sales Trends</h3>
              <ul className="list-disc list-inside space-y-2 text-text-secondary">
                {insights.salesTrends.map((trend, i) => <li key={i}>{trend}</li>)}
              </ul>
            </div>
            
            <div className="bg-secondary p-6 rounded-lg">
              <h3 className="font-semibold text-lg mb-3 text-text-main">💡 Recommendations</h3>
              <div className="space-y-4">
                {insights.actionableRecommendations.map((rec, i) => (
                  <div key={i} className="bg-base p-3 rounded-md">
                    <p className="font-semibold text-text-main">{rec.recommendation}</p>
                    <p className="text-sm text-text-secondary mt-1">{rec.reasoning}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-secondary p-6 rounded-lg">
            <h3 className="font-semibold text-lg mb-3 text-text-main">📦 Inventory Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-green-400 mb-2">🚀 Fast Movers</h4>
                {insights.inventoryAnalysis?.fastMovers?.length > 0 ? (
                  <ul className="space-y-3">
                    {insights.inventoryAnalysis.fastMovers.map((item, i) => (
                      <li key={i} className="bg-base p-3 rounded-md">
                        <p className="font-semibold text-text-main">{item.itemName}</p>
                        <p className="text-xs text-text-secondary mt-1">{item.reasoning}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-text-secondary">No specific fast-moving items identified.</p>
                )}
              </div>

              <div>
                <h4 className="font-medium text-orange-400 mb-2">🐌 Slow Movers</h4>
                {insights.inventoryAnalysis?.slowMovers?.length > 0 ? (
                  <ul className="space-y-3">
                    {insights.inventoryAnalysis.slowMovers.map((item, i) => (
                      <li key={i} className="bg-base p-3 rounded-md">
                        <p className="font-semibold text-text-main">{item.itemName}</p>
                        <p className="text-xs text-text-secondary mt-1">{item.reasoning}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-text-secondary">No specific slow-moving items identified.</p>
                )}
              </div>
            </div>
          </div>

        </div>
      );
    }

    // Initial state
    return (
       <div className="text-center py-12">
        <button onClick={handleGenerateInsights} disabled={isAiLoading} className="bg-primary hover:bg-primary-hover text-white font-bold py-3 px-6 rounded-lg flex items-center gap-3 mx-auto text-lg transition-transform hover:scale-105">
          <SparklesIcon />
          Generate AI Insights
        </button>
        <p className="text-sm text-text-secondary mt-4">Get AI-powered analysis of your sales trends and actionable advice.</p>
       </div>
    );
  };
  
  const reportData = useMemo(() => {
    // These date objects are used for iterating, not for filtering the primary data.
    const start = startDate ? new Date(startDate) : new Date(0);
    start.setUTCHours(0, 0, 0, 0);
    const end = endDate ? new Date(endDate) : new Date();
    end.setUTCHours(23, 59, 59, 999);

    // Use robust string comparison for filtering to avoid timezone issues.
    const startDateStr = startDate || '1970-01-01';
    const endDateStr = endDate || '9999-12-31';

    const relevantSales = sales.filter(s => {
      if (!s.saleDate || typeof s.saleDate !== 'string') return false;
      return s.saleDate >= startDateStr && s.saleDate <= endDateStr;
    });
    
    // KPI Calculations
    const totalRevenue = relevantSales.reduce((sum, s) => sum + s.salePrice, 0);
    const costOfGoodsSold = relevantSales.reduce((sum, s) => sum + s.purchasePrice, 0);
    const grossProfit = totalRevenue - costOfGoodsSold;
    const salesCount = relevantSales.length;
    const avgRoi = costOfGoodsSold > 0 ? (grossProfit / costOfGoodsSold) * 100 : 0;
    const avgDaysToSell = salesCount > 0 ? relevantSales.reduce((sum, s) => sum + s.daysInStock, 0) / salesCount : 0;
    
    // Chart & List Data
    const diffDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    const timelineData = Array.from({ length: diffDays }, (_, i) => {
        const day = new Date(start);
        day.setUTCDate(start.getUTCDate() + i);
        const dayString = day.toISOString().split('T')[0];
        
        const salesOnDay = relevantSales.filter(s => s.saleDate === dayString);
        
        const dailyGrossProfit = salesOnDay.reduce((sum, s) => sum + s.profit, 0);

        return {
            label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
            revenue: salesOnDay.reduce((sum, s) => sum + s.salePrice, 0),
            cogs: salesOnDay.reduce((sum, s) => sum + s.purchasePrice, 0),
            grossProfit: dailyGrossProfit,
        };
    });

    const profitByCategory = Object.values(ItemType).map(type => {
        const salesOfType = relevantSales.filter(s => s.itemType === type);
        return { name: type, value: salesOfType.reduce((sum, s) => sum + s.profit, 0) }
    }).filter(d => d.value > 0);
    
    // FIX: Explicitly type the Map in the reduce function to prevent properties on the accumulator from being inferred as 'unknown'.
    const topProducts = Array.from(relevantSales.reduce((map, sale) => {
        const key = sale.sku || sale.itemName;
        const entry = map.get(key) || { name: sale.itemName, value: 0, count: 0 };
        entry.value += sale.profit;
        entry.count += 1;
        map.set(key, entry);
        return map;
    }, new Map<string, { name: string; value: number; count: number }>()).values()).sort((a, b) => b.value - a.value).slice(0, 5);

    // FIX: Explicitly type the Map in the reduce function to prevent properties on the accumulator from being inferred as 'unknown'.
    const topBrands = Array.from(relevantSales.reduce((map, sale) => {
        const key = sale.itemBrand || 'Unknown';
        if(key === 'Unknown') return map;
        const entry = map.get(key) || { name: key, value: 0 };
        entry.value += sale.profit;
        map.set(key, entry);
        return map;
    }, new Map<string, { name: string; value: number }>()).values()).sort((a, b) => b.value - a.value).slice(0, 5);
    
    // FIX: Explicitly type the Map in the reduce function to prevent properties on the accumulator from being inferred as 'unknown'.
    const topPlatforms = Array.from(relevantSales.reduce((map, sale) => {
        const key = sale.salePlatform || 'Unknown';
        const entry = map.get(key) || { name: key, value: 0 };
        entry.value += sale.profit;
        map.set(key, entry);
        return map;
    }, new Map<string, { name: string; value: number }>()).values()).sort((a, b) => b.value - a.value).slice(0, 5);
    
    const currentInventoryValue = inventory.reduce((sum, item) => sum + item.purchasePrice, 0);
    const slowestMovers = [...inventory]
        .map(item => ({...item, daysInStock: Math.ceil(Math.abs(new Date().getTime() - new Date(item.purchaseDate).getTime()) / (1000 * 60 * 60 * 24)) }))
        .sort((a, b) => b.daysInStock - a.daysInStock)
        .slice(0, 5);

    return { 
        kpis: { totalRevenue, grossProfit },
        efficiency: { salesCount, avgRoi, avgDaysToSell },
        charts: { timelineData, profitByCategory },
        leaderboards: { topProducts, topBrands, topPlatforms },
        inventoryStats: { currentInventoryValue, slowestMovers }
    };
  }, [sales, inventory, startDate, endDate]);

  const { kpis, efficiency, charts, leaderboards, inventoryStats } = reportData;

  return (
    <div className="space-y-8">
       <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <h1 className="text-4xl font-bold">Reports</h1>
        <div className="w-full md:w-auto">
             <DateRangePicker
                startDate={startDate}
                endDate={endDate}
                onDateChange={(start, end) => {
                    setStartDate(start);
                    setEndDate(end);
                }}
            />
        </div>
      </div>
      
       <div>
         <h2 className="text-2xl font-semibold mb-4 text-text-secondary">Key Metrics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard title="Gross Profit" value={`$${kpis.grossProfit.toFixed(2)}`} icon={<DollarSignIcon className={`w-6 h-6 ${kpis.grossProfit >= 0 ? 'text-primary' : 'text-red-500'}`} />} explanation="Total revenue from sales minus the cost of those goods for this period." valueColor={kpis.grossProfit >= 0 ? 'text-primary' : 'text-red-500'} />
              <StatCard title="Revenue (Filtered)" value={`$${kpis.totalRevenue.toFixed(2)}`} icon={<ArrowUpIcon className="w-6 h-6 text-green-400" />} explanation="Total money generated from sales in this period, before any costs." />
              <StatCard title="Items in Stock" value={inventory.length} icon={<CubeIcon className="w-6 h-6 text-purple-400" />} explanation="The total number of items currently in your inventory across all warehouses." />
              <StatCard title="Stock Value (Cost)" value={`$${inventoryStats.currentInventoryValue.toFixed(2)}`} icon={<ChartBarIcon className="w-6 h-6 text-blue-400" />} explanation="The total purchase cost of all items currently in your inventory." />
          </div>
       </div>
       
       <div className="bg-surface p-6 rounded-lg shadow-lg">
          <div className="flex items-start gap-4 mb-4">
            <SparklesIcon className="text-primary h-6 w-6 flex-shrink-0 mt-1" />
            <div>
                <h2 className="text-2xl font-bold text-text-main">AI-Powered Insights</h2>
                <p className="text-sm text-text-secondary">Let Gemini analyze your data to find trends, predictions, and recommendations.</p>
            </div>
          </div>
          {renderAiContent()}
        </div>

      <div className="bg-surface p-6 rounded-lg shadow-lg">
        <div className="flex justify-between items-start mb-2">
            <div>
                 <h2 className="text-xl font-bold">Financial Performance Timeline</h2>
                 <p className="text-sm text-subtle">Visualize your revenue, costs, and profits over the selected period.</p>
            </div>
        </div>
        <PerformanceTimelineChart data={charts.timelineData} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
            <LeaderboardList title="Top Selling Products (by Profit)" items={leaderboards.topProducts} />
        </div>
        <div className="space-y-6 bg-surface p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-text-main">Efficiency</h3>
            <div className="flex justify-between items-center">
                <span className="text-subtle">Average ROI</span>
                <span className="text-2xl font-bold text-purple-400">{isFinite(efficiency.avgRoi) ? efficiency.avgRoi.toFixed(1) : '0.0'}%</span>
            </div>
             <div className="flex justify-between items-center">
                <span className="text-subtle">Avg. Days to Sell</span>
                <span className="text-2xl font-bold text-yellow-400">{efficiency.avgDaysToSell.toFixed(1)}</span>
            </div>
             <div className="flex justify-between items-center">
                <span className="text-subtle">Total Sales</span>
                <span className="text-2xl font-bold text-text-main">{efficiency.salesCount}</span>
            </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <LeaderboardList title="Top Brands (by Profit)" items={leaderboards.topBrands} />
        <LeaderboardList title="Top Platforms (by Profit)" items={leaderboards.topPlatforms} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-surface p-6 rounded-lg">
            <h3 className="text-xl font-semibold mb-4 text-text-main">Profit by Category</h3>
            <DonutChart data={charts.profitByCategory} />
        </div>
        <div className="bg-surface p-6 rounded-lg">
            <h3 className="text-xl font-semibold mb-4 text-text-main">Inventory Health</h3>
            <div className="space-y-4">
                 <div className="flex justify-between items-center bg-secondary p-4 rounded-lg">
                    <span className="font-medium text-subtle">Current Stock Value (Cost)</span>
                    <span className="text-2xl font-bold text-primary">${inventoryStats.currentInventoryValue.toFixed(2)}</span>
                </div>
                <div>
                    <h4 className="font-semibold text-subtle mb-2">Slowest Movers (Currently in Stock)</h4>
                    <ul className="space-y-2">
                        {inventoryStats.slowestMovers.length > 0 ? inventoryStats.slowestMovers.map(item => (
                            <li key={item.id} className="flex items-center gap-3 bg-secondary p-2 rounded-lg text-sm">
                                <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded-md object-cover flex-shrink-0" />
                                <p className="flex-grow truncate text-text-secondary" title={item.name}>{item.name}</p>
                                <p className="font-semibold text-orange-400">{item.daysInStock} Days</p>
                            </li>
                        )) : <p className="text-sm text-subtle text-center py-4">No items currently in stock.</p>}
                    </ul>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;