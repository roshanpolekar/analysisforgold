import React, { useState } from "react";
import { Search, Calendar, Trophy, Zap, Columns, LayoutGrid, CheckSquare, Square } from "lucide-react";

export default function DailyReferenceTab({ dailyData }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState("spreadsheet"); // 'spreadsheet' or 'cards'
  const [showTop2, setShowTop2] = useState(false); // default to false to fit entire analysis on screen
  const itemsPerPage = 10;

  const filteredData = dailyData.filter(row => 
    row.date.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const getWinRate = (wins, total) => {
    if (!total) return "0.0%";
    return ((wins / total) * 100).toFixed(1) + "%";
  };

  const formatWinTime = (timeStr) => {
    if (!timeStr || timeStr === "N/A") return "-";
    const parts = timeStr.split(" ");
    if (parts.length >= 2) return parts[1];
    return timeStr;
  };

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          {/* Search bar */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search dates (YYYY-MM-DD)..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 focus:outline-none focus:border-gold-500 transition-colors"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            />
          </div>
          
          {/* View mode toggle */}
          <div className="flex rounded-lg bg-gray-50 p-1 border border-gray-300 shrink-0">
            <button
              onClick={() => setViewMode("spreadsheet")}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                viewMode === "spreadsheet" 
                  ? "bg-gold-500 text-dark-900 shadow-sm" 
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <Columns className="h-3.5 w-3.5" />
              Spreadsheet View
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                viewMode === "cards" 
                  ? "bg-gold-500 text-dark-900 shadow-sm" 
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid Cards View
            </button>
          </div>

          {/* Show Top 2 Wins Toggle for Spreadsheet View */}
          {viewMode === "spreadsheet" && (
            <button
              onClick={() => setShowTop2(!showTop2)}
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 border border-gray-300 hover:border-gray-400 rounded-lg text-xs font-semibold text-gray-600 transition-all shrink-0"
              title="Show or hide session top 2 wins in the table columns"
            >
              {showTop2 ? (
                <CheckSquare className="h-4 w-4 text-gold-600" />
              ) : (
                <Square className="h-4 w-4 text-gray-400" />
              )}
              Show Top 2 Wins Columns
            </button>
          )}
        </div>

        <div className="text-sm text-gray-500">
          Showing <span className="text-gray-800 font-semibold">{filteredData.length === 0 ? 0 : indexOfFirstItem + 1}</span> to{" "}
          <span className="text-gray-800 font-semibold">
            {Math.min(indexOfLastItem, filteredData.length)}
          </span>{" "}
          of <span className="text-gray-800 font-semibold">{filteredData.length}</span> dates
        </div>
      </div>

      {/* Spreadsheet layout view (Standard Excel reference structure) */}
      {viewMode === "spreadsheet" ? (
        <div className="overflow-x-auto rounded-xl border border-gray-300 bg-white shadow-sm relative max-w-full">
          <table className="text-[11px] text-left border-collapse w-full table-fixed" style={{ minWidth: showTop2 ? "1800px" : "100%" }}>
            <thead>
              {/* Category headers */}
              <tr className="bg-gray-100 text-gray-700 border-b border-gray-300 uppercase font-bold tracking-wider">
                <th className="py-3 px-3 w-28 sticky left-0 bg-gray-100 z-10 border-r border-gray-300 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.15)]">Date</th>
                
                {/* Asian Session: Distinct Sky Blue Header */}
                <th 
                  className="py-3 px-3 border-r border-gray-300 bg-sky-100/90 text-sky-900 text-center" 
                  colSpan={showTop2 ? 8 : 4}
                >
                  Asian Session (15:00 - 22:00 PT)
                </th>
                
                {/* EU Session: Distinct Purple Header */}
                <th 
                  className="py-3 px-3 border-r border-gray-300 bg-purple-100/90 text-purple-900 text-center" 
                  colSpan={showTop2 ? 8 : 4}
                >
                  EU Session (22:00 - 05:00 PT)
                </th>
                
                {/* US Session: Distinct Amber/Orange Header */}
                <th 
                  className="py-3 px-3 border-r border-gray-300 bg-amber-100/90 text-amber-900 text-center" 
                  colSpan={showTop2 ? 8 : 4}
                >
                  US Session (05:00 - 09:00 PT)
                </th>
                
                {/* Daily Total Headers */}
                <th className="py-3 px-3 text-yellow-800 text-center bg-yellow-100/90 w-[300px]" colSpan="5">Daily Total Summary</th>
              </tr>
              {/* Detail headers */}
              <tr className="bg-gray-50 text-[10px] text-gray-500 border-b border-gray-300 font-bold uppercase">
                {/* Date */}
                <th className="py-2 px-3 sticky left-0 bg-gray-50 z-10 border-r border-gray-300 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.15)]"></th>
                
                {/* Asian */}
                <th className="py-2 px-2 border-l border-gray-300/50 text-center text-sky-800 bg-sky-50">Reg W</th>
                <th className="py-2 px-2 text-center text-sky-800 bg-sky-50">NoHT W</th>
                <th className="py-2 px-2 text-center text-red-600 bg-sky-50">Losses</th>
                <th className="py-2 px-2 text-center text-gray-500 bg-sky-50 border-r border-sky-200">Trades</th>
                {showTop2 && (
                  <>
                    <th className="py-2 px-2 text-center text-gray-500 bg-sky-50/50">Win #1 Time</th>
                    <th className="py-2 px-2 text-center text-sky-800 bg-sky-50/50">Win #1 Pts</th>
                    <th className="py-2 px-2 text-center text-gray-500 bg-sky-50/50">Win #2 Time</th>
                    <th className="py-2 px-2 text-center text-sky-800 bg-sky-50/50 border-r border-gray-300">Win #2 Pts</th>
                  </>
                )}
                
                {/* EU */}
                <th className="py-2 px-2 border-l border-gray-300/50 text-center text-purple-800 bg-purple-50">Reg W</th>
                <th className="py-2 px-2 text-center text-purple-800 bg-purple-50">NoHT W</th>
                <th className="py-2 px-2 text-center text-red-600 bg-purple-50">Losses</th>
                <th className="py-2 px-2 text-center text-gray-500 bg-purple-50 border-r border-purple-200">Trades</th>
                {showTop2 && (
                  <>
                    <th className="py-2 px-2 text-center text-gray-500 bg-purple-50/50">Win #1 Time</th>
                    <th className="py-2 px-2 text-center text-purple-800 bg-purple-50/50">Win #1 Pts</th>
                    <th className="py-2 px-2 text-center text-gray-500 bg-purple-50/50">Win #2 Time</th>
                    <th className="py-2 px-2 text-center text-purple-800 bg-purple-50/50 border-r border-gray-300">Win #2 Pts</th>
                  </>
                )}
                
                {/* US */}
                <th className="py-2 px-2 border-l border-gray-300/50 text-center text-amber-800 bg-amber-50">Reg W</th>
                <th className="py-2 px-2 text-center text-amber-800 bg-amber-50">NoHT W</th>
                <th className="py-2 px-2 text-center text-red-600 bg-amber-50">Losses</th>
                <th className="py-2 px-2 text-center text-gray-500 bg-amber-50 border-r border-amber-200">Trades</th>
                {showTop2 && (
                  <>
                    <th className="py-2 px-2 text-center text-gray-500 bg-amber-50/50">Win #1 Time</th>
                    <th className="py-2 px-2 text-center text-amber-800 bg-amber-50/50">Win #1 Pts</th>
                    <th className="py-2 px-2 text-center text-gray-500 bg-amber-50/50">Win #2 Time</th>
                    <th className="py-2 px-2 text-center text-amber-800 bg-amber-50/50 border-r border-gray-300">Win #2 Pts</th>
                  </>
                )}
                
                {/* Daily Total */}
                <th className="py-2 px-2 border-l border-gray-300 text-center text-yellow-800 bg-yellow-50/50">Reg W</th>
                <th className="py-2 px-2 text-center text-yellow-800 bg-yellow-50/50">NoHT W</th>
                <th className="py-2 px-2 text-center text-red-600 bg-yellow-50/50">Losses</th>
                <th className="py-2 px-2 text-center text-gray-700 bg-yellow-50/50">Trades</th>
                <th className="py-2 px-2 text-center text-yellow-700 bg-yellow-100/50 font-bold border-r border-gray-300">Win Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-[11px] text-gray-700 font-medium">
              {currentItems.map((row) => {
                const totalWins = row.totalRegWins + row.totalNoHtWins;
                const winRateVal = (totalWins / row.totalTrades * 100);
                
                return (
                  <tr key={row.date} className="hover:bg-gray-50 transition-colors">
                    {/* Date */}
                    <td className="py-2 px-3 sticky left-0 bg-white/95 z-10 border-r border-gray-300 font-semibold text-gray-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.15)]">
                      {row.date}
                    </td>
                    
                    {/* Asian: Sky Blue colored cell row */}
                    <td className="py-2 px-2 border-l border-gray-300/50 text-center text-green-700 bg-sky-50/30">{row.asianRegWins}</td>
                    <td className="py-2 px-2 text-center text-green-700 bg-sky-50/30">{row.asianNoHtWins}</td>
                    <td className="py-2 px-2 text-center text-red-600 bg-sky-50/30">{row.asianLosses}</td>
                    <td className="py-2 px-2 text-center text-gray-600 bg-sky-50/30 border-r border-sky-200 font-bold">{row.asianTotal}</td>
                    {showTop2 && (
                      <>
                        <td className="py-2 px-2 text-center text-gray-500 bg-sky-50/10 truncate" title={row.asianTop1Time}>
                          {formatWinTime(row.asianTop1Time)}
                        </td>
                        <td className="py-2 px-2 text-center text-green-600 bg-sky-50/10 font-bold">
                          {row.asianTop1Amount !== "-" ? `+${row.asianTop1Amount}` : "-"}
                        </td>
                        <td className="py-2 px-2 text-center text-gray-500 bg-sky-50/10 truncate" title={row.asianTop2Time}>
                          {formatWinTime(row.asianTop2Time)}
                        </td>
                        <td className="py-2 px-2 text-center text-green-600 bg-sky-50/10 font-bold border-r border-gray-300">
                          {row.asianTop2Amount !== "-" ? `+${row.asianTop2Amount}` : "-"}
                        </td>
                      </>
                    )}
                    
                    {/* EU: Purple colored cell row */}
                    <td className="py-2 px-2 border-l border-gray-300/50 text-center text-green-700 bg-purple-50/30">{row.euRegWins}</td>
                    <td className="py-2 px-2 text-center text-green-700 bg-purple-50/30">{row.euNoHtWins}</td>
                    <td className="py-2 px-2 text-center text-red-600 bg-purple-50/30">{row.euLosses}</td>
                    <td className="py-2 px-2 text-center text-gray-600 bg-purple-50/30 border-r border-purple-200 font-bold">{row.euTotal}</td>
                    {showTop2 && (
                      <>
                        <td className="py-2 px-2 text-center text-gray-500 bg-purple-50/10 truncate" title={row.euTop1Time}>
                          {formatWinTime(row.euTop1Time)}
                        </td>
                        <td className="py-2 px-2 text-center text-green-600 bg-purple-50/10 font-bold">
                          {row.euTop1Amount !== "-" ? `+${row.euTop1Amount}` : "-"}
                        </td>
                        <td className="py-2 px-2 text-center text-gray-500 bg-purple-50/10 truncate" title={row.euTop2Time}>
                          {formatWinTime(row.euTop2Time)}
                        </td>
                        <td className="py-2 px-2 text-center text-green-600 bg-purple-50/10 font-bold border-r border-gray-300">
                          {row.euTop2Amount !== "-" ? `+${row.euTop2Amount}` : "-"}
                        </td>
                      </>
                    )}
                    
                    {/* US: Orange/Amber colored cell row */}
                    <td className="py-2 px-2 border-l border-gray-300/50 text-center text-green-700 bg-amber-50/30">{row.usRegWins}</td>
                    <td className="py-2 px-2 text-center text-green-700 bg-amber-50/30">{row.usNoHtWins}</td>
                    <td className="py-2 px-2 text-center text-red-600 bg-amber-50/30">{row.usLosses}</td>
                    <td className="py-2 px-2 text-center text-gray-600 bg-amber-50/30 border-r border-amber-200 font-bold">{row.usTotal}</td>
                    {showTop2 && (
                      <>
                        <td className="py-2 px-2 text-center text-gray-500 bg-amber-50/10 truncate" title={row.usTop1Time}>
                          {formatWinTime(row.usTop1Time)}
                        </td>
                        <td className="py-2 px-2 text-center text-green-600 bg-amber-50/10 font-bold">
                          {row.usTop1Amount !== "-" ? `+${row.usTop1Amount}` : "-"}
                        </td>
                        <td className="py-2 px-2 text-center text-gray-500 bg-amber-50/10 truncate" title={row.usTop2Time}>
                          {formatWinTime(row.usTop2Time)}
                        </td>
                        <td className="py-2 px-2 text-center text-green-600 bg-amber-50/10 font-bold border-r border-gray-300">
                          {row.usTop2Amount !== "-" ? `+${row.usTop2Amount}` : "-"}
                        </td>
                      </>
                    )}
                    
                    {/* Daily Total */}
                    <td className="py-2 px-2 border-l border-gray-300 text-center text-green-700 bg-yellow-50/20">{row.totalRegWins}</td>
                    <td className="py-2 px-2 text-center text-green-700 bg-yellow-50/20">{row.totalNoHtWins}</td>
                    <td className="py-2 px-2 text-center text-red-600 bg-yellow-50/20">{row.totalLosses}</td>
                    <td className="py-2 px-2 text-center text-gray-800 bg-yellow-50/20 font-extrabold">{row.totalTrades}</td>
                    <td className={`py-2 px-2 text-center bg-yellow-100/30 font-extrabold border-r border-gray-300 ${
                      winRateVal >= 50 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {getWinRate(totalWins, row.totalTrades)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Grid cards layout */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {currentItems.map((row) => {
            const totalWins = row.totalRegWins + row.totalNoHtWins;
            const winRate = (totalWins / row.totalTrades * 100);
            
            return (
              <div key={row.date} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-md space-y-4">
                <div className="flex justify-between items-center border-b border-gray-150 pb-3">
                  <div className="flex items-center gap-2 font-bold text-gray-800">
                    <Calendar className="h-4 w-4 text-gold-600" />
                    {row.date}
                  </div>
                  <span className={`px-2 py-0.5 text-xs font-bold rounded ${
                    winRate >= 50 ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                  }`}>
                    {getWinRate(totalWins, row.totalTrades)} WR
                  </span>
                </div>
                
                {/* Session Summaries */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-sky-50/60 p-2.5 rounded-xl border border-sky-100">
                    <div className="text-[10px] text-sky-800 font-bold uppercase mb-1">Asian</div>
                    <div className="text-gray-800 font-bold">{row.asianRegWins + row.asianNoHtWins} / {row.asianTotal}</div>
                  </div>
                  <div className="bg-purple-50/60 p-2.5 rounded-xl border border-purple-100">
                    <div className="text-[10px] text-purple-800 font-bold uppercase mb-1">EU</div>
                    <div className="text-gray-800 font-bold">{row.euRegWins + row.euNoHtWins} / {row.euTotal}</div>
                  </div>
                  <div className="bg-amber-50/60 p-2.5 rounded-xl border border-amber-100">
                    <div className="text-[10px] text-amber-800 font-bold uppercase mb-1">US</div>
                    <div className="text-gray-800 font-bold">{row.usRegWins + row.usNoHtWins} / {row.usTotal}</div>
                  </div>
                </div>

                {/* Session top 2 wins details */}
                <div className="space-y-3 pt-2">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                    <Trophy className="h-3 w-3 text-gold-600" />
                    Top Continuation Wins (Session-wise)
                  </div>
                  
                  <div className="space-y-2 text-xs">
                    {/* Asian Top */}
                    <div className="flex justify-between items-center bg-gray-50 p-2 rounded border border-gray-200">
                      <span className="text-sky-700 font-bold">Asian Top</span>
                      <span className="text-gray-700 font-medium">
                        {row.asianTop1Time !== "N/A" ? `${formatWinTime(row.asianTop1Time)} (+${row.asianTop1Amount} pts)` : "No Wins"}
                      </span>
                    </div>
                    {/* EU Top */}
                    <div className="flex justify-between items-center bg-gray-50 p-2 rounded border border-gray-200">
                      <span className="text-purple-700 font-bold">EU Top</span>
                      <span className="text-gray-700 font-medium">
                        {row.euTop1Time !== "N/A" ? `${formatWinTime(row.euTop1Time)} (+${row.euTop1Amount} pts)` : "No Wins"}
                      </span>
                    </div>
                    {/* US Top */}
                    <div className="flex justify-between items-center bg-gray-50 p-2 rounded border border-gray-200">
                      <span className="text-amber-700 font-bold">US Top</span>
                      <span className="text-gray-700 font-medium">
                        {row.usTop1Time !== "N/A" ? `${formatWinTime(row.usTop1Time)} (+${row.usTop1Amount} pts)` : "No Wins"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 text-sm bg-gray-50 border border-gray-300 hover:border-gray-400 text-gray-600 rounded disabled:opacity-50 transition-colors"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500 mx-4">
            Page <span className="text-gray-800 font-semibold">{currentPage}</span> of{" "}
            <span className="text-gray-800 font-semibold">{totalPages}</span>
          </span>
          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 text-sm bg-gray-50 border border-gray-300 hover:border-gray-400 text-gray-600 rounded disabled:opacity-50 transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
