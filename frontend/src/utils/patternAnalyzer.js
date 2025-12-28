export const analyzePatterns = (data) => {
    return data.map((d, index) => {
      // Need at least one previous candle for some patterns
      const prev = index > 0 ? data[index - 1] : null;
      
      const body = Math.abs(d.open - d.close);
      const range = d.high - d.low;
      const upperShadow = d.high - Math.max(d.open, d.close);
      const lowerShadow = Math.min(d.open, d.close) - d.low;
      
      let pattern = null;
  
      // 1. DOJI: Body is very small relative to range
      if (body <= range * 0.1 && range > 0) {
        pattern = 'Doji';
      }
  
      // 2. HAMMER: Small body at top, long lower shadow (at least 2x body)
      // Usually occurs in downtrend, but we'll simplified check for shape.
      else if (lowerShadow >= 2 * body && upperShadow <= body * 0.5 && body > 0) {
        pattern = 'Hammer';
      }
      
      // 3. BULLISH ENGULFING: Previous red, Current green, Current body fully covers previous body
      else if (prev && prev.close < prev.open && d.close > d.open) {
          if (d.open <= prev.close && d.close >= prev.open) {
              pattern = 'Engulfing';
          }
      }
  
      return { ...d, pattern };
    });
  };
