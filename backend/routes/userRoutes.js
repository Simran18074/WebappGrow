const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase.
// Note: In a real production app, we should use the Service Role Key for Admin actions,
// or forward the user's JWT to act on their behalf.
// For now, we will use the Service Role Key to bypass RLS when performing actions from the backend,
// BUT we must verify the user's identity first.

// BETTER APPROACH FOR THIS TASK:
// We will instantiate the Supabase client PER REQUEST using the user's Authorization header (JWT).
// This ensures the backend actions respect RLS policies defined in the database.

const getSupabaseClient = (req) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return null;
  
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY,
    {
      global: {
        headers: { Authorization: `Bearer ${token}` },
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      }
    }
  );
};

// GET /api/user/watchlist
router.get('/watchlist', async (req, res) => {
  const supabase = getSupabaseClient(req);
  if (!supabase) return res.status(401).json({ error: 'Unauthorized' });

  // Get user to verify token is valid (Supabase client does this implicitly with calls usually, but explicitly is safer)
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

  const { data, error } = await supabase
    .from('watchlists')
    .select('*');

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// POST /api/user/watchlist
router.post('/watchlist', async (req, res) => {
  const supabase = getSupabaseClient(req);
  if (!supabase) return res.status(401).json({ error: 'Unauthorized' });

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

  const { symbol, asset_type } = req.body;

  const { data, error } = await supabase
    .from('watchlists')
    .insert([{ user_id: user.id, symbol, asset_type }])
    .select();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /api/user/portfolio
// POST /api/user/trade
router.post('/trade', async (req, res) => {
  const supabase = getSupabaseClient(req);
  if (!supabase) return res.status(401).json({ error: 'Unauthorized' });

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

  const { symbol, type, quantity, price, asset_type } = req.body;
  const qty = Number(quantity);
  const tradePrice = Number(price);

  if (qty <= 0) return res.status(400).json({ error: 'Quantity must be positive' });

  try {
    // 1. Get current holding
    const { data: holdings, error: fetchError } = await supabase
      .from('holdings')
      .select('*')
      .eq('user_id', user.id)
      .eq('symbol', symbol)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 is "Row not found"
      throw fetchError;
    }

    let currentQty = holdings ? Number(holdings.quantity) : 0;
    let currentAvg = holdings ? Number(holdings.avg_price) : 0;

    let newQty = currentQty;
    let newAvg = currentAvg;

    if (type === 'BUY') {
      // Calculate Weighted Average Price
      const totalCost = (currentQty * currentAvg) + (qty * tradePrice);
      newQty = currentQty + qty;
      newAvg = totalCost / newQty;
    } else if (type === 'SELL') {
      if (currentQty < qty) {
        return res.status(400).json({ error: 'Insufficient holdings to sell' });
      }
      newQty = currentQty - qty;
      // Avg price doesn't change on sell
    } else {
        return res.status(400).json({ error: 'Invalid trade type' });
    }

    // 2. Update/Insert Holding
    if (newQty === 0) {
       await supabase.from('holdings').delete().eq('user_id', user.id).eq('symbol', symbol);
    } else {
       const { error: upsertError } = await supabase
        .from('holdings')
        .upsert({
            user_id: user.id,
            symbol,
            quantity: newQty,
            avg_price: newAvg,
            asset_type: asset_type || 'STOCK'
        }, { onConflict: 'user_id, symbol' });
       
       if (upsertError) throw upsertError;
    }

    // 3. Record Transaction
    const { error: txnError } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        symbol,
        type,
        quantity: qty,
        price: tradePrice,
        asset_type: asset_type || 'STOCK'
      });

    if (txnError) throw txnError;

    res.json({ success: true, newQty, newAvg });

  } catch (err) {
    console.error("TRADE ERROR:", err);
    console.error("Payload:", { symbol, type, quantity, price, asset_type });
    res.status(500).json({ error: err.message, details: err });
  }
});

// GET /api/user/portfolio
router.get('/portfolio', async (req, res) => {
  const supabase = getSupabaseClient(req);
  if (!supabase) return res.status(401).json({ error: 'Unauthorized' });

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

  const { data, error } = await supabase
    .from('holdings')
    .select('*');

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;

