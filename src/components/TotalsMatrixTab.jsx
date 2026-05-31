import React from "react";
import { ShieldAlert } from "lucide-react";

export default function TotalsMatrixTab({ totalsData }) {
  const getWinRate = (row) => {
    const totalWins = row.win + row.winNoHt;
    if (!row.totalTrades) return "0.0%";
    return ((totalWins / row.totalTrades) * 100).toFixed(1) + "%";
  };

  const getPointsPerTrade = (row) => {
    if (!row.totalTrades) return "0.0";
    return (row.netPoints / row.totalTrades).toFixed(1);
  };

  return (
    <div className="space-y-6">
      {/* Overview Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {totalsData.filter(r => r.session === "Grand Total").map((grand) => {
          const totalWins = grand.win + grand.winNoHt;
          const winRateVal = parseFloat(getWinRate(grand));
          return (
            <React.Fragment key="cards">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Total Audited Trades</div>
                <div className="text-2xl font-bold text-gray-900">{grand.totalTrades}</div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Global Win Rate</div>
                <div className={`text-2xl font-bold ${winRateVal >= 50 ? 'text-green-600' : 'text-red-600'}`}>
                  {getWinRate(grand)}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Cumulative Net Points</div>
                <div className={`text-2xl font-bold ${grand.netPoints >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {grand.netPoints >= 0 ? `+${grand.netPoints.toFixed(1)}` : grand.netPoints.toFixed(1)}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Expectancy (pts/trade)</div>
                <div className={`text-2xl font-bold ${parseFloat(getPointsPerTrade(grand)) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {getPointsPerTrade(grand)}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Totals Matrix Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-300 bg-white shadow-sm">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-gray-100 text-gray-700 border-b border-gray-300">
              <th className="py-3 px-3 font-bold border-r border-gray-300/50">Grouping</th>
              <th className="py-3 px-3 font-bold border-r border-gray-300 text-center">Stats</th>
              <th className="py-3 px-3 font-bold text-center border-r border-gray-300/50" colSpan="5">Outcomes</th>
              <th className="py-3 px-3 font-bold text-center border-r border-gray-300/50" colSpan="2">Direction</th>
              <th className="py-3 px-3 font-bold text-center border-r border-gray-300/50" colSpan="4">Stop Loss Dynamics</th>
              <th className="py-3 px-3 font-bold text-center border-r border-gray-300/50" colSpan="4">Pullback Metrics</th>
              <th className="py-3 px-3 font-bold text-center border-r border-gray-300/50" colSpan="2">5m HT Status</th>
              <th className="py-3 px-3 font-bold text-center" colSpan="3">Breakeven Logic</th>
            </tr>
            <tr className="bg-gray-50 text-[10px] text-gray-500 border-b border-gray-300 font-semibold">
              <th className="py-2 px-3 border-r border-gray-300/50">Session / ATR</th>
              <th className="py-2 px-3 border-r border-gray-300 text-center">Trades (WR)</th>
              
              {/* Outcomes */}
              <th className="py-2 px-2 text-center text-green-700 bg-green-50/30">Win</th>
              <th className="py-2 px-2 text-center text-green-700 bg-green-50/30">Win (NoHT)</th>
              <th className="py-2 px-2 text-center text-red-700 bg-red-50/30">L (PastHT)</th>
              <th className="py-2 px-2 text-center text-red-700 bg-red-50/30">L (AgstHT)</th>
              <th className="py-2 px-2 text-center text-gray-400 border-r border-gray-300/50">N/A</th>
              
              {/* Direction */}
              <th className="py-2 px-2 text-center text-blue-700 bg-blue-50/30">Cont</th>
              <th className="py-2 px-2 text-center text-blue-700 bg-blue-50/30 border-r border-gray-300/50">Rev</th>
              
              {/* SL Dynamics */}
              <th className="py-2 px-2 text-center text-orange-700 bg-orange-50/30">&lt;30 pts</th>
              <th className="py-2 px-2 text-center text-orange-700 bg-orange-50/30">Reg 30</th>
              <th className="py-2 px-2 text-center text-orange-700 bg-orange-50/30">31+ pts</th>
              <th className="py-2 px-2 text-center text-orange-700 bg-orange-50/30 border-r border-gray-300/50">50+ pts</th>
              
              {/* Pullback Metrics */}
              <th className="py-2 px-2 text-center text-purple-700 bg-purple-50/30">w/in 10</th>
              <th className="py-2 px-2 text-center text-purple-700 bg-purple-50/30">&gt;50%</th>
              <th className="py-2 px-2 text-center text-purple-700 bg-purple-50/30">&lt;50%</th>
              <th className="py-2 px-2 text-center text-purple-700 bg-purple-50/30 border-r border-gray-300/50">&lt;4 pts</th>
              
              {/* HT Status */}
              <th className="py-2 px-2 text-center text-cyan-700 bg-cyan-50/30 font-semibold">Past</th>
              <th className="py-2 px-2 text-center text-cyan-700 bg-cyan-50/30 border-r border-gray-300/50">Agst</th>
              
              {/* BE Logic */}
              <th className="py-2 px-2 text-center text-yellow-700 bg-yellow-50/30">Yes</th>
              <th className="py-2 px-2 text-center text-yellow-700 bg-yellow-50/30">No</th>
              <th className="py-2 px-2 text-center text-yellow-700 bg-yellow-50/30">BE &lt; 100</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-250 text-gray-700 font-medium">
            {totalsData.map((row, idx) => {
              const isGrandTotal = row.session === "Grand Total";
              const totalWins = row.win + row.winNoHt;
              const winRateVal = parseFloat(getWinRate(row));
              
              return (
                <tr 
                  key={idx}
                  className={`hover:bg-gray-50 transition-colors ${
                    isGrandTotal ? 'bg-yellow-50/40 font-bold border-t-2 border-gray-400 text-gray-900' : ''
                  }`}
                >
                  {/* Grouping */}
                  <td className="py-3 px-3 border-r border-gray-300/50 font-semibold">
                    {isGrandTotal ? (
                      <span className="text-yellow-800">Grand Total</span>
                    ) : (
                      <span>{row.session} / ATR {row.atr}</span>
                    )}
                  </td>
                  
                  {/* Stats Summary */}
                  <td className="py-3 px-3 border-r border-gray-300 text-center">
                    <span className="text-gray-900 font-bold">{row.totalTrades}</span>{" "}
                    <span className={`text-[10px] ml-1 font-bold ${
                      winRateVal >= 60 ? 'text-green-600' : winRateVal >= 45 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      ({getWinRate(row)})
                    </span>
                  </td>
                  
                  {/* Outcomes */}
                  <td className="py-3 px-2 text-center bg-green-50/10 text-green-700 font-semibold">{row.win}</td>
                  <td className="py-3 px-2 text-center bg-green-50/10 text-green-700 font-semibold">{row.winNoHt}</td>
                  <td className="py-3 px-2 text-center bg-red-50/10 text-red-700">{row.lossPastHt}</td>
                  <td className="py-3 px-2 text-center bg-red-50/10 text-red-700">{row.lossAgainstHt}</td>
                  <td className="py-3 px-2 text-center border-r border-gray-300/50 text-gray-400">{row.na}</td>
                  
                  {/* Direction */}
                  <td className="py-3 px-2 text-center bg-blue-50/10 text-blue-700">{row.continuation}</td>
                  <td className="py-3 px-2 text-center bg-blue-50/10 text-blue-700 border-r border-gray-300/50">{row.reversal}</td>
                  
                  {/* SL Dynamics */}
                  <td className="py-3 px-2 text-center bg-orange-50/10 text-orange-700">{row.slLess30}</td>
                  <td className="py-3 px-2 text-center bg-orange-50/10 text-orange-700">{row.slReg30}</td>
                  <td className="py-3 px-2 text-center bg-orange-50/10 text-orange-700">{row.slNeed31}</td>
                  <td className="py-3 px-2 text-center bg-orange-50/10 text-orange-700 border-r border-gray-300/50">{row.slNeed50}</td>
                  
                  {/* Pullback Metrics */}
                  <td className="py-3 px-2 text-center bg-purple-50/10 text-purple-700">{row.pbWithin10}</td>
                  <td className="py-3 px-2 text-center bg-purple-50/10 text-purple-700">{row.pbMore50}</td>
                  <td className="py-3 px-2 text-center bg-purple-50/10 text-purple-700">{row.pbLess50}</td>
                  <td className="py-3 px-2 text-center bg-purple-50/10 text-purple-700 border-r border-gray-300/50">{row.pbLess4}</td>
                  
                  {/* HT Status */}
                  <td className="py-3 px-2 text-center bg-cyan-50/10 text-cyan-700">{row.htPast}</td>
                  <td className="py-3 px-2 text-center bg-cyan-50/10 text-cyan-700 border-r border-gray-300/50">{row.htAgainst}</td>
                  
                  {/* BE Logic */}
                  <td className="py-3 px-2 text-center bg-yellow-50/10 text-yellow-700">{row.beYes}</td>
                  <td className="py-3 px-2 text-center bg-yellow-50/10 text-yellow-700">{row.beNo}</td>
                  <td className="py-3 px-2 text-center bg-yellow-50/10 text-yellow-700">{row.beLess100}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {/* Alert Note */}
      <div className="flex gap-3 bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-xs text-gray-500">
        <ShieldAlert className="h-4 w-4 text-gold-600 shrink-0" />
        <div>
          <span className="font-semibold text-gray-700">Session Definitions:</span> Asian Session (15:00 - 22:00 PT), EU Session (22:00 - 05:00 PT), US Session (05:00 - 09:00 PT). Other times are omitted per rules. 
          Stop Loss Cap at 50 pts is applied strictly per Rule 8.2 logic.
        </div>
      </div>
    </div>
  );
}
