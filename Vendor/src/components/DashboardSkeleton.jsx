import React from 'react';
import './loading.css';

export default function DashboardSkeleton({ activeTab }) {
  return (
    <div className="cd-dashboard-skeleton space-y-5" role="status" aria-label="Loading host dashboard" aria-busy="true">
      <div aria-hidden="true" className="space-y-5">
        <div className="host-overview-hero">
          <div className="space-y-3">
            <div className="cd-skeleton h-8 w-4/5" />
            <div className="cd-skeleton h-4 w-full" />
            <div className="cd-skeleton h-4 w-2/3" />
          </div>
          <div className="cd-skeleton h-24 sm:h-36 w-full" />
        </div>
        {activeTab === 'overview' ? (
          <>
            <div className="host-metric-grid grid grid-cols-2 lg:grid-cols-3 gap-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div className="rounded-2xl border border-orange-100 bg-white p-4 space-y-3" key={index}>
                  <div className="cd-skeleton h-4 w-3/4" />
                  <div className="cd-skeleton h-8 w-2/3" />
                  <div className="cd-skeleton h-3 w-1/2" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Array.from({ length: 4 }, (_, index) => (
                <div className="rounded-xl border border-orange-100 bg-white p-3 space-y-3" key={index}>
                  <div className="cd-skeleton h-3 w-3/4" />
                  <div className="cd-skeleton h-6 w-1/3" />
                </div>
              ))}
            </div>
          </>
        ) : null}
        <div className="rounded-2xl border border-orange-100 bg-white p-4 sm:p-5 space-y-3">
          <div className="cd-skeleton h-5 w-40 max-w-full" />
          {Array.from({ length: 4 }, (_, index) => (
            <div className="flex items-center gap-3 border-b border-orange-50 py-3 last:border-0" key={index}>
              <div className="cd-skeleton h-12 w-14 shrink-0" />
              <div className="flex-1 min-w-0 space-y-3">
                <div className="cd-skeleton h-4 w-3/4" />
                <div className="cd-skeleton h-3 w-1/2" />
              </div>
              <div className="cd-skeleton h-9 w-16 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
