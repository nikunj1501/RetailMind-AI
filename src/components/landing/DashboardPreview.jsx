import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  CreditCard, 
  Boxes, 
  BrainCircuit, 
  TrendingUp, 
  QrCode, 
  Search, 
  Truck, 
  Sparkles
} from 'lucide-react';

export default function DashboardPreview({ defaultTab = 'dashboard', type, className = '' }) {
  const getInitial = () => {
    if (type === 'executive') return 'dashboard';
    if (type === 'procurement') return 'scm';
    if (type === 'intelligence') return 'insights';
    if (type) return type;
    return defaultTab;
  };

  const [activeScreen, setActiveScreen] = useState(getInitial);

  React.useEffect(() => {
    if (type) {
      const mapped = type === 'executive' ? 'dashboard' : type === 'procurement' ? 'scm' : type === 'intelligence' ? 'insights' : type;
      setActiveScreen(mapped);
    } else if (defaultTab) {
      setActiveScreen(defaultTab);
    }
  }, [type, defaultTab]);
  const [cartItems, setCartItems] = useState([
    { id: 1, name: 'Amul Taaza Homogenised Toned Milk 1L', price: 68, qty: 2, category: 'Dairy' },
    { id: 2, name: 'India Gate Super Basmati Rice 5kg', price: 540, qty: 1, category: 'Staples' },
    { id: 3, name: 'Fortune Sunlite Refined Sunflower Oil 1L', price: 165, qty: 1, category: 'Pantry' },
    { id: 4, name: 'Aashirvaad Shudh Chakki Atta 5kg', price: 275, qty: 1, category: 'Flour' },
  ]);

  const updateQty = (id, delta) => {
    setCartItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.qty + delta);
        return { ...item, qty: newQty };
      }
      return item;
    }));
  };

  const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const taxCGST = (subtotal * 0.025).toFixed(2);
  const taxSGST = (subtotal * 0.025).toFixed(2);
  const total = (subtotal + Number(taxCGST) + Number(taxSGST)).toFixed(2);

  return (
    <div className={`rounded-3xl border border-white/20 bg-zinc-950 shadow-[0_25px_80px_rgba(0,0,0,0.9)] overflow-hidden text-left ${className}`}>
      
      {/* ── Top Browser Bar with Realistic Chrome & Nav Switcher ── */}
      <div className="px-4 py-3.5 bg-zinc-900/90 border-b border-white/10 flex items-center justify-between flex-wrap gap-3">
        
        {/* macOS Window Controls + Address */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E]/50 shadow-xs" />
            <span className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]/50 shadow-xs" />
            <span className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29]/50 shadow-xs" />
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg bg-black/60 border border-white/10 text-xs font-mono text-zinc-400">
            <span className="text-zinc-500">https://</span>
            <span className="text-white font-medium">app.retailmind.ai</span>
            <span className="text-zinc-500">/{activeScreen}</span>
          </div>
        </div>

        {/* Live Interface Demo Screen Switcher */}
        <div className="flex items-center gap-1 bg-black/80 p-1 rounded-xl border border-white/10 overflow-x-auto max-w-full">
          {[
            { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
            { id: 'pos', label: 'POS Terminal', icon: CreditCard },
            { id: 'scm', label: 'Supply Chain & SCM', icon: Truck },
            { id: 'insights', label: 'Gemini AI Insights', icon: BrainCircuit },
            { id: 'inventory', label: 'Stock Matrix', icon: Boxes },
          ].map((screen) => {
            const Icon = screen.icon;
            const isActive = activeScreen === screen.id;
            return (
              <button
                key={screen.id}
                onClick={() => setActiveScreen(screen.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-black font-semibold shadow-sm'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{screen.label}</span>
              </button>
            );
          })}
        </div>

        {/* System Health Beacon */}
        <div className="hidden lg:flex items-center gap-2 text-[11px] font-mono text-zinc-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-zinc-300">12 POS LANES ACTIVE</span>
        </div>
      </div>

      {/* ── Screen Body Content ── */}
      <div className="p-4 sm:p-6 lg:p-7 bg-[#0A0A0A] min-h-[520px]">
        
        {/* ─────────────────────────────────────────────────────────────
            SCREEN 1: EXECUTIVE DASHBOARD
           ───────────────────────────────────────────────────────────── */}
        {activeScreen === 'dashboard' && (
          <div className="space-y-6">
            
            {/* Top Stat Cards Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10 hover:border-white/20 transition-all">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-mono">
                  <span>GROSS REVENUE (MONTH)</span>
                  <span className="text-emerald-400 font-semibold text-[11px] flex items-center gap-0.5">
                    <TrendingUp className="w-3 h-3" /> +18.4%
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono mt-2">
                  ₹48,25,900
                </div>
                <span className="text-zinc-500 text-[11px] mt-1 block">vs ₹40,75,000 previous period</span>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10 hover:border-white/20 transition-all">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-mono">
                  <span>TODAY'S SALES</span>
                  <span className="text-emerald-400 font-semibold text-[11px]">● Live</span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono mt-2">
                  ₹1,84,320
                </div>
                <span className="text-zinc-500 text-[11px] mt-1 block">542 orders across 12 lanes</span>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10 hover:border-white/20 transition-all">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-mono">
                  <span>CATALOG HEALTH</span>
                  <span className="text-white font-semibold text-[11px]">Optimal</span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono mt-2">
                  99.8%
                </div>
                <span className="text-zinc-500 text-[11px] mt-1 block">4,812 SKUs barcode verified</span>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10 hover:border-white/20 transition-all">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-mono">
                  <span>AUTO-REORDER QUEUE</span>
                  <span className="text-amber-400 font-semibold text-[11px]">3 Alerts</span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono mt-2">
                  3 Batches
                </div>
                <span className="text-zinc-500 text-[11px] mt-1 block">Dispatched to vendor portal</span>
              </div>
            </div>

            {/* Middle Section: Hourly Sales Telemetry + Live POS Lane Feeds */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              
              {/* Hourly Velocity Chart */}
              <div className="lg:col-span-2 p-5 rounded-2xl bg-zinc-900/40 border border-white/10 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="text-sm font-semibold text-white">Store Sales Velocity (Hourly Breakdown)</h4>
                    <span className="text-xs text-zinc-400">Aggregated real-time volume across all physical checkout lanes</span>
                  </div>
                  <span className="text-xs font-mono text-zinc-300 bg-zinc-800 px-2.5 py-1 rounded-md border border-white/10">
                    Peak: 18:00 - 21:00
                  </span>
                </div>

                {/* Styled Monochrome Bar Visualization */}
                <div className="h-44 flex items-end gap-2 pt-6">
                  {[28, 42, 38, 55, 62, 78, 70, 92, 85, 100, 88, 74].map((val, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group cursor-pointer">
                      <div className="text-[10px] font-mono text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        ₹{(val * 1840).toLocaleString()}
                      </div>
                      <div 
                        style={{ height: `${val}%` }} 
                        className="w-full rounded-t-md bg-gradient-to-t from-zinc-700 via-zinc-400 to-white group-hover:from-zinc-400 group-hover:to-white transition-all shadow-[0_0_12px_rgba(255,255,255,0.15)]"
                      />
                      <span className="text-[10px] font-mono text-zinc-500">
                        {`${idx + 9}h`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Terminal & System Status */}
              <div className="p-5 rounded-2xl bg-zinc-900/40 border border-white/10 flex flex-col justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white mb-1">POS Counter Telemetry</h4>
                  <p className="text-xs text-zinc-400 mb-4">Active checkout nodes linked to main ledger</p>
                  
                  <div className="space-y-2.5 text-xs font-mono">
                    <div className="p-2.5 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between">
                      <span className="text-zinc-300">Lane 01 (Express)</span>
                      <span className="text-emerald-400 font-bold">ACTIVE • 42s avg</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between">
                      <span className="text-zinc-300">Lane 02 (Bulk Grocery)</span>
                      <span className="text-emerald-400 font-bold">ACTIVE • 64s avg</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between">
                      <span className="text-zinc-300">Lane 03 (UPI QR Only)</span>
                      <span className="text-emerald-400 font-bold">ACTIVE • 18s avg</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between">
                      <span className="text-zinc-300">Database Engine</span>
                      <span className="text-white font-bold">MongoDB Atlas Live</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono text-zinc-400">
                  <span>Cluster Ping: 12ms</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> 100% HEALTH
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Section: Recent Verified Transactions */}
            <div className="p-5 rounded-2xl bg-zinc-900/40 border border-white/10">
              <div className="flex items-center justify-between mb-3 text-xs font-mono">
                <span className="font-semibold text-white">LATEST AUDITED POS RECEIPTS</span>
                <span className="text-zinc-400">Fiscal GST Synchronized</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="text-zinc-500 border-b border-white/10 pb-2">
                    <tr>
                      <th className="py-2">Receipt #</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Payment Tender</th>
                      <th>Total (Incl GST)</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-zinc-300">
                    <tr>
                      <td className="py-2.5 font-bold text-white">#RM-9842</td>
                      <td>Priya Sharma (Loyalty #8291)</td>
                      <td>4 SKUs</td>
                      <td><span className="px-2 py-0.5 rounded bg-zinc-800 text-white">UPI QR (GPay)</span></td>
                      <td className="font-bold text-white">₹1,095.00</td>
                      <td><span className="text-emerald-400">✓ Settled</span></td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-bold text-white">#RM-9841</td>
                      <td>Rahul Verma</td>
                      <td>2 SKUs</td>
                      <td><span className="px-2 py-0.5 rounded bg-zinc-800 text-white">Debit Card</span></td>
                      <td className="font-bold text-white">₹640.00</td>
                      <td><span className="text-emerald-400">✓ Settled</span></td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-bold text-white">#RM-9840</td>
                      <td>Ananya Iyer</td>
                      <td>7 SKUs</td>
                      <td><span className="px-2 py-0.5 rounded bg-zinc-800 text-white">Cash Tender</span></td>
                      <td className="font-bold text-white">₹2,480.00</td>
                      <td><span className="text-emerald-400">✓ Settled</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            SCREEN 2: POINT OF SALE (POS) & BILLING TERMINAL
           ───────────────────────────────────────────────────────────── */}
        {activeScreen === 'pos' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Scanned Items & Barcode Scanner */}
            <div className="lg:col-span-2 space-y-4">
              
              {/* Barcode Search Bar */}
              <div className="p-3.5 rounded-2xl bg-zinc-900 border border-white/15 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <Search className="w-4 h-4 text-zinc-400" />
                  <span className="font-mono text-xs text-white">
                    Scan Barcode / Enter SKU: <span className="text-emerald-400 font-bold animate-pulse">8901030829104|</span>
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-1 rounded bg-zinc-800 text-zinc-300 border border-white/10">
                  SCANNER READY
                </span>
              </div>

              {/* Active Cart Items */}
              <div className="p-5 rounded-2xl bg-zinc-900/40 border border-white/10 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-zinc-400 pb-2 border-b border-white/10">
                  <span>SCANNED PRODUCT</span>
                  <span>QTY & PRICE</span>
                </div>

                <div className="space-y-2.5">
                  {cartItems.map((item) => (
                    <div key={item.id} className="p-3 rounded-xl bg-zinc-900/80 border border-white/10 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-white">{item.name}</div>
                        <span className="text-zinc-500 font-mono text-[11px]">{item.category} • ₹{item.price}.00 each</span>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <div className="flex items-center border border-white/15 rounded-lg overflow-hidden bg-black font-mono">
                          <button onClick={() => updateQty(item.id, -1)} className="px-2 py-1 hover:bg-zinc-800 text-zinc-300">-</button>
                          <span className="px-2.5 py-1 text-white font-bold">{item.qty}</span>
                          <button onClick={() => updateQty(item.id, 1)} className="px-2 py-1 hover:bg-zinc-800 text-zinc-300">+</button>
                        </div>
                        <div className="font-mono font-bold text-white w-20 text-right">
                          ₹{item.price * item.qty}.00
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bill Summary & UPI QR Payment */}
            <div className="p-5 rounded-2xl bg-zinc-900/60 border border-white/15 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <span className="text-xs font-mono font-bold text-white">FISCAL BILL BREAKDOWN</span>
                  <span className="text-[10px] font-mono text-zinc-400">GSTIN: 27AABCR8129Q1Z8</span>
                </div>

                <div className="space-y-2 text-xs font-mono mt-4 text-zinc-300">
                  <div className="flex justify-between">
                    <span>Taxable Value:</span>
                    <span>₹{subtotal}.00</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>CGST (2.5%):</span>
                    <span>₹{taxCGST}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>SGST (2.5%):</span>
                    <span>₹{taxSGST}</span>
                  </div>
                  <div className="pt-3 border-t border-white/10 flex justify-between text-base font-bold text-white">
                    <span>Grand Total:</span>
                    <span className="font-mono text-emerald-400">₹{total}</span>
                  </div>
                </div>

                {/* Instant Dynamic UPI QR Mockup */}
                <div className="mt-5 p-4 rounded-xl bg-black border border-white/15 text-center flex flex-col items-center">
                  <span className="text-[10px] font-mono text-zinc-400 uppercase mb-2">Instant Dynamic Counter QR</span>
                  <div className="w-28 h-28 bg-white p-2 rounded-xl flex items-center justify-center shadow-md">
                    <QrCode className="w-full h-full text-black" />
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400 mt-2">
                    Scan via PhonePe • GPay • Paytm
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex gap-2">
                <button className="flex-1 py-3 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-all shadow-md">
                  Complete & Print Invoice
                </button>
              </div>
            </div>

          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            SCREEN 3: AUTONOMOUS SCM & SUPPLIER HUB
           ───────────────────────────────────────────────────────────── */}
        {activeScreen === 'scm' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              
              {/* Active Purchase Orders Table */}
              <div className="lg:col-span-2 p-5 rounded-2xl bg-zinc-900/40 border border-white/10 space-y-4">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-white">DIRECT VENDOR PURCHASE ORDERS</span>
                  <span className="text-zinc-400">Carrier API Linked</span>
                </div>

                <div className="space-y-3">
                  {[
                    { id: 'PO-8821', vendor: 'Apex FMCG Distributors Ltd', items: '42 Smart Items', carrier: 'Delhivery Logistics', awb: 'DL-7892348', status: 'In Transit', eta: 'Today 16:30' },
                    { id: 'PO-8820', vendor: 'Heritage Dairy Farms Cooperative', items: '120 Units Fresh Milk', carrier: 'Blue Dart Cold Chain', awb: 'BD-1920831', status: 'Dock Verified', eta: 'Dock Bay 04' },
                    { id: 'PO-8819', vendor: 'Green Valley Organic Mills', items: '80 Bags Wheat Flour', carrier: 'DTDC Freight', awb: 'DT-9230114', status: 'Acknowledged', eta: 'Tomorrow 10:00' },
                  ].map((po) => (
                    <div key={po.id} className="p-4 rounded-xl bg-zinc-900/80 border border-white/10 flex items-center justify-between flex-wrap gap-3 text-xs">
                      <div>
                        <div className="font-mono font-bold text-white flex items-center gap-2">
                          <span>{po.id}</span>
                          <span className="text-zinc-400 font-sans font-normal">• {po.vendor}</span>
                        </div>
                        <div className="text-zinc-400 font-mono text-[11px] mt-1">
                          {po.carrier} (AWB: {po.awb})
                        </div>
                      </div>

                      <div className="text-right">
                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold ${
                          po.status === 'In Transit' ? 'bg-white text-black' : 
                          po.status === 'Dock Verified' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 
                          'bg-zinc-800 text-zinc-300 border border-white/10'
                        }`}>
                          {po.status}
                        </span>
                        <span className="text-zinc-500 font-mono text-[10px] block mt-1">{po.eta}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SCM Dock Verification Flow */}
              <div className="p-5 rounded-2xl bg-zinc-900/40 border border-white/10 flex flex-col justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white mb-1">Dock Intake & GRN Flow</h4>
                  <p className="text-xs text-zinc-400 mb-4">Autonomous inventory ledger incrementation upon physical scan</p>

                  <div className="space-y-3 font-mono text-xs">
                    <div className="p-3 rounded-xl bg-zinc-950 border border-white/10">
                      <span className="text-zinc-500 text-[10px] block">STEP 01</span>
                      <span className="text-white font-semibold">Vendor Consignment Arrives</span>
                      <span className="text-emerald-400 text-[11px] block mt-0.5">AWB Verified against Delhivery API</span>
                    </div>

                    <div className="p-3 rounded-xl bg-zinc-950 border border-white/10">
                      <span className="text-zinc-500 text-[10px] block">STEP 02</span>
                      <span className="text-white font-semibold">Dock Barcode Tally</span>
                      <span className="text-zinc-400 text-[11px] block mt-0.5">100% SKU match with PO-8820</span>
                    </div>

                    <div className="p-3 rounded-xl bg-zinc-950 border border-white/10">
                      <span className="text-zinc-500 text-[10px] block">STEP 03</span>
                      <span className="text-white font-semibold">Instant Stock Increment</span>
                      <span className="text-emerald-400 text-[11px] block mt-0.5">42 Units added to Aisle 3A</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 text-xs font-mono text-zinc-400 flex items-center justify-between">
                  <span>Reconciliation Lag:</span>
                  <span className="text-white font-bold">0 Seconds</span>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            SCREEN 4: GEMINI AI DEMAND INTELLIGENCE & MARKETING
           ───────────────────────────────────────────────────────────── */}
        {activeScreen === 'insights' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* AI Predictive Heuristic Cards */}
            <div className="lg:col-span-2 space-y-4">
              
              <div className="p-5 rounded-2xl bg-zinc-900 border border-white/15 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-white" />
                    <span className="text-xs font-mono font-bold text-white uppercase">
                      Gemini 2.5 Flash Demand Surge Forecast
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    High Confidence (96.4%)
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-black border border-white/10 space-y-2 text-xs font-mono">
                  <div className="text-zinc-400">&gt; FESTIVE_EVENT: Diwali Shopping Rush in 14 days</div>
                  <div className="text-zinc-200 font-semibold">&gt; VELOCITY_SURGE: +58% forecasted for Cooking Oils & Premium Dry Fruits</div>
                  <div className="text-amber-400">&gt; RISK_ASSESSMENT: Stockout projected in 6 days without restock order</div>
                  <div className="text-emerald-400 font-bold">&gt; ESTIMATED_PRESERVED_REVENUE: ₹2,40,000 across 3 categories</div>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-xs text-zinc-400 font-mono">Generated Restock Draft PO #PO-8829</span>
                  <button className="px-4 py-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-all">
                    1-Click Batch Order Dispatch
                  </button>
                </div>
              </div>

              {/* Multi-Channel Festive Campaign Generator */}
              <div className="p-5 rounded-2xl bg-zinc-900/40 border border-white/10 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-white">AI MARKETING STUDIO BROADCAST</span>
                  <span className="text-zinc-400">WhatsApp & Instagram Ready</span>
                </div>

                <div className="p-4 rounded-xl bg-zinc-950 border border-white/10 text-xs font-mono text-zinc-300 space-y-2 leading-relaxed">
                  <div className="text-zinc-500 font-bold">// WhatsApp Broadcast Copy for Loyalty Members</div>
                  <div>
                    "Celebrate Diwali with fresh savings! 🪔 Enjoy flat 15% off on Fortune Sunlite Oil & dry fruit gift boxes at RetailMind Superstore. Show this message at Counter 03 for instant bonus loyalty points! Valid till Sunday."
                  </div>
                </div>
              </div>

            </div>

            {/* AI Model Health & Guardrails */}
            <div className="p-5 rounded-2xl bg-zinc-900/40 border border-white/10 flex flex-col justify-between space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-white mb-1">Human-in-the-Loop Safeguards</h4>
                <p className="text-xs text-zinc-400 mb-4">No autonomous PO ordering without store manager sign-off</p>

                <div className="space-y-3 text-xs font-mono">
                  <div className="p-3 rounded-xl bg-zinc-950 border border-white/10">
                    <span className="text-zinc-500 text-[10px] block">AUDIT RULE</span>
                    <span className="text-white font-semibold">Financial Sign-Off</span>
                    <span className="text-zinc-400 text-[11px] block mt-0.5">POs exceeding ₹10,000 mandate OTP or Admin password</span>
                  </div>

                  <div className="p-3 rounded-xl bg-zinc-950 border border-white/10">
                    <span className="text-zinc-500 text-[10px] block">EXPLAINABILITY</span>
                    <span className="text-white font-semibold">Transparent Weights</span>
                    <span className="text-zinc-400 text-[11px] block mt-0.5">90-day transactions + holiday calendar weights</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono text-zinc-400">
                <span>Model Engine:</span>
                <span className="text-white font-bold">Google Gemini Flash</span>
              </div>
            </div>

          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            SCREEN 5: SMART INVENTORY & STOCK MATRIX
           ───────────────────────────────────────────────────────────── */}
        {activeScreen === 'inventory' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
              <span className="font-bold text-white">CENTRAL STOCK MATRIX (AISLE VISIBILITY)</span>
              <span className="text-zinc-400">Total 4,812 SKUs • Real-Time Barcode Ledger</span>
            </div>

            <div className="rounded-2xl border border-white/10 overflow-hidden bg-zinc-900/40">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-zinc-900 text-zinc-400 border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4">SKU Code</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">Aisle Location</th>
                    <th className="py-3 px-4">Current Stock</th>
                    <th className="py-3 px-4">Safety Level</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-zinc-300">
                  <tr>
                    <td className="py-3 px-4 font-bold text-white">SKU-4821</td>
                    <td className="font-sans font-medium text-white">Amul Taaza Milk 1L</td>
                    <td>Aisle 1B (Chilled)</td>
                    <td className="font-bold text-white">148 Units</td>
                    <td>20 Units</td>
                    <td><span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px]">Healthy</span></td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-white">SKU-4819</td>
                    <td className="font-sans font-medium text-white">Fortune Sunflower Oil 1L</td>
                    <td>Aisle 3A (Oils)</td>
                    <td className="font-bold text-amber-400">14 Units</td>
                    <td>25 Units</td>
                    <td><span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px]">Reorder Triggered</span></td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-white">SKU-4818</td>
                    <td className="font-sans font-medium text-white">Aashirvaad Atta 5kg</td>
                    <td>Aisle 2C (Flour)</td>
                    <td className="font-bold text-white">82 Units</td>
                    <td>15 Units</td>
                    <td><span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px]">Healthy</span></td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-white">SKU-4812</td>
                    <td className="font-sans font-medium text-white">Tata Salt 1kg</td>
                    <td>Aisle 3B (Spices)</td>
                    <td className="font-bold text-white">210 Units</td>
                    <td>30 Units</td>
                    <td><span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px]">Healthy</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
