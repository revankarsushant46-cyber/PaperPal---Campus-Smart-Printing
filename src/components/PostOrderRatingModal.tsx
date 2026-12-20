import React, { useState } from 'react';
import { Order, ShopReview } from '../types';
import { Star, Sparkles, Check, MessageSquare, ThumbsUp, X, Award } from 'lucide-react';

interface PostOrderRatingModalProps {
  order: Order;
  onSubmitReview: (review: { rating: number; comment?: string; tags?: string[] }) => void;
  onDismiss: () => void;
}

export const PostOrderRatingModal: React.FC<PostOrderRatingModalProps> = ({
  order,
  onSubmitReview,
  onDismiss,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([
    '⚡ Fast Turnaround',
    '🎯 Flawless Colors',
  ]);
  const [submitted, setSubmitted] = useState(false);

  const availableTags = [
    '⚡ Fast Turnaround',
    '🎯 Flawless Colors',
    '📏 Clean Gutter Margins',
    '📦 Tamper Envelope Intact',
    '💰 Bulk Mode Saved Money',
    '🤝 Helpful Shop Operator',
  ];

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const getRatingLabel = (val: number) => {
    switch (val) {
      case 5:
        return 'Exceptional print quality & speed!';
      case 4:
        return 'Great print job, very satisfied.';
      case 3:
        return 'Decent quality, completed on time.';
      case 2:
        return 'Fair, had minor issues.';
      case 1:
        return 'Needs improvement.';
      default:
        return '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      onSubmitReview({
        rating,
        comment: comment.trim() || undefined,
        tags: selectedTags.length > 0 ? selectedTags : undefined,
      });
    }, 600);
  };

  const activeStars = hoverRating !== null ? hoverRating : rating;

  return (
    <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800 p-5 sm:p-6 shadow-md relative animate-in fade-in slide-in-from-bottom-2 text-black dark:text-white">
      {/* Top Close / Dismiss button */}
      <button
        onClick={onDismiss}
        className="absolute top-4 right-4 w-7 h-7 rounded-full border border-black/30 dark:border-cyan-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#122e35] text-slate-500 dark:text-cyan-200 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
        title="Dismiss review"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {submitted ? (
        <div className="py-6 text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-[#48e0d8] border-2 border-black flex items-center justify-center mx-auto shadow-xs">
            <Check className="w-6 h-6 text-black stroke-[3]" />
          </div>
          <h3 className="text-lg font-extrabold font-baloo text-black dark:text-white">
            Thank you for rating {order.shopName}!
          </h3>
          <p className="text-xs text-slate-600 dark:text-cyan-200 max-w-sm mx-auto">
            Your review boosts this shop's Specialist badge score and helps campus students find verified printers.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#48e0d8] border-2 border-black flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-black" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-teal-800 dark:text-[#48e0d8]">
                  Campus Verified Review
                </span>
                <Sparkles className="w-3 h-3 text-teal-600 dark:text-[#48e0d8]" />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold font-baloo text-black dark:text-white leading-snug">
                How was your print experience at {order.shopName}?
              </h3>
              <p className="text-xs text-slate-500 dark:text-cyan-300/80">
                Order #{order.orderNumber} ({order.file.name})
              </p>
            </div>
          </div>

          {/* Interactive 5-Star Rating Selector */}
          <div className="p-3.5 rounded-2xl bg-[#f0f9f8] dark:bg-[#071619] border border-teal-300 dark:border-cyan-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(null)}
                  className="p-1 text-slate-300 hover:scale-115 transition-transform cursor-pointer focus:outline-hidden"
                >
                  <Star
                    className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                      star <= activeStars
                        ? 'text-[#0a0a0a] dark:text-[#48e0d8] fill-[#48e0d8]'
                        : 'text-slate-300 dark:text-cyan-900/60 fill-slate-100 dark:fill-[#0c2227]'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="text-xs font-bold text-teal-950 dark:text-cyan-100">
              <span className="font-extrabold font-baloo text-sm text-black dark:text-white block">
                {activeStars} / 5 Stars
              </span>
              <span className="text-[11px] text-slate-600 dark:text-cyan-200">
                {getRatingLabel(activeStars)}
              </span>
            </div>
          </div>

          {/* Quality Endorsement Tags */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-cyan-200 uppercase tracking-wider mb-1.5">
              What stood out most? (Enhances shop's Specialist rank)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-black dark:bg-[#48e0d8] text-[#48e0d8] dark:text-black border-black dark:border-[#48e0d8] font-bold shadow-xs'
                        : 'bg-white dark:bg-[#07171a] text-slate-700 dark:text-cyan-200 border-black/20 dark:border-cyan-700 hover:border-black'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Short Optional Comment */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-cyan-200 uppercase tracking-wider mb-1">
              Add a short comment (optional):
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="e.g. Sharp color graphs, zero queue wait, pickup rack was clean..."
              className="w-full text-xs font-medium bg-slate-50 dark:bg-[#07171a] text-black dark:text-white p-2.5 rounded-xl border border-black/30 dark:border-cyan-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0c1f24] focus:border-teal-500 transition-colors"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={onDismiss}
              className="text-xs font-bold text-slate-500 dark:text-cyan-400/80 hover:text-black dark:hover:text-white underline cursor-pointer"
            >
              Maybe later
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#48e0d8] text-black font-extrabold text-xs uppercase tracking-wider border-2 border-black btn-press hover:bg-[#3cd0c8] transition-all cursor-pointer font-baloo shadow-xs"
            >
              SUBMIT REVIEW & BOOST SHOP
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
