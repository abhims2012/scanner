import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Badge } from '@/components/ui';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Search, TrendingUp, TrendingDown, Activity, DollarSign } from 'lucide-react';

export default function StockDashboard() {
  const [symbol, setSymbol] = useState('AAPL');
  const [input, setInput] = useState('');
  const [chartData, setChartData] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [watchlist, setWatchlist] = useState(['AAPL','GOOGL','MSFT','AMZN','TSLA']);

  const fetchChart = async (ticker) => {
    setLoading(true);
    setErr('');
    try {
      const target = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1d&range=1mo`;
      const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(target)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.chart?.error) throw new Error(json.chart.error.description || 'Yahoo error');
      const result = json.chart?.result?.[0];
      if (!result) throw new Error('No result');
      const timestamps = result.timestamp || [];
      const prices = result.indicators?.quote?.[0]?.close || [];
      const computed = timestamps.map((t, i) => ({
        date: new Date(t * 1000).toLocaleDateString(),
        close: prices[i] != null ? Number(prices[i].toFixed(2)) : null,
      })).filter(d => d.close != null);
      setChartData(computed);
      setMeta(result.meta);
    } catch (e) {
      setErr(e.message);
      setChartData([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchChart(symbol); }, [symbol]);

  const addSymbol = () => {
    const s = input.trim().toUpperCase();
    if (s && !watchlist.includes(s)) setWatchlist([s, ...watchlist]);
    setInput('');
  };

  const change = meta ? (meta.regularMarketPrice - meta.previousClose) : 0;
  const percent = meta && meta.previousClose ? ((change / meta.previousClose) * 100).toFixed(2) : '0.00';
  const isUp = change >= 0;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="text-emerald-400" /> Stock Market Dashboard
          </h1>
          <div className="flex items-center gap-2">
            <Input
              className="w-48"
              placeholder="Symbol (e.g. NVDA)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addSymbol()}
            />
            <Button onClick={addSymbol}><Search className="w-4 h-4 mr-1" /> Add</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {watchlist.map((s) => (
            <Card key={s} className={`cursor-pointer ${s === symbol ? 'border-emerald-500' : ''}`} onClick={() => setSymbol(s)}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-lg font-semibold">{s}</p>
                  <p className="text-xs text-gray-400">{s === symbol ? 'Viewing' : 'Click to view'}</p>
                </div>
                {s === symbol ? <TrendingUp className="text-emerald-400" /> : <DollarSign className="text-gray-500" />}
              </CardContent>
            </Card>
          ))}
        </div>

        {meta && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-400">Current Price</CardTitle></CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{meta.regularMarketPrice?.toFixed(2) ?? '--'}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-400">Change</CardTitle></CardHeader>
              <CardContent className="flex items-center gap-2">
                <p className={`text-2xl font-bold ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isUp ? '+' : ''}{change.toFixed(2)}
                </p>
                {isUp ? <TrendingUp className="text-emerald-400" /> : <TrendingDown className="text-rose-400" />}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-400">% Change</CardTitle></CardHeader>
              <CardContent>
                <Badge variant={isUp ? 'success' : 'destructive'}>{isUp ? '+' : ''}{percent}%</Badge>
              </CardContent>
            </Card>
          </div>
        )}

        {loading && <p className="text-gray-400">Loading {symbol}...</p>}
        {err && <p className="text-rose-400">Error: {err}</p>}

        {!loading && chartData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>{symbol} — 1 Month History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#34d399" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="date" stroke="#9ca3af" tick={{fontSize: 12}} />
                    <YAxis stroke="#9ca3af" tick={{fontSize: 12}} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                    />
                    <Area type="monotone" dataKey="close" stroke="#34d399" strokeWidth={2} fillOpacity={1} fill="url(#colorClose)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
