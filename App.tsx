
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { analyzeStock, getMarketSummary, getRealtimeNews } from './services/geminiService';
import { StockAnalysis, MarketSummary, MarketNewsItem } from './types';
import AnalysisView from './components/AnalysisView';
import MarketPulse from './components/MarketPulse';
import NewsFeed from './components/NewsFeed';
import Screener from './components/Screener';
import OrderActivity from './components/OrderActivity';
import IntradayView from './components/IntradayView';
import PortfolioView from './components/PortfolioView';
import IPOView from './components/IPOView';
import ImageStudio from './components/ImageStudio';
import ShortTermPicks from './components/ShortTermPicks';

type ViewMode = 'dashboard' | 'screener' | 'analysis' | 'orders' | 'intraday' | 'portfolio' | 'ipo' | 'studio' | 'shortTerm';

const REFRESH_INTERVAL = 60000; // 60 seconds

const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('dashboard');
  const [symbol, setSymbol] = useState('');
  const [loading, setLoading] = useState(false);
  const [newsLoading, setNewsLoading] = useState(true);
  const [feedLoading, setFeedLoading] = useState(true);
  const [analysis, setAnalysis] = useState<StockAnalysis | null>(null);
  const [marketSummary, setMarketSummary] = useState<MarketSummary | null>(null);
  const [realtimeNews, setRealtimeNews] = useState<MarketNewsItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [nextRefreshIn, setNextRefreshIn] = useState(REFRESH_INTERVAL / 1000);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | undefined>();

  const refreshTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const fetchMarketData = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setNewsLoading(true);
      setFeedLoading(true);
    }
    setError(null);
    try {
      const summary = await getMarketSummary();
      setMarketSummary(summary);
      setNewsLoading(false);

      await new Promise(r => setTimeout(r, 1000));
      
      const news = await getRealtimeNews();
      setRealtimeNews(news);
      setFeedLoading(false);
      setLastUpdated(new Date());
      setNextRefreshIn(REFRESH_INTERVAL / 1000);
    } catch (err: any) {
      console.error("Market data fetch failed", err);
      const isQuota = err?.message?.includes('429') || err?.message?.includes('Limit');
      if (isInitial) {
        setError(isQuota 
          ? "The AI service is currently busy. Retrying automatically..." 
          : "Failed to load market data. Please check connectivity."
        );
      }
    } finally {
      setNewsLoading(false);
      setFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMarketData(true);

    refreshTimerRef.current = window.setInterval(() => {
      fetchMarketData(false);
    }, REFRESH_INTERVAL);

    countdownTimerRef.current = window.setInterval(() => {
      setNextRefreshIn(prev => (prev > 0 ? prev - 1 : REFRESH_INTERVAL / 1000));
    }, 1000);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => console.log("Location access denied.")
      );
    }

    return () => {
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [fetchMarketData]);

  const triggerAnalysis = async (targetSymbol: string) => {
    setLoading(true);
    setError(null);
    setSymbol(targetSymbol.toUpperCase());
    try {
      const data = await analyzeStock(targetSymbol, location);
      setAnalysis(data);
      setViewMode('analysis');
    } catch (err: any) {
      console.error(err);
      const isQuota = err?.message?.includes('429') || err?.message?.includes('Limit');
      setError(isQuota 
        ? "AI reasoning is at capacity. Please wait a minute and retry." 
        : "Analysis failed. Please ensure the symbol is a valid NSE/BSE ticker."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol.trim()) return;
    triggerAnalysis(symbol);
  };

  return (
    <div className="min-h-screen pb-20 bg-[#070b14] text-slate-100 font-inter">
      <nav className="border-b border-slate-800 bg-[#0f172a]/90 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setViewMode('dashboard'); setAnalysis(null); setError(null); }}>
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              BharatStock AI
            </h1>
          </div>
          
          <div className="hidden lg:flex items-center gap-6">
            <button 
              onClick={() => { setViewMode('dashboard'); setAnalysis(null); }}
              className={`text-[10px] font-black tracking-widest transition-colors uppercase ${viewMode === 'dashboard' ? 'text-indigo-400' : 'text-slate-500 hover:text-white'}`}
            >
              DASHBOARD
            </button>
            <button 
              onClick={() => { setViewMode('portfolio'); setAnalysis(null); }}
              className={`text-[10px] font-black tracking-widest transition-colors uppercase ${viewMode === 'portfolio' ? 'text-indigo-400' : 'text-slate-500 hover:text-white'}`}
            >
              PORTFOLIO
            </button>
            <button 
              onClick={() => { setViewMode('orders'); setAnalysis(null); }}
              className={`text-[10px] font-black tracking-widest transition-colors uppercase ${viewMode === 'orders' ? 'text-indigo-400' : 'text-slate-500 hover:text-white'}`}
            >
              ORDER WINS
            </button>
            <button 
              onClick={() => { setViewMode('ipo'); setAnalysis(null); }}
              className={`text-[10px] font-black tracking-widest transition-colors uppercase ${viewMode === 'ipo' ? 'text-indigo-400' : 'text-slate-500 hover:text-white'}`}
            >
              IPO CENTER
            </button>
            <button 
              onClick={() => { setViewMode('intraday'); setAnalysis(null); }}
              className={`text-[10px] font-black tracking-widest transition-colors uppercase ${viewMode === 'intraday' ? 'text-indigo-400' : 'text-slate-500 hover:text-white'}`}
            >
              INTRADAY
            </button>
            <button 
              onClick={() => { setViewMode('shortTerm'); setAnalysis(null); }}
              className={`text-[10px] font-black tracking-widest transition-colors uppercase ${viewMode === 'shortTerm' ? 'text-indigo-400' : 'text-slate-500 hover:text-white'}`}
            >
              30-DAY PICKS
            </button>
            <button 
              onClick={() => { setViewMode('screener'); setAnalysis(null); }}
              className={`text-[10px] font-black tracking-widest transition-colors uppercase ${viewMode === 'screener' ? 'text-indigo-400' : 'text-slate-500 hover:text-white'}`}
            >
              SCREENER
            </button>
          </div>

          <div className="flex items-center gap-4">
             <div className="hidden md:flex flex-col items-end">
                <div className="flex items-center gap-2">
                   <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                   <span className="text-[9px] text-emerald-400 font-black uppercase tracking-widest">Live engine</span>
                </div>
                <span className="text-[8px] text-slate-500 font-bold uppercase">Update in {nextRefreshIn}s</span>
             </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 mt-8">
        <div className="text-center mb-10">
          <h2 className="text-4xl md:text-5xl font-black mb-3 tracking-tight">
            Advanced <span className="text-indigo-500">Stock Analysis</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-base font-medium">
            Real-time sentiment tracking and deep AI-powered pros/cons analysis for NSE & BSE stocks.
          </p>
        </div>

        <div className="max-w-2xl mx-auto mb-10">
          <form onSubmit={handleSearch} className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              placeholder="Enter Ticker (RELIANCE, HDFCBANK, TCS...)"
              className="relative w-full bg-[#111827] border border-slate-800 rounded-2xl py-4 px-6 text-xl font-medium focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-700"
            />
            <button
              type="submit"
              disabled={loading}
              className="absolute right-2 top-2 bottom-2 px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all disabled:opacity-50"
            >
              {loading ? (
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : 'Analyze'}
            </button>
          </form>
        </div>

        {error && (
          <div className="max-w-2xl mx-auto mb-8 bg-rose-500/10 border border-rose-500/30 p-4 rounded-xl text-center">
            <p className="text-rose-400 text-sm font-bold">{error}</p>
          </div>
        )}

        {loading ? (
           <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-indigo-500/10 border-t-indigo-500 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 bg-indigo-500/20 rounded-full animate-pulse"></div>
                </div>
              </div>
              <p className="text-slate-400 font-bold animate-pulse uppercase tracking-widest text-[10px]">Retrieving AI-Grounded Intel...</p>
           </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3">
              {viewMode === 'analysis' && analysis ? (
                <AnalysisView data={analysis} />
              ) : viewMode === 'screener' ? (
                <Screener onSelectStock={triggerAnalysis} />
              ) : viewMode === 'orders' ? (
                <OrderActivity onSelectStock={triggerAnalysis} />
              ) : viewMode === 'intraday' ? (
                <IntradayView onSelectStock={triggerAnalysis} />
              ) : viewMode === 'portfolio' ? (
                <PortfolioView />
              ) : viewMode === 'ipo' ? (
                <IPOView />
              ) : viewMode === 'shortTerm' ? (
                <ShortTermPicks />
              ) : viewMode === 'studio' ? (
                <ImageStudio />
              ) : (
                <div className="space-y-8">
                  {newsLoading ? (
                    <div className="h-64 bg-[#111827] rounded-2xl animate-pulse border border-slate-800"></div>
                  ) : marketSummary && (
                    <MarketPulse data={marketSummary} />
                  )}
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-[#111827] p-6 rounded-2xl border border-slate-800 hover:border-indigo-500/40 transition-all cursor-pointer" onClick={() => setViewMode('orders')}>
                        <div className="w-10 h-10 bg-emerald-500/10 rounded-lg flex items-center justify-center mb-4 text-emerald-400">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                        </div>
                        <h4 className="font-bold text-white mb-1">Contract Wins</h4>
                        <p className="text-xs text-slate-500">Corporate order book updates, client details, and timelines.</p>
                    </div>
                    <div className="bg-[#111827] p-6 rounded-2xl border border-slate-800 hover:border-emerald-500/40 transition-all cursor-pointer" onClick={() => setViewMode('ipo')}>
                        <div className="w-10 h-10 bg-emerald-500/10 rounded-lg flex items-center justify-center mb-4 text-emerald-400">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                        </div>
                        <h4 className="font-bold text-white mb-1">IPO Tracker</h4>
                        <p className="text-xs text-slate-500">Live GMP analysis and anchor book participation insights.</p>
                    </div>
                    <div className="bg-[#111827] p-6 rounded-2xl border border-slate-800 hover:border-indigo-500/40 transition-all cursor-pointer" onClick={() => setViewMode('shortTerm')}>
                        <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center mb-4 text-indigo-400">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                        </div>
                        <h4 className="font-bold text-white mb-1">30-Day Outlook</h4>
                        <p className="text-xs text-slate-500">Short-term high-conviction picks with 30-day price targets.</p>
                    </div>
                    <div className="bg-[#111827] p-6 rounded-2xl border border-slate-800 hover:border-purple-500/40 transition-all cursor-pointer" onClick={() => setViewMode('studio')}>
                        <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center mb-4 text-purple-400">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        </div>
                        <h4 className="font-bold text-white mb-1">AI Viz Studio</h4>
                        <p className="text-xs text-slate-500">Stylize or edit your stock charts with Gemini 2.5 Flash.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="lg:col-span-1">
              <NewsFeed news={realtimeNews} loading={feedLoading} />
            </div>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 py-3 bg-[#070b14]/90 border-t border-slate-800 backdrop-blur-md z-40">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center text-[9px] text-slate-500 uppercase tracking-widest font-black">
          <div className="flex items-center gap-4">
            <span>&copy; 2024 BharatStock AI</span>
            <span className="hidden md:inline border-l border-slate-800 pl-4">Live Market Intelligence Platform</span>
          </div>
          <div className="flex items-center gap-3">
             <span className="flex items-center gap-1">
                <span className="w-1 h-1 bg-indigo-500 rounded-full"></span>
                Last Sync: {lastUpdated.toLocaleTimeString()}
             </span>
             <span className="hidden sm:inline border-l border-slate-800 pl-3">v2.1.0-Stable</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
