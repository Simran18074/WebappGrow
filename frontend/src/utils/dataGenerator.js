// Utility to generate random market data with OHLC

export const generateData = (days = 30) => {
  const data = [];
  let price = 150;
  
  // Other assets (simplified line data)
  let cryptoPrice = 40000;
  let bondPrice = 100;
  
  const now = new Date();

  // Create start date 'days' ago
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - days);

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    // 1. Generate OHLC for Stocks
    const volatility = 5;
    const movement = (Math.random() - 0.5) * volatility;
    
    const open = parseFloat(price.toFixed(2));
    const close = parseFloat((price + movement).toFixed(2));
    
    // Generate High/Low based on Open/Close
    // High is max of open/close + random upward wick
    // Low is min of open/close - random downward wick
    const max = Math.max(open, close);
    const min = Math.min(open, close);
    
    const high = parseFloat((max + Math.random() * 2).toFixed(2));
    const low = parseFloat((min - Math.random() * 2).toFixed(2));

    // Update price for next day (trend)
    price = close;


    // 2. Generate Line data for others
    const cryptoChange = (Math.random() - 0.48) * 1000;
    cryptoPrice += cryptoChange;

    const bondChange = (Math.random() - 0.48) * 0.5;
    bondPrice += bondChange;

    data.push({
      date: date.toLocaleDateString(),
      // Stock OHLC
      open,
      high,
      low,
      close,
      // Helper for Line Chart fallback
      Stocks: close, 
      
      // Other Assets
      Crypto: parseFloat(cryptoPrice.toFixed(2)),
      Bonds: parseFloat(bondPrice.toFixed(2)),
    });
  }
  return data;
};
