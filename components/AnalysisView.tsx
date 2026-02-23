
import React, { useState } from 'react';
import { StockAnalysis } from '../types';
import OrderBook from './OrderBook';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface AnalysisViewProps {
  data: StockAnalysis;
}

const AnalysisView: React.FC<AnalysisViewProps> = ({ data }) => {
  const [copied, setCopied] = useState(false);
  const numericPrice = parseFloat(data.currentPrice.replace(/[^0-9.]/g, '')) || 0;

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?symbol=${data.symbol}`;
    const shareTitle = `Stock Analysis: ${data.companyName} (${data.symbol})`;
    const shareText = `Check out the AI-driven analysis for ${data.companyName} on BharatStock AI. Predicted Target: ₹${data.prediction.targetPrice}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy link:', err);
      }
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Info */}
      <div className="bg-[#111827] p-6 rounded-2xl border border-slate-800 backdrop-blur-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-extrabold text-white">{data.symbol}</h2>
            <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 rounded-lg text-[10px] font-black uppercase tracking-widest border border-indigo-500/20">
              NSE / BSE
            </span>
          </div>
          <p className="text-slate-400 mt-1 font-medium">{data.companyName}</p>
          
          <button 
            onClick={handleShare}
            className="mt-3 flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-widest border border-slate-700 transition-all active:scale-95"
          >
            {copied ? (
              <>
                <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                <span>Share Intel</span>
              </>
            )}
          </button>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black mb-1">Market Price</p>
          <p className="text-4xl font-black text-white tracking-tighter">₹{numericPrice.toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Prediction & Returns */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 p-6 rounded-2xl shadow-xl text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
               <svg className="w-20 h-20" fill="currentColor" viewBox="0 0 24 24"><path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
            </div>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 relative z-10">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              AI Price Forecast
            </h3>
            <div className="space-y-4 relative z-10">
              <div>
                <p className="text-indigo-100 text-[10px] uppercase font-black tracking-widest mb-1 opacity-70">Target Price</p>
                <p className="text-3xl font-black tracking-tight">₹{data.prediction.targetPrice}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-indigo-100 text-[10px] uppercase font-black tracking-widest mb-1 opacity-70">Return</p>
                  <p className="text-xl font-bold text-emerald-300">+{data.prediction.expectedReturn}</p>
                </div>
                <div>
                  <p className="text-indigo-100 text-[10px] uppercase font-black tracking-widest mb-1 opacity-70">Horizon</p>
                  <p className="text-xl font-bold">{data.prediction.timeframe}</p>
                </div>
              </div>
              <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                <p className="text-[10px] text-indigo-100 font-bold uppercase tracking-widest opacity-60">Confidence</p>
                <span className="text-xs font-black bg-white/10 px-2 py-1 rounded">{data.prediction.confidence}</span>
              </div>
            </div>
          </div>

          <OrderBook currentPrice={numericPrice} sentiment={data.orderBookInsight.sentiment} />

          {/* Sentiment Scores */}
          <div className="bg-[#111827] p-6 rounded-2xl border border-slate-800">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Sentiment Score (Out of 10)
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-1">
                  <span className="text-emerald-400">Bullish</span>
                  <span className="text-white">{data.sentimentScores.bullish}/10</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 transition-all duration-1000" 
                    style={{ width: `${data.sentimentScores.bullish * 10}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-1">
                  <span className="text-slate-400">Neutral</span>
                  <span className="text-white">{data.sentimentScores.neutral}/10</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-slate-500 transition-all duration-1000" 
                    style={{ width: `${data.sentimentScores.neutral * 10}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-1">
                  <span className="text-rose-400">Bearish</span>
                  <span className="text-white">{data.sentimentScores.bearish}/10</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-rose-500 transition-all duration-1000" 
                    style={{ width: `${data.sentimentScores.bearish * 10}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Pros/Cons & Deep Analysis */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Detailed Pros */}
            <div className="bg-[#111827] p-6 rounded-2xl border border-slate-800 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-5">
                 <svg className="w-16 h-16 text-emerald-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14l-5-4.87 6.91-1.01L12 2z" /></svg>
              </div>
              <h4 className="text-emerald-400 font-black mb-4 flex items-center gap-2 uppercase tracking-widest text-xs">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
                Key Strengths
              </h4>
              <ul className="space-y-4">
                {data.pros.map((pro, i) => (
                  <li key={i} className="text-sm text-slate-300 flex items-start gap-3 bg-emerald-500/5 p-3 rounded-xl border border-emerald-500/10 hover:border-emerald-500/30 transition-colors">
                    <span className="text-emerald-500 font-bold">#</span>
                    {pro}
                  </li>
                ))}
              </ul>
            </div>

            {/* Detailed Cons */}
            <div className="bg-[#111827] p-6 rounded-2xl border border-slate-800 relative overflow-hidden">
               <div className="absolute top-0 right-0 p-2 opacity-5">
                 <svg className="w-16 h-16 text-rose-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L1 21h22L12 2zm0 14h-2v-2h2v2zm0-4h-2V7h2v5z" /></svg>
              </div>
              <h4 className="text-rose-400 font-black mb-4 flex items-center gap-2 uppercase tracking-widest text-xs">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Risk Analysis
              </h4>
              <ul className="space-y-4">
                {data.cons.map((con, i) => (
                  <li key={i} className="text-sm text-slate-300 flex items-start gap-3 bg-rose-500/5 p-3 rounded-xl border border-rose-500/10 hover:border-rose-500/30 transition-colors">
                    <span className="text-rose-500 font-bold">!</span>
                    {con}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Detailed Market Narrative */}
          <div className="bg-[#111827] p-8 rounded-2xl border border-slate-800">
            <h4 className="text-white font-black mb-6 uppercase tracking-widest text-xs flex items-center gap-2">
               <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
               Deep Technical Analysis
            </h4>
            <div className="prose prose-invert max-w-none">
              <p className="text-slate-300 leading-relaxed whitespace-pre-line text-base font-medium">
                {data.detailedAnalysis}
              </p>
            </div>
            <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h5 className="text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">Order Book Sentiment Logic</h5>
                <p className="text-sm text-slate-400 italic font-medium leading-relaxed">"{data.orderBookInsight.reasoning}"</p>
              </div>
              <div className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest shrink-0 ${
                  data.orderBookInsight.sentiment === 'Bullish' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                  data.orderBookInsight.sentiment === 'Bearish' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 
                  'bg-slate-800 text-slate-400 border border-slate-700'
                }`}>
                  {data.orderBookInsight.sentiment} Momentum
              </div>
            </div>
          </div>

          {/* Sources and Grounding */}
          {data.sources && data.sources.length > 0 && (
            <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center gap-2 mb-4">
                 <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                 <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Verification Sources (Real-time Grounding)</h5>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.sources.map((source, i) => (
                  <a
                    key={i}
                    href={source.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] bg-slate-800/50 hover:bg-slate-800 text-indigo-400 px-3 py-2 rounded-xl border border-slate-700 transition-all flex items-center justify-between group"
                  >
                    <span className="truncate">{source.title}</span>
                    <svg className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnalysisView;
