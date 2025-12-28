const Widget = ({ title, value, color, children }) => (
    <div className={`p-4 rounded-xl border border-gray-700 bg-gray-800 flex flex-col items-center justify-center min-w-[200px] flex-1`}>
        <h3 className="text-gray-400 text-sm font-bold uppercase mb-2">{title}</h3>
        <div className={`text-2xl font-bold ${color}`}>
            {value}
        </div>
        {children && <div className="mt-2 text-xs text-gray-500">{children}</div>}
    </div>
);

const AnalyticsPanel = ({ data, visibleWidgets }) => {
    if (!data || data.length === 0) return null;
    
    // Get latest metric values
    const latest = data[data.length - 1];
    
    // Safety check for safe access
    const rsi = latest.rsi ?? 'N/A';
    const vol = latest.volatility ?? 'N/A';
    const sma = latest.sma ?? 'N/A';
    const close = latest.close ?? 0;
    
    const isRSIOverbought = rsi > 70;
    const isRSIOversold = rsi < 30;

    return (
        <div className="flex flex-wrap gap-4 mt-8">
            {/* RSI Widget */}
            {visibleWidgets.includes('RSI') && (
                <Widget 
                    title="RSI (14)" 
                    value={rsi} 
                    color={isRSIOverbought ? 'text-red-500' : isRSIOversold ? 'text-green-500' : 'text-blue-400'}
                >
                    {isRSIOverbought ? 'Overbought' : isRSIOversold ? 'Oversold' : 'Neutral'}
                </Widget>
            )}

            {/* Volatility Widget */}
            {visibleWidgets.includes('Volatility') && (
                <Widget 
                    title="Volatility (14d %)" 
                    value={vol + '%'} 
                    color="text-yellow-400"
                >
                    Standard Deviation of Returns
                </Widget>
            )}

            {/* Price vs SMA Widget */}
            {visibleWidgets.includes('SMA_Dist') && (
                <Widget 
                    title="Price vs SMA(20)" 
                    value={sma !== 'N/A' ? ((close - sma)/sma * 100).toFixed(2) + '%' : 'N/A'} 
                    color={close > sma ? 'text-green-400' : 'text-red-400'}
                >
                    Distance from Moving Average
                </Widget>
            )}
        </div>
    );
};

export default AnalyticsPanel;
