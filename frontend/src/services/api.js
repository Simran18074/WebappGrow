import { supabase } from '../supabaseClient';

const API_URL = 'http://localhost:5000/api';

const getHeaders = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : '',
  };
};

export const api = {
  getWatchlist: async () => {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/user/watchlist`, { headers });
    if (!res.ok) throw new Error('Failed to fetch watchlist');
    return res.json();
  },

  addToWatchlist: async (symbol) => {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/user/watchlist`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ symbol, asset_type: 'STOCK' }),
    });
    if (!res.ok) throw new Error('Failed to add to watchlist');
    return res.json();
  },

  getPortfolio: async () => {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/user/portfolio`, { headers });
    if (!res.ok) throw new Error('Failed to fetch portfolio');
    return res.json();
  },

  executeTrade: async (tradeData) => {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/user/trade`, {
      method: 'POST',
      headers,
      body: JSON.stringify(tradeData),
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Trade failed');
    }
    return res.json();
  }
};
