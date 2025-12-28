export const applyStrategy = (data, strategyName) => {
    switch (strategyName) {
        case 'SMA_CROSSOVER':
            return applySMACrossover(data);
        default:
            return data;
    }
};

const applySMACrossover = (data) => {
    // Requires SMA to be present. We will assume data already has 'sma'.
    // If not, we could calc it here, but efficient to do it once outside.
    // BUT for simplicity, let's calc a fast SMA(5) and slow SMA(10).
    // Or just "Price CROSSES SMA(20)".
    
    // Strategy: Price Crosses Above SMA(20) = BUY. Price Crosses Below = SELL.
    
    return data.map((item, index) => {
        if (index === 0 || !item.sma) return item;
        
        const prev = data[index - 1];
        if (!prev.sma) return item;

        let signal = null;

        // BUY: Previous Close < Prior SMA AND Current Close > Current SMA (Bullish Crossover)
        if (prev.close < prev.sma && item.close > item.sma) {
            signal = 'BUY';
        }
        // SELL: Previous Close > Prior SMA AND Current Close < Current SMA (Bearish Crossover)
        else if (prev.close > prev.sma && item.close < item.sma) {
            signal = 'SELL';
        }

        return { ...item, strategySignal: signal };
    });
};
