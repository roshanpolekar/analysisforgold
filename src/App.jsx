import React, { useState } from "react";
import * as XLSX from "xlsx";
import { Upload, FileSpreadsheet, Eye, BarChart3, Database, FileUp, TrendingUp, Maximize2, Minimize2, Download } from "lucide-react";
import DailyReferenceTab from "./components/DailyReferenceTab";
import TotalsMatrixTab from "./components/TotalsMatrixTab";
import ChartsTab from "./components/ChartsTab";
import { cleanMasterRows, calculateDailyReference, calculateTotalsMatrix, exportAnalysisToExcel } from "./utils/parser";

export default function App() {
  const [activeTab, setActiveTab] = useState("daily");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fileName, setFileName] = useState("");
  const [trades, setTrades] = useState([]);
  const [dailyData, setDailyData] = useState([]);
  const [totalsData, setTotalsData] = useState([]);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Process data from raw JSON rows
  const processRawData = (rawRows, name) => {
    try {
      const cleaned = cleanMasterRows(rawRows);
      
      if (cleaned.length === 0) {
        throw new Error("No trade logs found. Ensure column headers match 'Entry Date.1' and the sheet contains data.");
      }
      
      const daily = calculateDailyReference(cleaned);
      const totals = calculateTotalsMatrix(cleaned);

      setTrades(cleaned);
      setDailyData(daily);
      setTotalsData(totals);
      setFileName(name);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to process data. Please verify your file format.");
    } finally {
      setLoading(false);
    }
  };

  // Handle uploaded Excel or CSV file
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    const reader = new FileReader();

    if (file.name.endsWith(".csv")) {
      reader.onload = (evt) => {
        try {
          const text = evt.target.result;
          const workbook = XLSX.read(text, { type: "string" });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const json = XLSX.utils.sheet_to_json(worksheet);
          processRawData(json, file.name);
        } catch (err) {
          setError("Failed to parse CSV file. Ensure it is structured correctly.");
          setLoading(false);
        }
      };
      reader.readAsText(file);
    } else {
      reader.onload = (evt) => {
        try {
          const data = new Uint8Array(evt.target.result);
          const workbook = XLSX.read(data, { type: "array" });
          
          const masterSheetName = workbook.SheetNames.find(name => name.trim().toLowerCase() === "master") || workbook.SheetNames[0];
          const worksheet = workbook.Sheets[masterSheetName];
          const json = XLSX.utils.sheet_to_json(worksheet);
          
          processRawData(json, file.name);
        } catch (err) {
          setError("Failed to parse Excel workbook. Verify the sheet contains a 'Master' tab.");
          setLoading(false);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  // Load a demo dataset to preview the dashboard instantly
  const loadDemoData = async () => {
    setLoading(true);
    setError(null);
    try {
      const demoRows = [];
      const dates = ["2026-05-27", "2026-05-26", "2026-05-25", "2026-05-24", "2026-05-22", "2026-05-21"];
      const times = ["02:15:30", "04:47:15", "06:12:00", "07:39:00", "16:20:15", "18:45:30", "22:50:00", "23:42:00"];
      
      dates.forEach(d => {
        const numTrades = Math.floor(Math.random() * 8) + 6;
        for (let i = 0; i < numTrades; i++) {
          const t = times[Math.floor(Math.random() * times.length)];
          const outcomeRand = Math.random();
          let outcome = "Loss Against HT ";
          let maxWin = 0;
          let maxSL = Math.floor(Math.random() * 20) + 15;
          let points = -maxSL;

          if (outcomeRand > 0.6) {
            outcome = "Win";
            maxWin = Math.floor(Math.random() * 80) + 40;
            points = maxWin;
          } else if (outcomeRand > 0.5) {
            outcome = "Win - No HT Cross";
            maxWin = Math.floor(Math.random() * 40) + 30;
            points = maxWin;
          } else if (outcomeRand > 0.3) {
            outcome = "Loss Past Halftrend";
          }

          demoRows.push({
            "Entry Timestamp (PT)": `${d} ${t} PT`,
            "Entry Date.1": d,
            "Entry Time": t,
            "Entry Price": 4500 + Math.random() * 100,
            "SL Price": 4480 + Math.random() * 100,
            "Max PB": 4490,
            "Max TP\nYellow = 2:1\nPink = 3:1": 4550,
            "Max Win": maxWin,
            "Max SL": maxSL,
            "Pullback": Math.floor(Math.random() * 10),
            "Outcome": outcome,
            "Direction": Math.random() > 0.1 ? "Continuation" : "",
            "ATR Range": Math.random() > 0.5 ? "4-10" : "10+",
            "Stop Loss Dynamics": maxSL > 30 ? "31+ Point SL needed" : "Less than 30 pts high/low",
            "Pullback Metric": "< 4 points PB",
            "5-Min HalfTrend Status": "Past HT Line",
            "Max Profit Potential": maxWin > 60 ? "60-100" : "<40 (2:1 Ratio)",
            "Move SL to BE after (3:1 or 100 pts)": Math.random() > 0.5 ? "Yes" : "No",
            "Went To 40+ Then BE": "FALSE"
          });
        }
      });
      
      processRawData(demoRows, "Sample_Audited_Gold_Trades.xlsx (Demo)");
    } catch (err) {
      setError("Failed to load demo dataset.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800 flex flex-col">
      {/* Header Banner */}
      <header className="border-b border-gray-200 bg-white/95 backdrop-blur-md sticky top-0 z-50 py-4 px-6 shadow-sm">
        <div className={`${isFullScreen ? 'max-w-none w-full' : 'max-w-7xl'} mx-auto flex flex-col sm:flex-row justify-between items-center gap-4`}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-gold-600 to-yellow-500 rounded-lg text-white font-bold flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-slate-900" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
                Gold Trade Auditor
                <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">V4 System</span>
              </h1>
              <p className="text-xs text-gray-500 font-medium">Interactive Performance Reference & Totals Analyzer</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadDemoData}
              className="text-xs text-gray-500 hover:text-gold-600 font-bold transition-colors mr-2"
            >
              Load Demo Data
            </button>
            
            {/* Full Screen Toggle Button */}
            <button
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 hover:border-gray-400 bg-white text-gray-600 rounded-lg text-xs font-semibold shadow-sm transition-all"
              title={isFullScreen ? "Exit Full Screen" : "Fit to Screen Width"}
            >
              {isFullScreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Standard Width
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Fit to Screen
                </>
              )}
            </button>

            {trades.length > 0 && (
              <button
                onClick={() => exportAnalysisToExcel(dailyData, totalsData, fileName)}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all shadow-md shadow-emerald-600/10"
              >
                <Download className="h-4 w-4" />
                Export Analysis
              </button>
            )}

            <label className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-gold-600 to-yellow-600 hover:from-gold-700 hover:to-yellow-700 text-white text-xs font-bold rounded-lg cursor-pointer transition-all shadow-md shadow-gold-600/10">
              <FileUp className="h-4 w-4" />
              Upload Master Sheet
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
          </div>
        </div>
      </header>

      {/* Main Body content */}
      <main className={`flex-1 ${isFullScreen ? 'max-w-none w-full px-4' : 'max-w-7xl mx-auto w-full'} py-6 flex flex-col gap-6`}>
        
        {/* Upload State / Landing Section */}
        {trades.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-16">
            <div className="max-w-md w-full text-center space-y-6 bg-white p-8 rounded-2xl border border-gray-200 shadow-md">
              <div className="mx-auto w-20 h-20 bg-gray-50 rounded-2xl flex items-center justify-center border border-gray-200 pulse-glow">
                <Upload className="h-10 w-10 text-gold-600" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-gray-900">Upload Your Backtest Master Sheet</h2>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Select your <code className="text-gold-700 font-semibold bg-gray-50 px-1 py-0.5 rounded">Automated Master Spreadsheet.xlsx</code> or master CSV file. 
                  The parser will automatically reconstruct the daily metrics and totals matrix.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                <label className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-gray-300 hover:border-gray-400 hover:text-gray-900 rounded-xl cursor-pointer text-sm font-semibold transition-all shadow-sm">
                  <FileSpreadsheet className="h-4 w-4 text-green-600" />
                  Select Excel File
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
                <button
                  onClick={loadDemoData}
                  className="px-6 py-3 bg-gold-500/10 border border-gold-500/20 text-gold-700 hover:bg-gold-500/20 rounded-xl text-sm font-semibold transition-all"
                >
                  Explore with Demo Data
                </button>
              </div>

              {loading && (
                <div className="text-sm text-gray-500 flex items-center justify-center gap-2 pt-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-gold-600 border-t-transparent"></div>
                  Parsing sheets, calculations active...
                </div>
              )}

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg">
                  {error}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Active Log Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm gap-2">
              <div>
                <span className="text-[10px] font-bold text-gray-400 block uppercase tracking-wider">Active Analysis Target</span>
                <span className="text-sm font-semibold text-gray-800 flex items-center gap-2 mt-0.5">
                  <Database className="h-4 w-4 text-gold-600" />
                  {fileName}
                </span>
              </div>
              <div className="flex gap-2">
                <span className="text-xs bg-gold-50 text-gold-700 px-3 py-1 rounded border border-gold-200 font-bold">
                  {trades.length} Trades Loaded
                </span>
                <span className="text-xs bg-gray-200 text-gray-700 px-3 py-1 rounded border border-gray-300 font-bold">
                  {dailyData.length} Trading Days
                </span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-gray-200 gap-4">
              <button
                onClick={() => setActiveTab("daily")}
                className={`py-3 px-1 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
                  activeTab === "daily" 
                    ? "border-gold-600 text-gold-700" 
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                <Eye className="h-4 w-4" />
                Daily Reference Sheet
              </button>
              <button
                onClick={() => setActiveTab("totals")}
                className={`py-3 px-1 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
                  activeTab === "totals" 
                    ? "border-gold-600 text-gold-700" 
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                <Database className="h-4 w-4" />
                Totals Aggregation
              </button>
              <button
                onClick={() => setActiveTab("charts")}
                className={`py-3 px-1 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
                  activeTab === "charts" 
                    ? "border-gold-600 text-gold-700" 
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                <BarChart3 className="h-4 w-4" />
                Visual Analytics
              </button>
            </div>

            {/* Tab Rendering */}
            <div className="min-h-[400px]">
              {loading ? (
                <div className="h-64 flex items-center justify-center text-sm text-gray-500 gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-gold-600 border-t-transparent"></div>
                  Recalculating statistics...
                </div>
              ) : activeTab === "daily" ? (
                <DailyReferenceTab dailyData={dailyData} />
              ) : activeTab === "totals" ? (
                <TotalsMatrixTab totalsData={totalsData} />
              ) : (
                <ChartsTab cleanedTrades={trades} totalsData={totalsData} />
              )}
            </div>

          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-6 px-6 bg-white text-center text-xs text-gray-500 shadow-inner mt-8">
        <div className={`${isFullScreen ? 'max-w-none w-full' : 'max-w-7xl'} mx-auto flex flex-col sm:flex-row justify-between items-center gap-4`}>
          <div>Gold Trade Auditor Dashboard — Premium Analytics Engine</div>
          <div>Client-Side Excel Processing Engine engaged.</div>
        </div>
      </footer>
    </div>
  );
}
