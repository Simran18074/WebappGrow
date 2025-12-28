import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import { useAuth } from './context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

import { useState, useEffect } from 'react';
import { api } from './services/api';
import FinancialChart from './components/charts/FinancialChart';
import TradeModal from './components/dashboard/TradeModal';
import AnalyticsPanel from './components/dashboard/AnalyticsPanel';
import { generateData } from './utils/dataGenerator';
import { analyzePatterns } from './utils/patternAnalyzer';
import { calculateSMA, calculateBollingerBands, calculateRSI, calculateVolatility } from './utils/indicators';
import { applyStrategy } from './utils/strategies';

const Dashboard = () => {
  const { signOut, user } = useAuth();
  const [watchlist, setWatchlist] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [newSymbol, setNewSymbol] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Chart State
  const [chartData, setChartData] = useState([]);
  // Indicators: SMA, Bollinger, Strategy
  const [activeAssets, setActiveAssets] = useState(['Stocks']); 
  const assetTypes = ['Stocks', 'Crypto', 'Bonds'];
  const indicatorTypes = ['SMA', 'Bollinger', 'Strategy'];
  
  // Analytics State
  const [visibleWidgets, setVisibleWidgets] = useState(['RSI', 'Volatility', 'SMA_Dist']);
  const widgetTypes = ['RSI', 'Volatility', 'SMA_Dist'];

  // Trade Modal State
  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);

  useEffect(() => {
    fetchData();
    let data = generateData(40); // Increased days for SMA(20) to have data
    data = analyzePatterns(data);
    data = calculateSMA(data, 20); // SMA(20)
    data = calculateBollingerBands(data, 20, 2);
    data = calculateRSI(data, 14);
    data = calculateVolatility(data, 14);
    data = applyStrategy(data, 'SMA_CROSSOVER');
    
    setChartData(data);
  }, []);

  const fetchData = async () => {
    try {
      const [wList, pList] = await Promise.all([
        api.getWatchlist(),
        api.getPortfolio()
      ]);
      setWatchlist(wList);
      setPortfolio(pList);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddWatchlist = async (e) => {
    e.preventDefault();
    if (!newSymbol) return;
    try {
      await api.addToWatchlist(newSymbol.toUpperCase());
      setNewSymbol('');
      fetchData(); // Refresh both lists
    } catch (error) {
      alert('Error adding to watchlist');
    }
  };

  const toggleAsset = (asset) => {
    setActiveAssets(prev => 
      prev.includes(asset) 
        ? prev.filter(a => a !== asset)
        : [...prev, asset]
    );
  };

  const toggleWidget = (widget) => {
    setVisibleWidgets(prev => 
      prev.includes(widget) 
        ? prev.filter(w => w !== widget)
        : [...prev, widget]
    );
  };

  const openTradeModal = (symbol, assetType = 'Stocks') => {
    // Get current price from chart data (last point)
    const latestData = chartData[chartData.length - 1];
    // Map asset type to chart key. For now assuming all additions are Stocks unless specified.
    // In reality, we'd map "BTC" -> Crypto, "AAPL" -> Stocks.
    // Simplifying: If watchlist has explicit type use it, else default to Stocks price.
    
    // Simple heuristic for demo:
    // If symbol is BTC/ETH -> Crypto price
    // If 'BOND' -> Bond price
    // Else -> Stocks price
    let price;
    if (['BTC', 'ETH', 'SOL'].includes(symbol)) price = latestData.Crypto;
    else if (symbol.includes('BOND')) price = latestData.Bonds;
    else price = latestData.Stocks;

    setSelectedAsset({ symbol, price, assetType });
    setIsTradeModalOpen(true);
  };

  const handleTrade = async (tradeData) => {
      await api.executeTrade(tradeData);
      // Refresh portfolio
      const pList = await api.getPortfolio();
      setPortfolio(pList);
  };

  // Portfolio Calculations
  const latestPrices = chartData.length > 0 ? chartData[chartData.length - 1] : { Stocks: 0, Crypto: 0, Bonds: 0 };
  
  const calculatePL = (item) => {
    // Current price logic same as above
    let currentPrice;
    if (['BTC', 'ETH', 'SOL'].includes(item.symbol)) currentPrice = latestPrices.Crypto;
    else if (item.symbol.includes('BOND')) currentPrice = latestPrices.Bonds;
    else currentPrice = latestPrices.Stocks;

    const invested = item.quantity * item.avg_price;
    const current = item.quantity * currentPrice;
    const pl = current - invested;
    return { currentPrice, pl, plPercent: (pl / invested) * 100 };
  };

  return (
    <div className="p-8 max-w-7xl mx-auto min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-green-400 to-green-600 bg-clip-text text-transparent">
          Welcome, {user.email}
        </h1>
        <button 
          onClick={signOut}
          className="px-4 py-2 bg-gray-800 border border-gray-700 text-gray-300 rounded hover:bg-gray-700 transition"
        >
          Sign Out
        </button>
      </div>

      {/* Market Overview Chart */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <div>
              <h2 className="text-xl font-semibold text-white">Market Overview</h2>
              <p className="text-gray-400 text-xs">★ Stars indicate technical patterns (Doji, Hammer)</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {/* Chart Toggles */}
            <div className="flex gap-4">
                <div className="flex gap-1">
                    {assetTypes.map(asset => (
                    <button
                        key={asset}
                        onClick={() => toggleAsset(asset)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                        activeAssets.includes(asset)
                            ? 'bg-green-600 text-white' 
                            : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                        }`}
                    >
                        {asset}
                    </button>
                    ))}
                </div>
                <div className="w-px bg-gray-600"></div> {/* Separator */}
                <div className="flex gap-1">
                    {indicatorTypes.map(ind => (
                    <button
                        key={ind}
                        onClick={() => toggleAsset(ind)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                        activeAssets.includes(ind)
                            ? 'bg-purple-600 text-white' 
                            : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                        }`}
                    >
                        {ind}
                    </button>
                    ))}
                </div>
            </div>
             {/* Widget Toggles */}
             <div className="flex gap-1">
                    <span className="text-gray-500 text-xs self-center mr-2">Widgets:</span>
                    {widgetTypes.map(w => (
                    <button
                        key={w}
                        onClick={() => toggleWidget(w)}
                        className={`px-2 py-0.5 rounded text-[10px] font-medium transition border ${
                        visibleWidgets.includes(w)
                            ? 'bg-blue-600/20 border-blue-600 text-blue-400' 
                            : 'bg-transparent border-gray-600 text-gray-400 hover:border-gray-500'
                        }`}
                    >
                        {w}
                    </button>
                    ))}
             </div>
          </div>
        </div>
        <FinancialChart data={chartData} activeAssets={activeAssets} />
        
        {/* Analytics Panel */}
        <AnalyticsPanel data={chartData} visibleWidgets={visibleWidgets} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Watchlist Section */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 flex flex-col h-full">
          <h2 className="text-xl font-semibold mb-4 text-green-400">Your Watchlist</h2>
          
          <form onSubmit={handleAddWatchlist} className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="Add Symbol (e.g. AAPL)"
              className="flex-1 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-white"
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value)}
            />
            <button 
              type="submit"
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition"
            >
              Add
            </button>
          </form>

          <div className="overflow-y-auto flex-1 max-h-[400px]">
          {loading ? (
            <p>Loading...</p>
          ) : (
            <div className="space-y-2">
              {watchlist.length === 0 ? (
                 <p className="text-gray-400 text-sm">No assets in watchlist.</p>
              ) : (
                watchlist.map((item) => (
                  <div key={item.id} className="flex justify-between items-center p-3 bg-gray-700/50 rounded-lg group hover:bg-gray-700 transition">
                    <div>
                        <div className="font-bold text-white">{item.symbol}</div>
                        <div className="text-xs text-gray-400">{item.asset_type}</div>
                    </div>
                    <button 
                         onClick={() => openTradeModal(item.symbol)}
                         className="px-3 py-1 bg-green-600/20 text-green-400 border border-green-600/50 rounded text-sm hover:bg-green-600 hover:text-white transition"
                    >
                        Trade
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
          </div>
        </div>

        {/* Portfolio Section */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 flex flex-col h-full">
          <h2 className="text-xl font-semibold mb-4 text-blue-400">Portfolio Summary</h2>
          {portfolio.length === 0 ? (
            <div className="h-40 flex items-center justify-center border-2 border-dashed border-gray-700 rounded-lg text-gray-500">
             No holdings yet. Start Trading!
            </div>
          ) : (
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="text-gray-400 text-xs border-b border-gray-700">
                            <th className="py-2">Asset</th>
                            <th className="py-2">Qty</th>
                            <th className="py-2">Avg</th>
                            <th className="py-2">Curr</th>
                            <th className="py-2 text-right">P/L</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm">
                        {portfolio.map(hold => {
                            const { currentPrice, pl, plPercent } = calculatePL(hold);
                            return (
                                <tr key={hold.id} className="border-b border-gray-700/50 last:border-0 hover:bg-gray-700/30">
                                    <td className="py-3 font-medium text-white">{hold.symbol}</td>
                                    <td className="py-3 text-gray-300">{hold.quantity}</td>
                                    <td className="py-3 text-gray-300">${Number(hold.avg_price).toFixed(2)}</td>
                                    <td className="py-3 text-gray-300">${currentPrice.toFixed(2)}</td>
                                    <td className={`py-3 text-right font-medium ${pl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                        {pl >= 0 ? '+' : ''}{pl.toFixed(2)} <br/>
                                        <span className="text-xs opactiy-80">({plPercent.toFixed(2)}%)</span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
          )}
        </div>
      </div>

      <TradeModal 
        isOpen={isTradeModalOpen} 
        onClose={() => setIsTradeModalOpen(false)}
        symbol={selectedAsset?.symbol}
        currentPrice={selectedAsset?.price}
        onTrade={handleTrade}
      />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
