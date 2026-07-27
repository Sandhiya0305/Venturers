import React, { useState, useEffect } from 'react';
import { X, Sparkles, Plus, Check, Wine, Utensils, GlassWater } from 'lucide-react';

interface AIPairingModalProps {
  isOpen: boolean;
  cartItems: any[];
  onClose: () => void;
  onAddSuggestedItem: (itemId: string) => void;
}

export const AIPairingModal: React.FC<AIPairingModalProps> = ({
  isOpen,
  cartItems,
  onClose,
  onAddSuggestedItem
}) => {
  const [loading, setLoading] = useState(true);
  const [pairings, setPairings] = useState<any[]>([]);
  const [addedIds, setAddedIds] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cartItems })
      })
        .then((res) => res.json())
        .then((data) => {
          setPairings(data.suggestions || []);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
        });
    }
  }, [isOpen, cartItems]);

  if (!isOpen) return null;

  const handleAdd = (itemId: string) => {
    onAddSuggestedItem(itemId);
    setAddedIds((prev) => [...prev, itemId]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#FCFBFA] border border-[#141413]/10 rounded-3xl p-6 sm:p-8 shadow-2xl text-[#141413]">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-[#141413]/5 text-[#696969] transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-[#141413] text-[#F79E1B] flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-bold mc-headline text-[#141413]">Gemini Sommelier & Dessert Pairings</h3>
            <p className="text-xs text-[#696969]">AI-curated beverages and desserts to elevate your table</p>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#141413] border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-[#696969] font-medium animate-pulse">
              Analyzing taste profile & crafting ideal flavor pairings...
            </p>
          </div>
        ) : pairings.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#696969]">
            No specific pairing suggestions found at this moment. Please check back shortly.
          </div>
        ) : (
          <div className="space-y-4">
            {pairings.map((p, idx) => {
              const isAdded = addedIds.includes(p.id);
              return (
                <div key={idx} className="p-4 bg-white border border-[#141413]/10 rounded-2xl space-y-2 shadow-xs">
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#141413]">{p.name}</span>
                        {p.category && (
                          <span className="px-2 py-0.5 rounded-full bg-[#141413]/5 text-[#696969] text-[10px] font-semibold">
                            {p.category}
                          </span>
                        )}
                      </div>
                      {p.price && (
                        <p className="text-xs font-mono font-bold text-[#CF4500] mt-0.5">
                          ${p.price.toFixed(2)}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => handleAdd(p.id)}
                      disabled={isAdded}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
                        isAdded
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'mc-btn-primary py-1.5 px-3.5 text-xs'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added to Order</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Pairing</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-[#696969] italic bg-[#F3F0EE]/60 p-2.5 rounded-xl border border-[#141413]/5">
                    "{p.reason}"
                  </p>
                </div>
              );
            })}

            <div className="pt-2 flex justify-end">
              <button
                onClick={onClose}
                className="mc-btn-secondary text-xs"
              >
                Done / Back to Order
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
