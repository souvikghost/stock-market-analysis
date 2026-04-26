const BASE_URL = "https://stock-market-api-k9vl.onrender.com/api";

const Stocks = ["AAPL", "MSFT", "GOOGL", "AMZN", "PYPL", "TSLA", "JPM", "NVDA", "NFLX", "DIS"];

async function fetchStocksData(range) {
  const res = await fetch(`${BASE_URL}/stocksdata?range=${range}`);
  if (!res.ok) throw new Error("Failed to fetch stocks data");
  return res.json();
}

async function fetchStatsData() {
  const res = await fetch(`${BASE_URL}/stocksstatsdata`);
  if (!res.ok) throw new Error("Failed to fetch stats data");
  return res.json();
}

async function fetchProfileData(stock) {
  const res = await fetch(`${BASE_URL}/profiledata?stock=${stock}`);
  if (!res.ok) throw new Error("Failed to fetch profile data");
  return res.json();
}
// ===== chart-module.js =====
// chart-module.js — Handles chart rendering with Chart.js

let chartInstance = null;

function renderChart(ticker, chartData) {
  const canvas = document.getElementById("stockChart");
  const ctx = canvas.getContext("2d");
  const emptyEl = document.getElementById("chartEmpty");
  const titleEl = document.getElementById("chartTitle");

  emptyEl.style.display = "none";
  titleEl.textContent = ticker;

  // Convert timestamps
  const labels = chartData.map((d) => new Date(d.date * 1000).toLocaleDateString());
  
  const prices = chartData.map((d) => (d.close !== undefined ? d.close : d.value !== undefined ? d.value : d.price));

  // Peak & Low
  const peak = Math.max(...prices);
  const low = Math.min(...prices);
  document.getElementById("peakValue").textContent = `$${peak.toFixed(2)}`;
  document.getElementById("lowValue").textContent = `$${low.toFixed(2)}`;

  console.log(labels,prices,ctx,ticker);
  

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.offsetHeight || 300);
  gradient.addColorStop(0, "rgba(0, 229, 160, 0.25)");
  gradient.addColorStop(1, "rgba(0, 229, 160, 0)");

  chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: ticker,
          data: prices,
          borderColor: "#00e5a0",
          borderWidth: 2,
          backgroundColor: gradient,
          fill: true,
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: "#00e5a0",
          pointHoverBorderColor: "#fff",
          pointHoverBorderWidth: 2,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#0f1422",
          borderColor: "#2a3460",
          borderWidth: 1,
          titleColor: "#6b7494",
          bodyColor: "#e8eaf2",
          titleFont: { family: "JetBrains Mono", size: 11 },
          bodyFont: { family: "JetBrains Mono", size: 13, weight: "700" },
          padding: 12,
          callbacks: {
            title: (items) => items[0].label,
            label: (item) => `${ticker}: $${item.raw.toFixed(2)}`,
          },
          displayColors: false,
        },
      },
      scales: {
        x: {
          grid: { color: "#1e2540", drawTicks: false },
          ticks: {
            color: "#3d4566",
            font: { family: "JetBrains Mono", size: 10 },
            maxTicksLimit: 8,
            maxRotation: 0,
          },
          border: { color: "#1e2540" },
        },
        y: {
          grid: { color: "#1e2540", drawTicks: false },
          ticks: {
            color: "#3d4566",
            font: { family: "JetBrains Mono", size: 10 },
            callback: (val) => `$${val.toFixed(0)}`,
          },
          border: { color: "#1e2540" },
        },
      },
    },
  });
}

function showChartEmpty() {
  const emptyEl = document.getElementById("chartEmpty");
  emptyEl.style.display = "flex";
  document.getElementById("chartTitle").textContent = "Select a stock";
  document.getElementById("peakValue").textContent = "—";
  document.getElementById("lowValue").textContent = "—";
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
}
// ===== list-module.js =====
// list-module.js — Renders portfolio stock list

function renderStockList(statsData, onStockClick) {
  const listEl = document.getElementById("stockList");
  listEl.innerHTML = "";

  Stocks.forEach((ticker) => {
    const stat = statsData[ticker] || {};
    const bookValue = statsData?.stocksStatsData[0][ticker].bookValue !== undefined ? statsData?.stocksStatsData[0][ticker].bookValue : "NaN";
    const profit = statsData?.stocksStatsData[0][ticker].profit !== undefined ? statsData?.stocksStatsData[0][ticker].profit : "NaN";

    const card = document.createElement("div");
    card.className = "stock-card";
    card.dataset.ticker = ticker;

    const profitVal = parseFloat(profit);
    const profitClass = profitVal >= 0 ? "positive" : "negative";
    const profitSign = profitVal >= 0 ? "+" : "";

    card.innerHTML = `
      <div class="sc-ticker">${ticker}</div>
      <div class="sc-meta">
        <div>
          <div class="sc-label">Book Value</div>
          <div class="sc-val">$${parseFloat(bookValue || 0).toFixed(2)}</div>
        </div>
        <div class="sc-profit ${profitClass}">${profitSign}${profitVal.toFixed(2)}%</div>
      </div>
    `;

    card.addEventListener("click", () => {
      document.querySelectorAll(".stock-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      onStockClick(ticker);
    });

    listEl.appendChild(card);
  });
}
// ===== detail-module.js =====
// detail-module.js — Renders detail section for a selected stock

function renderDetail(ticker, statsData, profileData) {
  const emptyEl = document.getElementById("detailEmpty");
  const contentEl = document.getElementById("detailContent");

  const stat = statsData[ticker] || {};
  const bookValue = statsData?.stocksStatsData[0][ticker].bookValue !== undefined ? statsData?.stocksStatsData[0][ticker].bookValue : "NaN";
  const profit = statsData?.stocksStatsData[0][ticker].profit !== undefined ? statsData?.stocksStatsData[0][ticker].profit : "NaN";
  const profitVal = parseFloat(profit || 0);

  // Summary: try common keys
  const summary = profileData.summary || profileData.description || profileData.longBusinessSummary || profileData.profile || "No summary available.";

  document.getElementById("detailName").textContent = ticker;
  document.getElementById("detailBookValue").textContent = `$${parseFloat(bookValue || 0).toFixed(2)}`;

  const profitEl = document.getElementById("detailProfit");
  const sign = profitVal >= 0 ? "+" : "";
  profitEl.textContent = `${sign}${profitVal.toFixed(2)}%`;
  profitEl.className = profitVal >= 0 ? "dc-value positive" : "dc-value negative";

  document.getElementById("detailSummary").textContent = summary;

  emptyEl.style.display = "none";
  contentEl.style.display = "flex";
}

function clearDetail() {
  document.getElementById("detailEmpty").style.display = "flex";
  document.getElementById("detailContent").style.display = "none";
}
// ===== app.js =====
// app.js — Main application controller

let statsCache = null;
let chartDataCache = {};
let selectedTicker = null;
let selectedRange = "1month";
const RANGE_MAP = {
  "1month": "1mo",
  "3month": "3mo",
  "1year": "1y",
  "5year": "5y",
};

async function init() {
  try {
    statsCache = await fetchStatsData();
    renderStockList(statsCache, handleStockClick);
  } catch (err) {
    document.getElementById("stockList").innerHTML = `
      <div class="loading-state" style="color:#ff4d6a">
        <span>⚠ Failed to load stocks.<br>Check API or try again.</span>
      </div>`;
    console.error(err);
  }
}

async function handleStockClick(ticker) {
  selectedTicker = ticker;
  await loadChartData(ticker, selectedRange);
  loadDetailData(ticker);
}

async function loadChartData(ticker, range) {
  const apiRange = RANGE_MAP[range];
  const cacheKey = `all_${range}`;

  try {
    let allData;
    if (chartDataCache[cacheKey]) {
      allData = chartDataCache[cacheKey];
    } else {
      const res = await fetchStocksData(range);
      // Response shape: { stocksData: [ { AAPL: {1mo,3mo,...}, MSFT: {...}, ... } ] }
      allData = res.stocksData[0];
      chartDataCache[cacheKey] = allData;
    }

    const tickerData = allData[ticker]?.[apiRange];

    if (!tickerData || !tickerData.value || tickerData.value.length === 0) {
      console.warn(`No data for ${ticker} / ${apiRange}`);
      showChartEmpty();
      return;
    }

    // Zip value[] and timeStamp[] into chart-module's expected format
    const chartPoints = tickerData.value.map((v, i) => ({
      close: v,
      date: tickerData.timeStamp[i],
    }));

    renderChart(ticker, chartPoints);
  } catch (err) {
    console.error("Chart load error:", err);
    showChartEmpty();
  }
}

async function loadDetailData(ticker) {
  try {
    const profileData = await fetchProfileData(ticker);
    renderDetail(ticker, statsCache, profileData);
  } catch (err) {
    console.error("Detail load error:", err);
    // Still render with partial data
    renderDetail(ticker, statsCache, {});
  }
}

// Range button handlers
document.getElementById("rangeButtons").addEventListener("click", async (e) => {
  const btn = e.target.closest(".range-btn");
  if (!btn) return;

  document.querySelectorAll(".range-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");

  selectedRange = btn.dataset.range;
  if (selectedTicker) {
    await loadChartData(selectedTicker, selectedRange);
  }
});

// Boot
init();
