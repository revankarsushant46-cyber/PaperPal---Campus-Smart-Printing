import React, { useState, useEffect, useRef } from 'react';
import { Order } from '../types';
import { Star, Sparkles, Check, X, Award } from 'lucide-react';
import { getFeedbackTagsForRating, getRatingLabel } from '../utils/feedback';

interface PostOrderRatingModalProps {
  order: Order;
  onSubmitReview: (review: { rating: number; comment?: string; tags?: string[] }) => void;
  onDismiss: () => void;
  title?: string;
}

export const PostOrderRatingModal: React.FC<PostOrderRatingModalProps> = ({
  order,
  onSubmitReview,
  onDismiss,
  title,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const submitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) {
        window.clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  const availableTags = getFeedbackTagsForRating(rating);

  const handleSelectRating = (star: number) => {
    setRating(star);
    const nextAllowed = new Set(getFeedbackTagsForRating(star));
    setSelectedTags((prev) => prev.filter((tag) => nextAllowed.has(tag)));
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitted) return;
    setSubmitted(true);
    submitTimerRef.current = window.setTimeout(() => {
      onSubmitReview({
        rating,
        comment: comment.trim() || undefined,
        tags: selectedTags.length > 0 ? selectedTags : undefined,
      });
    }, 550);
  };

  const activeStars = hoverRating !== null ? hoverRating : rating;

  return (
    <div className="bg-white dark:bg-[#101920] rounded-xl border border-slate-200 dark:border-slate-700/80 p-5 sm:p-6 relative text-slate-900 dark:text-slate-100 shadow-xl">
      {/* Top Close / Dismiss cross mark button */}
      <button
        type="button"
        onClick={onDismiss}
        className="absolute top-4 right-4 w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-500 dark:text-slate-300 transition-colors cursor-pointer"
        title="Close feedback"
        aria-label="Close feedback popup"
      >
        <X className="w-4 h-4" />
      </button>

      {submitted ? (
        <div className="py-6 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-full bg-teal-600 dark:bg-[#2dd4bf] text-white dark:text-slate-950 flex items-center justify-center mx-auto">
            <Check className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Thank you for rating {order.shopName}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Your feedback is saved to this order and helps campus students pick reliable printers.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-start gap-3 pr-10">
            <div className="w-10 h-10 rounded-lg bg-teal-50 dark:bg-teal-500/15 border border-teal-200/80 dark:border-teal-400/30 text-teal-700 dark:text-[#2dd4bf] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-[#2dd4bf]">
                  {title || 'Order Complete · Feedback'}
                </span>
                <Sparkles className="w-3 h-3 text-teal-600 dark:text-[#2dd4bf]" />
              </div>
              <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-white leading-snug mt-0.5">
                How was your print experience at {order.shopName}?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[340px]">
                Order #{order.orderNumber} · {order.file?.name || 'Document'}
              </p>
            </div>
          </div>

          {/* Interactive 5-Star Rating Selector */}
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleSelectRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(null)}
                  className="p-1 transition-transform hover:scale-110 cursor-pointer focus:outline-hidden"
                  aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
                >
                  <Star
                    className={`w-7 h-7 transition-colors ${
                      star <= activeStars
                        ? 'text-teal-600 dark:text-[#2dd4bf] fill-teal-500 dark:fill-[#2dd4bf]'
                        : 'text-slate-300 dark:text-slate-700 fill-transparent'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="text-xs">
              <span className="font-bold text-sm text-slate-900 dark:text-white block tabular-nums">
                {activeStars} / 5 Stars
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {getRatingLabel(activeStars)}
              </span>
            </div>
          </div>

          {/* Rating-Aware Quick Tags */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              {rating >= 4 ? 'What stood out most?' : 'What could be better?'}
            </label>
            <div className="flex flex-wrap gap-2">
              {availableTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 dark:bg-[#2dd4bf] text-white dark:text-slate-950 border-slate-900 dark:border-[#2dd4bf]'
                        : 'bg-white dark:bg-[#0b1318] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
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
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Add a short comment (optional)
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="e.g. Sharp colors, zero wait, smooth pickup at counter..."
              className="w-full text-xs font-medium bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white p-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#101920] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-colors"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onDismiss}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Maybe later
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-teal-600 dark:bg-[#2dd4bf] hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              Submit Feedback
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
