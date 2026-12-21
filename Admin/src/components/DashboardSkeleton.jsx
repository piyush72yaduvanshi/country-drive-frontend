import React from 'react';
import './loading.css';

export default function DashboardSkeleton() {
  return (
    <div className="cd-dashboard-skeleton admin space-y-6" role="status" aria-busy="true" aria-label="Loading dashboard metrics">
      <div aria-hidden="true" className="space-y-6">
        <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="cd-skeleton h-4 w-36" />
          <div className="cd-skeleton h-8 w-3/4 max-w-md" />
          <div className="cd-skeleton h-4 w-2/3 max-w-sm" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="bg-[#0e1713] border border-[#1c3229] rounded-2xl p-5 space-y-4">
              <div className="flex justify-between gap-2">
                <div className="cd-skeleton h-4 w-24" />
                <div className="cd-skeleton h-8 w-8 shrink-0" />
              </div>
              <div className="cd-skeleton h-8 w-24" />
              <div className="cd-skeleton h-3 w-3/4" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-[#0e1713] border border-[#1c3229] rounded-2xl p-5 space-y-4">
            <div className="cd-skeleton h-5 w-40" />
            <div className="cd-skeleton h-64 w-full" />
          </div>
          <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl p-5 space-y-5">
            <div className="cd-skeleton h-5 w-32" />
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="space-y-2">
                <div className="cd-skeleton h-3 w-1/2" />
                <div className="cd-skeleton h-2 w-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl p-5 space-y-3">
          <div className="cd-skeleton h-5 w-40" />
          {Array.from({ length: 3 }, (_, index) => <div key={index} className="cd-skeleton h-12 w-full" />)}
        </div>
      </div>
    </div>
  );
}
