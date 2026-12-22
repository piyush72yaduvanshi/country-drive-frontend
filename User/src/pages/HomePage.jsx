import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppBanner from '../components/AppBanner';
import BookingBar from '../components/BookingBar';
import Hero from '../components/Hero';
import RoadCta from '../components/RoadCta';
import Testimonials from '../components/Testimonials';
import TopPicks from '../components/TopPicks';
import VehicleCategories from '../components/VehicleCategories';
import WhyUs from '../components/WhyUs';
import AvailableFleetSection from '../components/home/AvailableFleetSection';
import VideoGuidesSection from '../components/home/VideoGuidesSection';
import { useHomeVehicles } from '../hooks/useHomeVehicles';

export default function HomePage({ onOpenAppModal }) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [duration, setDuration] = useState('hourly');
  const [pickupDateTime, setPickupDateTime] = useState('');
  const navigate = useNavigate();
  const { vehicles, featuredVehicles, loading } = useHomeVehicles(selectedCategory);

  const handleSelectCategory = (category) => {
    setSelectedCategory(category);
    document.getElementById('fleet-preview')?.scrollIntoView({ behavior: 'smooth' });
  };

  const openCategoryVehicles = (category, city = 'all') => {
    const params = new URLSearchParams();
    if (city !== 'all') params.set('city', city);
    if (['hybrid', 'diesel', 'petrol'].includes(category)) {
      params.set('fuel', category);
    } else if (category !== 'all') {
      params.set('category', category);
    }
    navigate({ pathname: '/vehicles', search: params.toString() });
  };

  const handleFindVehicles = () => openCategoryVehicles(selectedCategory, selectedLocation);

  const handleViewAllVehicles = () => navigate('/vehicles');
  const handleBookVehicle = (vehicle) => navigate(`/booking/${vehicle.id}`);

  return (
    <div className="page-wrapper">
      <Hero />

      <BookingBar
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        selectedLocation={selectedLocation}
        onSelectLocation={setSelectedLocation}
        duration={duration}
        onSelectDuration={setDuration}
        pickupDateTime={pickupDateTime}
        onSelectDateTime={setPickupDateTime}
        onFindVehicles={handleFindVehicles}
      />

      <VehicleCategories
        onSelectCategory={openCategoryVehicles}
        onViewAll={handleViewAllVehicles}
      />

      <AvailableFleetSection
        vehicles={vehicles}
        featuredVehicles={featuredVehicles}
        loading={loading}
        selectedCategory={selectedCategory}
        onBookVehicle={handleBookVehicle}
        onViewAll={handleViewAllVehicles}
      />

      <WhyUs />
      <VideoGuidesSection />
      <TopPicks
        vehicles={vehicles}
        loading={loading}
        onBookVehicle={(vehicle) => navigate(vehicle.id ? `/booking/${vehicle.id}` : '/vehicles')}
        onViewAll={handleViewAllVehicles}
      />
      <AppBanner onOpenAppModal={onOpenAppModal} />
      <Testimonials />
      <RoadCta onFindVehicles={handleFindVehicles} />
    </div>
  );
}
