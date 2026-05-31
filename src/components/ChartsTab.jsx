import React, { useMemo } from "react";
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  BarChart, 
  Bar, 
  Legend, 
  Cell 
} from "recharts";

export default function ChartsTab({ cleanedTrades, totalsData }) {
  
  // 1. Calculate cumulative equity curve
  const equityCurveData = useMemo(() => {
    if (!cleanedTrades || cleanedTrades.length === 0) return [];
    
    // Sort trades chronologically
    const sortedTrades = [...cleanedTrades].sort((a, b) => new Date(a.date + " " + a.time) - new Date(b.date + " " + b.time));
    
    let cumulative = 0;
    return sortedTrades.map((t, idx) => {
      cumulative += t.points;
      return {
        tradeIndex: idx + 1,
        date: t.date,
        points: t.points,
        equity: parseFloat(cumulative.toFixed(1))
      };
    });
  }, [cleanedTrades]);

  // 2. Format session performance data for bar chart
  const sessionChartData = useMemo(() => {
    const sessionSummary = {
      Asian: { wins: 0, losses: 0 },
      EU: { wins: 0, losses: 0 },
      US: { wins: 0, losses: 0 }
    };

    cleanedTrades.forEach(t => {
      const s = t.session;
      if (s === "N/A" || !sessionSummary[s]) return;

      const isWin = t.outcome.toLowerCase().includes("win");
      const isLoss = t.outcome.toLowerCase().includes("loss");

      if (isWin) sessionSummary[s].wins += 1;
      else if (isLoss) sessionSummary[s].losses += 1;
    });

    return Object.keys(sessionSummary).map(s => ({
      session: s,
      Wins: sessionSummary[s].wins,
      Losses: sessionSummary[s].losses
    }));
  }, [cleanedTrades]);

  // 3. Format ATR metrics data
  const atrExpectancyData = useMemo(() => {
    const atrSummary = {
      "10+": { points: 0, trades: 0 },
      "4-10": { points: 0, trades: 0 },
      "<4": { points: 0, trades: 0 }
    };

    cleanedTrades.forEach(t => {
      let a = t.atrRange;
      if (a.includes("10")) a = "10+";
      else if (a.includes("<4") || a.includes("less")) a = "<4";
      else a = "4-10";

      if (!atrSummary[a]) return;

      atrSummary[a].points += t.points;
      atrSummary[a].trades += 1;
    });

    return Object.keys(atrSummary).map(a => ({
      atr: a,
      "Net Points": parseFloat(atrSummary[a].points.toFixed(1)),
      "Average Points": atrSummary[a].trades > 0 
        ? parseFloat((atrSummary[a].points / atrSummary[a].trades).toFixed(2)) 
        : 0
    }));
  }, [cleanedTrades]);

  // Custom tooltip styles for light theme
  const tooltipStyle = {
    contentStyle: { backgroundColor: "#ffffff", borderColor: "#e5e7eb", borderRadius: "8px" },
    itemStyle: { color: "#b45309" },
    labelStyle: { color: "#374151" }
  };

  return (
    <div className="space-y-8">
      {/* Equity Curve Chart */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <h3 className="text-base font-bold text-gray-800 mb-4">Cumulative Points Growth (Chronological Equity Curve)</h3>
        <div className="h-80 w-full font-medium">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={equityCurveData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="tradeIndex" stroke="#4b5563" tick={{ fontSize: 10 }} label={{ value: "Trade Count", position: "insideBottom", offset: -5, fill: "#4b5563" }} />
              <YAxis stroke="#4b5563" tick={{ fontSize: 10 }} label={{ value: "Net Points", angle: -90, position: "insideLeft", fill: "#4b5563" }} />
              <Tooltip {...tooltipStyle} />
              <Line 
                type="monotone" 
                dataKey="equity" 
                stroke="#d97706" 
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Session Wins vs Losses */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-base font-bold text-gray-800 mb-4">Trade Outcomes by Session</h3>
          <div className="h-80 w-full font-medium">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="session" stroke="#4b5563" />
                <YAxis stroke="#4b5563" />
                <Tooltip {...tooltipStyle} />
                <Legend />
                <Bar dataKey="Wins" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Losses" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ATR Average Expectancy */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-base font-bold text-gray-800 mb-4">Average Points Per Trade by Volatility (ATR)</h3>
          <div className="h-80 w-full font-medium">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={atrExpectancyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="atr" stroke="#4b5563" />
                <YAxis stroke="#4b5563" />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="Average Points" radius={[4, 4, 0, 0]}>
                  {atrExpectancyData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry["Average Points"] >= 0 ? "#10b981" : "#ef4444"} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
