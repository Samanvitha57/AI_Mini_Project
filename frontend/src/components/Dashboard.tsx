import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { SearchAI } from './SearchAI.tsx';
import { Calendar, Filter, Download, Trash2 } from 'lucide-react';

const CATEGORY_COLORS: Record<string, string> = {
  'Food': '#fbbf24',       // Amber
  'Shopping': '#f43f5e',   // Rose
  'Transport': '#a78bfa',  // Purple
  'Health': '#4ade80',     // Green
  'Utilities': '#60a5fa',  // Blue
  'Other': '#9ca3af'       // Gray
};

export const Dashboard = ({ transactions, onDelete, onOpenUpload }: { transactions: any[], onDelete: (id: number) => void, onOpenUpload: () => void }) => {
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  });
  const [timeView, setTimeView] = useState<'Week' | 'Month'>('Week');
  const [weekOffset, setWeekOffset] = useState<number>(0);

  const categories = useMemo(() => {
    const cats = new Set(transactions.map(t => t.category || 'Other'));
    return ['All', ...Array.from(cats)];
  }, [transactions]);

  const filteredTxs = useMemo(() => {
    return transactions.filter(tx => {
      if (filterCategory !== 'All' && (tx.category || 'Other') !== filterCategory) return false;
      if (tx.date) {
        if (startDate && tx.date < startDate) return false;
        if (endDate && tx.date > endDate) return false;
      }
      return true;
    });
  }, [transactions, filterCategory, startDate, endDate]);



  const totalSpent = filteredTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  const avgDaily = filteredTxs.length > 0 ? totalSpent / Math.max(1, new Set(filteredTxs.map(t => t.date)).size) : 0;
  
  const categoryMap: Record<string, number> = {};
  filteredTxs.forEach(tx => {
    const cat = tx.category || 'Other';
    categoryMap[cat] = (categoryMap[cat] || 0) + (tx.amount || 0);
  });
  
  const topCategory = Object.keys(categoryMap).length > 0 
    ? Object.keys(categoryMap).reduce((a, b) => categoryMap[a] > categoryMap[b] ? a : b) 
    : 'N/A';

  const pieData = Object.entries(categoryMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  // Daily Spending Chart Data (Week vs Month)
  const anchorDateStr = filteredTxs.length > 0 
    ? filteredTxs.reduce((max, tx) => (tx.date && tx.date > max) ? tx.date : max, '2000-01-01') 
    : new Date().toISOString().split('T')[0];
  const anchorDate = new Date(anchorDateStr);

  const barData = useMemo(() => {
    const data = [];
    if (timeView === 'Week') {
      const shiftedAnchor = new Date(anchorDateStr);
      shiftedAnchor.setDate(shiftedAnchor.getDate() - (weekOffset * 7));
      
      for (let i = 6; i >= 0; i--) {
        const d = new Date(shiftedAnchor);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const month = d.toLocaleString('en-US', { month: 'short' });
        data.push({ name: `${month} ${d.getDate()}`, fullDate: dateStr, amount: 0 });
      }
      filteredTxs.forEach(tx => {
        if (!tx.date) return;
        const point = data.find(p => p.fullDate === tx.date);
        if (point) point.amount += (tx.amount || 0);
      });
    } else {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      months.forEach(m => data.push({ name: m, amount: 0 }));
      
      const catFiltered = transactions.filter(tx => filterCategory === 'All' || (tx.category || 'Other') === filterCategory);
      catFiltered.forEach(tx => {
        if (!tx.date) return;
        const mIdx = parseInt(tx.date.split('-')[1]) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          data[mIdx].amount += (tx.amount || 0);
        }
      });
    }
    
    return data;
  }, [filteredTxs, timeView, anchorDateStr, transactions, filterCategory, weekOffset]);

  // Monthly Trend Line Chart Data (All 12 Months) - Unfiltered by date to show full year trend
  const lineData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const data = months.map(m => ({ name: m, amount: 0 }));
    
    const catFiltered = transactions.filter(tx => filterCategory === 'All' || (tx.category || 'Other') === filterCategory);
    catFiltered.forEach(tx => {
      if (!tx.date) return;
      const mIdx = parseInt(tx.date.split('-')[1]) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        data[mIdx].amount += (tx.amount || 0);
      }
    });
    return data;
  }, [transactions, filterCategory]);

  const budgetUsage = 82; // Static for visual match

  return (
    <div className="space-y-6">
      
      {/* 1. Header Row */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h1 className="text-xl font-bold text-gray-100">Personal Expense Tracker</h1>
        </div>
        <div className="flex items-center space-x-3 mt-4 md:mt-0">
          <button onClick={onOpenUpload} className="px-4 py-2 bg-transparent border border-gray-600 hover:bg-[#2a2a2a] text-gray-200 text-sm font-medium rounded-full transition-colors">
            + Upload receipt
          </button>
        </div>
      </div>

      {/* 2. KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#2a2a2a] p-4 rounded-xl border border-[#3f3f46]">
          <p className="text-xs text-gray-400 font-medium">Total spent</p>
          <p className="text-2xl font-bold text-gray-100 mt-1">₹{totalSpent.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}</p>
        </div>
        <div className="bg-[#2a2a2a] p-4 rounded-xl border border-[#3f3f46]">
          <p className="text-xs text-gray-400 font-medium">Transactions</p>
          <p className="text-2xl font-bold text-gray-100 mt-1">{filteredTxs.length}</p>
        </div>
        <div className="bg-[#2a2a2a] p-4 rounded-xl border border-[#3f3f46]">
          <p className="text-xs text-gray-400 font-medium">Daily avg</p>
          <p className="text-2xl font-bold text-gray-100 mt-1">₹{avgDaily.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}</p>
        </div>
      </div>

      {/* 3. Insights Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#2a2a2a] p-3 rounded-r-xl border-l-2 border-l-[#fbbf24] border border-y-[#3f3f46] border-r-[#3f3f46]">
          <p className="text-xs text-gray-300">
            {topCategory} is your top category at {totalSpent ? Math.round(((categoryMap[topCategory]||0)/totalSpent)*100) : 0}% — ₹{categoryMap[topCategory]||0} this month
          </p>
        </div>
        <div className="bg-[#2a2a2a] p-3 rounded-r-xl border-l-2 border-l-[#f43f5e] border border-y-[#3f3f46] border-r-[#3f3f46]">
          <p className="text-xs text-gray-300">
            Shopping over budget by ₹400 — consider reducing
          </p>
        </div>
        <div className="bg-[#2a2a2a] p-3 rounded-r-xl border-l-2 border-l-[#4ade80] border border-y-[#3f3f46] border-r-[#3f3f46]">
          <p className="text-xs text-gray-300">
            You saved ₹320 vs last week on transport
          </p>
        </div>
      </div>

      {/* 4. Charts & Analytics */}
      <div>
        <h2 className="text-sm font-semibold text-gray-100 mb-3">Charts & analytics</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          
          {/* Daily Spending Bar Chart */}
          <div className="bg-[#2a2a2a] p-4 rounded-xl border border-[#3f3f46] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center">
                <h3 className="text-xs font-semibold text-gray-100">{timeView === 'Week' ? 'Daily spending' : 'Monthly spending'}</h3>
                {timeView === 'Week' && (
                  <div className="flex space-x-1 ml-3">
                    <button onClick={() => setWeekOffset(prev => prev + 1)} className="p-0.5 rounded hover:bg-[#3f3f46] text-gray-400 hover:text-white transition-colors">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                    </button>
                    <button onClick={() => setWeekOffset(prev => Math.max(0, prev - 1))} disabled={weekOffset === 0} className={`p-0.5 rounded transition-colors ${weekOffset === 0 ? 'text-gray-600 cursor-not-allowed' : 'hover:bg-[#3f3f46] text-gray-400 hover:text-white'}`}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </button>
                  </div>
                )}
              </div>
              <div className="flex bg-[#1c1c1c] rounded-full border border-[#3f3f46] p-0.5">
                <button onClick={() => setTimeView('Week')} className={`text-[10px] px-3 py-1 rounded-full ${timeView === 'Week' ? 'bg-[#3b82f6] text-white' : 'text-gray-400'}`}>Week</button>
                <button onClick={() => setTimeView('Month')} className={`text-[10px] px-3 py-1 rounded-full ${timeView === 'Month' ? 'bg-[#3b82f6] text-white' : 'text-gray-400'}`}>Month</button>
              </div>
            </div>
            <div className="h-[200px] w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value/1000}k`} />
                  <RechartsTooltip cursor={{ fill: '#3f3f46', opacity: 0.4 }} contentStyle={{ backgroundColor: '#1c1c1c', border: '1px solid #3f3f46', borderRadius: '8px' }} />
                  <Bar dataKey="amount" fill="#60a5fa" radius={[2, 2, 0, 0]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* By Category Pie Chart */}
          <div className="bg-[#2a2a2a] p-4 rounded-xl border border-[#3f3f46] flex flex-col">
            <h3 className="text-xs font-semibold text-gray-100 mb-2">By category</h3>
            <div className="h-[200px] flex flex-col justify-center items-center relative w-full mt-2">
              <ResponsiveContainer width="100%" height={120}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={2} dataKey="value" stroke="none">
                    {pieData.map((entry, index) => {
                      const fallbackColors = ['#f97316', '#14b8a6', '#ec4899', '#8b5cf6', '#eab308'];
                      const color = CATEGORY_COLORS[entry.name] || fallbackColors[index % fallbackColors.length];
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Pie>
                  <RechartsTooltip contentStyle={{ backgroundColor: '#1c1c1c', border: '1px solid #3f3f46', borderRadius: '8px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2 w-full px-4">
                {pieData.map((d) => (
                  <div key={d.name} className="flex items-center text-[10px] text-gray-300">
                    <div className="w-2 h-2 rounded-sm mr-1.5" style={{ 
                      backgroundColor: CATEGORY_COLORS[d.name] || ['#f97316', '#14b8a6', '#ec4899', '#8b5cf6', '#eab308'][pieData.findIndex(p => p.name === d.name) % 5] 
                    }} />
                    <span className="truncate">{d.name} {totalSpent ? Math.round((d.value/totalSpent)*100) : 0}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Monthly Trend & Budget */}
          <div className="bg-[#2a2a2a] p-4 rounded-xl border border-[#3f3f46] flex flex-col">
            <h3 className="text-xs font-semibold text-gray-100 mb-4">Monthly trend</h3>
            <div className="h-[160px] w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lineData} margin={{ top: 0, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value/1000}k`} />
                  <RechartsTooltip contentStyle={{ backgroundColor: '#1c1c1c', border: '1px solid #3f3f46', borderRadius: '8px' }} />
                  <Line type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3, fill: '#3b82f6' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-[10px] text-gray-300 mb-1">
                <span>Budget usage</span>
              </div>
              <div className="w-full bg-[#1c1c1c] rounded-full h-1.5">
                <div className="bg-[#fbbf24] h-1.5 rounded-full" style={{ width: `${budgetUsage}%` }}></div>
              </div>
              <p className="text-[9px] text-gray-500 mt-1">{budgetUsage}% of ₹18,000 budget</p>
            </div>
          </div>

        </div>
      </div>

      {/* 5. Bottom Split: Transactions & AI Search */}
      <div>
        <h2 className="text-sm font-semibold text-gray-100 mb-3">Transactions & AI search</h2>
        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
          
          {/* Left Panel: Filter & Table */}
          <div className="bg-[#2a2a2a] rounded-xl border border-[#3f3f46] flex flex-col">
            {/* Filters */}
            <div className="p-4 border-b border-[#3f3f46]">
              <h3 className="font-semibold text-gray-200 text-sm mb-3">Filter transactions</h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex gap-2 w-full">
                  <div className="flex-1">
                    <label className="block text-[10px] text-gray-400 mb-1">Start date</label>
                    <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-[#1c1c1c] border border-[#3f3f46] text-gray-300 text-xs rounded-lg py-1.5 px-2 [color-scheme:dark]" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] text-gray-400 mb-1">End date</label>
                    <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-[#1c1c1c] border border-[#3f3f46] text-gray-300 text-xs rounded-lg py-1.5 px-2 [color-scheme:dark]" />
                  </div>
                </div>
                <div className="w-full sm:w-auto">
                  <label className="block text-[10px] text-gray-400 mb-1">&nbsp;</label>
                  <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="w-full bg-[#1c1c1c] border border-[#3f3f46] text-gray-300 text-xs rounded-lg py-1.5 px-2">
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={() => { const d = new Date().toISOString().split('T')[0]; setStartDate(d); setEndDate(d); }} className="text-[10px] px-3 py-1 rounded-full border border-[#52525b] text-gray-400 hover:bg-[#3f3f46]">Today</button>
                <button onClick={() => { 
                  const d = new Date(); d.setDate(d.getDate() - d.getDay()); const start = d.toISOString().split('T')[0];
                  d.setDate(d.getDate() + 6); const end = d.toISOString().split('T')[0];
                  setStartDate(start); setEndDate(end); 
                }} className="text-[10px] px-3 py-1 rounded-full border border-[#52525b] text-gray-400 hover:bg-[#3f3f46]">This week</button>
                <button onClick={() => { 
                  const d = new Date(); 
                  setStartDate(new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0]); 
                  setEndDate(new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0]); 
                }} className="text-[10px] px-3 py-1 rounded-full border border-[#52525b] text-gray-400 hover:bg-[#3f3f46]">This month</button>
                <button onClick={() => { 
                  const d = new Date(); const end = d.toISOString().split('T')[0];
                  d.setDate(d.getDate() - 7); const start = d.toISOString().split('T')[0];
                  setStartDate(start); setEndDate(end); 
                }} className="text-[10px] px-3 py-1 rounded-full border border-[#52525b] text-gray-400 hover:bg-[#3f3f46]">Last 7 days</button>
                <button onClick={() => {setFilterCategory('All'); setStartDate(''); setEndDate('');}} className="text-[10px] px-3 py-1 text-gray-400 hover:text-gray-200 ml-auto">Clear</button>
              </div>
            </div>
            
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-[#2a2a2a] text-gray-400 font-medium border-b border-[#3f3f46]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Merchant</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium text-right">Amount</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3f3f46]">
                  {filteredTxs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-500">No transactions</td>
                    </tr>
                  ) : (
                    filteredTxs.map(tx => (
                      <tr key={tx.id} className="hover:bg-[#3f3f46]/50">
                        <td className="px-4 py-3 whitespace-nowrap">{tx.date || '-'}</td>
                        <td className="px-4 py-3 text-gray-200">{tx.merchant || 'Unknown'}</td>
                        <td className="px-4 py-3">
                          <span 
                            className="px-2 py-0.5 rounded-full text-[10px] bg-opacity-20 border"
                            style={{ 
                              color: CATEGORY_COLORS[tx.category || 'Other'] || CATEGORY_COLORS['Other'],
                              borderColor: `${CATEGORY_COLORS[tx.category || 'Other'] || CATEGORY_COLORS['Other']}40`,
                              backgroundColor: `${CATEGORY_COLORS[tx.category || 'Other'] || CATEGORY_COLORS['Other']}10`
                            }}
                          >
                            {tx.category || 'Other'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-200 text-right">₹{tx.amount?.toLocaleString() || 0}</td>
                        <td className="px-4 py-3 text-right">
                          <button 
                            onClick={() => onDelete(tx.id)}
                            className="text-gray-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {filteredTxs.length > 0 && (
                <div className="px-4 py-3 text-[10px] text-gray-500 border-t border-[#3f3f46]">
                  {filteredTxs.length} txns - Total: ₹{totalSpent.toLocaleString()}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: AI Search */}
          <SearchAI transactions={transactions} />
          
        </div>
      </div>
      
    </div>
  );
};
