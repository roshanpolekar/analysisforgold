import * as XLSX from "xlsx";

/**
 * Core utility functions for parsing trade log data and computing aggregations
 * for the Daily Reference and Totals sheets.
 */

// Helper to check if a string contains another, case-insensitive
const contains = (str, search) => {
  if (!str) return false;
  return str.toString().toLowerCase().includes(search.toLowerCase());
};

// Utility to parse Excel serial date floats or standard date strings
export const parseExcelDate = (val) => {
  if (val === undefined || val === null || val === "") {
    return { date: "", time: "", timestamp: "" };
  }
  
  const num = parseFloat(val);
  
  // Case A: Full Excel serial date (e.g. 46153.22928240741)
  if (!isNaN(num) && num > 40000 && num < 60000) {
    const utc_days = Math.floor(num - 25569);
    const date_info = new Date(utc_days * 86400 * 1000);
    
    const fractional_day = num - Math.floor(num) + 0.0000001; // epsilon
    let total_seconds = Math.floor(86400 * fractional_day);
    if (total_seconds >= 86400) total_seconds = 86400 - 1;
    
    const seconds = total_seconds % 60;
    const minutes = Math.floor(total_seconds / 60) % 60;
    const hours = Math.floor(total_seconds / 3600);
    
    const yyyy = date_info.getUTCFullYear();
    const mm = String(date_info.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(date_info.getUTCDate()).padStart(2, '0');
    
    const dateStr = `${yyyy}-${mm}-${dd}`;
    const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    return {
      date: dateStr,
      time: timeStr,
      timestamp: `${dateStr} ${timeStr} PT`
    };
  }
  
  // Case B: Time-only decimal fraction (e.g. 0.22928240741)
  if (!isNaN(num) && num >= 0 && num < 1) {
    const fractional_day = num + 0.0000001;
    let total_seconds = Math.floor(86400 * fractional_day);
    if (total_seconds >= 86400) total_seconds = 86400 - 1;
    
    const seconds = total_seconds % 60;
    const minutes = Math.floor(total_seconds / 60) % 60;
    const hours = Math.floor(total_seconds / 3600);
    
    const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    return {
      date: "",
      time: timeStr,
      timestamp: timeStr
    };
  }

  // Case C: Date-only integer serial number (e.g. 46153)
  if (!isNaN(num) && Number.isInteger(num) && num > 40000 && num < 60000) {
    const utc_days = Math.floor(num - 25569);
    const date_info = new Date(utc_days * 86400 * 1000);
    const yyyy = date_info.getUTCFullYear();
    const mm = String(date_info.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(date_info.getUTCDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;
    return {
      date: dateStr,
      time: "",
      timestamp: dateStr
    };
  }
  
  // Case D: Regular string representation
  const str = val.toString().trim();
  let date = "";
  let time = "";
  
  // Clean "PT" at the end if present
  const cleanStr = str.replace(" PT", "").trim();
  const parts = cleanStr.split(" ");
  
  if (parts.length >= 2) {
    date = parts[0];
    time = parts[1];
  } else {
    if (cleanStr.includes("-") || cleanStr.includes("/")) {
      date = cleanStr;
    } else if (cleanStr.includes(":")) {
      time = cleanStr;
    }
  }
  
  // Normalize date format from M/D/YYYY to YYYY-MM-DD
  if (date.includes("/")) {
    const dParts = date.split("/");
    if (dParts.length === 3) {
      const month = dParts[0].padStart(2, '0');
      const day = dParts[1].padStart(2, '0');
      const year = dParts[2].length === 2 ? `20${dParts[2]}` : dParts[2];
      date = `${year}-${month}-${day}`;
    }
  }
  
  return {
    date,
    time,
    timestamp: str
  };
};

// Parse time string (HH:MM:SS) and classify session
// Asian Session: 15:00:00 to 21:59:59 PT
// EU Session: 22:00:00 to 04:59:59 PT
// US Session: 05:00:00 to 09:00:00 PT
export const getSessionFromTime = (timeStr) => {
  if (!timeStr) return "N/A";
  
  // Format might be "HH:MM:SS" or "H:MM:SS"
  const parts = timeStr.toString().split(":");
  if (parts.length < 2) return "N/A";
  
  const hour = parseInt(parts[0], 10);
  
  if (hour >= 15 && hour < 22) {
    return "Asian";
  } else if (hour >= 22 || hour < 5) {
    return "EU";
  } else if (hour >= 5 && hour <= 9) { // matching spreadsheet: >= 5:00:00 and <= 9:00:00
    return "US";
  }
  return "N/A";
};

// Clean and normalize the raw JSON rows parsed from the Master sheet
export const cleanMasterRows = (rawRows) => {
  if (!rawRows || rawRows.length === 0) return [];
  
  return rawRows
    .filter(row => {
      const timestamp = row["Entry Timestamp (PT)"] || row["Entry Timestamp"] || Object.values(row)[0];
      return timestamp !== undefined && timestamp !== null && timestamp.toString().trim() !== "" && !contains(timestamp, "Timestamp");
    })
    .map(row => {
      // Parse dates and times dynamically handling Excel serial numbers
      // Exclusively use Entry Timestamp (PT) as requested by user
      const rawTimestamp = row["Entry Timestamp (PT)"] || row["Entry Timestamp"] || "";
      const parsedTS = parseExcelDate(rawTimestamp);
      
      const parsedDate = parsedTS.date;
      const parsedTime = parsedTS.time;
      
      const timestamp = parsedTS.timestamp || `${parsedDate} ${parsedTime} PT`;
      
      const entryPrice = parseFloat(row["Entry Price"]) || 0;
      const slPrice = parseFloat(row["SL Price"]) || 0;
      
      const maxPB = parseFloat(row["Max PB"]) || 0;
      const maxTP = parseFloat(row["Max TP\nYellow = 2:1\nPink = 3:1"]) || parseFloat(row["Max TP"]) || 0;
      
      const maxWin = parseFloat(row["Max Win"]) || 0;
      const maxSL = parseFloat(row["Max SL"]) || 0;
      const pullback = parseFloat(row["Pullback"]) || 0;
      
      const outcome = row["Outcome"] || "";
      const direction = row["Direction"] || "";
      
      const session = getSessionFromTime(parsedTime);
      const atrRange = row["ATR Range"] || "";
      const slDynamics = row["Stop Loss Dynamics"] || "";
      const pullbackMetric = row["Pullback Metric"] || "";
      const htStatus = row["5-Min HalfTrend Status"] || row["5-Min HT Status"] || "";
      const profitBucket = row["Max Profit Potential (If Win)"] || row["Max Profit Potential"] || "";
      const moveSLToBE = row["Move SL to BE after (3:1 or 100 pts)"] || row["Move SL to BE"] || "";
      const went40ptsPB = row["Went To 40+ Then BE"] || row["Went 40+ pts PB"] || "";
      const went10ptsPB = row["Went To 10+ Then BE"] || row["Went 10+ pts BE"] || "";
      const smallMoves = row["Tracking Small Moves"] || "";
      
      const calculatedPoints = outcome.toLowerCase().includes("win") ? maxWin : -maxSL;
      
      return {
        timestamp,
        date: parsedDate,
        time: parsedTime,
        entryPrice,
        slPrice,
        maxPB,
        maxTP,
        maxWin,
        maxSL,
        pullback,
        outcome: outcome.toString().trim(),
        direction: direction.toString().trim(),
        session,
        atrRange: atrRange.toString().trim(),
        slDynamics: slDynamics.toString().trim(),
        pullbackMetric: pullbackMetric.toString().trim(),
        htStatus: htStatus.toString().trim(),
        profitBucket: profitBucket.toString().trim(),
        moveSLToBE: moveSLToBE.toString().trim(),
        went40ptsPB: went40ptsPB.toString().trim(),
        went10ptsPB: went10ptsPB.toString().trim(),
        smallMoves: smallMoves.toString().trim(),
        points: calculatedPoints
      };
    });
};

// Calculate Daily Reference statistics
// Groups trades by Date, then by Session, counting Wins & Losses
// Identifies Top 2 Continuation Wins for EACH session per Date
export const calculateDailyReference = (cleanedTrades) => {
  if (!cleanedTrades || cleanedTrades.length === 0) return [];
  
  // Group trades by date
  const dateGroups = {};
  cleanedTrades.forEach(trade => {
    const d = trade.date;
    if (!d) return;
    if (!dateGroups[d]) {
      dateGroups[d] = [];
    }
    dateGroups[d].push(trade);
  });
  
  // Map groups to array and calculate statistics
  const dailyRef = Object.keys(dateGroups).map(date => {
    const trades = dateGroups[date];
    
    // Sessions breakdown
    const sessions = {
      Asian: { regWins: 0, noHtWins: 0, losses: 0, total: 0, continuationWins: [] },
      EU: { regWins: 0, noHtWins: 0, losses: 0, total: 0, continuationWins: [] },
      US: { regWins: 0, noHtWins: 0, losses: 0, total: 0, continuationWins: [] }
    };
    
    trades.forEach(t => {
      const sess = t.session;
      if (sess === "N/A" || !sessions[sess]) return;
      
      sessions[sess].total += 1;
      
      const outcome = t.outcome.toLowerCase();
      const isWin = outcome.includes("win");
      const isLoss = outcome.includes("loss");
      
      if (isWin) {
        if (outcome.includes("no ht cross")) {
          sessions[sess].noHtWins += 1;
        } else {
          sessions[sess].regWins += 1;
        }
        
        // Track for Continuation top wins (excluding No HT Cross entries)
        if (t.direction.toLowerCase() === "continuation" && !outcome.includes("no ht cross")) {
          sessions[sess].continuationWins.push({
            time: t.time,
            timestamp: t.timestamp,
            amount: t.maxWin
          });
        }
      } else if (isLoss) {
        sessions[sess].losses += 1;
      }
    });
    
    // Sort and get Top 2 Continuation Wins for each session
    const getTop2 = (wins) => {
      const sorted = [...wins].sort((a, b) => b.amount - a.amount);
      return [
        sorted[0] || { time: "N/A", amount: "-" },
        sorted[1] || { time: "N/A", amount: "-" }
      ];
    };
    
    const asianTop = getTop2(sessions.Asian.continuationWins);
    const euTop = getTop2(sessions.EU.continuationWins);
    const usTop = getTop2(sessions.US.continuationWins);
    
    // Daily totals
    const dailyRegWins = sessions.Asian.regWins + sessions.EU.regWins + sessions.US.regWins;
    const dailyNoHtWins = sessions.Asian.noHtWins + sessions.EU.noHtWins + sessions.US.noHtWins;
    const dailyLosses = sessions.Asian.losses + sessions.EU.losses + sessions.US.losses;
    const dailyTotalTrades = sessions.Asian.total + sessions.EU.total + sessions.US.total;
    
    return {
      date,
      // Asian
      asianRegWins: sessions.Asian.regWins,
      asianNoHtWins: sessions.Asian.noHtWins,
      asianLosses: sessions.Asian.losses,
      asianTotal: sessions.Asian.total,
      asianTop1Time: asianTop[0].timestamp || asianTop[0].time,
      asianTop1Amount: asianTop[0].amount,
      asianTop2Time: asianTop[1].timestamp || asianTop[1].time,
      asianTop2Amount: asianTop[1].amount,
      
      // EU
      euRegWins: sessions.EU.regWins,
      euNoHtWins: sessions.EU.noHtWins,
      euLosses: sessions.EU.losses,
      euTotal: sessions.EU.total,
      euTop1Time: euTop[0].timestamp || euTop[0].time,
      euTop1Amount: euTop[0].amount,
      euTop2Time: euTop[1].timestamp || euTop[1].time,
      euTop2Amount: euTop[1].amount,
      
      // US
      usRegWins: sessions.US.regWins,
      usNoHtWins: sessions.US.noHtWins,
      usLosses: sessions.US.losses,
      usTotal: sessions.US.total,
      usTop1Time: usTop[0].timestamp || usTop[0].time,
      usTop1Amount: usTop[0].amount,
      usTop2Time: usTop[1].timestamp || usTop[1].time,
      usTop2Amount: usTop[1].amount,
      
      // Daily Total
      totalRegWins: dailyRegWins,
      totalNoHtWins: dailyNoHtWins,
      totalLosses: dailyLosses,
      totalTrades: dailyTotalTrades
    };
  });
  
  // Sort by date descending
  return dailyRef.sort((a, b) => new Date(b.date) - new Date(a.date));
};

// Calculate Totals matrix grouped by Session and ATR Range
export const calculateTotalsMatrix = (cleanedTrades) => {
  if (!cleanedTrades || cleanedTrades.length === 0) return [];
  
  // Grid combinations
  const sessions = ["Asian Session", "EU / London Session", "US Main Session"];
  const atrRanges = ["10+", "4-10", "<4"];
  
  const matrix = [];
  
  // Reusable accumulator function
  const createEmptyAccumulator = (session, atr) => ({
    session,
    atr,
    totalTrades: 0,
    netPoints: 0,
    // Outcomes
    win: 0,
    winNoHt: 0,
    lossPastHt: 0,
    lossAgainstHt: 0,
    naOutcome: 0,
    // Direction
    continuation: 0,
    reversal: 0,
    // SL Dynamics
    slLess30: 0,
    slReg30: 0,
    slNeed31: 0,
    slNeed50: 0,
    // Pullback Metric
    pbWithin10: 0,
    pbMore50: 0,
    pbLess50: 0,
    pbLess4: 0,
    // HT Status
    htPast: 0,
    htAgainst: 0,
    htNa: 0,
    // Move SL to BE after
    beYes: 0,
    beNo: 0,
    beLess100: 0,
    beNa: 0,
    // Went To 40+ Then BE
    went40True: 0,
    went40False: 0,
    // Went To 10+ Then BE
    went10True: 0,
    went10False: 0,
    // Tracking Small Moves
    small200pts: 0,
    smallNa: 0,
    // Profit potential
    ppLoss: 0,
    ppLess40: 0,
    pp40_60_not21: 0,
    pp60_79_not21: 0,
    pp40_60: 0,
    pp60_100: 0,
    pp100_200: 0,
    pp200_300: 0,
    pp300_500: 0,
    pp500_900: 0,
    pp900plus: 0
  });
  
  // Accumulate counts
  const grid = {};
  sessions.forEach(s => {
    grid[s] = {};
    atrRanges.forEach(a => {
      grid[s][a] = createEmptyAccumulator(s, a);
    });
  });
  
  // Grand Total accumulator
  const grandTotal = createEmptyAccumulator("Grand Total", "-");
  
  cleanedTrades.forEach(t => {
    let s = t.session;
    if (s === "Asian") s = "Asian Session";
    else if (s === "EU") s = "EU / London Session";
    else if (s === "US") s = "US Main Session";
    
    let a = t.atrRange;
    
    if (s === "N/A" || !grid[s]) return;
    
    // Normalize ATR ranges to match totals template
    if (a !== "10+" && a !== "4-10" && a !== "<4") {
      if (a.includes("10")) a = "10+";
      else if (a.includes("<") || a.includes("less")) a = "<4";
      else a = "4-10";
    }
    
    const acc = grid[s][a];
    
    // Helper to increment both local group and grand total
    const increment = (key) => {
      acc[key] += 1;
      grandTotal[key] += 1;
    };
    
    acc.totalTrades += 1;
    grandTotal.totalTrades += 1;
    
    acc.netPoints += t.points;
    grandTotal.netPoints += t.points;
    
    // 1. Outcome mapping
    const outcome = t.outcome.toLowerCase();
    if (outcome === "win") {
      increment("win");
    } else if (outcome.includes("no ht cross") || outcome.includes("win - no ht cross")) {
      increment("winNoHt");
    } else if (outcome.includes("past")) {
      increment("lossPastHt");
    } else if (outcome.includes("against")) {
      increment("lossAgainstHt");
    } else {
      increment("naOutcome");
    }
    
    // 2. Direction mapping
    const dir = t.direction.toLowerCase();
    if (dir.includes("continuation")) {
      increment("continuation");
    } else if (dir.includes("reversal")) {
      increment("reversal");
    }
    
    // 3. Stop Loss Dynamics
    const sld = t.slDynamics.toLowerCase();
    if (sld.includes("less than 30") || sld.includes("< 30") || sld.includes("<30")) {
      increment("slLess30");
    } else if (sld.includes("high/low > 30") || sld.includes("reg sl")) {
      increment("slReg30");
    } else if (sld.includes("31+")) {
      increment("slNeed31");
    } else if (sld.includes("50+")) {
      increment("slNeed50");
    }
    
    // 4. Pullback Metric
    const pbm = t.pullbackMetric.toLowerCase();
    if (pbm.includes("within 10")) {
      increment("pbWithin10");
    } else if (pbm.includes("more than 50%") || pbm.includes("> 50%")) {
      increment("pbMore50");
    } else if (pbm.includes("less than 50%") || pbm.includes("< 50%")) {
      increment("pbLess50");
    } else if (pbm.includes("< 4 points") || pbm.includes("<4 points") || pbm.includes("< 4")) {
      increment("pbLess4");
    }
    
    // 5. HT Status
    const hts = t.htStatus.toLowerCase();
    if (hts.includes("past") || hts.includes("past ht")) {
      increment("htPast");
    } else if (hts.includes("against") || hts.includes("against ht")) {
      increment("htAgainst");
    } else {
      increment("htNa");
    }
    
    // 6. Move SL to BE after
    const be = t.moveSLToBE.toLowerCase();
    if (be === "yes" || be.includes("yes")) {
      increment("beYes");
    } else if (be === "no" || be.includes("no")) {
      increment("beNo");
    } else if (be.includes("be < 100") || be.includes("less than 100")) {
      increment("beLess100");
    } else {
      increment("beNa");
    }
    
    // 7. Went To 40+ Then BE
    const w40 = t.went40ptsPB.toLowerCase();
    if (w40 === "true" || w40 === "yes" || w40 === "1") {
      increment("went40True");
    } else {
      increment("went40False");
    }
    
    // 8. Went To 10+ Then BE
    const w10 = t.went10ptsPB.toLowerCase();
    if (w10 === "true" || w10 === "yes" || w10 === "1") {
      increment("went10True");
    } else {
      increment("went10False");
    }
    
    // 9. Tracking Small Moves
    const sm = t.smallMoves.toLowerCase();
    if (sm.includes("200")) {
      increment("small200pts");
    } else {
      increment("smallNa");
    }
    
    // 10. Max Profit Potential
    const pb = t.profitBucket.toLowerCase();
    if (pb.includes("loss")) {
      increment("ppLoss");
    } else if (pb.includes("<40") || pb.includes("less than 40")) {
      increment("ppLess40");
    } else if (pb.includes("not 2:1") && (pb.includes("40-60") || pb.includes("40 - 60"))) {
      increment("pp40_60_not21");
    } else if (pb.includes("not 2:1") && (pb.includes("60-79") || pb.includes("60 - 79"))) {
      increment("pp60_79_not21");
    } else if (pb.includes("40-60") || pb.includes("40 - 60")) {
      increment("pp40_60");
    } else if (pb.includes("60-100") || pb.includes("60 - 100")) {
      increment("pp60_100");
    } else if (pb.includes("100-200") || pb.includes("100 - 200")) {
      increment("pp100_200");
    } else if (pb.includes("200-300") || pb.includes("200 - 300")) {
      increment("pp200_300");
    } else if (pb.includes("300-500") || pb.includes("300 - 500")) {
      increment("pp300_500");
    } else if (pb.includes("500-900") || pb.includes("500 - 900")) {
      increment("pp500_900");
    } else if (pb.includes("900+")) {
      increment("pp900plus");
    }
  });
  
  // Format matrix into flat array for table
  sessions.forEach(s => {
    atrRanges.forEach(a => {
      matrix.push(grid[s][a]);
    });
  });
  
  // Add Grand Total
  matrix.push(grandTotal);
  
  return matrix;
};

// Export the calculated Daily Reference and Totals Matrix back to an Excel Workbook (.xlsx)
export const exportAnalysisToExcel = (dailyData, totalsData, originalFileName) => {
  if (!dailyData || dailyData.length === 0 || !totalsData || totalsData.length === 0) {
    alert("No data available to export.");
    return;
  }

  const wb = XLSX.utils.book_new();

  // --- 1. DAILY REFERENCE SHEET ---
  const dailyRows = [];
  
  // Row 0: Category headers
  dailyRows.push([
    "Date",
    "Asian Session (15:00 - 22:00 PT)", "", "", "", "", "", "", "",
    "EU Session (22:00 - 05:00 PT)", "", "", "", "", "", "", "",
    "US Session (05:00 - 09:00 PT)", "", "", "", "", "", "", "",
    "Daily Total Summary", "", "", "", ""
  ]);
  
  // Row 1: Detail headers
  dailyRows.push([
    "",
    "Reg W", "NoHT W", "Losses", "Trades", "Win #1 Time", "Win #1 Pts", "Win #2 Time", "Win #2 Pts",
    "Reg W", "NoHT W", "Losses", "Trades", "Win #1 Time", "Win #1 Pts", "Win #2 Time", "Win #2 Pts",
    "Reg W", "NoHT W", "Losses", "Trades", "Win #1 Time", "Win #1 Pts", "Win #2 Time", "Win #2 Pts",
    "Reg W", "NoHT W", "Losses", "Trades", "Win Rate"
  ]);

  const formatWinTime = (timeStr) => {
    if (!timeStr || timeStr === "N/A") return "-";
    const parts = timeStr.split(" ");
    if (parts.length >= 2) return parts[1];
    return timeStr;
  };

  dailyData.forEach(row => {
    const totalWins = row.totalRegWins + row.totalNoHtWins;
    const winRate = row.totalTrades ? ((totalWins / row.totalTrades) * 100).toFixed(1) + "%" : "0.0%";
    
    dailyRows.push([
      row.date,
      // Asian
      row.asianRegWins,
      row.asianNoHtWins,
      row.asianLosses,
      row.asianTotal,
      row.asianTop1Time === "N/A" ? "-" : formatWinTime(row.asianTop1Time),
      row.asianTop1Amount === "-" ? "-" : row.asianTop1Amount,
      row.asianTop2Time === "N/A" ? "-" : formatWinTime(row.asianTop2Time),
      row.asianTop2Amount === "-" ? "-" : row.asianTop2Amount,
      // EU
      row.euRegWins,
      row.euNoHtWins,
      row.euLosses,
      row.euTotal,
      row.euTop1Time === "N/A" ? "-" : formatWinTime(row.euTop1Time),
      row.euTop1Amount === "-" ? "-" : row.euTop1Amount,
      row.euTop2Time === "N/A" ? "-" : formatWinTime(row.euTop2Time),
      row.euTop2Amount === "-" ? "-" : row.euTop2Amount,
      // US
      row.usRegWins,
      row.usNoHtWins,
      row.usLosses,
      row.usTotal,
      row.usTop1Time === "N/A" ? "-" : formatWinTime(row.usTop1Time),
      row.usTop1Amount === "-" ? "-" : row.usTop1Amount,
      row.usTop2Time === "N/A" ? "-" : formatWinTime(row.usTop2Time),
      row.usTop2Amount === "-" ? "-" : row.usTop2Amount,
      // Daily Totals
      row.totalRegWins,
      row.totalNoHtWins,
      row.totalLosses,
      row.totalTrades,
      winRate
    ]);
  });

  const wsDaily = XLSX.utils.aoa_to_sheet(dailyRows);
  
  // Set merges for Daily Reference
  wsDaily["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } }, // Date
    { s: { r: 0, c: 1 }, e: { r: 0, c: 8 } }, // Asian Session
    { s: { r: 0, c: 9 }, e: { r: 0, c: 16 } }, // EU Session
    { s: { r: 0, c: 17 }, e: { r: 0, c: 24 } }, // US Session
    { s: { r: 0, c: 25 }, e: { r: 0, c: 29 } } // Daily Totals
  ];

  // Set column widths for Daily Reference
  const dailyColsWidth = Array(dailyRows[0].length).fill(0).map((_, colIdx) => {
    let max = 8;
    dailyRows.forEach((row, rowIdx) => {
      // Don't count the spanned headers for column widths as it stretches them too much
      if (rowIdx < 2 && colIdx > 0) return;
      const val = row[colIdx];
      if (val !== undefined && val !== null) {
        max = Math.max(max, String(val).length);
      }
    });
    return { wch: max + 2 };
  });
  wsDaily["!cols"] = dailyColsWidth;

  XLSX.utils.book_append_sheet(wb, wsDaily, "Daily Reference");

  // --- 2. TOTALS MATRIX SHEET ---
  const totalsRows = [];
  
  // Row 0: Category headers
  totalsRows.push([
    "Grouping", "Trades (WR)", 
    "Outcomes", "", "", "", "", 
    "Direction", "",
    "Stop Loss Dynamics", "", "", "", 
    "Pullback Metric", "", "", "", 
    "5m HT Status", "", 
    "Move SL to BE after", "", "", 
    "Went To 40+ Then BE", "",
    "Went To 10+ Then BE", "",
    "Tracking Small Moves",
    "Max Profit Potential", "", "", "", "", "", "", "", "", "", "",
    "Net Points"
  ]);
  
  // Row 1: Detail headers
  totalsRows.push([
    "Session / ATR", "Trades (WR)",
    "Win", "Win - No HT Cross", "Loss Past Halftrend", "Loss Against HT", "N/A",
    "Continuation", "Reversal",
    "Less than 30 pts", "Reg 30", "31+ Point SL", "50+ Point SL",
    "Within 10 pts", "More than 50%", "Less than 50%", "< 4 points PB",
    "Past HT", "Against HT",
    "Yes", "No", "BE < 100pt",
    "TRUE", "FALSE",
    "TRUE", "FALSE",
    "200 Pts Past HT",
    "N/A (Loss)", "<40 (2:1 Ratio)", "40-60 (Not 2:1)", "60-79 (Not 2:1)", "40-60", "60-100", "100-200", "200-300", "300-500", "500-900", "900+",
    "Net Points"
  ]);

  totalsData.forEach(row => {
    const isGrandTotal = row.session === "Grand Total";
    const groupingName = isGrandTotal ? "Grand Total" : `${row.session} / ATR ${row.atr}`;
    const totalWins = row.win + row.winNoHt;
    const winRateStr = row.totalTrades ? ((totalWins / row.totalTrades) * 100).toFixed(1) + "%" : "0.0%";
    const tradesWR = `${row.totalTrades} (${winRateStr})`;

    totalsRows.push([
      groupingName,
      tradesWR,
      // Outcomes
      row.win,
      row.winNoHt,
      row.lossPastHt,
      row.lossAgainstHt,
      row.naOutcome,
      // Direction
      row.continuation,
      row.reversal,
      // SL Dynamics
      row.slLess30,
      row.slReg30,
      row.slNeed31,
      row.slNeed50,
      // Pullback Metric
      row.pbWithin10,
      row.pbMore50,
      row.pbLess50,
      row.pbLess4,
      // HT Status
      row.htPast,
      row.htAgainst,
      // Move SL to BE
      row.beYes,
      row.beNo,
      row.beLess100,
      // Went To 40+ Then BE
      row.went40True,
      row.went40False,
      // Went To 10+ Then BE
      row.went10True,
      row.went10False,
      // Tracking Small Moves
      row.small200pts,
      // Max Profit Potential
      row.ppLoss,
      row.ppLess40,
      row.pp40_60_not21,
      row.pp60_79_not21,
      row.pp40_60,
      row.pp60_100,
      row.pp100_200,
      row.pp200_300,
      row.pp300_500,
      row.pp500_900,
      row.pp900plus,
      // Net Points
      parseFloat(row.netPoints.toFixed(1))
    ]);
  });

  const wsTotals = XLSX.utils.aoa_to_sheet(totalsRows);

  // Set merges for Totals Matrix
  wsTotals["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } }, // Grouping
    { s: { r: 0, c: 1 }, e: { r: 1, c: 1 } }, // Trades (WR)
    { s: { r: 0, c: 2 }, e: { r: 0, c: 6 } }, // Outcomes
    { s: { r: 0, c: 7 }, e: { r: 0, c: 8 } }, // Direction
    { s: { r: 0, c: 9 }, e: { r: 0, c: 12 } }, // Stop Loss Dynamics
    { s: { r: 0, c: 13 }, e: { r: 0, c: 16 } }, // Pullback Metric
    { s: { r: 0, c: 17 }, e: { r: 0, c: 18 } }, // 5m HT Status
    { s: { r: 0, c: 19 }, e: { r: 0, c: 21 } }, // Move SL to BE after
    { s: { r: 0, c: 22 }, e: { r: 0, c: 23 } }, // Went To 40+ Then BE
    { s: { r: 0, c: 24 }, e: { r: 0, c: 25 } }, // Went To 10+ Then BE
    { s: { r: 0, c: 26 }, e: { r: 1, c: 26 } }, // Tracking Small Moves
    { s: { r: 0, c: 27 }, e: { r: 0, c: 37 } }, // Max Profit Potential
    { s: { r: 0, c: 38 }, e: { r: 1, c: 38 } }  // Net Points
  ];

  // Set column widths for Totals Matrix
  const totalsColsWidth = Array(totalsRows[0].length).fill(0).map((_, colIdx) => {
    let max = 8;
    totalsRows.forEach((row, rowIdx) => {
      if (rowIdx < 2 && colIdx > 1 && colIdx !== 26 && colIdx !== 38) return; // avoid title headers scaling width
      const val = row[colIdx];
      if (val !== undefined && val !== null) {
        max = Math.max(max, String(val).length);
      }
    });
    return { wch: max + 2 };
  });
  wsTotals["!cols"] = totalsColsWidth;

  XLSX.utils.book_append_sheet(wb, wsTotals, "Totals Matrix");

  // --- 3. WRITE & DOWNLOAD WORKBOOK ---
  let cleanName = originalFileName ? originalFileName.replace(/\.[^/.]+$/, "") : "Trading_Dashboard";
  cleanName = cleanName.split("/").pop().split("\\").pop();
  const outputFileName = `${cleanName}_Analysis_Export.xlsx`;

  XLSX.writeFile(wb, outputFileName);
};

