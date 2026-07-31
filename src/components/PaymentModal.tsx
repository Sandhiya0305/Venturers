import React, { useState, useEffect, useMemo } from 'react';
import { Order, SplitType } from '../types';
import {
  X,
  CheckCircle2,
  Download,
  ShieldCheck,
  Users,
  Utensils,
  Sliders,
  Lock,
  Check,
  Smartphone,
  Copy,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { api } from '../api/client';
import { playNotificationSound } from '../utils/sound';

// Static merchant VPA — read from env, never editable by the customer.
const MERCHANT_VPA: string = import.meta.env.VITE_MERCHANT_VPA || 'restoserve@okicici';

interface PaymentResponse {
  success: boolean;
  paidAmount: number;
  remaining: number;
  isFullyPaid: boolean;
}

interface PaymentModalProps {
  isOpen: boolean;
  order: Order | null;
  onClose: () => void;
  onPaymentComplete: (orderId: string) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  order,
  onClose,
  onPaymentComplete
}) => {
  const [paymentType, setPaymentType] = useState<SplitType>('full');
  const [numGuests, setNumGuests] = useState<number>(2);
  const [paidGuests, setPaidGuests] = useState<number[]>([]);
  const [customAmount, setCustomAmount] = useState<number>(0);
  const [itemAssignments, setItemAssignments] = useState<Record<string, number>>({});
  const [paidAmount, setPaidAmount] = useState<number>(order?.paidAmount || 0);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [lastTxnId, setLastTxnId] = useState<string>('');
  const [copiedVpa, setCopiedVpa] = useState<boolean>(false);
  const [payError, setPayError] = useState('');

  const totalAmount = order?.totalAmount || 0;
  const remaining = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));
  const unpaidGuests = Math.max(0, numGuests - paidGuests.length);

  // Reset local state whenever the modal opens with a (possibly new) order
  useEffect(() => {
    if (isOpen && order) {
      setPaymentType('full');
      setNumGuests(2);
      setPaidGuests([]);
      setItemAssignments({});
      setCustomAmount(0);
      setPaidAmount(order.paidAmount || 0);
      setIsSuccess(false);
      setPayError('');
      setLastTxnId('');
    }
  }, [isOpen, order]);

  // Per-guest item totals (including 10% tax) for ALL guests in split_items mode
  const guestItemTotals = useMemo(() => {
    const totals = [0, 0, 0, 0];
    if (!order) return totals;
    order.items.forEach((item) => {
      const guestIdx = itemAssignments[item.id] ?? 0;
      totals[guestIdx] += item.price * item.quantity;
    });
    return totals.map((v) => Number((v * 1.1).toFixed(2)));
  }, [order, itemAssignments]);

  const equalShare = unpaidGuests > 0 ? Number((remaining / unpaidGuests).toFixed(2)) : 0;

  const nextUnpaidGuestIdx = [0, 1, 2, 3].find((i) => !paidGuests.includes(i)) ?? 0;

  // Amount shown on the QR / deep link for the current payment type
  const qrAmount = useMemo(() => {
    if (paymentType === 'full') return remaining;
    if (paymentType === 'split_equal') return equalShare;
    if (paymentType === 'split_items') return Math.min(guestItemTotals[nextUnpaidGuestIdx] || 0, remaining);
    if (paymentType === 'split_custom') return Math.min(customAmount || 0, remaining);
    return remaining;
  }, [paymentType, remaining, equalShare, customAmount, guestItemTotals, nextUnpaidGuestIdx]);

  // Construct real UPI deep link with the STATIC merchant VPA
  const upiUri = useMemo(() => {
    const encodedPn = encodeURIComponent('RestoServe Restaurant');
    const encodedTn = encodeURIComponent(`Table ${order?.tableNumber || ''} Order #${(order?.id || '').slice(-4)}`);
    return `upi://pay?pa=${encodeURIComponent(MERCHANT_VPA)}&pn=${encodedPn}&am=${qrAmount.toFixed(2)}&cu=INR&tn=${encodedTn}`;
  }, [qrAmount, order]);

  useEffect(() => {
    if (!isOpen || !order) return;
    QRCode.toDataURL(upiUri, {
      width: 280,
      margin: 1,
      color: { dark: '#141413', light: '#FFFFFF' }
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('Failed to generate UPI QR code:', err));
  }, [upiUri, isOpen, order]);

  if (!isOpen || !order) return null;

  const handleAssignItem = (itemId: string, guestIdx: number) => {
    setItemAssignments((prev) => ({ ...prev, [itemId]: guestIdx }));
  };

  const handleCopyVpa = () => {
    navigator.clipboard.writeText(MERCHANT_VPA);
    setCopiedVpa(true);
    setTimeout(() => setCopiedVpa(false), 2000);
  };

  const submitPayment = async (amount: number, guestIdx?: number) => {
    const capped = Math.min(Math.max(0.01, Number(amount.toFixed(2))), remaining);
    if (capped <= 0 || isProcessing) return;

    setIsProcessing(true);
    setPayError('');
    try {
      const data = await api.post<PaymentResponse>(`/api/orders/${order.id}/payment`, {
        amount: capped,
        method: 'upi',
        guestIndex: guestIdx ?? 0,
        splitType: paymentType
      });

      setPaidAmount(data.paidAmount);
      if (guestIdx !== undefined) {
        setPaidGuests((prev) => (prev.includes(guestIdx) ? prev : [...prev, guestIdx]));
      }
      setLastTxnId(`DEMO_${Date.now()}_${Math.random().toString(36).slice(2, 8).toUpperCase()}`);

      // Only close out when the server confirms the bill is fully settled
      if (data.isFullyPaid) {
        setIsSuccess(true);
        playNotificationSound('success');
        onPaymentComplete(order.id);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment failed. Please try again.';
      setPayError(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadPDFReceipt = () => {
    const doc = new jsPDF();
    const pageW = doc.internal.pageSize.getWidth();

    // Watermark (demonstration only, no real payment)
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(26);
    doc.setFont('helvetica', 'bold');
    doc.text('DEMONSTRATION - NOT A REAL PAYMENT', pageW / 2, 140, { angle: 35, align: 'center' });

    // Receipt Header
    doc.setFillColor(20, 20, 20);
    doc.rect(0, 0, 210, 35, 'F');

    doc.setTextColor(247, 158, 27);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('RestoServe', 15, 20);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.text('Demo Receipt', 15, 28);

    // Order Info
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(10);
    doc.text(`Table: ${order.tableNumber}`, 15, 45);
    doc.text(`Order ID: #${order.id.slice(-6)}`, 15, 51);
    doc.text(`Transaction ID: ${lastTxnId || 'DEMO_...'}`, 15, 57);
    doc.text(`Date: ${new Date().toLocaleString()}`, 15, 63);
    doc.text(`Distribution: ${paymentType.replace(/_/g, ' ').toUpperCase()}`, 15, 69);

    // Line
    doc.setLineWidth(0.5);
    doc.setDrawColor(200, 200, 200);
    doc.line(15, 78, 195, 78);

    // Items Header
    doc.setFont('helvetica', 'bold');
    doc.text('Item Description', 15, 86);
    doc.text('Qty', 130, 86);
    doc.text('Price', 150, 86);
    doc.text('Total', 175, 86);

    let y = 94;
    doc.setFont('helvetica', 'normal');
    order.items.forEach((item) => {
      doc.text(item.name.length > 40 ? item.name.slice(0, 40) + '...' : item.name, 15, y);
      doc.text(String(item.quantity), 130, y);
      doc.text(`Rs ${item.price.toFixed(2)}`, 150, y);
      doc.text(`Rs ${(item.price * item.quantity).toFixed(2)}`, 175, y);
      y += 7;
    });

    doc.line(15, y, 195, y);
    y += 9;

    doc.setFont('helvetica', 'bold');
    doc.text(`Subtotal: Rs ${order.subtotal.toFixed(2)}`, 140, y);
    y += 6;
    doc.text(`Tax (10%): Rs ${order.taxAmount.toFixed(2)}`, 140, y);
    y += 7;
    doc.setFontSize(12);
    doc.setTextColor(207, 69, 0);
    doc.text(`AMOUNT PAID: Rs ${paidAmount.toFixed(2)}`, 140, y);
    y += 6;
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(9);
    doc.text('This is a demonstration receipt. No real payment was processed.', 140, y);

    doc.save(`RestoServe_Receipt_Table_${order.tableNumber}_${order.id.slice(-4)}.pdf`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="restoserve-payment-title"
        className="relative w-full max-w-lg max-h-[90vh] bg-[#FCFBFA] border border-[#141413]/10 rounded-3xl shadow-2xl p-6 sm:p-8 text-[#141413] overflow-y-auto"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close payment modal"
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
            <h2 id="restoserve-payment-title" className="text-xl font-bold mc-headline text-[#141413]">
              Payment Confirmed
            </h2>
            <p className="text-xs text-[#696969] max-w-sm mx-auto">
              Table {order.tableNumber} bill of{' '}
              <span className="text-[#CF4500] font-bold">Rs {order.totalAmount.toFixed(2)}</span> has been fully settled.
            </p>

            <div className="p-4 bg-white border border-[#141413]/10 rounded-2xl max-w-md mx-auto text-left text-xs space-y-2">
              <div className="flex justify-between text-[#696969]">
                <span>Transaction Reference</span>
                <span className="font-mono text-[#141413] font-bold">{lastTxnId}</span>
              </div>
              <div className="flex justify-between text-[#696969]">
                <span>Payment Distribution</span>
                <span className="capitalize text-[#CF4500] font-bold">{paymentType.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex justify-between text-[#696969]">
                <span>Merchant VPA</span>
                <span className="font-mono text-[#141413] font-bold">{MERCHANT_VPA}</span>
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
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Secure UPI Checkout</span>
              </div>
              <h2 id="restoserve-payment-title" className="text-xl font-bold mc-headline text-[#141413]">
                Table {order.tableNumber} Payment
              </h2>
              <p className="text-xs text-[#696969]">
                Total Bill Amount: <span className="font-bold text-[#CF4500]">Rs {order.totalAmount.toFixed(2)}</span>
                {paidAmount > 0 && (
                  <span className="ml-2 text-emerald-700 font-bold">Paid: Rs {paidAmount.toFixed(2)}</span>
                )}
                {remaining < order.totalAmount && remaining > 0 && (
                  <span className="ml-2 font-bold">Remaining: Rs {remaining.toFixed(2)}</span>
                )}
              </p>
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

            {payError && (
              <div role="alert" className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <span>{payError}</span>
              </div>
            )}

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
                    <p className="text-base font-bold text-[#CF4500] font-mono">Rs {equalShare.toFixed(2)}</p>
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
                          <span className="font-mono font-bold text-[#141413]">Rs {equalShare.toFixed(2)}</span>
                          {isPaid ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center gap-1">
                              <Check className="w-3 h-3" aria-hidden="true" />
                              Settled
                            </span>
                          ) : (
                            <button
                              onClick={() => submitPayment(equalShare, idx)}
                              disabled={isProcessing}
                              aria-label={`Pay Rs ${equalShare.toFixed(2)} share for Guest #${idx + 1}`}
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
                          <p className="text-[10px] text-[#CF4500] font-mono font-bold">Rs {(item.price * item.quantity).toFixed(2)}</p>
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

                {/* Per-guest totals for ALL guests (incl. 10% tax) */}
                <div className="pt-2 border-t border-[#141413]/10 grid grid-cols-2 gap-2">
                  {Array.from({ length: 4 }).map((_, gIdx) => {
                    const isPaid = paidGuests.includes(gIdx);
                    return (
                      <div key={gIdx} className="p-2.5 bg-[#F3F0EE] rounded-xl text-xs flex items-center justify-between">
                        <div>
                          <span className="text-[#696969]">Guest #{gIdx + 1}</span>
                          {isPaid && <span className="ml-1 text-emerald-700 font-bold">Settled</span>}
                        </div>
                        <span className="font-mono font-bold text-[#CF4500]">Rs {guestItemTotals[gIdx].toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-1">
                  <button
                    onClick={() => submitPayment(Math.min(guestItemTotals[nextUnpaidGuestIdx] || 0, remaining), nextUnpaidGuestIdx)}
                    disabled={isProcessing || (guestItemTotals[nextUnpaidGuestIdx] || 0) <= 0}
                    aria-label={`Pay share for Guest #${nextUnpaidGuestIdx + 1}`}
                    className="w-full mc-btn-primary py-3 rounded-2xl text-xs font-bold shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                  >
                    {isProcessing
                      ? 'Processing...'
                      : `Pay Guest #${nextUnpaidGuestIdx + 1} Share (Rs ${Math.min(guestItemTotals[nextUnpaidGuestIdx] || 0, remaining).toFixed(2)})`}
                  </button>
                </div>
              </div>
            )}

            {paymentType === 'split_custom' && (
              <div className="p-4 bg-white border border-[#141413]/10 rounded-2xl space-y-3">
                <label htmlFor="custom-amount-input" className="block text-xs font-bold text-[#141413]">
                  Enter Custom Amount to Pay Now
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#141413]">Rs</span>
                  <input
                    id="custom-amount-input"
                    type="number"
                    min={1}
                    max={remaining}
                    value={customAmount || ''}
                    onChange={(e) => setCustomAmount(Number(e.target.value))}
                    placeholder={`Up to ${remaining.toFixed(2)}`}
                    className="w-full bg-[#F3F0EE] border border-[#141413]/10 rounded-xl p-2.5 text-xs font-bold font-mono focus:outline-none focus:border-[#141413] focus:ring-2 focus:ring-[#141413]"
                  />
                </div>
                <p className="text-[11px] text-[#696969]">
                  Remaining Balance after this payment: Rs {Math.max(0, remaining - Math.min(customAmount || 0, remaining)).toFixed(2)}
                </p>
              </div>
            )}

            {/* UPI QR Code & App Deep Link */}
            <div className="p-5 bg-white border border-[#141413]/10 rounded-2xl text-center space-y-4 shadow-2xs">
              <div className="flex items-center justify-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span className="text-xs font-bold text-[#141413]">Scan to Pay via UPI</span>
              </div>

              {qrDataUrl ? (
                <div className="inline-block p-3 bg-white border-2 border-[#141413] rounded-2xl shadow-xs">
                  <img
                    src={qrDataUrl}
                    alt={`UPI QR code to pay Rs ${qrAmount.toFixed(2)} to ${MERCHANT_VPA}`}
                    className="w-48 h-48 mx-auto object-contain rounded-lg"
                  />
                  <div className="mt-2 text-[11px] font-mono font-bold text-[#CF4500]">
                    Amount: Rs {qrAmount.toFixed(2)}
                  </div>
                </div>
              ) : (
                <div className="w-48 h-48 mx-auto p-3 bg-white border-2 border-[#141413] rounded-2xl flex items-center justify-center text-xs text-[#696969]">
                  Generating QR Code...
                </div>
              )}

              <div>
                <a
                  href={upiUri}
                  aria-label={`Open UPI app to pay Rs ${qrAmount.toFixed(2)}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold hover:bg-emerald-100 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Open in UPI App</span>
                </a>
              </div>

              {/* Static Merchant VPA (read-only) */}
              <div className="max-w-xs mx-auto p-3 bg-[#F3F0EE] rounded-xl text-xs space-y-2">
                <span className="text-[10px] font-bold text-[#696969] uppercase">Merchant UPI VPA</span>
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#141413] text-xs">{MERCHANT_VPA}</span>
                  <button
                    onClick={handleCopyVpa}
                    aria-label="Copy Merchant VPA to clipboard"
                    className="p-1 rounded-md bg-white border border-[#141413]/10 hover:border-[#141413] text-[#141413] text-[10px] font-bold flex items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>{copiedVpa ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="text-[10px] text-[#696969]">Static destination set by management. Demo only — no real payment.</p>
              </div>
            </div>

            {/* Confirmation / Mark Paid Button */}
            <button
              onClick={() =>
                paymentType === 'full'
                  ? submitPayment(remaining)
                  : submitPayment(Math.min(customAmount || 0, remaining))
              }
              disabled={isProcessing || (paymentType === 'split_custom' && !(customAmount > 0))}
              aria-label={`Confirm payment of Rs ${qrAmount.toFixed(2)} via UPI`}
              className="w-full mc-btn-primary py-3.5 rounded-full text-xs font-bold shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
            >
              {isProcessing ? (
                <span>Confirming Payment...</span>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#F79E1B]" aria-hidden="true" />
                  <span>
                    {paymentType === 'full'
                      ? `Confirm Payment (Rs ${remaining.toFixed(2)})`
                      : paymentType === 'split_custom'
                        ? `Pay Rs ${Math.min(customAmount || 0, remaining).toFixed(2)}`
                        : `Confirm Payment via UPI`}
                  </span>
                </div>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
