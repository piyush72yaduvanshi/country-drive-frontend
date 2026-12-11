import React from 'react';
import AccountShell from '../components/account/AccountShell';
import MyBookingsSection from '../components/account/MyBookingsSection';
import RecurringBookingsSection from '../components/account/RecurringBookingsSection';

export default function MyBookingsPage() {
  return (
    <AccountShell activeTab="bookings">
      <MyBookingsSection />
      <RecurringBookingsSection />
    </AccountShell>
  );
}
