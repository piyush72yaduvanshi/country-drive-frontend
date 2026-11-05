import React from 'react';
import AccountShell from '../components/account/AccountShell';
import MyBookingsSection from '../components/account/MyBookingsSection';

export default function MyBookingsPage() {
  return (
    <AccountShell activeTab="bookings">
      <MyBookingsSection />
    </AccountShell>
  );
}
