
import React, { useState, useEffect } from 'react';
import { ShortTermPick } from '../types';
import { getShortTermPicks, analyzeShortTermStock } from '../services/geminiService';

const ShortTermPicks: React.FC = () => {
  const [picks, setPicks] = useState<ShortTermPick[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchSymbol, setSearchSymbol] = useState('');
  const [searchResult, setSearchResult] = useState<ShortTermPick | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPicks();
  }, []);

  const fetchPicks = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getShortTermPicks();
      setPicks(data);
    } catch (err) {
      console.error(err);
      setError("Failed to load short-term suggestions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchSymbol.trim()) return;
    
    setSearching(true);
    setError(null);
    setSearchResult(null);
    try {
      const result = await analyzeShortTermStock(searchSymbol);
      setSearchResult(result);
    } catch (err) {
      console.error(err);
      setError("Could not analyze this stock. Please check the symbol.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Search Section */}
      <div className="bg-[#111827] p-8 rounded-3xl border border-slate-800 shadow-2xl">
        <div className="max-w-xl mx-auto text-center mb-8">
          <h2 className="text-2xl font-black text-white mb-2 uppercase tracking-tight">30-Day Outlook Analyzer</h2>
          <p className="text-slate-400 text-sm font-medium">Enter any NSE/BSE symbol to get a professional short-term price target and technical setup.</p>
        </div>
        
        <form onSubmit={handleSearch} className="max-w-lg mx-auto relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
          <div className="relative flex gap-2">
            <input
              type="text"
              value={searchSymbol}
              onChange={(e) => setSearchSymbol(e.target.value)}
              placeholder="Enter Symbol (e.g. RELIANCE, ZOMATO)"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-5 py-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-bold placeholder:text-slate-600"
            />
            <button
              type="submit"
              disabled={searching}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white px-8 py-4 rounded-xl font-black uppercase tracking-widest text-xs transition-all active:scale-95 shadow-lg shadow-indigo-500/20"
            >
              {searching ? 'Analyzing...' : 'Analyze'}
            </button>
          </div>
        </form>

        {searchResult && (
          <div className="mt-10 p-6 bg-slate-900/50 rounded-2xl border border-indigo-500/20 animate-in zoom-in-95 duration-300">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <div>
                <h3 className="text-2xl font-black text-white flex items-center gap-3">
                  {searchResult.symbol}
                  <span className="text-xs font-bold bg-indigo-500/10 text-indigo-400 px-2 py-1 rounded border border-indigo-500/20">30-DAY OUTLOOK</span>
                </h3>
                <p className="text-slate-400 font-medium">{searchResult.companyName}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Expected Return</p>
                <p className="text-3xl font-black text-emerald-400">+{searchResult.expectedReturn}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Target Price</p>
                <p className="text-xl font-bold text-white">₹{searchResult.targetPrice}</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Stop Loss</p>
                <p className="text-xl font-bold text-rose-400">₹{searchResult.stopLoss}</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Conviction</p>
                <p className={`text-xl font-bold ${searchResult.conviction === 'High' ? 'text-emerald-400' : 'text-amber-400'}`}>{searchResult.conviction}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-indigo-500/5 p-4 rounded-xl border border-indigo-500/10">
                <h4 className="text-[10px] text-indigo-400 font-black uppercase tracking-widest mb-2">Technical Setup</h4>
                <p className="text-sm text-slate-300 leading-relaxed">{searchResult.technicalSetup}</p>
              </div>
              <div className="bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/10">
                <h4 className="text-[10px] text-emerald-400 font-black uppercase tracking-widest mb-2">Primary Catalyst</h4>
                <p className="text-sm text-slate-300 leading-relaxed">{searchResult.catalyst}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Suggestions Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-white uppercase tracking-widest flex items-center gap-3">
            <span className="w-2 h-8 bg-emerald-500 rounded-full"></span>
            Top 30-Day Picks
          </h2>
          <button 
            onClick={fetchPicks}
            className="text-[10px] font-black text-slate-500 hover:text-white uppercase tracking-widest transition-colors"
          >
            Refresh List
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-slate-900 rounded-3xl border border-slate-800 animate-pulse"></div>
            ))}
          </div>
        ) : error ? (
          <div className="p-12 text-center bg-slate-900 rounded-3xl border border-slate-800">
            <p className="text-slate-400 font-medium">{error}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {picks.map((pick, i) => (
              <div key={i} className="bg-[#111827] p-6 rounded-3xl border border-slate-800 hover:border-emerald-500/30 transition-all group relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <svg className="w-16 h-16 text-emerald-500" fill="currentColor" viewBox="0 0 24 24"><path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                </div>
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-black text-white group-hover:text-emerald-400 transition-colors">{pick.symbol}</h3>
                    <p className="text-xs text-slate-500 font-bold truncate max-w-[150px]">{pick.companyName}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">
                      +{pick.expectedReturn}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-800">
                    <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-1">Target</p>
                    <p className="text-sm font-bold text-white">₹{pick.targetPrice}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-800">
                    <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-1">Stop Loss</p>
                    <p className="text-sm font-bold text-rose-400">₹{pick.stopLoss}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Conviction</span>
                    <span className={`text-[9px] font-black uppercase tracking-widest ${pick.conviction === 'High' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {pick.conviction}
                    </span>
                  </div>
                  <div className="pt-3 border-t border-slate-800">
                    <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-1">Catalyst</p>
                    <p className="text-xs text-slate-300 line-clamp-2 font-medium leading-relaxed">
                      {pick.catalyst}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ShortTermPicks;
