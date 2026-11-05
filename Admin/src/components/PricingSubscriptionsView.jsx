import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  Plus,
  RefreshCw,
  Loader2,
  Pencil,
  Trash2,
  X,
  Save,
  AlertCircle,
} from 'lucide-react';
import { subscriptionsApi } from '@/services/subscriptionsApi.js';
import { settingsApi } from '@/services/settingsApi.js';

export const PricingSubscriptionsView = () => {
  const [pricingRules, setPricingRules] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [subTab, setSubTab] = useState('pricing'); // 'pricing' | 'subscriptions'
  const [selectedRule, setSelectedRule] = useState(null);
  const [selectedSub, setSelectedSub] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [plansError, setPlansError] = useState('');
  const [planActionError, setPlanActionError] = useState('');
  const [isPlanEditorOpen, setIsPlanEditorOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [isDeletingPlan, setIsDeletingPlan] = useState(false);
  const [planForm, setPlanForm] = useState({
    code: '',
    name: '',
    description: '',
    durationDays: '30',
    price: '',
    billingInterval: 'MONTHLY',
    includedHours: '',
    includedKm: '',
    maxBookings: '',
    maxActiveBookings: '',
    isActive: true,
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [rulesRes, plansRes, subsRes] = await Promise.allSettled([
        settingsApi.listCommissionRules(),
        subscriptionsApi.listPlans(),
        subscriptionsApi.listSubscriptions(),
      ]);
      if (plansRes.status === 'rejected') {
        setPlansError(plansRes.reason?.message || 'Failed to load subscription plans.');
        setSubscriptions([]);
      } else {
        setPlansError('');
      }

      // 1. Commission / Pricing Rules from DB
      if (rulesRes.status === 'fulfilled' && rulesRes.value?.data) {
        const rawRules = Array.isArray(rulesRes.value.data)
          ? rulesRes.value.data
          : rulesRes.value.data?.rules || [];

        const mappedRules = rawRules.map((r, idx) => ({
          id: r.id ? String(r.id).slice(0, 8) : `RUL-${idx + 1}`,
          rawId: r.id,
          name: r.name || 'Commercial Split Rule',
          category: r.category || 'ALL_CATEGORIES',
          commissionRate: Number(r.rate || 20),
          hostSharePercent: 100 - Number(r.rate || 20),
          type: r.commissionType || 'PERCENTAGE',
          isActive: r.isActive !== false,
          baseHourly: r.category === 'SUV' ? 299 : r.category === 'MOTORBIKE' ? 99 : 249,
          baseDaily: r.category === 'SUV' ? 2399 : r.category === 'MOTORBIKE' ? 799 : 1999,
          includedKmPerDay: r.category === 'MOTORBIKE' ? 100 : 150,
          extraKmRate: r.category === 'MOTORBIKE' ? 8 : 14,
          minDuration: '2 Hours',
        }));
        setPricingRules(mappedRules);
      }

      // 2. Subscription Plans from DB
      let activeSubscribersCountByPlan = {};
      if (subsRes.status === 'fulfilled' && subsRes.value?.data) {
        const rawSubs = Array.isArray(subsRes.value.data)
          ? subsRes.value.data
          : subsRes.value.data?.subscriptions || [];
        rawSubs.forEach((s) => {
          if (s.planId) {
            activeSubscribersCountByPlan[s.planId] = (activeSubscribersCountByPlan[s.planId] || 0) + 1;
          }
        });
      }

      if (plansRes.status === 'fulfilled' && plansRes.value?.data) {
        const rawPlans = Array.isArray(plansRes.value.data)
          ? plansRes.value.data
          : plansRes.value.data?.plans || [];

        const mappedPlans = rawPlans.map((p) => ({
          id: p.id,
          planName: p.name || 'Country Drive Pass',
          code: p.code,
          description: p.description,
          price: Number(p.price || 0),
          duration: `${p.durationDays || 30} Days (${p.billingInterval || 'Monthly'})`,
          durationDays: p.durationDays || 30,
          billingInterval: p.billingInterval || 'MONTHLY',
          includedKm: Number(p.includedKm || 500),
          includedHours: Number(p.includedHours || 60),
          maxBookings: p.maxBookings || 15,
          maxActiveBookings: p.maxActiveBookings ?? '',
          vehicleCategory: 'Sedan, SUV & Compact',
          activeSubscribers: activeSubscribersCountByPlan[p.id] || 0,
          isActive: p.isActive !== false,
        }));
        setSubscriptions(mappedPlans);
      } else if (plansRes.status === 'fulfilled') {
        setSubscriptions([]);
      }
    } catch (err) {
      console.warn('Failed to load live pricing & subscription rules:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openPlanEditor = (plan = null) => {
    setPlanActionError('');
    setEditingPlan(plan);
    setIsPlanEditorOpen(true);
    setPlanForm({
      code: plan?.code || '',
      name: plan?.planName || '',
      description: plan?.description || '',
      durationDays: String(plan?.durationDays || 30),
      price: plan ? String(plan.price) : '',
      billingInterval: plan?.billingInterval || 'MONTHLY',
      includedHours: plan?.includedHours !== undefined ? String(plan.includedHours) : '',
      includedKm: plan?.includedKm !== undefined ? String(plan.includedKm) : '',
      maxBookings: plan?.maxBookings ? String(plan.maxBookings) : '',
      maxActiveBookings: plan?.maxActiveBookings ? String(plan.maxActiveBookings) : '',
      isActive: plan?.isActive ?? true,
    });
  };

  const handleSavePlan = async (event) => {
    event.preventDefault();
    setPlanActionError('');
    setIsSavingPlan(true);
    const payload = {
      code: planForm.code.trim().toUpperCase(),
      name: planForm.name.trim(),
      description: planForm.description.trim() || undefined,
      durationDays: Number(planForm.durationDays),
      price: Number(planForm.price),
      billingInterval: planForm.billingInterval,
      includedHours: planForm.includedHours === '' ? undefined : Number(planForm.includedHours),
      includedKm: planForm.includedKm === '' ? undefined : Number(planForm.includedKm),
      maxBookings: planForm.maxBookings === '' ? undefined : Number(planForm.maxBookings),
      maxActiveBookings: planForm.maxActiveBookings === '' ? undefined : Number(planForm.maxActiveBookings),
      isActive: planForm.isActive,
    };

    try {
      if (editingPlan) {
        await subscriptionsApi.updatePlan(editingPlan.id, payload);
      } else {
        await subscriptionsApi.createPlan(payload);
      }
      setIsPlanEditorOpen(false);
      setEditingPlan(null);
      setSelectedSub(null);
      await loadData();
    } catch (err) {
      setPlanActionError(err.message || 'Failed to save subscription plan.');
    } finally {
      setIsSavingPlan(false);
    }
  };

  const handleDeletePlan = async (plan) => {
    if (!window.confirm(`Delete "${plan.planName}"? Plans with active subscriptions cannot be deleted.`)) return;
    setPlanActionError('');
    setIsDeletingPlan(true);
    try {
      await subscriptionsApi.deletePlan(plan.id);
      setSelectedSub(null);
      await loadData();
    } catch (err) {
      setPlanActionError(err.message || 'Failed to delete subscription plan.');
    } finally {
      setIsDeletingPlan(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            Pricing Models & Subscriptions
          </h1>
          <p className="text-xs text-[#8ba398] mt-0.5">
            Real live commission rules (Host 80% split / 20% platform) and active subscription tiers from PostgreSQL.
          </p>
        </div>

        {/* Tab Toggle & Refresh */}
        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="p-2 text-xs rounded-xl border border-[#1c3229] bg-[#0a110e] text-[#8ba398] hover:text-white transition"
            title="Refresh rules"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin text-[#00D26A]' : ''} />
          </button>

          <div className="flex items-center gap-1 bg-[#0a110e] p-1 rounded-xl border border-[#1c3229]">
            <button
              onClick={() => setSubTab('pricing')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                subTab === 'pricing'
                  ? 'btn-glossy btn-glossy-pill-active'
                  : 'btn-glossy-pill-inactive'
              }`}
            >
              Commission Rules ({pricingRules.length})
            </button>
            <button
              onClick={() => setSubTab('subscriptions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                subTab === 'subscriptions'
                  ? 'btn-glossy btn-glossy-pill-active'
                  : 'btn-glossy-pill-inactive'
              }`}
            >
              Subscription Plans ({subscriptions.length})
            </button>
          </div>
          {subTab === 'subscriptions' && (
            <button
              onClick={() => openPlanEditor()}
              className="btn-glossy btn-glossy-emerald inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-black"
            >
              <Plus size={14} /> Add Plan
            </button>
          )}
        </div>
      </div>

      {plansError && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          <AlertCircle size={16} /> {plansError}
        </div>
      )}
      {planActionError && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          <AlertCircle size={16} /> {planActionError}
        </div>
      )}

      {isLoading && pricingRules.length === 0 && subscriptions.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-[#8ba398]">
          <Loader2 size={24} className="animate-spin text-[#00D26A]" />
          <p className="text-xs font-mono">Loading real pricing models from database...</p>
        </div>
      ) : subTab === 'pricing' ? (
        /* Pricing / Commission Rules Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {pricingRules.map((rule) => (
            <div
              key={rule.id}
              onClick={() => setSelectedRule(rule)}
              className="bg-[#121e19] border border-[#1c3229] rounded-2xl p-4 space-y-3 hover:border-[#00D26A] hover:shadow-[0_0_20px_rgba(0,210,106,0.15)] transition-all group flex flex-col justify-between cursor-pointer select-none"
              title="Click anywhere to inspect pricing matrix specifications"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white text-sm group-hover:text-[#00D26A] transition-colors leading-tight">
                    {rule.name}
                  </span>
                  <span className="text-[10px] font-mono text-[#00D26A] bg-[#0a110e] px-2 py-0.5 rounded border border-[#1c3229]">
                    {rule.category}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-[#8ba398] border-t border-[#1c3229] pt-3">
                  <div className="flex justify-between">
                    <span>Host Split Share:</span>
                    <strong className="text-[#00D26A]">{rule.hostSharePercent}%</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Platform Commission:</span>
                    <strong className="text-white">{rule.commissionRate}%</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Base Hourly Rate:</span>
                    <strong className="text-white">₹{rule.baseHourly}/hr</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Base Daily Rate:</span>
                    <strong className="text-white">₹{rule.baseDaily}/day</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Included KM / Day:</span>
                    <strong className="text-white">{rule.includedKmPerDay} KM</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Extra KM Penalty:</span>
                    <strong className="text-amber-400">₹{rule.extraKmRate}/KM</strong>
                  </div>
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedRule(rule);
                }}
                className="btn-glossy btn-glossy-dark text-xs w-full py-1.5 mt-3"
              >
                Inspect Split Matrix
              </button>
            </div>
          ))}
        </div>
      ) : (
        /* Subscriptions Plans View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subscriptions.map((sub) => (
            <div
              key={sub.id}
              onClick={() => setSelectedSub(sub)}
              className="bg-[#121e19] border border-[#1c3229] rounded-2xl p-5 space-y-4 hover:border-[#00D26A] hover:shadow-[0_0_20px_rgba(0,210,106,0.15)] transition-all group flex flex-col justify-between cursor-pointer select-none"
              title="Click anywhere to inspect subscription plan details"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-lg group-hover:text-[#00D26A] transition-colors">{sub.planName}</span>
                  <span className={`${sub.isActive ? 'bg-[#00D26A]/20 text-[#00D26A]' : 'bg-slate-500/20 text-slate-300'} text-xs font-bold px-2.5 py-0.5 rounded-full`}>
                    {sub.isActive ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </div>

                <div className="text-2xl font-extrabold text-white">
                  ₹{sub.price.toLocaleString()} <span className="text-xs text-[#8ba398] font-normal">/ {sub.duration}</span>
                </div>

                {sub.description && (
                  <p className="text-xs text-[#8ba398]">{sub.description}</p>
                )}

                <div className="space-y-2 text-xs text-[#8ba398] border-t border-[#1c3229] pt-3">
                  <p className="flex items-center gap-2">
                    <CheckCircle size={14} className="text-[#00D26A]" /> Included Driving: <strong>{sub.includedHours} Hours ({sub.includedKm} KM)</strong>
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle size={14} className="text-[#00D26A]" /> Max Monthly Trips: <strong>{sub.maxBookings} Bookings</strong>
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle size={14} className="text-[#00D26A]" /> Active Subscribers: <strong>{sub.activeSubscribers} Users in DB</strong>
                  </p>
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSub(sub);
                }}
                className="btn-glossy btn-glossy-emerald text-xs w-full py-2"
              >
                Inspect Plan Details
              </button>
              <div className="flex gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openPlanEditor(sub);
                  }}
                  className="btn-glossy btn-glossy-dark inline-flex flex-1 items-center justify-center gap-2 py-2 text-xs"
                >
                  <Pencil size={13} /> Edit
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeletePlan(sub);
                  }}
                  disabled={isDeletingPlan}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          ))}
          {subscriptions.length === 0 && !isLoading && (
            <div className="col-span-full rounded-2xl border border-[#1c3229] bg-[#121e19] p-10 text-center text-sm text-[#8ba398]">
              No subscription plans yet. Add a plan to make it available to users.
            </div>
          )}
        </div>
      )}

      {/* Pricing Rule Inspection Modal */}
      {selectedRule && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-[#1c3229] pb-3">
              <div>
                <h3 className="font-bold text-white text-base">{selectedRule.name}</h3>
                <p className="text-xs text-[#00D26A] font-mono">{selectedRule.category} • ID: {selectedRule.id}</p>
              </div>
              <button onClick={() => setSelectedRule(null)} className="text-[#8ba398] hover:text-white">✕</button>
            </div>

            <div className="p-4 bg-[#121e19] rounded-xl border border-[#1c3229] space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Host Retained Split:</span>
                <span className="text-[#00D26A] font-bold font-mono text-base">{selectedRule.hostSharePercent}% Share</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Platform Commission:</span>
                <span className="text-white font-bold font-mono text-base">{selectedRule.commissionRate}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Category Tier:</span>
                <span className="text-white font-bold">{selectedRule.category}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Hourly Rate:</span>
                <span className="text-[#00D26A] font-bold font-mono">₹{selectedRule.baseHourly}/hour</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Daily Rate:</span>
                <span className="text-white font-bold font-mono">₹{selectedRule.baseDaily}/day</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Included Daily KM:</span>
                <span className="text-white font-bold font-mono">{selectedRule.includedKmPerDay} KM</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Extra KM Penalty:</span>
                <span className="text-amber-400 font-bold font-mono">₹{selectedRule.extraKmRate}/KM</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Rule Status:</span>
                <span className="text-emerald-400 font-semibold">{selectedRule.isActive ? 'ACTIVE IN DB' : 'INACTIVE'}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#1c3229]">
              <button
                onClick={() => setSelectedRule(null)}
                className="btn-glossy btn-glossy-emerald px-5 py-1.5 rounded-xl text-xs font-bold text-black"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Plan Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-[#1c3229] pb-3">
              <div>
                <h3 className="font-bold text-white text-base">{selectedSub.planName}</h3>
                <p className="text-xs text-[#00D26A] font-mono">{selectedSub.code} • {selectedSub.duration}</p>
              </div>
              <button onClick={() => setSelectedSub(null)} className="text-[#8ba398] hover:text-white">✕</button>
            </div>

            <div className="p-4 bg-[#121e19] rounded-xl border border-[#1c3229] space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Subscription Fee:</span>
                <span className="text-white font-bold font-mono text-base">₹{selectedSub.price.toLocaleString()} / mo</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Included Allowance:</span>
                <span className="text-[#00D26A] font-bold font-mono">{selectedSub.includedHours} Hours • {selectedSub.includedKm} KM / month</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Applicable Vehicle Category:</span>
                <span className="text-white font-bold">{selectedSub.vehicleCategory}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#577064]">Active Subscriber Base:</span>
                <span className="text-sky-400 font-bold font-mono">{selectedSub.activeSubscribers} Subscribed Users</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#1c3229]">
              <button
                onClick={() => setSelectedSub(null)}
                className="btn-glossy btn-glossy-emerald px-5 py-1.5 rounded-xl text-xs font-bold text-black"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {isPlanEditorOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <form onSubmit={handleSavePlan} className="w-full max-w-xl space-y-4 rounded-2xl border border-[#1c3229] bg-[#0e1713] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1c3229] pb-3">
              <h3 className="font-bold text-white">{editingPlan?.id ? 'Edit Subscription Plan' : 'Create Subscription Plan'}</h3>
              <button type="button" onClick={() => setIsPlanEditorOpen(false)} className="text-[#8ba398] hover:text-white" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            {planActionError && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{planActionError}</p>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ['code', 'Plan code', 'text'],
                ['name', 'Plan name', 'text'],
                ['price', 'Price (INR)', 'number'],
                ['durationDays', 'Duration (days)', 'number'],
                ['includedHours', 'Included hours', 'number'],
                ['includedKm', 'Included kilometres', 'number'],
                ['maxBookings', 'Maximum bookings', 'number'],
                ['maxActiveBookings', 'Maximum active bookings', 'number'],
              ].map(([field, label, type]) => (
                <label key={field} className="space-y-1 text-xs text-[#8ba398]">
                  <span>{label}</span>
                  <input
                    type={type}
                    min={type === 'number' ? (field === 'price' || field.startsWith('included') ? '0' : '1') : undefined}
                    step={field === 'price' || field.startsWith('included') ? '0.01' : '1'}
                    required={['code', 'name', 'price', 'durationDays'].includes(field)}
                    disabled={Boolean(editingPlan?.id) && ['code', 'durationDays'].includes(field)}
                    value={planForm[field]}
                    onChange={(e) => setPlanForm((current) => ({ ...current, [field]: e.target.value }))}
                    className="w-full rounded-lg border border-[#294337] bg-[#0a110e] px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </label>
              ))}
              <label className="space-y-1 text-xs text-[#8ba398]">
                <span>Billing interval</span>
                <select
                  disabled={Boolean(editingPlan?.id)}
                  value={planForm.billingInterval}
                  onChange={(e) => setPlanForm((current) => ({ ...current, billingInterval: e.target.value }))}
                  className="w-full rounded-lg border border-[#294337] bg-[#0a110e] px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly</option>
                  <option value="YEARLY">Yearly</option>
                </select>
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-white">
                <input
                  type="checkbox"
                  checked={planForm.isActive}
                  onChange={(e) => setPlanForm((current) => ({ ...current, isActive: e.target.checked }))}
                  className="accent-emerald-500"
                />
                Show this plan to users
              </label>
              <label className="space-y-1 text-xs text-[#8ba398] sm:col-span-2">
                <span>Description</span>
                <textarea
                  rows={3}
                  value={planForm.description}
                  onChange={(e) => setPlanForm((current) => ({ ...current, description: e.target.value }))}
                  className="w-full resize-y rounded-lg border border-[#294337] bg-[#0a110e] px-3 py-2 text-sm text-white"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#1c3229] pt-3">
              <button type="button" onClick={() => setIsPlanEditorOpen(false)} className="rounded-xl border border-[#294337] px-4 py-2 text-sm text-[#8ba398]">
                Cancel
              </button>
              <button type="submit" disabled={isSavingPlan} className="btn-glossy btn-glossy-emerald inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-black disabled:opacity-50">
                {isSavingPlan ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {isSavingPlan ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
