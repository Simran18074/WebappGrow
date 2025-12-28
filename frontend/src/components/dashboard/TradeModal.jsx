import { useState } from 'react';

const TradeModal = ({ isOpen, onClose, symbol, currentPrice, onTrade }) => {
  const [quantity, setQuantity] = useState(1);
  const [type, setType] = useState('BUY');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onTrade({ symbol, type, quantity: Number(quantity), price: currentPrice });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const total = (Number(quantity) * currentPrice).toFixed(2);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl max-w-sm w-full p-6 border border-gray-700 shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">{symbol} Trade</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
        </div>

        <div className="flex gap-2 mb-6">
          <button 
            type="button" 
            onClick={() => setType('BUY')}
            className={`flex-1 py-2 rounded-lg font-bold transition ${type === 'BUY' ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400'}`}
          >
            BUY
          </button>
          <button 
            type="button" 
            onClick={() => setType('SELL')}
            className={`flex-1 py-2 rounded-lg font-bold transition ${type === 'SELL' ? 'bg-red-600 text-white' : 'bg-gray-700 text-gray-400'}`}
          >
            SELL
          </button>
        </div>

        <div className="mb-4 text-center">
            <span className="text-gray-400 text-sm">Current Price</span>
            <div className="text-2xl font-bold text-white">${currentPrice}</div>
        </div>

        {error && <div className="mb-4 text-red-500 text-sm text-center bg-red-500/10 p-2 rounded border border-red-500">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-400 text-sm mb-2">Quantity</label>
            <input 
              type="number" 
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-green-500 outline-none"
            />
          </div>

          <div className="flex justify-between items-center mb-6 p-3 bg-gray-900 rounded-lg">
            <span className="text-gray-400">Total Est.</span>
            <span className="text-white font-bold">${total}</span>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className={`w-full py-3 rounded-lg font-bold text-white transition ${type === 'BUY' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
          >
            {loading ? 'Processing...' : `Confirm ${type}`}
          </button>
        </form>
      </div>
    </div>
  );
};

export default TradeModal;
