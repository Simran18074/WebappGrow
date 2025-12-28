export const calculateSMA = (data, period = 20) => {
    // Calculates Simple Moving Average for 'close' price
    return data.map((item, index) => {
        if (index < period - 1) return { ...item, sma: null };
        
        const slice = data.slice(index - period + 1, index + 1);
        const sum = slice.reduce((acc, curr) => acc + curr.close, 0);
        const sma = parseFloat((sum / period).toFixed(2));
        
        return { ...item, sma };
    });
};

export const calculateBollingerBands = (data, period = 20, multiplier = 2) => {
    // SMA first
    const withSMA = calculateSMA(data, period);
    
    return withSMA.map((item, index) => {
        if (!item.sma) return { ...item, bb_upper: null, bb_lower: null };
        
        const slice = data.slice(index - period + 1, index + 1);
        const squaredDiffs = slice.map(d => Math.pow(d.close - item.sma, 2));
        const variance = squaredDiffs.reduce((acc, curr) => acc + curr, 0) / period;
        const stdDev = Math.sqrt(variance);
        
        const upper = parseFloat((item.sma + (multiplier * stdDev)).toFixed(2));
        const lower = parseFloat((item.sma - (multiplier * stdDev)).toFixed(2));
        
        return { 
            ...item, 
            bb_upper: upper, 
            bb_lower: lower 
        };
    });
};

export const calculateRSI = (data, period = 14) => {
    // Need calculate gains and losses
    let gains = [];
    let losses = [];
    
    // First pass to get differences
    for (let i = 1; i < data.length; i++) {
        const diff = data[i].close - data[i - 1].close;
        gains.push(diff > 0 ? diff : 0);
        losses.push(diff < 0 ? Math.abs(diff) : 0);
    }

    // We can't easily do a rolling RSI efficiently without a loop that tracks averages.
    // Simplified Average Gain/Loss for this demo:
    // Simple Moving Average of Gains / Simple Moving Average of Losses
    
    return data.map((item, index) => {
        if (index < period) return { ...item, rsi: null };
        
        // Slice relevant gains/losses. Note: gains array index is shifted by 1 relative to data
        const sliceGains = gains.slice(index - period, index);
        const sliceLosses = losses.slice(index - period, index);
        
        const avgGain = sliceGains.reduce((a,b) => a+b, 0) / period;
        const avgLoss = sliceLosses.reduce((a,b) => a+b, 0) / period;
        
        if (avgLoss === 0) return { ...item, rsi: 100 };
        
        const rs = avgGain / avgLoss;
        const rsi = parseFloat((100 - (100 / (1 + rs))).toFixed(2));
        
        return { ...item, rsi };
    });
};

export const calculateVolatility = (data, period = 14) => {
    // Standard Deviation of Returns (Percent Change)
    // 1. Calculate % returns
    const returns = data.map((curr, i) => {
        if (i === 0) return 0;
        const prev = data[i-1].close;
        return ((curr.close - prev) / prev) * 100;
    });

    return data.map((item, index) => {
         if (index < period) return { ...item, volatility: null };
         
         const slice = returns.slice(index - period + 1, index + 1);
         const mean = slice.reduce((a,b) => a+b, 0) / period;
         
         const squaredDiffs = slice.map(r => Math.pow(r - mean, 2));
         const variance = squaredDiffs.reduce((a,b) => a+b, 0) / period;
         const stdDev = parseFloat(Math.sqrt(variance).toFixed(2));
         
         return { ...item, volatility: stdDev };
    });
};
