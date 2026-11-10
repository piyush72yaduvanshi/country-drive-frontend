// Frontend/Vendor/components/ReviewsTab.js
import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, Car, CheckCircle2, Send, AlertCircle, RefreshCw, ThumbsUp } from 'lucide-react';
import { vendorApi } from '../lib/api';

export default function ReviewsTab({ vehicles = [] }) {
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [reviewsData, setReviewsData] = useState({
    averageRating: null,
    totalReviews: 0,
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    reviews: [],
  });
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [replyText, setReplyText] = useState({});
  const [submittingReply, setSubmittingReply] = useState({});
  const [notification, setNotification] = useState('');

  useEffect(() => {
    if (vehicles.length > 0 && !selectedVehicleId) {
      setSelectedVehicleId(vehicles[0].id);
    }
  }, [vehicles, selectedVehicleId]);

  useEffect(() => {
    if (!selectedVehicleId) return;

    let isMounted = true;
    async function fetchReviews() {
      try {
        setLoading(true);
        setLoadError('');
        const res = await vendorApi.getVehicleReviews(selectedVehicleId);
        if (isMounted && res) {
          const reviewRows = Array.isArray(res.reviews) ? res.reviews.map((review) => ({
            ...review,
            hostResponse: review.response?.response || '',
            hostRespondedAt: review.response?.createdAt || null,
          })) : [];
          const stats = res.stats || {};
          setReviewsData({
            averageRating: stats.averageRating ?? null,
            totalReviews: stats.totalReviews ?? reviewRows.length,
            breakdown: stats.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
            reviews: reviewRows,
          });
        }
      } catch (err) {
        if (isMounted) setLoadError(err?.message || 'Could not load vehicle reviews.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchReviews();
    return () => {
      isMounted = false;
    };
  }, [selectedVehicleId]);

  const handleSendResponse = async (reviewId) => {
    const text = replyText[reviewId]?.trim();
    if (!text) return;

    try {
      setSubmittingReply((prev) => ({ ...prev, [reviewId]: true }));
      await vendorApi.respondToReview(reviewId, text);
      setNotification('Official host response posted successfully!');
      setTimeout(() => setNotification(''), 4000);

      // Update local review state
      setReviewsData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId ? { ...r, hostResponse: text, hostRespondedAt: new Date().toISOString() } : r
        ),
      }));
      setReplyText((prev) => ({ ...prev, [reviewId]: '' }));
    } catch (err) {
      alert(err.message || 'Failed to submit response. Please try again.');
    } finally {
      setSubmittingReply((prev) => ({ ...prev, [reviewId]: false }));
    }
  };

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Vehicle Reviews & Host Reputation</h2>
          <p className="mt-1 text-xs text-slate-500">
            View customer feedback, rating breakdown, and post official host responses.
          </p>
        </div>

        {/* Vehicle Selector */}
        <div className="flex items-center gap-2">
          <Car className="h-4 w-4 text-slate-400" />
          <select
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm outline-none focus:border-[#FF7A00]"
          >
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.registrationNumber || v.regNumber})
              </option>
            ))}
          </select>
        </div>
      </div>

      {notification && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {notification}
        </div>
      )}

      {/* Rating Summary Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {loadError && <p role="alert" className="md:col-span-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{loadError}</p>}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-center items-center text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Overall Rating</p>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-4xl font-extrabold text-slate-900">
              {reviewsData.averageRating == null ? '—' : Number(reviewsData.averageRating).toFixed(1)}
            </span>
            <span className="text-xs text-slate-400 font-semibold">/ 5.0</span>
          </div>
          <div className="flex gap-1 text-amber-400 mt-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-4 w-4 ${
                  reviewsData.averageRating != null && star <= Math.round(Number(reviewsData.averageRating))
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-200'
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            Based on {reviewsData.totalReviews} verified rental reviews
          </p>
        </div>

        <div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Rating Breakdown</p>
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = reviewsData.breakdown?.[stars] || 0;
            const pct = reviewsData.totalReviews > 0 ? (count / reviewsData.totalReviews) * 100 : 0;
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="w-12 font-medium text-slate-600 flex items-center gap-1">
                  {stars} <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                </span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right font-semibold text-slate-500">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Review List */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/50 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#FF7A00]" />
            <h3 className="text-sm font-bold text-slate-900">
              Customer Feedback for {selectedVehicle?.name || 'Selected Vehicle'}
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {reviewsData.reviews.length} total reviews
          </span>
        </div>

        <div className="p-5 space-y-5">
          {loading ? (
            <div className="py-12 text-center text-slate-400">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto text-[#FF7A00] mb-2" />
              <p className="text-xs font-medium">Loading verified customer reviews...</p>
            </div>
          ) : reviewsData.reviews.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400 mb-2">
                <Star className="h-6 w-6 text-slate-300" />
              </div>
              <p className="text-sm font-semibold text-slate-700">No customer reviews yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Customer reviews and ratings will automatically appear here once users complete trips in this vehicle.
              </p>
            </div>
          ) : (
            reviewsData.reviews.map((rev) => (
              <div key={rev.id} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {rev.customer?.name || rev.authorName || 'Customer'}
                      </span>
                      <span className="flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-2.5 w-2.5" /> Verified Trip
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('en-IN') : 'Recent Trip'}
                    </p>
                  </div>

                  <div className="flex gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= Number(rev.rating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  {rev.comment || rev.reviewText || 'No written comment provided.'}
                </p>

                {/* Host Response */}
                {rev.hostResponse ? (
                  <div className="mt-3 rounded-lg border-l-2 border-[#FF7A00] bg-orange-50/50 p-3 text-xs">
                    <p className="font-bold text-[#102A43] flex items-center gap-1.5 text-[11px]">
                      <span className="h-1.5 w-1.5 rounded-full cd-vendor-brand-gradient" />
                      Host Response
                      {rev.hostRespondedAt && (
                        <span className="text-[10px] text-slate-400 font-normal">
                          • {new Date(rev.hostRespondedAt).toLocaleDateString('en-IN')}
                        </span>
                      )}
                    </p>
                    <p className="text-slate-700 mt-1">{rev.hostResponse}</p>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-100 flex gap-2">
                    <input
                      type="text"
                      placeholder="Type official host response..."
                      value={replyText[rev.id] || ''}
                      onChange={(e) => setReplyText({ ...replyText, [rev.id]: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#FF7A00]"
                    />
                    <button
                      type="button"
                      disabled={submittingReply[rev.id] || !replyText[rev.id]?.trim()}
                      onClick={() => handleSendResponse(rev.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg cd-vendor-brand-gradient px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
                    >
                      <Send className="h-3 w-3" />
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
