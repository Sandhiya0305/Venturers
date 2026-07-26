import React, { useState, useEffect } from 'react';
import { Order, SplitType } from '../types';
import {
  X,
  CheckCircle2,
  Download,
  ShieldCheck,
  Users,
  Utensils,
  Sliders,
  QrCode as QrIcon,
  Lock,
  Check,
  Smartphone,
  Copy,
  ExternalLink,
  Edit2
} from 'lucide-react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { playNotificationSound } from '../utils/sound';

interface PaymentModalProps {
  isOpen: boolean;
  order: Order | null;
  onClose: () => void;
  onPaymentComplete: (orderId: string) => void;
}

export const MastercardPaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  order,
  onClose,
  onPaymentComplete
}) => {
  if (!isOpen || !order) return null;

  const [paymentType, setPaymentType] = useState<SplitType>('full');
  const [numGuests, setNumGuests] = useState<number>(2);
  const [paidGuests, setPaidGuests] = useState<number[]>([]);
  const [customAmount, setCustomAmount] = useState<number>(Math.round(order.totalAmount / 2));
  
  // Custom VPA configuration
  const [merchantVpa, setMerchantVpa] = useState<string>('restoserve@okicici');
  const [isEditingVpa, setIsEditingVpa] = useState<boolean>(false);
  const [copiedVpa, setCopiedVpa] = useState<boolean>(false);

  // Item split state: map of itemId -> assigned guest index
  const [itemAssignments, setItemAssignments] = useState<Record<string, number>>({});

  // Real QR Code Data URL State
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [gpayTxnId, setGpayTxnId] = useState('');

  const equalShare = order.totalAmount / numGuests;

  const handleAssignItem = (itemId: string, guestIdx: number) => {
    setItemAssignments((prev) => ({ ...prev, [itemId]: guestIdx }));
  };

  const getGuestItemTotal = (guestIdx: number) => {
    const assignedItems = order.items.filter((item) => (itemAssignments[item.id] ?? 0) === guestIdx);
    const subtotal = assignedItems.reduce((acc, curr) => acc + curr.price * curr.quantity, 0);
    return subtotal * 1.1; // 10% tax inclusion
  };

  const getPaymentAmount = () => {
    if (paymentType === 'split_equal') return equalShare;
    if (paymentType === 'split_custom') return customAmount;
    if (paymentType === 'split_items') return getGuestItemTotal(0);
    return order.totalAmount;
  };

  const payableAmount = getPaymentAmount();

  // Construct Real Standard UPI Deep Link URI
  const encodedPn = encodeURIComponent('RestoServe Restaurant');
  const encodedTn = encodeURIComponent(`Table ${order.tableNumber} Order #${order.id.slice(-4)}`);
  const upiUri = `upi://pay?pa=${encodeURIComponent(merchantVpa)}&pn=${encodedPn}&am=${payableAmount.toFixed(2)}&cu=INR&tn=${encodedTn}`;

  // Generate real QR code image on amount / VPA change
  useEffect(() => {
    QRCode.toDataURL(upiUri, {
      width: 280,
      margin: 1,
      color: {
        dark: '#141413',
        light: '#FFFFFF'
      }
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('Failed to generate UPI QR code:', err));
  }, [upiUri]);

  const handleCopyVpa = () => {
    navigator.clipboard.writeText(merchantVpa);
    setCopiedVpa(true);
    setTimeout(() => setCopiedVpa(false), 2000);
  };

  const handleTriggerPayment = () => {
    setIsProcessing(true);
    const generatedTxn = 'gpay_ref_' + Math.random().toString(36).substring(2, 12).toUpperCase();
    setGpayTxnId(generatedTxn);

    setTimeout(() => {
      setIsProcessing(false);
      setIsSuccess(true);
      playNotificationSound('success');
      onPaymentComplete(order.id);
    }, 1200);
  };

  const handlePayNextGuestShare = (guestIdx: number) => {
    setPaidGuests((prev) => [...prev, guestIdx]);
    if (paidGuests.length + 1 >= numGuests) {
      handleTriggerPayment();
    }
  };

  const handleDownloadPDFReceipt = () => {
    const doc = new jsPDF();

    // Receipt Header
    doc.setFillColor(20, 20, 20);
    doc.rect(0, 0, 210, 35, 'F');

    doc.setTextColor(247, 158, 27);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('RestoServe', 15, 20);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text('Official Google Pay Receipt', 15, 27);

    // Order Info
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(10);
    doc.text(`Table: ${order.tableNumber}`, 15, 45);
    doc.text(`Order ID: #${order.id.slice(-6)}`, 15, 51);
    doc.text(`Google Pay Ref: ${gpayTxnId || 'GPAY_DEMO123'}`, 15, 57);
    doc.text(`Date: ${new Date().toLocaleString()}`, 15, 63);
    doc.text(`Distribution: ${paymentType.replace('_', ' ').toUpperCase()}`, 15, 69);
    doc.text(`Merchant VPA: ${merchantVpa}`, 15, 75);

    // Line
    doc.setLineWidth(0.5);
    doc.setDrawColor(200, 200, 200);
    doc.line(15, 80, 195, 80);

    // Items Header
    doc.setFont('helvetica', 'bold');
    doc.text('Item Description', 15, 88);
    doc.text('Qty', 130, 88);
    doc.text('Price', 150, 88);
    doc.text('Total', 175, 88);

    let y = 96;
    doc.setFont('helvetica', 'normal');
    order.items.forEach((item) => {
      doc.text(item.name, 15, y);
      doc.text(String(item.quantity), 130, y);
      doc.text(`₹${item.price.toFixed(2)}`, 150, y);
      doc.text(`₹${(item.price * item.quantity).toFixed(2)}`, 175, y);
      y += 7;
    });

    doc.line(15, y, 195, y);
    y += 9;

    doc.setFont('helvetica', 'bold');
    doc.text(`Subtotal: ₹${order.subtotal.toFixed(2)}`, 140, y);
    y += 6;
    doc.text(`Tax (10%): ₹${order.taxAmount.toFixed(2)}`, 140, y);
    y += 7;
    doc.setFontSize(12);
    doc.setTextColor(207, 69, 0);
    doc.text(`TOTAL PAID: ₹${payableAmount.toFixed(2)}`, 140, y);

    doc.save(`Receipt_Table_${order.tableNumber}_${order.id.slice(-4)}.pdf`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="gpay-checkout-title"
        className="relative w-full max-w-lg max-h-[90vh] bg-[#FCFBFA] border border-[#141413]/10 rounded-3xl shadow-2xl p-6 sm:p-8 text-[#141413] overflow-y-auto"
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close Google Pay checkout modal"
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-[#141413]/5 text-[#696969] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {isSuccess ? (
          /* Payment Success View */
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 border border-emerald-400 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>
            <h2 id="gpay-checkout-title" className="text-xl font-bold mc-headline text-[#141413]">
              Payment Confirmed via Google Pay
            </h2>
            <p className="text-xs text-[#696969] max-w-sm mx-auto">
              Table {order.tableNumber} bill payment of <span className="text-[#CF4500] font-bold">₹{payableAmount.toFixed(2)}</span> has been completed.
            </p>

            <div className="p-4 bg-white border border-[#141413]/10 rounded-2xl max-w-md mx-auto text-left text-xs space-y-2">
              <div className="flex justify-between text-[#696969]">
                <span>Google Pay Transaction Reference</span>
                <span className="font-mono text-[#141413] font-bold">{gpayTxnId}</span>
              </div>
              <div className="flex justify-between text-[#696969]">
                <span>Payment Distribution</span>
                <span className="capitalize text-[#CF4500] font-bold">{paymentType.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between text-[#696969]">
                <span>Merchant VPA</span>
                <span className="font-mono text-[#141413] font-bold">{merchantVpa}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <button
                onClick={handleDownloadPDFReceipt}
                className="mc-btn-primary text-xs py-2.5 px-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
              >
                <Download className="w-4 h-4 text-[#F79E1B]" aria-hidden="true" />
                <span>Download Receipt</span>
              </button>
              <button
                onClick={onClose}
                className="mc-btn-secondary text-xs py-2.5 px-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          /* Payment Main Flow */
          <div className="space-y-6">
            
            {/* Header */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Lock className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Google Pay Checkout</span>
              </div>
              <h2 id="gpay-checkout-title" className="text-xl font-bold mc-headline text-[#141413]">
                Table {order.tableNumber} Payment
              </h2>
              <p className="text-xs text-[#696969]">Total Bill Amount: <span className="font-bold text-[#CF4500]">₹{order.totalAmount.toFixed(2)}</span></p>
            </div>

            {/* Step 1: Select Distribution Option */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#141413]">Select Payment Option</label>
              <div role="radiogroup" aria-label="Select Payment Option" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'full', label: 'Full Payment', icon: Smartphone, desc: 'Entire bill' },
                  { id: 'split_equal', label: 'Split by Guests', icon: Users, desc: 'Divide evenly' },
                  { id: 'split_items', label: 'Split by Dishes', icon: Utensils, desc: 'Pay by dish' },
                  { id: 'split_custom', label: 'Split Custom', icon: Sliders, desc: 'Partial share' }
                ].map(({ id, label, icon: Icon, desc }) => (
                  <button
                    key={id}
                    role="radio"
                    aria-checked={paymentType === id}
                    onClick={() => setPaymentType(id as SplitType)}
                    className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      paymentType === id
                        ? 'bg-[#141413] text-[#F3F0EE] border-[#141413] shadow-xs'
                        : 'bg-white border-[#141413]/10 text-[#141413] hover:border-[#141413]/30'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mb-2 ${paymentType === id ? 'text-[#F79E1B]' : 'text-[#696969]'}`} aria-hidden="true" />
                    <div>
                      <p className="text-xs font-bold">{label}</p>
                      <p className={`text-[10px] ${paymentType === id ? 'text-[#F3F0EE]/70' : 'text-[#696969]'}`}>{desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Split Configurations */}
            {paymentType === 'split_equal' && (
              <div className="p-4 bg-white border border-[#141413]/10 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#141413]">Number of Guests</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setNumGuests((n) => Math.max(2, n - 1))}
                      aria-label="Decrease guest count"
                      className="w-7 h-7 rounded-full bg-[#F3F0EE] text-[#141413] font-bold text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold text-[#CF4500]">{numGuests} Guests</span>
                    <button
                      type="button"
                      onClick={() => setNumGuests((n) => n + 1)}
                      aria-label="Increase guest count"
                      className="w-7 h-7 rounded-full bg-[#141413] text-[#F3F0EE] font-bold text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-[#F3F0EE] rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-[#696969]">Equal Share Per Guest</p>
                    <p className="text-base font-bold text-[#CF4500] font-mono">₹{equalShare.toFixed(2)}</p>
                  </div>
                  <span className="text-[11px] text-[#696969]">{paidGuests.length} of {numGuests} settled</span>
                </div>

                <div className="space-y-2 pt-1">
                  {Array.from({ length: numGuests }).map((_, idx) => {
                    const isPaid = paidGuests.includes(idx);
                    return (
                      <div key={idx} className="p-2.5 bg-white border border-[#141413]/10 rounded-xl flex items-center justify-between text-xs">
                        <span className="font-bold text-[#141413]">Guest #{idx + 1}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#141413]">₹{equalShare.toFixed(2)}</span>
                          {isPaid ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center gap-1">
                              <Check className="w-3 h-3" aria-hidden="true" />
                              Settled
                            </span>
                          ) : (
                            <button
                              onClick={() => handlePayNextGuestShare(idx)}
                              aria-label={`Pay ₹${equalShare.toFixed(2)} share for Guest #${idx + 1}`}
                              className="mc-btn-primary text-[10px] py-1 px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                            >
                              Pay Share
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {paymentType === 'split_items' && (
              <div className="p-4 bg-white border border-[#141413]/10 rounded-2xl space-y-3">
                <span className="text-xs font-bold text-[#141413] block">Assign Dishes to Guests</span>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {order.items.map((item) => {
                    const assignedIdx = itemAssignments[item.id] ?? 0;
                    return (
                      <div key={item.id} className="p-2.5 bg-[#F3F0EE] rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-[#141413]">{item.quantity}x {item.name}</p>
                          <p className="text-[10px] text-[#CF4500] font-mono font-bold">₹{(item.price * item.quantity).toFixed(2)}</p>
                        </div>
                        <select
                          value={assignedIdx}
                          onChange={(e) => handleAssignItem(item.id, Number(e.target.value))}
                          aria-label={`Assign ${item.name} to guest`}
                          className="bg-white border border-[#141413]/15 text-[#141413] text-xs p-1.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141413]"
                        >
                          {Array.from({ length: 4 }).map((_, gIdx) => (
                            <option key={gIdx} value={gIdx}>
                              Guest #{gIdx + 1}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#141413]/10 flex items-center justify-between text-xs">
                  <span className="text-[#696969]">Guest #1 Selected Share Total:</span>
                  <span className="font-mono font-bold text-[#CF4500]">₹{getGuestItemTotal(0).toFixed(2)}</span>
                </div>
              </div>
            )}

            {paymentType === 'split_custom' && (
              <div className="p-4 bg-white border border-[#141413]/10 rounded-2xl space-y-3">
                <label htmlFor="gpay-custom-amount-input" className="block text-xs font-bold text-[#141413]">
                  Enter Custom Amount to Pay Now
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#141413]">₹</span>
                  <input
                    id="gpay-custom-amount-input"
                    type="number"
                    min={1}
                    max={order.totalAmount}
                    value={customAmount}
                    onChange={(e) => setCustomAmount(Number(e.target.value))}
                    className="w-full bg-[#F3F0EE] border border-[#141413]/10 rounded-xl p-2.5 text-xs font-bold font-mono focus:outline-none focus:border-[#141413] focus:ring-2 focus:ring-[#141413]"
                  />
                </div>
                <p className="text-[11px] text-[#696969]">Remaining Balance: ₹{Math.max(0, order.totalAmount - customAmount).toFixed(2)}</p>
              </div>
            )}

            {/* REAL GOOGLE PAY QR CODE & APP DEEP LINK */}
            <div className="p-5 bg-white border border-[#141413]/10 rounded-2xl text-center space-y-4 shadow-2xs">
              <div className="flex items-center justify-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span className="text-xs font-bold text-[#141413]">Google Pay QR Code</span>
              </div>

              {/* Dynamic Genuine QR Code */}
              {qrDataUrl ? (
                <div className="inline-block p-3 bg-white border-2 border-[#141413] rounded-2xl shadow-xs">
                  <img
                    src={qrDataUrl}
                    alt={`Google Pay UPI QR code to pay ₹${payableAmount.toFixed(2)} to ${merchantVpa}`}
                    className="w-48 h-48 mx-auto object-contain rounded-lg"
                  />
                  <div className="mt-2 text-[11px] font-mono font-bold text-[#CF4500]">
                    Amount: ₹{payableAmount.toFixed(2)}
                  </div>
                </div>
              ) : (
                <div className="w-48 h-48 mx-auto p-3 bg-white border-2 border-[#141413] rounded-2xl flex items-center justify-center text-xs text-[#696969]">
                  Generating QR Code...
                </div>
              )}

              {/* Direct App Link for Mobile Browsers */}
              <div>
                <a
                  href={upiUri}
                  aria-label={`Open Google Pay app to pay ₹${payableAmount.toFixed(2)}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold hover:bg-emerald-100 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Open directly in Google Pay App</span>
                </a>
              </div>

              {/* VPA Info & Customization */}
              <div className="max-w-xs mx-auto p-3 bg-[#F3F0EE] rounded-xl text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#696969] uppercase">Merchant UPI VPA</span>
                  <button
                    type="button"
                    onClick={() => setIsEditingVpa(!isEditingVpa)}
                    aria-label={isEditingVpa ? 'Save Merchant VPA' : 'Change Merchant VPA'}
                    className="text-[10px] text-emerald-800 font-bold flex items-center gap-1 hover:underline focus:outline-none"
                  >
                    <Edit2 className="w-3 h-3" aria-hidden="true" />
                    <span>{isEditingVpa ? 'Done' : 'Change VPA'}</span>
                  </button>
                </div>

                {isEditingVpa ? (
                  <div>
                    <label htmlFor="gpay-merchant-vpa-input" className="sr-only">Merchant VPA</label>
                    <input
                      id="gpay-merchant-vpa-input"
                      type="text"
                      value={merchantVpa}
                      onChange={(e) => setMerchantVpa(e.target.value)}
                      placeholder="yourupi@bank"
                      className="w-full bg-white border border-[#141413]/20 rounded-lg p-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#141413]"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#141413] text-xs">{merchantVpa}</span>
                    <button
                      onClick={handleCopyVpa}
                      aria-label="Copy Merchant VPA to clipboard"
                      className="p-1 rounded-md bg-white border border-[#141413]/10 hover:border-[#141413] text-[#141413] text-[10px] font-bold flex items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                    >
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      <span>{copiedVpa ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Confirmation / Mark Paid Button */}
            <button
              onClick={handleTriggerPayment}
              disabled={isProcessing}
              aria-label={`Confirm payment of ₹${payableAmount.toFixed(2)} via Google Pay`}
              className="w-full mc-btn-primary py-3.5 rounded-full text-xs font-bold shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
            >
              {isProcessing ? (
                <span>Confirming Google Pay Payment...</span>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#F79E1B]" aria-hidden="true" />
                  <span>Confirm Google Pay Payment (₹{payableAmount.toFixed(2)})</span>
                </div>
              )}
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
