import React, { useState, useEffect } from 'react';
import { MenuItem, Table, InventoryItem, StaffMember, DietaryType, TableSection, User, Order, AIDemandForecast } from '../types';
import { Plus, Trash2, Edit3, QrCode, Download, Printer, Shield, AlertTriangle, CheckCircle2, XCircle, UserCheck, Clock, BarChart3, UtensilsCrossed, Boxes, Users, LayoutDashboard, ArrowRight } from 'lucide-react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { AnalyticsDashboard } from './AnalyticsDashboard';

interface AdminDashboardProps {
  menu: MenuItem[];
  tables: Table[];
  inventory: InventoryItem[];
  staff: StaffMember[];
  orders: Order[];
  onTriggerAIForecast: () => Promise<AIDemandForecast[]>;
  onAddMenuItem: (item: Partial<MenuItem>) => void;
  onUpdateMenuItem: (id: string, item: Partial<MenuItem>) => void;
  onDeleteMenuItem: (id: string) => void;
  onAddTable: (table: Partial<Table>) => void;
  onDeleteTable: (id: string) => void;
  onUpdateInventory: (id: string, qty: number) => void;
}

const APP_BASE_URL = import.meta.env.VITE_APP_URL || window.location.origin;

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  menu,
  tables,
  inventory,
  staff,
  orders,
  onTriggerAIForecast,
  onAddMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  onAddTable,
  onDeleteTable,
  onUpdateInventory
}) => {
  const [activeTab, setActiveTab] = useState<'analytics' | 'tables_qr' | 'menu' | 'inventory' | 'staff'>('analytics');

  // Menu Modal State
  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [menuForm, setMenuForm] = useState<{
    name: string;
    category: any;
    price: number;
    description: string;
    image: string;
    dietary: DietaryType;
    spiciness: number;
    prepTimeMinutes: number;
  }>({
    name: '',
    category: 'Starters',
    price: 15.0,
    description: '',
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
    dietary: 'veg',
    spiciness: 0,
    prepTimeMinutes: 12
  });

  // Table Modal State
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [tableNumber, setTableNumber] = useState('');
  const [tableCapacity, setTableCapacity] = useState(4);
  const [tableSection, setTableSection] = useState<TableSection>('Main Dining');

  // QR Modal State for individual table
  const [selectedQRTable, setSelectedQRTable] = useState<Table | null>(null);
  const [qrCanvasUrl, setQrCanvasUrl] = useState('');

  // Pending Waiters Management State
  const [pendingWaiters, setPendingWaiters] = useState<User[]>([]);

  const fetchPendingWaiters = async () => {
    try {
      const res = await fetch('/api/auth/pending-waiters');
      const data = await res.json();
      if (res.ok && data.pendingWaiters) {
        setPendingWaiters(data.pendingWaiters);
      }
    } catch (e) {
      console.error('Failed to fetch pending waiters', e);
    }
  };

  useEffect(() => {
    fetchPendingWaiters();
  }, [activeTab]);

  const handleApproveRejectWaiter = async (userId: string, action: 'approve' | 'reject') => {
    try {
      const res = await fetch('/api/auth/approve-waiter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPendingWaiters();
      }
    } catch (e) {
      console.error('Failed to update waiter registration status', e);
    }
  };

  // Generate QR Code for single table view
  useEffect(() => {
    if (selectedQRTable) {
      const targetUrl = `${APP_BASE_URL}?table=${selectedQRTable.tableNumber}`;

      QRCode.toDataURL(targetUrl, { width: 300, margin: 2, color: { dark: '#000000', light: '#ffffff' } }, (err, url) => {
        if (!err) setQrCanvasUrl(url);
      });
    }
  }, [selectedQRTable]);

  // Download single table QR PNG
  const handleDownloadSingleQR = (tbl: Table) => {
    const targetUrl = `${APP_BASE_URL}?table=${tbl.tableNumber}`;

    QRCode.toDataURL(targetUrl, { width: 600, margin: 2 }, (err, url) => {
      if (!err) {
        const link = document.createElement('a');
        link.download = `RestoServe_QR_Table_${tbl.tableNumber}.png`;
        link.href = url;
        link.click();
      }
    });
  };

  // Batch Download ALL Tables QR PDF Sheet
  const handleBatchDownloadQRPDF = async () => {
    const doc = new jsPDF();

    // Header
    doc.setFillColor(20, 20, 20);
    doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(247, 158, 27);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('RestoServe Table QR Placards', 15, 18);
    doc.setFontSize(10);
    doc.setTextColor(200, 200, 200);
    doc.text('Printable Table Placement Sheet • Scan to Order', 15, 25);

    let x = 15;
    let y = 40;
    const qrWidth = 50;

    for (let i = 0; i < tables.length; i++) {
      const tbl = tables[i];
      const targetUrl = `${APP_BASE_URL}?table=${tbl.tableNumber}`;
      const qrDataUrl = await QRCode.toDataURL(targetUrl, { width: 300, margin: 1 });

      // Card box
      doc.setDrawColor(200, 200, 200);
      doc.setFillColor(250, 250, 250);
      doc.roundedRect(x, y, 80, 95, 4, 4, 'FD');

      // Add QR Image
      doc.addImage(qrDataUrl, 'PNG', x + 15, y + 10, qrWidth, qrWidth);

      // Label Text
      doc.setTextColor(20, 20, 20);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(`TABLE ${tbl.tableNumber}`, x + 40, y + 70, { align: 'center' });

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(`${tbl.section} • Seats ${tbl.capacity}`, x + 40, y + 78, { align: 'center' });
      doc.text('Scan for Digital Menu & Split Pay', x + 40, y + 85, { align: 'center' });

      // Layout columns
      x += 95;
      if (x > 150) {
        x = 15;
        y += 105;
        if (y > 220 && i < tables.length - 1) {
          doc.addPage();
          y = 20;
        }
      }
    }

    doc.save('RestoServe_All_Tables_QR_Sheet.pdf');
  };

  const handleSaveMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMenuItem) {
      onUpdateMenuItem(editingMenuItem.id, menuForm);
    } else {
      onAddMenuItem({ ...menuForm, isAvailable: true, rating: 4.8, popular: false });
    }
    setIsMenuModalOpen(false);
    setEditingMenuItem(null);
  };

  const handleSaveTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNumber) return;
    onAddTable({
      tableNumber,
      capacity: tableCapacity,
      section: tableSection,
      status: 'available'
    });
    setTableNumber('');
    setIsTableModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F3F0EE] text-[#141413] p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-6">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className="w-full md:w-64 shrink-0 space-y-4">
          <div className="mc-card p-5 bg-[#141413] text-[#F3F0EE] rounded-3xl space-y-2 border border-[#141413]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F79E1B] text-[#141413] flex items-center justify-center font-bold">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm mc-headline text-[#F3F0EE]">Admin Control</h2>
                <span className="text-[10px] text-[#A0A0A0]">Hotel Procedures & Ops</span>
              </div>
            </div>
          </div>

          {/* Sidebar Menu Items */}
          <nav className="mc-card p-3 bg-white border border-[#141413]/10 rounded-3xl space-y-1.5 shadow-xs">
            {[
              { id: 'analytics', label: 'Real-time Ops Analytics', icon: BarChart3, highlight: true },
              { id: 'tables_qr', label: 'Tables & QR Codes', icon: QrCode, count: tables.length },
              { id: 'menu', label: 'Digital Menu Items', icon: UtensilsCrossed, count: menu.length },
              { id: 'inventory', label: 'Live Inventory Stock', icon: Boxes, count: inventory.length },
              { id: 'staff', label: 'Staff Roster & Efficiency', icon: Users, count: staff.length }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full p-3 rounded-2xl text-xs font-bold transition flex items-center justify-between gap-3 ${
                    isActive
                      ? 'bg-[#141413] text-[#F3F0EE] shadow-xs'
                      : 'text-[#696969] hover:bg-[#F3F0EE] hover:text-[#141413]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#F79E1B]' : 'text-[#696969]'}`} />
                    <span className="truncate">{tab.label}</span>
                  </div>
                  {tab.count !== undefined && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                      isActive ? 'bg-[#CF4500] text-white' : 'bg-[#F3F0EE] text-[#141413]'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* QR Sheet Quick Export */}
          <div className="mc-card p-4 bg-[#FCFBFA] border border-[#141413]/10 rounded-3xl space-y-2">
            <span className="text-[11px] font-bold text-[#141413] block">Batch QR Placards</span>
            <p className="text-[10px] text-[#696969]">Export high-res printable table QR codes sheet.</p>
            <button
              onClick={handleBatchDownloadQRPDF}
              className="w-full mc-btn-secondary text-xs py-2"
            >
              <Printer className="w-3.5 h-3.5 text-[#F79E1B]" />
              <span>Download All QR Sheet (PDF)</span>
            </button>
          </div>
        </aside>

        {/* MAIN DASHBOARD CONTENT AREA */}
        <main className="flex-1 min-w-0">
          
          {/* VIEW 1: REAL-TIME OPERATIONAL ANALYTICS (DEFAULT) */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              {/* Pending Waiter Approvals Alert Banner */}
              {pendingWaiters.length > 0 && (
                <div className="bg-amber-50/90 border border-amber-300 rounded-3xl p-5 space-y-3 shadow-xs animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                        {pendingWaiters.length}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-[#141413]">Pending Staff Account Approvals</h4>
                        <p className="text-[11px] text-[#696969]">{pendingWaiters.length} staff registration(s) awaiting your review</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveTab('staff')}
                      className="text-[11px] font-bold text-[#CF4500] hover:underline flex items-center gap-1"
                    >
                      <span>View All in Staff Section</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pendingWaiters.slice(0, 4).map((pw) => (
                      <div key={pw.id} className="bg-white border border-amber-200 p-3.5 rounded-2xl flex items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-[#141413] text-[#F79E1B] flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                            {pw.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-[#141413] truncate">{pw.name}</div>
                            <div className="text-[11px] text-[#696969] truncate">{pw.email}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleApproveRejectWaiter(pw.id, 'approve')}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] shadow-xs flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => handleApproveRejectWaiter(pw.id, 'reject')}
                            className="px-2.5 py-1.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-800 font-bold text-[11px] flex items-center gap-1"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <AnalyticsDashboard
                orders={orders}
                menu={menu}
                inventory={inventory}
                staff={staff}
                onTriggerAIForecast={onTriggerAIForecast}
              />
            </div>
          )}

          {/* VIEW 2: TABLES & QR CODES */}
          {activeTab === 'tables_qr' && (
            <div className="space-y-6">
              <div className="mc-card p-6 bg-[#FCFBFA] border border-[#141413]/10 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold mc-headline text-[#141413]">Dining Tables & QR Code Generator</h3>
                  <p className="text-xs text-[#696969]">Unique table QR codes dynamically route customer devices to their active table menu.</p>
                </div>
                <button
                  onClick={() => setIsTableModalOpen(true)}
                  className="mc-btn-primary text-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Table</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {tables.map((tbl) => (
                  <div key={tbl.id} className="mc-card p-5 bg-white border border-[#141413]/10 space-y-3 relative hover:shadow-md transition">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-lg font-bold text-[#141413] font-mono">{tbl.tableNumber}</span>
                        <span className="text-[11px] text-[#696969] block">{tbl.section}</span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          tbl.status === 'occupied'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        }`}
                      >
                        {tbl.status}
                      </span>
                    </div>

                    <div className="text-xs text-[#696969]">Capacity: <span className="font-bold text-[#141413]">{tbl.capacity} Persons</span></div>

                    <div className="pt-3 border-t border-[#141413]/10 flex items-center justify-between gap-2">
                      <button
                        onClick={() => setSelectedQRTable(tbl)}
                        className="mc-btn-secondary text-[11px] py-1.5 px-3 flex-1"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#CF4500]" />
                        <span>View QR</span>
                      </button>
                      <button
                        onClick={() => handleDownloadSingleQR(tbl)}
                        className="p-2 rounded-full bg-[#F3F0EE] hover:bg-[#141413]/10 text-[#141413]"
                        title="Download PNG QR"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteTable(tbl.id)}
                        className="p-2 rounded-full bg-red-50 hover:bg-red-100 text-red-600"
                        title="Delete Table"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 3: DIGITAL MENU ITEMS */}
          {activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="mc-card p-6 bg-[#FCFBFA] border border-[#141413]/10 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold mc-headline text-[#141413]">Digital Menu Directory</h3>
                  <p className="text-xs text-[#696969]">Add new gourmet offerings, edit dish prices, or toggle out-of-stock items.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingMenuItem(null);
                    setIsMenuModalOpen(true);
                  }}
                  className="mc-btn-primary text-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Dish</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {menu.map((item) => (
                  <div key={item.id} className="mc-card p-4 bg-white border border-[#141413]/10 flex items-start gap-4">
                    <img src={item.image} alt={item.name} className="w-20 h-20 rounded-2xl object-cover bg-[#F3F0EE] border border-[#141413]/10" />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="font-bold text-xs text-[#141413] truncate">{item.name}</h4>
                        <span className="font-mono text-xs font-bold text-[#CF4500]">₹{item.price.toFixed(2)}</span>
                      </div>
                      <p className="text-[11px] text-[#696969]">{item.category}</p>

                      <div className="pt-2 flex items-center justify-between">
                        <button
                          onClick={() => onUpdateMenuItem(item.id, { isAvailable: !item.isAvailable })}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.isAvailable
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {item.isAvailable ? 'In Stock' : 'Out of Stock'}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingMenuItem(item);
                              setMenuForm({
                                name: item.name,
                                category: item.category,
                                price: item.price,
                                description: item.description,
                                image: item.image,
                                dietary: item.dietary,
                                spiciness: item.spiciness,
                                prepTimeMinutes: item.prepTimeMinutes
                              });
                              setIsMenuModalOpen(true);
                            }}
                            className="p-1.5 rounded-full bg-[#F3F0EE] text-[#141413]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteMenuItem(item.id)}
                            className="p-1.5 rounded-full bg-red-50 text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 4: LIVE INVENTORY STOCK */}
          {activeTab === 'inventory' && (
            <div className="space-y-6">
              <div className="mc-card p-6 bg-[#FCFBFA] border border-[#141413]/10">
                <h3 className="text-lg font-bold mc-headline text-[#141413]">Raw Ingredients Inventory</h3>
                <p className="text-xs text-[#696969]">Monitor raw stock levels to prevent stockouts during peak operational shifts.</p>
              </div>

              <div className="mc-card bg-white border border-[#141413]/10 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#141413] text-[#F3F0EE] uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="p-3.5">Ingredient Name</th>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">Stock Level</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Cost / Unit</th>
                      <th className="p-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141413]/10">
                    {inventory.map((inv) => {
                      const isLow = inv.quantity <= inv.minThreshold;
                      return (
                        <tr key={inv.id} className="hover:bg-[#F3F0EE]/50 transition">
                          <td className="p-3.5 font-bold text-[#141413]">{inv.name}</td>
                          <td className="p-3.5 text-[#696969]">{inv.category}</td>
                          <td className="p-3.5 font-mono font-bold text-[#CF4500]">
                            {inv.quantity} {inv.unit}
                          </td>
                          <td className="p-3.5">
                            {isLow ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-bold flex items-center gap-1 w-fit">
                                <AlertTriangle className="w-3 h-3" />
                                <span>Low Stock</span>
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                Healthy
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 font-mono text-[#141413]">₹{inv.costPerUnit.toFixed(2)}</td>
                          <td className="p-3.5 text-right">
                            <button
                              onClick={() => onUpdateInventory(inv.id, inv.quantity + 10)}
                              className="mc-btn-primary text-[11px] py-1 px-3"
                            >
                              + Restock 10
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 5: STAFF ROSTER & WAITER APPROVALS */}
          {activeTab === 'staff' && (
            <div className="space-y-6">
              {/* PENDING WAITER REGISTRATION APPROVALS */}
              <div className="bg-amber-50/80 border border-amber-200/80 rounded-3xl p-5 space-y-3.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      {pendingWaiters.length}
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-[#141413]">Pending Staff Account Approvals</h4>
                      <p className="text-[11px] text-[#696969]">Review and authorize new staff account requests.</p>
                    </div>
                  </div>
                  <button
                    onClick={fetchPendingWaiters}
                    className="text-[11px] font-bold text-[#CF4500] hover:underline"
                  >
                    Refresh Pending List
                  </button>
                </div>

                {pendingWaiters.length === 0 ? (
                  <div className="text-xs text-[#696969] bg-white/80 p-3.5 rounded-2xl border border-amber-200/50 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    <span>No pending staff account requests at this time. All staff accounts are approved.</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pendingWaiters.map((pw) => (
                      <div key={pw.id} className="bg-white border border-amber-200 p-4 rounded-2xl flex items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#141413] text-[#F79E1B] flex items-center justify-center font-bold text-xs shadow-xs">
                            {pw.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-xs text-[#141413]">{pw.name}</div>
                            <div className="text-[11px] text-[#696969]">{pw.email}</div>
                            <span className="inline-block mt-0.5 px-2 py-0.2 bg-amber-100 text-amber-800 font-bold rounded-full text-[9px]">
                              Pending Staff Access
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleApproveRejectWaiter(pw.id, 'approve')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold text-xs hover:bg-emerald-800 transition flex items-center gap-1 shadow-xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => handleApproveRejectWaiter(pw.id, 'reject')}
                            className="px-3 py-1.5 rounded-xl bg-red-100 text-red-800 font-bold text-xs hover:bg-red-200 transition flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mc-card p-6 bg-[#FCFBFA] border border-[#141413]/10">
                <h3 className="text-lg font-bold mc-headline text-[#141413]">Active Staff Roster & Efficiency</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {staff.map((st) => (
                  <div key={st.id} className="mc-card p-5 bg-white border border-[#141413]/10 space-y-3">
                    <div className="flex items-center gap-3">
                      <img src={st.avatar} alt={st.name} className="w-12 h-12 rounded-full object-cover border-2 border-[#141413]/10" />
                      <div>
                        <h4 className="font-bold text-xs text-[#141413]">{st.name}</h4>
                        <p className="text-[10px] text-[#CF4500] uppercase font-bold tracking-wider">{st.role}</p>
                      </div>
                    </div>

                    <div className="p-3 bg-[#F3F0EE] rounded-2xl text-xs space-y-1">
                      <div className="flex justify-between text-[#696969]">
                        <span>Orders Handled</span>
                        <span className="font-bold text-[#141413]">{st.ordersHandledToday}</span>
                      </div>
                      <div className="flex justify-between text-[#696969]">
                        <span>Efficiency Score</span>
                        <span className="font-bold text-emerald-700">{st.efficiencyRating}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </main>
      </div>

      {/* SINGLE QR MODAL */}
      {selectedQRTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-xs">
          <div className="bg-[#FCFBFA] border border-[#141413]/10 rounded-3xl p-6 max-w-sm w-full text-center space-y-4">
            <h3 className="text-lg font-bold mc-headline text-[#141413]">Table {selectedQRTable.tableNumber} QR Code</h3>
            <p className="text-xs text-[#696969]">{selectedQRTable.section} • Capacity {selectedQRTable.capacity} Persons</p>

            {qrCanvasUrl && (
              <div className="p-4 bg-white border border-[#141413]/10 rounded-2xl inline-block shadow-md">
                <img src={qrCanvasUrl} alt="Table QR" className="w-48 h-48 mx-auto" />
              </div>
            )}

            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => handleDownloadSingleQR(selectedQRTable)}
                className="mc-btn-primary text-xs py-2 px-4"
              >
                Download PNG
              </button>
              <button
                onClick={() => setSelectedQRTable(null)}
                className="mc-btn-secondary text-xs py-2 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD TABLE MODAL */}
      {isTableModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-xs">
          <div className="bg-[#FCFBFA] border border-[#141413]/10 rounded-3xl p-6 max-w-sm w-full space-y-4">
            <h3 className="text-lg font-bold mc-headline text-[#141413]">Add Dining Table</h3>
            <form onSubmit={handleSaveTable} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#141413] mb-1">Table Number (e.g. T09)</label>
                <input
                  type="text"
                  required
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="T09"
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl p-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#141413] mb-1">Seating Capacity</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={20}
                  value={tableCapacity}
                  onChange={(e) => setTableCapacity(Number(e.target.value))}
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl p-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#141413] mb-1">Dining Section</label>
                <select
                  value={tableSection}
                  onChange={(e) => setTableSection(e.target.value as TableSection)}
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl p-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                >
                  <option value="Main Dining">Main Dining</option>
                  <option value="Patio Terrace">Patio Terrace</option>
                  <option value="VIP Lounge">VIP Lounge</option>
                  <option value="Bar Section">Bar Section</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 mc-btn-primary text-xs py-2.5"
                >
                  Save Table
                </button>
                <button
                  type="button"
                  onClick={() => setIsTableModalOpen(false)}
                  className="mc-btn-secondary text-xs py-2.5 px-4"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT MENU MODAL */}
      {isMenuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-xs">
          <div className="bg-[#FCFBFA] border border-[#141413]/10 rounded-3xl p-6 max-w-md w-full space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mc-headline text-[#141413]">{editingMenuItem ? 'Edit Menu Item' : 'Add New Menu Item'}</h3>
            <form onSubmit={handleSaveMenuItem} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#141413] mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={menuForm.name}
                  onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl p-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#141413] mb-1">Price (₹)</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={menuForm.price}
                    onChange={(e) => setMenuForm({ ...menuForm, price: Number(e.target.value) })}
                    className="w-full bg-white border border-[#141413]/15 rounded-2xl p-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#141413] mb-1">Category</label>
                  <select
                    value={menuForm.category}
                    onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value as any })}
                    className="w-full bg-white border border-[#141413]/15 rounded-2xl p-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                  >
                    {['Starters', 'Main Course', 'Wood-fired Pizza', 'Pastas & Bowls', 'Desserts', 'Artisanal Beverages'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#141413] mb-1">Description</label>
                <textarea
                  required
                  rows={2}
                  value={menuForm.description}
                  onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl p-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#141413] mb-1">Image Unsplash URL</label>
                <input
                  type="text"
                  value={menuForm.image}
                  onChange={(e) => setMenuForm({ ...menuForm, image: e.target.value })}
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl p-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 mc-btn-primary text-xs py-2.5"
                >
                  Save Dish
                </button>
                <button
                  type="button"
                  onClick={() => setIsMenuModalOpen(false)}
                  className="mc-btn-secondary text-xs py-2.5 px-4"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
