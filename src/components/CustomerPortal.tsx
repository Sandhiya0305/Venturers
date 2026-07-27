import React, { useState, useEffect } from 'react';
import { MenuItem, Order, OrderItem, DietaryType, WaiterCallType } from '../types';
import { Search, Filter, Plus, Minus, ShoppingBag, Bell, Droplets, Receipt, Clock, Flame, Sparkles, Check, ChevronRight, AlertCircle, ArrowRight, Download, Star, MessageSquareHeart, X, Utensils } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { playNotificationSound } from '../utils/sound';

interface CustomerPortalProps {
  menu: MenuItem[];
  selectedTable: string;
  activeOrder?: Order;
  onPlaceOrder: (items: any[], notes?: string) => void;
  onRequestWaiterCall: (type: WaiterCallType, notes?: string) => void;
  onOpenPaymentModal: (order: Order) => void;
  onOpenAIPairing: (cartItems: any[]) => void;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  menu,
  selectedTable,
  activeOrder,
  onPlaceOrder,
  onRequestWaiterCall,
  onOpenPaymentModal,
  onOpenAIPairing
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | DietaryType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<{ item: MenuItem; quantity: number; notes: string; spiceLevel: number }[]>([]);
  const [callSuccessMsg, setCallSuccessMsg] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [tableNotes, setTableNotes] = useState('');
  const [selectedDishDetail, setSelectedDishDetail] = useState<MenuItem | null>(null);

  // Automatically remove items from customer's cart if deleted from DB by Admin
  useEffect(() => {
    setCart((prevCart) => prevCart.filter((c) => menu.some((m) => m.id === c.item.id)));
  }, [menu]);

  // Review & Feedback State
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [reviewService, setReviewService] = useState(5);
  const [reviewAmbience, setReviewAmbience] = useState(5);
  const [reviewStaff, setReviewStaff] = useState(5);
  const [reviewFood, setReviewFood] = useState(5);
  const [reviewComments, setReviewComments] = useState('');
  const [reviewName, setReviewName] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewToast, setReviewToast] = useState('');

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingReview(true);
    try {
      await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: selectedTable,
          serviceRating: reviewService,
          ambienceRating: reviewAmbience,
          staffRating: reviewStaff,
          foodRating: reviewFood,
          comments: reviewComments,
          customerName: reviewName || 'Dining Guest',
          orderId: activeOrder?.id
        })
      });
      setIsReviewOpen(false);
      playNotificationSound('success');
      setReviewToast('Thank you! Your feedback has been submitted to Management.');
      setTimeout(() => setReviewToast(''), 5000);
      setReviewComments('');
    } catch (err) {
      console.error('Error submitting review:', err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const categories = ['All', 'Starters', 'Main Course', 'Wood-fired Pizza', 'Pastas & Bowls', 'Desserts', 'Artisanal Beverages'];

  const filteredMenu = menu.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesDietary = dietaryFilter === 'all' || item.dietary === dietaryFilter;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesDietary && matchesSearch;
  });

  const addToCart = (item: MenuItem) => {
    if (!item.isAvailable) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        return prev.map((c) => (c.item.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { item, quantity: 1, notes: '', spiceLevel: item.spiciness }];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map((c) => (c.item.id === itemId ? { ...c, quantity: c.quantity - 1 } : c));
      }
      return prev.filter((c) => c.item.id !== itemId);
    });
  };

  const handleDownloadBillPDF = (orderToDownload?: Order) => {
    const doc = new jsPDF();
    const currentOrder = orderToDownload || activeOrder;
    
    // Header banner
    doc.setFillColor(20, 20, 19);
    doc.rect(0, 0, 210, 36, 'F');
    
    doc.setTextColor(247, 158, 27);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('RestoServe Fine Dining', 15, 18);
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`OFFICIAL DIGITAL INVOICE & TAX RECEIPT • TABLE ${selectedTable}`, 15, 28);

    let y = 48;
    doc.setTextColor(20, 20, 19);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    const orderNum = currentOrder ? currentOrder.id.slice(-6).toUpperCase() : Date.now().toString().slice(-6);
    doc.text(`Receipt No: RS-${orderNum}`, 15, y);
    doc.text(`Date & Time: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, 115, y);
    
    y += 8;
    doc.setFont('helvetica', 'normal');
    doc.text(`Table Location: Main Dining Area (${selectedTable})`, 15, y);
    doc.text(`Payment Status: ${currentOrder?.isPaid ? 'PAID / SETTLED' : 'PENDING PAYMENT'}`, 115, y);
    
    y += 10;
    doc.setDrawColor(200, 200, 200);
    doc.line(15, y, 195, y);
    
    y += 8;
    // Column Headers
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Item Description', 15, y);
    doc.text('Qty', 110, y);
    doc.text('Unit Price', 135, y);
    doc.text('Total', 170, y);
    
    y += 4;
    doc.line(15, y, 195, y);
    doc.setFont('helvetica', 'normal');

    let subtotal = 0;
    const itemsList = currentOrder ? currentOrder.items : cart.map(c => ({
      menuItem: c.item,
      quantity: c.quantity,
      price: c.item.price
    }));

    if (itemsList.length === 0) {
      y += 10;
      doc.text('No items ordered yet in current dining session.', 15, y);
    } else {
      itemsList.forEach((it: any) => {
        y += 8;
        const itemName = it.menuItem ? it.menuItem.name : 'Gourmet Selection';
        const qty = it.quantity || 1;
        const price = it.price || (it.menuItem ? it.menuItem.price : 0);
        const itemTotal = price * qty;
        subtotal += itemTotal;

        doc.text(itemName.substring(0, 42), 15, y);
        doc.text(String(qty), 112, y);
        doc.text(`₹${price.toFixed(2)}`, 135, y);
        doc.text(`₹${itemTotal.toFixed(2)}`, 170, y);
      });
    }

    y += 10;
    doc.line(15, y, 195, y);
    y += 8;

    const tax = subtotal * 0.10;
    const grandTotal = subtotal + tax;

    doc.text(`Subtotal:`, 135, y);
    doc.text(`₹${subtotal.toFixed(2)}`, 170, y);
    y += 6;
    doc.text(`Sales Tax / Service (10%):`, 135, y);
    doc.text(`₹${tax.toFixed(2)}`, 170, y);
    y += 8;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Grand Total:`, 135, y);
    doc.text(`₹${grandTotal.toFixed(2)}`, 170, y);

    y += 24;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text('Thank you for dining with RestoServe Fine Cuisine!', 105, y, { align: 'center' });
    doc.text('This digital bill is auto-verified via Table QR session.', 105, y + 5, { align: 'center' });

    doc.save(`RestoServe_Digital_Bill_Table_${selectedTable}.pdf`);
  };

  const handleCallService = (type: WaiterCallType) => {
    onRequestWaiterCall(type);
    playNotificationSound('ping');
    const labels: Record<WaiterCallType, string> = {
      call_waiter: 'Staff requested to table!',
      request_water: 'Fresh water requested!',
      request_bill: 'Bill request sent to floor manager!',
      clean_table: 'Table clean request placed!'
    };
    setCallSuccessMsg(labels[type]);
    setTimeout(() => setCallSuccessMsg(''), 4000);
  };

  const cartSubtotal = cart.reduce((acc, curr) => acc + curr.item.price * curr.quantity, 0);
  const cartTax = cartSubtotal * 0.1;
  const cartTotal = cartSubtotal + cartTax;

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const orderItems = cart.map((c) => ({
      menuItemId: c.item.id,
      name: c.item.name,
      price: c.item.price,
      quantity: c.quantity,
      specialRequest: c.notes,
      spicinessLevel: c.spiceLevel
    }));
    onPlaceOrder(orderItems, tableNotes);
    playNotificationSound('chime');
    setCart([]);
    setIsCartOpen(false);
  };

  return (
    <main role="main" aria-label="Customer Dining Portal" className="min-h-screen bg-[#F3F0EE] text-[#141413] pb-32 pt-4">
      {/* Table Banner Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mc-card p-6 sm:p-8 bg-[#FCFBFA] relative overflow-hidden mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#141413] text-[#F3F0EE]">
                  Table {selectedTable}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold mc-headline text-[#141413]">
                Welcome to RestoServe
              </h1>
            </div>

            {/* Quick Service Action Pills */}
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <button
                onClick={() => handleCallService('request_water')}
                className="mc-btn-secondary text-xs"
              >
                <Droplets className="w-3.5 h-3.5 text-cyan-600" />
                <span>Water</span>
              </button>
              <button
                onClick={() => handleCallService('call_waiter')}
                className="mc-btn-secondary text-xs"
              >
                <Bell className="w-3.5 h-3.5 text-amber-600" />
                <span>Call Staff</span>
              </button>
              <button
                onClick={() => handleCallService('request_bill')}
                className="mc-btn-secondary text-xs"
              >
                <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                <span>Request Bill</span>
              </button>
              <button
                onClick={() => setIsReviewOpen(true)}
                className="mc-btn-secondary text-xs border-[#141413]/20 hover:border-[#141413]"
                title="Rate Dining Experience & Review Staff, Ambience & Food"
              >
                <MessageSquareHeart className="w-3.5 h-3.5 text-rose-600" />
                <span>Rate Experience</span>
              </button>
            </div>
          </div>

          {callSuccessMsg && (
            <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 flex items-center gap-2 animate-in fade-in">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{callSuccessMsg}</span>
            </div>
          )}

          {reviewToast && (
            <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-900 flex items-center gap-2 animate-in fade-in font-medium shadow-xs">
              <Star className="w-4 h-4 text-rose-600 fill-rose-600" />
              <span>{reviewToast}</span>
            </div>
          )}
        </div>

        {/* Active Order Progress Stepper */}
        {activeOrder && (
          <div className="mb-8 mc-card p-6 bg-white border border-[#141413]/10 shadow-sm relative overflow-hidden space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#696969] flex items-center gap-1.5">
                </span>
                <h3 className="text-xl font-bold mc-headline text-[#141413]">Live Kitchen & Delivery Tracker</h3>
              </div>
              <div className="text-left sm:text-right bg-[#F3F0EE] px-4 py-2 rounded-2xl border border-[#141413]/5">
                <span className="text-[10px] uppercase font-bold text-[#696969]">Total Bill Amount</span>
                <p className="text-xl font-bold font-mono text-[#CF4500]">₹{activeOrder.totalAmount.toFixed(2)}</p>
              </div>
            </div>

            {/* Dynamic Status Explanation Banner */}
            <div className={`p-4 rounded-2xl border flex items-center gap-3 ${
              activeOrder.status === 'ready'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 animate-pulse'
                : activeOrder.status === 'cooking'
                ? 'bg-blue-50 border-blue-200 text-blue-900'
                : activeOrder.status === 'served'
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}>
              <div className="w-10 h-10 rounded-xl bg-white/80 border border-current/20 flex items-center justify-center shrink-0">
                {activeOrder.status === 'ready' ? (
                  <Sparkles className="w-5 h-5 text-emerald-600 animate-spin" />
                ) : activeOrder.status === 'cooking' ? (
                  <Flame className="w-5 h-5 text-blue-600 animate-bounce" />
                ) : activeOrder.status === 'served' ? (
                  <Check className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Clock className="w-5 h-5 text-amber-600" />
                )}
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-xs uppercase tracking-wider">
                  Status: {activeOrder.status === 'ready' ? 'Ready to Serve!' : activeOrder.status === 'cooking' ? 'Preparing in Kitchen' : activeOrder.status === 'served' ? 'Delivered to Table' : 'Order Received'}
                </h4>
                <p className="text-xs font-medium mt-0.5">
                  {activeOrder.status === 'pending' && 'Order sent directly to Waiter Floor Station & Kitchen KDS.'}
                  {activeOrder.status === 'cooking' && 'Chef Dave & Kitchen Crew are preparing your dishes.'}
                  {activeOrder.status === 'ready' && 'Your food is hot & ready! Waiter is bringing it to Table ' + selectedTable + ' right now.'}
                  {activeOrder.status === 'served' && 'Delivered to Table ' + selectedTable + '. Bon Appétit! Enjoy your food.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center text-xs pt-2">
              {[
                { key: 'pending', label: 'Received', desc: 'Sent to Kitchen' },
                { key: 'cooking', label: 'Preparing', desc: 'In Oven / Grill' },
                { key: 'ready', label: 'Ready', desc: 'On Hot Counter' },
                { key: 'served', label: 'Delivered', desc: 'Bon Appétit!' }
              ].map((step, idx) => {
                const stepOrder = ['pending', 'cooking', 'ready', 'served', 'paid'];
                const currentIdx = stepOrder.indexOf(activeOrder.status);
                const isDone = currentIdx >= idx;
                const isCurrent = currentIdx === idx;

                return (
                  <div key={step.key} className="flex flex-col items-center">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold mb-1 transition ${
                        isCurrent
                          ? 'bg-[#CF4500] text-white ring-4 ring-[#CF4500]/20 animate-pulse'
                          : isDone
                          ? 'bg-[#141413] text-[#F3F0EE]'
                          : 'bg-[#F3F0EE] text-[#696969]'
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" aria-hidden="true" /> : idx + 1}
                    </div>
                    <span className={`font-bold text-[11px] ${isDone ? 'text-[#141413]' : 'text-[#696969]'}`}>{step.label}</span>
                    <span className="text-[10px] text-[#696969] hidden sm:inline">{step.desc}</span>
                  </div>
                );
              })}
            </div>

            {/* Ordered Dish Pills Summary */}
            <div className="pt-3 border-t border-[#141413]/10">
              <span className="text-[11px] font-bold text-[#696969] block mb-2">Dishes in this Order ({activeOrder.items.length}):</span>
              <div className="flex flex-wrap gap-2">
                {activeOrder.items.map((it, idx) => (
                  <span key={idx} className="px-3 py-1 bg-[#F3F0EE] border border-[#141413]/10 rounded-full text-xs font-medium text-[#141413] flex items-center gap-1.5">
                    <span className="font-bold text-[#CF4500]">{it.quantity}x</span>
                    <span>{it.name}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#141413]/10 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#696969]">
                Ordered at {new Date(activeOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownloadBillPDF(activeOrder)}
                  className="mc-btn-secondary text-xs"
                >
                  <Download className="w-3.5 h-3.5 text-[#CF4500]" />
                  <span>Download Bill (PDF)</span>
                </button>
                <button
                  onClick={() => onOpenPaymentModal(activeOrder)}
                  className="mc-btn-orange text-xs"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Pay / Split Bill (₹{activeOrder.totalAmount.toFixed(2)})</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search & Dietary Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#696969] absolute left-4 top-3.5" />
            <input
              type="text"
              placeholder="Search gourmet steak, burrata, wood-fired pizza..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-[#141413]/15 rounded-full pl-11 pr-4 py-3 text-xs text-[#141413] placeholder-[#696969] focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div className="relative inline-block">
            <label htmlFor="dietary-filter-select" className="sr-only">Filter by dietary preference</label>
            <select
              id="dietary-filter-select"
              value={dietaryFilter}
              onChange={(e) => setDietaryFilter(e.target.value as any)}
              aria-label="Filter by dietary preference"
              className="bg-white border border-[#141413]/15 text-[#141413] text-xs font-bold py-3 pl-4 pr-9 rounded-full focus:outline-none focus:ring-2 focus:ring-[#141413] appearance-none cursor-pointer shadow-xs"
            >
              <option value="all">All Dietary Preferences</option>
              <option value="veg">Vegetarian</option>
              <option value="non-veg">Non-Vegetarian</option>
              <option value="vegan">Vegan</option>
            </select>
            <Filter className="w-3.5 h-3.5 text-[#696969] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition border ${
                selectedCategory === cat
                  ? 'bg-[#141413] text-[#F3F0EE] border-[#141413]'
                  : 'bg-white text-[#696969] border-[#141413]/10 hover:border-[#141413]/30'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Menu Items Grid - 2 dishes per row on mobile for optimized responsive accessibility */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-3 sm:gap-6">
          {filteredMenu.map((item) => {
            const inCart = cart.find((c) => c.item.id === item.id);

            return (
              <div
                key={item.id}
                className="mc-card p-3 sm:p-5 bg-white border border-[#141413]/10 flex flex-col justify-between hover:shadow-lg transition duration-200 relative"
              >
                <div>
                  {/* Circular Image Crop */}
                  <div className="relative w-full flex justify-center my-1 sm:my-2 cursor-pointer group" onClick={() => setSelectedDishDetail(item)}>
                    <div className="w-24 h-24 sm:w-36 sm:h-36 rounded-full overflow-hidden border-2 border-[#141413]/10 shadow-xs relative bg-[#F3F0EE]">
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80';
                        }}
                        className="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                      />
                      {!item.isAvailable && (
                        <div className="absolute inset-0 bg-[#141413]/70 backdrop-blur-xs flex items-center justify-center p-1 text-center">
                          <span className="text-[9px] sm:text-[10px] font-bold text-white uppercase tracking-wider">Out of Stock</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Eyebrow & Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-1 mt-2 sm:mt-4 mb-1">
                    <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-[#CF4500] flex items-center gap-1 truncate max-w-[65%]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#CF4500] shrink-0"></span>
                      <span className="truncate">{item.category}</span>
                    </span>
                    <span className="text-[10px] sm:text-xs font-mono font-bold text-[#141413] bg-[#F3F0EE] px-1.5 sm:px-2 py-0.5 rounded-full">
                      ₹{item.price.toFixed(2)}
                    </span>
                  </div>

                  <h3
                    onClick={() => setSelectedDishDetail(item)}
                    className="text-xs sm:text-base font-bold mc-headline text-[#141413] leading-snug line-clamp-2 cursor-pointer hover:text-[#CF4500] transition"
                  >
                    {item.name}
                  </h3>

                  <div onClick={() => setSelectedDishDetail(item)} className="cursor-pointer group/desc mt-0.5 sm:mt-1 mb-2 sm:mb-3">
                    <p className="text-[10px] sm:text-xs text-[#696969] mc-body line-clamp-2 group-hover/desc:text-[#141413] transition">
                      {item.description}
                    </p>
                    <span className="text-[9px] sm:text-[10px] font-bold text-[#CF4500] hover:underline flex items-center gap-0.5 mt-0.5">
                      <span>Tap for full description</span>
                      <ChevronRight className="w-2.5 h-2.5" />
                    </span>
                  </div>
                </div>

                {/* Bottom Add / Quantity Controls */}
                <div className="pt-2 sm:pt-3 border-t border-[#141413]/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-1.5">
                  <span className="text-[9px] sm:text-[11px] text-[#696969] flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#696969]" aria-hidden="true" />
                    <span>{item.prepTimeMinutes}m</span>
                  </span>

                  {item.isAvailable ? (
                    inCart ? (
                      <div className="flex items-center justify-between sm:justify-start gap-1 bg-[#F3F0EE] p-0.5 sm:p-1 rounded-full">
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white text-[#141413] border border-[#141413]/10 flex items-center justify-center shrink-0"
                        >
                          <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                        <span className="text-[10px] sm:text-xs font-bold text-[#141413] px-1">{inCart.quantity}</span>
                        <button
                          onClick={() => addToCart(item)}
                          className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#141413] text-[#F3F0EE] flex items-center justify-center shrink-0"
                        >
                          <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addToCart(item)}
                        className="mc-btn-primary text-[10px] sm:text-xs py-1 sm:py-1.5 px-2.5 sm:px-4 justify-center"
                      >
                        <span>Add Dish</span>
                      </button>
                    )
                  ) : (
                    <span className="text-[10px] sm:text-xs text-[#696969] font-bold italic">Unavailable</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Bottom Cart Bar */}
      {cart.length > 0 && (
        <div className="fixed bottom-6 left-4 right-4 max-w-xl mx-auto z-40 bg-[#141413] text-[#F3F0EE] rounded-full p-3 pl-5 shadow-2xl flex items-center justify-between gap-4 animate-in slide-in-from-bottom duration-300">
          <div className="flex items-center gap-3">
            <div className="relative">
              <ShoppingBag className="w-5 h-5 text-[#F79E1B]" />
              <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#CF4500] text-white font-bold text-[10px] flex items-center justify-center">
                {cart.reduce((a, b) => a + b.quantity, 0)}
              </span>
            </div>
            <div>
              <p className="text-[11px] text-[#D1CDC7]">Cart Total (Table {selectedTable})</p>
              <p className="text-base font-bold font-mono text-white">${cartTotal.toFixed(2)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenAIPairing(cart.map((c) => ({ id: c.item.id, name: c.item.name })))}
              className="px-3 py-1.5 bg-[#FCFBFA]/10 hover:bg-[#FCFBFA]/20 text-[#F79E1B] rounded-full text-xs font-bold flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Pairing</span>
            </button>

            <button
              onClick={() => setIsCartOpen(true)}
              className="mc-btn-orange text-xs py-2 px-4"
            >
              <span>Review Order</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Cart Summary Side Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#141413]/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-[#FCFBFA] border-l border-[#141413]/10 h-full p-6 sm:p-8 flex flex-col justify-between overflow-y-auto text-[#141413]">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#141413]/10">
                <div>
                  <h2 className="text-xl font-bold mc-headline text-[#141413]">Review Order</h2>
                  <p className="text-xs text-[#696969]">Table {selectedTable} • Kitchen Dispatch</p>
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-2 rounded-full hover:bg-[#141413]/5 text-[#696969]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Items List */}
              <div className="mt-6 space-y-3">
                {cart.map((c) => (
                  <div key={c.item.id} className="p-4 bg-white border border-[#141413]/10 rounded-2xl flex items-center justify-between gap-3 shadow-xs">
                    <div className="flex-1">
                      <p className="text-xs font-bold text-[#141413]">{c.item.name}</p>
                      <p className="text-[11px] text-[#CF4500] font-mono font-bold">${(c.item.price * c.quantity).toFixed(2)}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => removeFromCart(c.item.id)}
                        className="w-7 h-7 rounded-full bg-[#F3F0EE] text-[#141413] flex items-center justify-center font-bold"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold text-[#141413]">{c.quantity}</span>
                      <button
                        onClick={() => addToCart(c.item)}
                        className="w-7 h-7 rounded-full bg-[#141413] text-[#F3F0EE] flex items-center justify-center font-bold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Special Instructions */}
              <div className="mt-6">
                <label className="block text-xs font-bold text-[#141413] mb-1">Kitchen / Chef Notes</label>
                <textarea
                  value={tableNotes}
                  onChange={(e) => setTableNotes(e.target.value)}
                  placeholder="e.g., Dressing on the side, allergies to peanuts..."
                  rows={2}
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl p-3 text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                />
              </div>
            </div>

            {/* Total & Confirm */}
            <div className="pt-4 border-t border-[#141413]/10 space-y-4">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-[#696969]">
                  <span>Subtotal</span>
                  <span>₹{cartSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#696969]">
                  <span>Tax (10%)</span>
                  <span>₹{cartTax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-[#141413] pt-2 border-t border-[#141413]/10">
                  <span>Total Payable</span>
                  <span className="font-mono text-[#CF4500]">₹{cartTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={handleCheckout}
                className="w-full mc-btn-primary py-3 rounded-full text-xs font-bold"
              >
                <span>Dispatch Order to Kitchen</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER DINING REVIEW & FEEDBACK MODAL */}
      {isReviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-[#FCFBFA] border border-[#141413]/10 rounded-3xl shadow-2xl p-6 sm:p-8 text-[#141413] max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => setIsReviewOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-[#141413]/5 text-[#696969] transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shadow-xs">
                <MessageSquareHeart className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold mc-headline text-[#141413]">Guest Dining Feedback</h2>
                <p className="text-xs text-[#696969]">Table {selectedTable} • Review Service, Ambience, Staff & Food</p>
              </div>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-5">
              {/* Rating Criteria Sliders / Star Buttons */}
              <div className="space-y-4 bg-white p-4 rounded-2xl border border-[#141413]/10">
                
                {/* 1. Service Rating */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#141413]">1. Service Quality & Speed</span>
                    <span className="font-bold text-amber-600 font-mono">{reviewService} / 5 Stars</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setReviewService(star)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1 ${
                          reviewService >= star
                            ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                            : 'bg-[#F3F0EE] border-[#141413]/10 text-[#696969]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${reviewService >= star ? 'fill-white' : ''}`} />
                        <span>{star}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Ambience Rating */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#141413]">2. Ambience & Atmosphere</span>
                    <span className="font-bold text-amber-600 font-mono">{reviewAmbience} / 5 Stars</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setReviewAmbience(star)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1 ${
                          reviewAmbience >= star
                            ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                            : 'bg-[#F3F0EE] border-[#141413]/10 text-[#696969]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${reviewAmbience >= star ? 'fill-white' : ''}`} />
                        <span>{star}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Staff Friendliness Rating */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#141413]">3. Waiter & Staff Hospitality</span>
                    <span className="font-bold text-amber-600 font-mono">{reviewStaff} / 5 Stars</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setReviewStaff(star)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1 ${
                          reviewStaff >= star
                            ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                            : 'bg-[#F3F0EE] border-[#141413]/10 text-[#696969]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${reviewStaff >= star ? 'fill-white' : ''}`} />
                        <span>{star}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Food & Taste Rating */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#141413]">4. Food Taste & Presentation</span>
                    <span className="font-bold text-amber-600 font-mono">{reviewFood} / 5 Stars</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setReviewFood(star)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1 ${
                          reviewFood >= star
                            ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                            : 'bg-[#F3F0EE] border-[#141413]/10 text-[#696969]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${reviewFood >= star ? 'fill-white' : ''}`} />
                        <span>{star}</span>
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              {/* Guest Name Optional */}
              <div>
                <label className="block text-xs font-bold text-[#141413] mb-1">Your Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g., Aarav Mehta"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl p-3 text-xs focus:outline-none focus:border-[#141413]"
                />
              </div>

              {/* Detailed Comments */}
              <div>
                <label className="block text-xs font-bold text-[#141413] mb-1">Comments & Specific Recommendations</label>
                <textarea
                  required
                  rows={3}
                  value={reviewComments}
                  onChange={(e) => setReviewComments(e.target.value)}
                  placeholder="Tell us what you loved or how we can elevate your next dining experience..."
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl p-3 text-xs focus:outline-none focus:border-[#141413]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingReview}
                className="w-full mc-btn-primary py-3 rounded-full text-xs font-bold bg-[#141413] text-white hover:bg-[#CF4500]"
              >
                {isSubmittingReview ? 'Submitting Feedback...' : 'Submit Review to Restaurant Management'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DISH DETAIL & FULL DESCRIPTION MODAL */}
      {selectedDishDetail && (
        <div className="fixed inset-0 z-50 bg-[#141413]/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="mc-card bg-white border border-[#141413]/10 max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl relative flex flex-col">
            {/* Header Image Banner */}
            <div className="relative w-full h-56 sm:h-64 bg-[#F3F0EE] overflow-hidden rounded-t-3xl shrink-0">
              <img
                src={selectedDishDetail.image}
                alt={selectedDishDetail.name}
                onError={(e) => {
                  e.currentTarget.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80';
                }}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setSelectedDishDetail(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#141413]/70 text-white hover:bg-[#141413] flex items-center justify-center transition backdrop-blur-xs"
              >
                <X className="w-5 h-5" />
              </button>

              {!selectedDishDetail.isAvailable && (
                <div className="absolute inset-0 bg-[#141413]/75 backdrop-blur-xs flex items-center justify-center p-4 text-center">
                  <span className="text-sm font-bold text-white uppercase tracking-wider bg-red-600/90 px-4 py-1.5 rounded-full">
                    Currently Out of Stock
                  </span>
                </div>
              )}
            </div>

            {/* Content Body */}
            <div className="p-6 space-y-4 flex-1">
              {/* Category & Price */}
              <div className="flex items-center justify-between gap-2 border-b border-[#141413]/10 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#CF4500] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#CF4500]"></span>
                  <span>{selectedDishDetail.category}</span>
                </span>
                <span className="text-lg font-mono font-extrabold text-[#141413] bg-[#F3F0EE] px-3 py-1 rounded-full border border-[#141413]/10">
                  ₹{selectedDishDetail.price.toFixed(2)}
                </span>
              </div>

              {/* Dish Name */}
              <div>
                <h2 className="text-2xl font-bold mc-headline text-[#141413] leading-tight">
                  {selectedDishDetail.name}
                </h2>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[#696969]">
                  <span className="flex items-center gap-1 bg-[#F3F0EE] px-2.5 py-1 rounded-full font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#CF4500]" />
                    <span>Prep: {selectedDishDetail.prepTimeMinutes} mins</span>
                  </span>
                  {selectedDishDetail.calories && (
                    <span className="flex items-center gap-1 bg-[#F3F0EE] px-2.5 py-1 rounded-full font-medium">
                      <Flame className="w-3.5 h-3.5 text-amber-600" />
                      <span>{selectedDishDetail.calories} kcal</span>
                    </span>
                  )}
                  {((selectedDishDetail as any).spicinessLevel || selectedDishDetail.spiciness) ? (
                    <span className="flex items-center gap-1 bg-red-50 text-red-700 px-2.5 py-1 rounded-full font-bold border border-red-200">
                      <Flame className="w-3.5 h-3.5 text-red-600 fill-red-600" />
                      <span>Spice Level {(selectedDishDetail as any).spicinessLevel || selectedDishDetail.spiciness}/3</span>
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Full Description */}
              <div className="space-y-1.5 bg-[#F3F0EE]/60 p-4 rounded-2xl border border-[#141413]/5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#141413] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#CF4500]" />
                  <span>Full Dish Description & Ingredients</span>
                </h4>
                <p className="text-sm text-[#141413] leading-relaxed mc-body whitespace-pre-line">
                  {selectedDishDetail.description}
                </p>
              </div>

              {/* Pairing Recommendation */}
              {(selectedDishDetail as any).pairingRecommendation && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-950 flex items-start gap-2">
                  <Utensils className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-amber-900">Pairing Suggestion:</span>
                    <span className="italic">{(selectedDishDetail as any).pairingRecommendation}</span>
                  </div>
                </div>
              )}

              {/* Dietary & Allergens Badges */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#696969] block">Dietary & Allergen Info:</span>
                <div className="flex flex-wrap gap-1.5">
                  {/* Dietary Badge */}
                  {selectedDishDetail.dietary && (
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                        selectedDishDetail.dietary === 'veg'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : selectedDishDetail.dietary === 'vegan'
                          ? 'bg-green-100 text-green-900 border border-green-300'
                          : 'bg-red-100 text-red-900 border border-red-300'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      {selectedDishDetail.dietary === 'veg' ? 'Pure Veg' : selectedDishDetail.dietary === 'vegan' ? 'Vegan' : 'Non-Veg'}
                    </span>
                  )}

                  {/* Allergens if available */}
                  {Array.isArray(selectedDishDetail.allergens) && selectedDishDetail.allergens.map((alg) => (
                    <span
                      key={alg}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1"
                    >
                      <AlertCircle className="w-3 h-3 text-amber-700" />
                      {alg}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Action Button */}
            <div className="p-5 border-t border-[#141413]/10 bg-white rounded-b-3xl flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#696969]">Price per portion</span>
                <p className="text-lg font-bold font-mono text-[#CF4500]">₹{selectedDishDetail.price.toFixed(2)}</p>
              </div>

              {selectedDishDetail.isAvailable ? (
                <button
                  onClick={() => {
                    addToCart(selectedDishDetail);
                    setSelectedDishDetail(null);
                  }}
                  className="mc-btn-primary py-3 px-6 text-xs font-bold flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Dish to Order</span>
                </button>
              ) : (
                <button disabled className="py-3 px-6 rounded-full bg-gray-200 text-gray-500 font-bold text-xs cursor-not-allowed">
                  Currently Out of Stock
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
