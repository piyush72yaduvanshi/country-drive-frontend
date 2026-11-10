import React, { useState, useMemo } from 'react';
import {
  Car,
  Bike,
  Shield,
  ShieldCheck,
  TrendingUp,
  Clock,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Smartphone,
  FileCheck2,
  HelpCircle,
  Sparkles,
  Users,
  Search,
  ExternalLink,
  Menu,
  X,
  Layers,
  BarChart3,
  KeyRound,
  FileText,
  Check,
  Zap,
  PhoneCall,
  Lock,
  Compass
} from 'lucide-react';

// Simplified Vehicle Presets for Clean Calculator
const VEHICLE_PRESETS = {
  CAR: [
    {
      id: 'hatchback',
      name: 'Hatchback',
      examples: 'Maruti Swift, i10, WagonR, Tiago',
      dailyEarnings: 1200,
      badge: 'Popular',
      image: '/uploads/cards/White Modern SUV Studio Render.png'
    },
    {
      id: 'sedan',
      name: 'Sedan',
      examples: 'Honda City, Dzire, Verna, Ciaz',
      dailyEarnings: 1600,
      badge: 'Comfort',
      image: '/uploads/cards/White Suzuki-Style MPV Studio Render.png'
    },
    {
      id: 'suv',
      name: 'SUV / Compact SUV',
      examples: 'Hyundai Creta, Thar, Brezza, Scorpio',
      dailyEarnings: 2200,
      badge: 'Top Earner',
      image: '/uploads/cards/Glossy Black Off-Road SUV on White.png'
    },
    {
      id: 'luxury',
      name: 'Luxury & Prime',
      examples: 'BMW, Mercedes, Audi, Fortuner',
      dailyEarnings: 4200,
      badge: 'Premium',
      image: '/uploads/cards/Glossy Black Toyota SUV Studio Shot1.png'
    }
  ],
  TWO_WHEELER: [
    {
      id: 'scooty',
      name: 'Scooty / Gearless',
      examples: 'Activa 6G, Jupiter, Access 125',
      dailyEarnings: 500,
      badge: 'High Demand',
      image: '/uploads/cards/Modern White Scooter Product Render.png'
    },
    {
      id: 'motorbike',
      name: 'Motorbike / Cruiser',
      examples: 'Royal Enfield, Pulsar, Apache',
      dailyEarnings: 800,
      badge: 'Youth Choice',
      image: '/uploads/cards/Black and Orange Naked Street Motorcycle.png'
    },
    {
      id: 'ev',
      name: 'Electric Scooter (EV)',
      examples: 'Ather 450X, Ola S1, TVS iQube',
      dailyEarnings: 650,
      badge: 'Zero Fuel',
      image: '/uploads/cards/Pastel Blue Modern Scooter Product Shot.png'
    }
  ]
};

export default function HostLandingPage({
  onStartHosting,
  onHostLogin,
  onGoToDashboard,
  isAuthenticated = false,
  currentHost = null
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Simplified Calculator State
  const [vehicleTab, setVehicleTab] = useState('CAR'); // 'CAR' | 'TWO_WHEELER'
  const [selectedPresetId, setSelectedPresetId] = useState('suv');
  const [daysPerMonth, setDaysPerMonth] = useState(18);

  // Active Category in Category Section
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // FAQ Search and Filter
  const [faqCategory, setFaqCategory] = useState('ALL');
  const [faqSearchQuery, setFaqSearchQuery] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Active Dashboard Preview Tab
  const [dashboardPreviewTab, setDashboardPreviewTab] = useState('overview');

  const selectedPreset = useMemo(() => {
    const list = VEHICLE_PRESETS[vehicleTab];
    return list.find((p) => p.id === selectedPresetId) || list[0];
  }, [vehicleTab, selectedPresetId]);

  const handleTabChange = (newTab) => {
    setVehicleTab(newTab);
    const firstPreset = VEHICLE_PRESETS[newTab][0];
    setSelectedPresetId(firstPreset.id);
  };

  // Clean, realistic monthly earnings without confusing subtractions
  const calculatedMonthlyEarnings = useMemo(() => {
    if (!selectedPreset) return 35000;
    return Math.round(selectedPreset.dailyEarnings * daysPerMonth);
  }, [selectedPreset, daysPerMonth]);

  // Smooth scroll helper
  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      const offset = 80;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = el.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  // 16 Comprehensive CountryDrive FAQs matching real platform policies
  const faqs = [
    {
      q: 'Who can become a CountryDrive Host?',
      a: 'Any individual, vehicle owner, or fleet partner who owns a legally registered, roadworthy car or two-wheeler with valid documentation (RC, comprehensive insurance, and PUC) can list their vehicle on CountryDrive. You must be at least 18 years old and pass Aadhaar or government ID KYC verification.',
      cat: 'Getting Started'
    },
    {
      q: 'Which vehicle categories can I list on CountryDrive?',
      a: 'CountryDrive currently supports Hatchbacks, Sedans, SUVs, Luxury & Premium vehicles, Scooters/Scooties, and Motorbikes across Petrol, Diesel, Electric (EV), Hybrid, and CNG powertrains. Commercial and private vehicles meeting local transport compliance may be listed.',
      cat: 'Vehicles'
    },
    {
      q: 'How do I register as a Host?',
      a: 'Click "Become a Host", enter your mobile number, verify with an instant one-time password (OTP), and enter your basic contact details. From there, you will gain access to the Host Partner Central where you can submit your vehicle specifications and documents.',
      cat: 'Getting Started'
    },
    {
      q: 'Which documents are required for vehicle onboarding?',
      a: 'You will need: 1) Valid Vehicle Registration Certificate (RC), 2) Active Comprehensive Insurance policy, 3) Valid Pollution Under Control (PUC) certificate, 4) Fitness certificate (if applicable), 5) Clear photos of all 4 sides plus interior & dashboard, and 6) Host Aadhaar/PAN for KYC verification.',
      cat: 'Requirements'
    },
    {
      q: 'How does vehicle verification and approval work?',
      a: 'Once you upload your vehicle details and documents through the Add Vehicle wizard, the CountryDrive compliance team reviews the submitted records against transport authorities. Verification is typically completed within 12 to 24 business hours, after which your vehicle is published to the live marketplace.',
      cat: 'Requirements'
    },
    {
      q: 'How do bookings reach me?',
      a: 'When an authorized customer books your vehicle, the reservation appears instantly in your Host Dashboard under "Bookings" and "Upcoming Bookings". You will also receive an automated dashboard notification and SMS/WhatsApp alert with customer pickup details.',
      cat: 'Bookings'
    },
    {
      q: 'Can I manage vehicle availability or block personal use days?',
      a: 'Yes, absolutely. You retain 100% control over your vehicle schedule. You can mark your vehicle as "Available" or "Maintenance / Blocked" directly from the "My Vehicles" tab in your Host Dashboard whenever you need it for personal trips.',
      cat: 'Fleet'
    },
    {
      q: 'How are rental prices and hourly rates determined?',
      a: 'You set your own baseline hourly rate and daily rate when adding or editing your vehicle. CountryDrive provides recommended market benchmarks based on category and city demand, but you have the final authority to adjust your pricing anytime.',
      cat: 'Earnings'
    },
    {
      q: 'How are host earnings and platform commission calculated?',
      a: 'CountryDrive operates on a transparent 80/20 revenue model: 80% of the gross rental revenue from verified completed trips goes directly to you as the host, while 20% covers platform services, customer discovery, payment processing, and host software infrastructure.',
      cat: 'Earnings'
    },
    {
      q: 'When and how are payouts processed to my bank account?',
      a: 'Payouts are processed directly via NEFT/IMPS to the verified bank account provided in your Host Profile under the Settlements tab. Payout requests or automated cycles are settled within 2 to 3 banking days after a rental trip is successfully completed and verified.',
      cat: 'Earnings'
    },
    {
      q: 'What happens if a customer cancels a booking?',
      a: 'Cancellations follow CountryDrive’s fair marketplace policy. If a customer cancels within the permissible free window, your vehicle is instantly re-listed for new renters. If a late cancellation occurs, applicable cancellation compensation according to our Host Cancellation Policy is credited to your ledger.',
      cat: 'Bookings'
    },
    {
      q: 'How does the customer pickup and return handover work?',
      a: 'Before vehicle departure, you or your representative use CountryDrive’s Digital Inspection Tool in the Host Dashboard to record the start odometer, starting fuel level, and timestamped photos. Upon return, the same quick digital inspection is performed to verify vehicle condition.',
      cat: 'Bookings'
    },
    {
      q: 'How can I track active rentals in real time?',
      a: 'The "Active Rentals" tab in your Host Dashboard displays all vehicles currently with customers, including trip start time, scheduled return window, customer contact details, and remaining rental duration.',
      cat: 'Bookings'
    },
    {
      q: 'What should I do if a vehicle is returned with damages or fuel deficit?',
      a: 'During the Return Inspection flow in the dashboard, document the discrepancy (e.g. lower fuel level or cosmetic damage) with clear photos and odometer readings. The system logs the report and notifies the CountryDrive Dispute Resolution team for claim assessment.',
      cat: 'Fleet'
    },
    {
      q: 'Can I list multiple vehicles on a single host account?',
      a: 'Yes! Whether you own a single personal car or manage a commercial fleet of 20+ vehicles and two-wheelers, you can list and manage all vehicles under one unified CountryDrive Host account with consolidated earnings and settlement reports.',
      cat: 'Fleet'
    },
    {
      q: 'How do I update my vehicle details, rates, or photos later?',
      a: 'Open your Host Dashboard, navigate to "My Vehicles", and click "Edit" on any listing. You can modify hourly rates, security deposit amount, included kilometers per hour, extra km charges, and upload fresh vehicle media whenever required.',
      cat: 'Fleet'
    }
  ];

  // Filtered FAQs
  const filteredFaqs = useMemo(() => {
    return faqs.filter((faq) => {
      const matchesCategory = faqCategory === 'ALL' || faq.cat === faqCategory;
      const matchesQuery =
        !faqSearchQuery.trim() ||
        faq.q.toLowerCase().includes(faqSearchQuery.toLowerCase()) ||
        faq.a.toLowerCase().includes(faqSearchQuery.toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [faqs, faqCategory, faqSearchQuery]);

  // All supported categories for Section 7
  const categoriesList = [
    {
      name: 'Hatchback',
      badge: 'Popular',
      type: 'Car',
      engine: '1.0L - 1.2L',
      seats: '5 Seats',
      typicalRate: '₹99 - ₹130 / hr',
      desc: 'Compact, fuel-efficient, and easy to park. High booking frequency in city hubs for quick daily commutes and local errands.',
      image: '/uploads/cards/White Modern SUV Studio Render.png'
    },
    {
      name: 'Sedan',
      badge: 'Comfort',
      type: 'Car',
      engine: '1.2L - 1.5L',
      seats: '5 Seats',
      typicalRate: '₹120 - ₹160 / hr',
      desc: 'Elegant styling and generous boot space. Preferred by business executives and couples for outstation drives and airport commutes.',
      image: '/uploads/cards/White Suzuki-Style MPV Studio Render.png'
    },
    {
      name: 'SUV / Compact SUV',
      badge: 'Top Earner',
      type: 'Car',
      engine: '1.5L - 2.2L',
      seats: '5 - 7 Seats',
      typicalRate: '₹170 - ₹240 / hr',
      desc: 'Commanding road presence, high ground clearance, and spacious cabins. In huge demand for weekend road trips and group travel.',
      image: '/uploads/cards/Glossy Black Off-Road SUV on White.png'
    },
    {
      name: 'Luxury & Premium',
      badge: 'High Value',
      type: 'Car',
      engine: '2.0L - 3.0L',
      seats: '5 Seats',
      typicalRate: '₹350 - ₹650 / hr',
      desc: 'Premium sedans and marquee luxury SUVs. Command the highest earnings per trip for weddings, shoots, and executive hospitality.',
      image: '/uploads/cards/Glossy Black Toyota SUV Studio Shot1.png'
    },
    {
      name: 'Scooty / Gearless',
      badge: 'Swift Turnaround',
      type: 'Two-Wheeler',
      engine: '110cc - 125cc',
      seats: '2 Seats',
      typicalRate: '₹35 - ₹55 / hr',
      desc: 'Effortless to ride, exceptionally low maintenance, and always rented by students, tourists, and daily office commuters.',
      image: '/uploads/cards/Modern White Scooter Product Render.png'
    },
    {
      name: 'Motorbike',
      badge: 'Touring & Daily',
      type: 'Two-Wheeler',
      engine: '150cc - 350cc',
      seats: '2 Seats',
      typicalRate: '₹50 - ₹90 / hr',
      desc: 'From nimble city commuters to robust highway cruisers. Loved by road-trippers and solo explorers seeking agile freedom.',
      image: '/uploads/cards/Black and Orange Naked Street Motorcycle.png'
    },
    {
      name: 'Electric Vehicles (EV)',
      badge: 'Zero Emission',
      type: 'Car / Bike',
      engine: 'Electric Battery',
      seats: '2 - 5 Seats',
      typicalRate: '₹60 - ₹180 / hr',
      desc: 'Next-generation electric scooters and cars. Enjoy rock-bottom operating costs and surging renter preference for green travel.',
      image: '/uploads/cards/Pastel Blue Modern Scooter Product Shot.png'
    }
  ];

  const displayedCategories = useMemo(() => {
    if (categoryFilter === 'ALL') return categoriesList;
    if (categoryFilter === 'CARS') return categoriesList.filter((c) => c.type === 'Car');
    if (categoryFilter === 'TWO_WHEELERS') return categoriesList.filter((c) => c.type === 'Two-Wheeler' || c.type === 'Car / Bike');
    return categoriesList;
  }, [categoriesList, categoryFilter]);

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#102A43] font-sans selection:bg-[#FFF3E8] selection:text-[#FF7900]">
      {/* =========================================================================
          SECTION 1: Sticky Navigation Bar
      ========================================================================= */}
      <header className="sticky top-0 z-50 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md shadow-xs transition-all">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: CountryDrive Logo + Host Badge */}
          <div className="flex items-center gap-3">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-[#FF7900] rounded-xl"
              aria-label="CountryDrive Host Central Home"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF3E8] border border-orange-200/80 p-1 shadow-sm">
                <img
                  src="/uploads/icons/Bright Orange Front-Facing Car Icon.png"
                  alt="CountryDrive"
                  className="h-8 w-8 object-contain"
                />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black tracking-tight text-[#102A43]">
                    Country<span className="text-[#FF7900]">Drive</span>
                  </span>
                  <span className="rounded-full bg-[#FFF3E8] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#FF7900] border border-orange-200/60">
                    Host Partner
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#64748B]">
                  Fleet &amp; Vehicle Monetization
                </span>
              </div>
            </a>
          </div>

          {/* Center Navigation Links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-8 text-sm font-semibold text-[#102A43]">
            <button
              type="button"
              onClick={() => scrollToSection('why-host')}
              className="transition hover:text-[#FF7900] cursor-pointer"
            >
              Why Host With Us
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="transition hover:text-[#FF7900] cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('earnings-calculator')}
              className="transition hover:text-[#FF7900] cursor-pointer flex items-center gap-1.5"
            >
              <img
                src="/uploads/icons/Glossy Blue Rupee Icon1.png"
                alt="Rupee"
                className="h-4 w-4 object-contain"
              />
              <span>Earnings Calculator</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('categories')}
              className="transition hover:text-[#FF7900] cursor-pointer"
            >
              Vehicle Types
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('requirements')}
              className="transition hover:text-[#FF7900] cursor-pointer"
            >
              Requirements
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faqs')}
              className="transition hover:text-[#FF7900] cursor-pointer"
            >
              FAQs
            </button>
          </nav>

          {/* Right Action CTAs - Solid User-Portal Buttons */}
          <div className="hidden sm:flex items-center gap-3">
            <a
              href="/legal/contact"
              className="px-3.5 py-2 text-xs font-bold text-[#64748B] hover:text-[#102A43] transition rounded-lg hover:bg-slate-100"
            >
              Help &amp; Support
            </a>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={onGoToDashboard}
                className="inline-flex items-center gap-2 rounded-xl bg-[#102A43] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#1f3f60] transition active:scale-[0.98]"
              >
                <span>Dashboard ({currentHost?.name?.split(' ')[0] || 'Host'})</span>
                <ChevronRight className="h-4 w-4 text-[#FF7900]" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onHostLogin}
                  className="rounded-xl border-2 border-[#102A43] bg-white px-4 py-2 text-xs font-bold text-[#102A43] shadow-xs hover:bg-[#102A43] hover:text-white transition active:scale-[0.98]"
                >
                  Host Login
                </button>
                <button
                  type="button"
                  onClick={onStartHosting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF7900] px-5 py-2.5 text-xs font-extrabold text-white shadow-md shadow-orange-500/20 hover:bg-[#E86B00] transition active:scale-[0.98]"
                >
                  <span>Become a Host</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Hamburger */}
          <div className="flex sm:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-700 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#FF7900] rounded-lg"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E2E8F0] bg-white px-4 py-6 sm:hidden animate-in fade-in duration-150">
            <div className="flex flex-col gap-3 font-semibold text-[#102A43]">
              <button
                type="button"
                onClick={() => scrollToSection('why-host')}
                className="text-left py-2 hover:text-[#FF7900]"
              >
                Why Host With Us
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="text-left py-2 hover:text-[#FF7900]"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('earnings-calculator')}
                className="text-left py-2 hover:text-[#FF7900]"
              >
                Earnings Calculator
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('categories')}
                className="text-left py-2 hover:text-[#FF7900]"
              >
                Vehicle Categories
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('requirements')}
                className="text-left py-2 hover:text-[#FF7900]"
              >
                Requirements &amp; Documents
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faqs')}
                className="text-left py-2 hover:text-[#FF7900]"
              >
                FAQs
              </button>
              <a
                href="/legal/contact"
                className="text-left py-2 text-[#64748B] hover:text-[#102A43]"
              >
                Help &amp; Support
              </a>
              <div className="mt-4 flex flex-col gap-2.5 pt-4 border-t border-slate-100">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={onGoToDashboard}
                    className="w-full rounded-xl bg-[#102A43] py-3 text-center text-sm font-bold text-white shadow-sm"
                  >
                    Open Host Dashboard
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onHostLogin();
                      }}
                      className="w-full rounded-xl border-2 border-[#102A43] bg-white py-3 text-center text-sm font-bold text-[#102A43]"
                    >
                      Host Login
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onStartHosting();
                      }}
                      className="w-full rounded-xl bg-[#FF7900] py-3 text-center text-sm font-bold text-white shadow-md shadow-orange-500/25"
                    >
                      Become a Host
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* =========================================================================
          SECTION 2: Hero Section (Clean Panoramic vendor-hero.png Artwork with NO Text Overlays)
      ========================================================================= */}
      <section id="hero" className="relative overflow-hidden bg-gradient-to-b from-white via-[#FFF3E8]/30 to-[#F7F9FC] pt-10 pb-16 lg:pt-16 lg:pb-24 border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Top Hero Pitch & Action Buttons */}
          <div className="mx-auto max-w-4xl text-center space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF3E8] px-4 py-1.5 text-xs font-bold text-[#FF7900] border border-orange-200 shadow-2xs">
              <Sparkles className="h-4 w-4" />
              <span>Official CountryDrive Host Partner Program</span>
            </div>

            <h1 className="text-4xl font-black tracking-tight text-[#102A43] sm:text-5xl lg:text-6xl leading-[1.12]">
              Your Vehicle.{' '}
              <span className="text-[#FF7900]">Your Opportunity.</span>{' '}
              Your Extra Income.
            </h1>

            <p className="text-base text-[#64748B] sm:text-lg leading-relaxed max-w-2xl mx-auto">
              Turn your idle car or bike into an earning opportunity. List your vehicle on CountryDrive, manage your availability, and grow your rental business with a platform built for you.
            </p>

            {/* Primary & Secondary Action CTAs - Solid User Style */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={onStartHosting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#FF7900] px-8 py-3.5 text-sm font-black text-white shadow-md shadow-orange-500/25 hover:bg-[#E86B00] transition active:scale-[0.98]"
              >
                <span>Start Hosting</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#102A43] px-7 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#1a365d] transition active:scale-[0.98]"
              >
                <span>Explore How It Works</span>
                <ChevronDown className="h-4 w-4 text-[#FF7900]" />
              </button>
            </div>

            {/* Clean Trust Indicators */}
            <div className="pt-3 flex flex-wrap justify-center items-center gap-4 sm:gap-8 text-xs font-bold text-[#102A43]">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                <span>Direct Bank Settlements</span>
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                <span>100% Calendar Control</span>
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                <span>Verified Customer Handover</span>
              </span>
            </div>
          </div>

          {/* Panoramic Clean Official Hero Banner (vendor-hero.png) - NO TEXT OVERLAYS */}
          <div className="mt-10 sm:mt-14 relative mx-auto max-w-5xl">
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/5">
              <img
                src="/uploads/vendor/vendor-hero.png"
                alt="CountryDrive Host Partner Program with Cars and Two-Wheelers"
                className="w-full h-auto object-cover object-center max-h-[440px] select-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 3: Trust & Platform Highlights (With 3D Glossy Icons)
      ========================================================================= */}
      <section className="bg-white py-12 border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6 text-center">
            {/* 1. Flexible Cars */}
            <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/60 hover:border-orange-200 hover:bg-[#FFF3E8]/40 transition">
              <img
                src="/uploads/icons/Bright Orange Front-Facing Car Icon.png"
                alt="Cars"
                className="mx-auto mb-2.5 h-11 w-11 object-contain"
              />
              <h4 className="text-xs font-bold text-[#102A43]">Cars &amp; SUVs</h4>
              <p className="mt-0.5 text-[11px] text-[#64748B]">Sedan, SUV &amp; Luxury</p>
            </div>

            {/* 2. Two-Wheelers */}
            <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/60 hover:border-orange-200 hover:bg-[#FFF3E8]/40 transition">
              <img
                src="/uploads/icons/Glowing Neon Orange Scooter Icon.png"
                alt="Bikes"
                className="mx-auto mb-2.5 h-11 w-11 object-contain"
              />
              <h4 className="text-xs font-bold text-[#102A43]">Bikes &amp; Scooters</h4>
              <p className="mt-0.5 text-[11px] text-[#64748B]">Everyday &amp; Touring</p>
            </div>

            {/* 3. Direct Earnings */}
            <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/60 hover:border-orange-200 hover:bg-[#FFF3E8]/40 transition">
              <img
                src="/uploads/icons/Glossy Blue Rupee Icon1.png"
                alt="Earnings"
                className="mx-auto mb-2.5 h-11 w-11 object-contain"
              />
              <h4 className="text-xs font-bold text-[#102A43]">Direct Payouts</h4>
              <p className="mt-0.5 text-[11px] text-[#64748B]">Direct to bank account</p>
            </div>

            {/* 4. Calendar Control */}
            <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/60 hover:border-orange-200 hover:bg-[#FFF3E8]/40 transition">
              <img
                src="/uploads/icons/Glossy Neon Orange Calendar Icon.png"
                alt="Calendar"
                className="mx-auto mb-2.5 h-11 w-11 object-contain"
              />
              <h4 className="text-xs font-bold text-[#102A43]">Host Calendar</h4>
              <p className="mt-0.5 text-[11px] text-[#64748B]">Set your own availability</p>
            </div>

            {/* 5. Verified Renters */}
            <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/60 hover:border-orange-200 hover:bg-[#FFF3E8]/40 transition">
              <img
                src="/uploads/icons/Blue Shield Verification Badge1.png"
                alt="Safety"
                className="mx-auto mb-2.5 h-11 w-11 object-contain"
              />
              <h4 className="text-xs font-bold text-[#102A43]">Verified Renters</h4>
              <p className="mt-0.5 text-[11px] text-[#64748B]">100% KYC checked</p>
            </div>

            {/* 6. Partner Support */}
            <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/60 hover:border-orange-200 hover:bg-[#FFF3E8]/40 transition">
              <img
                src="/uploads/icons/Minimal Blue Headset Icon.png"
                alt="Support"
                className="mx-auto mb-2.5 h-11 w-11 object-contain"
              />
              <h4 className="text-xs font-bold text-[#102A43]">Dedicated Support</h4>
              <p className="mt-0.5 text-[11px] text-[#64748B]">Fast partner assistance</p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 4: Why Become a CountryDrive Host? (4 Core Pillars with 3D Glossy Icons)
      ========================================================================= */}
      <section id="why-host" className="py-18 lg:py-22 bg-[#F7F9FC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF7900]">
              Empowering Vehicle Owners
            </span>
            <h2 className="mt-2 text-3xl font-black text-[#102A43] sm:text-4xl">
              Why Become a CountryDrive Host?
            </h2>
            <p className="mt-3 text-base text-[#64748B]">
              Whether you have one personal vehicle or run a small rental fleet, CountryDrive provides the platform, reach, and protection you need.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* Card 1 */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-xs hover:border-orange-200 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
              <div>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF3E8] p-2">
                  <img
                    src="/uploads/icons/Glossy Blue Rupee Icon1.png"
                    alt="Earn"
                    className="h-10 w-10 object-contain"
                  />
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#102A43]">
                  Earn From Your Idle Vehicle
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                  Turn unused days into dependable income by listing your car or bike with verified customers in your city.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-[#FF7900]">
                <span>Monetize idle days</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </div>
            </div>

            {/* Card 2 */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-xs hover:border-orange-200 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
              <div>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF3E8] p-2">
                  <img
                    src="/uploads/icons/Glossy Neon Orange Calendar Icon.png"
                    alt="Availability"
                    className="h-10 w-10 object-contain"
                  />
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#102A43]">
                  Manage Your Availability
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                  Need your car for personal use? Block dates or change operational schedules directly from your panel anytime.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-[#FF7900]">
                <span>100% Calendar control</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </div>
            </div>

            {/* Card 3 */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-xs hover:border-orange-200 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
              <div>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 p-2">
                  <img
                    src="/uploads/icons/Blue Steering Wheel Badge2.png"
                    alt="Dashboard"
                    className="h-10 w-10 object-contain"
                  />
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#102A43]">
                  Manage in One Place
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                  Track bookings, inspect vehicles with digital photos and odometers, and oversee active rentals from one dashboard.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-[#2563EB]">
                <span>Unified management</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </div>
            </div>

            {/* Card 4 */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-xs hover:border-orange-200 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
              <div>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 p-2">
                  <img
                    src="/uploads/icons/Blue Shield Verification Badge1.png"
                    alt="Payouts"
                    className="h-10 w-10 object-contain"
                  />
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#102A43]">
                  Direct Bank Payouts
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                  Clear, timely bank transfers to your verified bank account via automated settlements after each verified completed rental.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-[#059669]">
                <span>Automated settlements</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 5: Clean, Simple & Rewarding Host Earnings Calculator
      ========================================================================= */}
      <section id="earnings-calculator" className="py-18 lg:py-22 bg-white border-y border-[#E2E8F0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF7900]">
              Earnings Estimator
            </span>
            <h2 className="mt-2 text-3xl font-black text-[#102A43] sm:text-4xl">
              How Much Can You Earn?
            </h2>
            <p className="mt-3 text-base text-[#64748B]">
              Select your vehicle category and available days to see your estimated monthly earnings.
            </p>
          </div>

          <div className="mt-12 rounded-3xl border border-[#E2E8F0] bg-[#F7F9FC] p-6 sm:p-8 lg:p-10 shadow-sm max-w-5xl mx-auto">
            {/* Top Switcher: Car vs Two-Wheeler */}
            <div className="flex items-center justify-center pb-8 border-b border-slate-200">
              <div className="inline-flex rounded-2xl bg-white p-1.5 border border-slate-200 shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleTabChange('CAR')}
                  className={`flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold transition ${vehicleTab === 'CAR' ? 'bg-[#FF7900] text-white shadow-sm' : 'text-[#64748B] hover:text-[#102A43]'}`}
                >
                  <img
                    src="/uploads/icons/Bright Orange Front-Facing Car Icon.png"
                    alt="Car"
                    className="h-4 w-4 object-contain brightness-0 invert"
                  />
                  <span>Four-Wheeler (Cars &amp; SUVs)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('TWO_WHEELER')}
                  className={`flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold transition ${vehicleTab === 'TWO_WHEELER' ? 'bg-[#FF7900] text-white shadow-sm' : 'text-[#64748B] hover:text-[#102A43]'}`}
                >
                  <img
                    src="/uploads/icons/Glowing Neon Orange Scooter Icon.png"
                    alt="Scooter"
                    className="h-4 w-4 object-contain brightness-0 invert"
                  />
                  <span>Two-Wheeler (Bikes &amp; Scooters)</span>
                </button>
              </div>
            </div>

            {/* Presets Grid */}
            <div className="pt-8">
              <label className="text-xs font-bold uppercase tracking-wider text-[#64748B] block mb-3 text-center sm:text-left">
                Select Your Vehicle Category:
              </label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {VEHICLE_PRESETS[vehicleTab].map((preset) => {
                  const isSelected = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedPresetId(preset.id)}
                      className={`relative flex flex-col items-start rounded-2xl border p-4 text-left transition ${isSelected ? 'border-[#FF7900] bg-white ring-2 ring-[#FF7900]/20 shadow-sm' : 'border-slate-200 bg-white/70 hover:bg-white hover:border-slate-300'}`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isSelected ? 'bg-[#FFF3E8] text-[#FF7900]' : 'bg-slate-100 text-[#64748B]'}`}>
                          {preset.badge}
                        </span>
                      </div>
                      <h4 className="mt-2 text-sm font-bold text-[#102A43]">{preset.name}</h4>
                      <p className="text-[11px] text-[#64748B] truncate w-full mt-0.5">{preset.examples}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Slider & Bold Result Card */}
            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
              {/* Left Column: Days Slider */}
              <div className="lg:col-span-7 rounded-2xl bg-white p-6 border border-[#E2E8F0] space-y-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#102A43]">
                  <span className="flex items-center gap-2">
                    <img
                      src="/uploads/icons/Glossy Neon Orange Calendar Icon.png"
                      alt="Calendar"
                      className="h-5 w-5 object-contain"
                    />
                    <span>Days Available per Month</span>
                  </span>
                  <span className="rounded-xl bg-[#FFF3E8] px-3.5 py-1 text-sm font-extrabold text-[#FF7900] border border-orange-200">
                    {daysPerMonth} Days
                  </span>
                </div>

                <input
                  type="range"
                  min="4"
                  max="30"
                  step="1"
                  value={daysPerMonth}
                  onChange={(e) => setDaysPerMonth(Number(e.target.value))}
                  className="w-full accent-[#FF7900] cursor-pointer h-2 bg-slate-200 rounded-lg"
                />

                <div className="flex justify-between text-[11px] text-[#64748B] font-semibold">
                  <span>Part Time (4-10 Days)</span>
                  <span>Regular (15-20 Days)</span>
                  <span>Full Month (30 Days)</span>
                </div>

                <p className="text-[11px] text-[#64748B] pt-2 border-t border-slate-100">
                  You have 100% freedom to adjust your availability dates and rental prices anytime directly in your Host Dashboard.
                </p>
              </div>

              {/* Right Column: Clean Bold Earnings Display */}
              <div className="lg:col-span-5 rounded-3xl bg-[#102A43] p-7 text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-700">
                    <span className="text-xs uppercase font-extrabold tracking-wider text-[#FF7900]">
                      Estimated Monthly Earnings
                    </span>
                    <img
                      src="/uploads/icons/Glossy Blue Rupee Icon1.png"
                      alt="Rupee"
                      className="h-6 w-6 object-contain"
                    />
                  </div>

                  <div className="my-5">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl sm:text-5xl font-black tracking-tight text-white">
                        ₹{calculatedMonthlyEarnings.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-semibold text-slate-300">/ month</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-2">
                      Estimated earnings transferred directly into your verified bank account.
                    </p>
                  </div>
                </div>

                {/* Solid Orange CTA inside Calculator */}
                <button
                  type="button"
                  onClick={onStartHosting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF7900] py-3.5 text-xs font-black text-white shadow-md hover:bg-[#E86B00] transition active:scale-[0.98]"
                >
                  <span>Start Listing Your Vehicle</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 6: How CountryDrive Hosting Works (Featuring Clean Vendor-Process.png)
      ========================================================================= */}
      <section id="how-it-works" className="py-18 lg:py-22 bg-[#F7F9FC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF7900]">
              Simple &amp; Seamless
            </span>
            <h2 className="mt-2 text-3xl font-black text-[#102A43] sm:text-4xl">
              How CountryDrive Hosting Works
            </h2>
            <p className="mt-3 text-base text-[#64748B]">
              From listing to earning, experience a streamlined journey with full platform support at every step.
            </p>
          </div>

          {/* Clean Process Artwork with NO Text Clutter */}
          <div className="mt-12 mx-auto max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm p-4 sm:p-6">
            <img
              src="/uploads/vendor/Vendor-Process.png"
              alt="CountryDrive Hosting Process"
              className="w-full h-auto object-contain rounded-2xl"
            />
          </div>

          {/* 4 Simple Steps Below */}
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* Step 1 */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-black text-[#FF7900]">01</span>
                  <div className="h-10 w-10 rounded-xl bg-[#FFF3E8] flex items-center justify-center text-[#FF7900]">
                    <Smartphone className="h-5 w-5" />
                  </div>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#102A43]">
                  Create Host Account
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                  Register using your mobile number and verify via instant OTP to access the Host Dashboard.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Takes under 2 minutes
              </div>
            </div>

            {/* Step 2 */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-black text-[#FF7900]">02</span>
                  <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center p-1.5">
                    <img
                      src="/uploads/icons/Bright Orange Front-Facing Car Icon.png"
                      alt="Car"
                      className="h-6 w-6 object-contain"
                    />
                  </div>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#102A43]">
                  Add Vehicle &amp; Photos
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                  Enter vehicle model, rates, upload clear photos, and submit RC &amp; Insurance documents.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] font-semibold text-blue-600 flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Fast document upload
              </div>
            </div>

            {/* Step 3 */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-black text-[#FF7900]">03</span>
                  <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center p-1.5">
                    <img
                      src="/uploads/icons/Blue Shield Verification Badge1.png"
                      alt="Verified"
                      className="h-6 w-6 object-contain"
                    />
                  </div>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#102A43]">
                  Complete Verification
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                  Our compliance team reviews your vehicle and KYC documents. Once approved, your listing goes live.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] font-semibold text-purple-600 flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Typically within 24 hours
              </div>
            </div>

            {/* Step 4 */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-black text-[#FF7900]">04</span>
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center p-1.5">
                    <img
                      src="/uploads/icons/Glossy Blue Rupee Icon1.png"
                      alt="Earn"
                      className="h-6 w-6 object-contain"
                    />
                  </div>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#102A43]">
                  Handover &amp; Earn
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                  Accept bookings, perform digital handovers, and receive payouts directly into your registered bank account.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Direct bank settlements
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 7: Vehicle Categories Supported by CountryDrive
      ========================================================================= */}
      <section id="categories" className="py-18 lg:py-22 bg-white border-y border-[#E2E8F0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF7900]">
                Supported Marketplace Fleet
              </span>
              <h2 className="mt-2 text-3xl font-black text-[#102A43] sm:text-4xl">
                What Vehicles Can You List?
              </h2>
              <p className="mt-2 text-base text-[#64748B] max-w-2xl">
                CountryDrive accepts both cars and two-wheelers. Select your vehicle type to explore typical rental rates.
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setCategoryFilter('ALL')}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition ${categoryFilter === 'ALL' ? 'bg-white text-[#102A43] shadow-xs' : 'text-[#64748B] hover:text-[#102A43]'}`}
              >
                All Fleet
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('CARS')}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition ${categoryFilter === 'CARS' ? 'bg-white text-[#102A43] shadow-xs' : 'text-[#64748B] hover:text-[#102A43]'}`}
              >
                Cars &amp; SUVs
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('TWO_WHEELERS')}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition ${categoryFilter === 'TWO_WHEELERS' ? 'bg-white text-[#102A43] shadow-xs' : 'text-[#64748B] hover:text-[#102A43]'}`}
              >
                Bikes &amp; Scooters
              </button>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {displayedCategories.map((cat, idx) => (
              <div
                key={idx}
                className="group relative rounded-3xl border border-[#E2E8F0] bg-[#F7F9FC] p-5 hover:border-orange-200 hover:bg-white hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative overflow-hidden rounded-2xl bg-white h-40 flex items-center justify-center p-3 border border-slate-100">
                    <span className="absolute top-3 left-3 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#102A43] shadow-2xs border border-slate-200/60">
                      {cat.type}
                    </span>
                    <span className="absolute top-3 right-3 rounded-md bg-[#FFF3E8] px-2 py-0.5 text-[10px] font-bold text-[#FF7900]">
                      {cat.badge}
                    </span>
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-28 w-auto object-contain transition-transform group-hover:scale-105 duration-300"
                    />
                  </div>

                  <div className="mt-4">
                    <h3 className="text-base font-bold text-[#102A43]">{cat.name}</h3>
                    <p className="mt-1 text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                      {cat.desc}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="text-[#64748B]">{cat.seats}</span>
                    <span className="font-extrabold text-[#FF7900]">{cat.typicalRate}</span>
                  </div>

                  <button
                    type="button"
                    onClick={onStartHosting}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#102A43] py-2.5 text-xs font-bold text-white hover:bg-[#1a365d] transition active:scale-[0.98]"
                  >
                    <span>List This Category</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 8: Host Dashboard Preview (Showcasing the Real System)
      ========================================================================= */}
      <section className="py-18 lg:py-22 bg-[#102A43] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF7900]">
              Built For Fleet Partners
            </span>
            <h2 className="mt-2 text-3xl font-black text-white sm:text-4xl">
              Powerful Host Dashboard at Your Fingertips
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Manage your entire vehicle rental lifecycle with the existing CountryDrive Host Central panel.
            </p>
          </div>

          {/* Interactive Feature Showcase Tabs */}
          <div className="mt-12">
            <div className="flex flex-wrap justify-center gap-2 border-b border-slate-700 pb-4">
              {[
                { id: 'overview', label: 'Overview & Earnings' },
                { id: 'fleet', label: 'My Vehicles & Rates' },
                { id: 'bookings', label: 'Active Rentals & Handover' },
                { id: 'settlements', label: 'Payouts & Bank Transfers' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDashboardPreviewTab(tab.id)}
                  className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${dashboardPreviewTab === tab.id ? 'bg-[#FF7900] text-white shadow-md' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Dashboard Mockup Display */}
            <div className="mt-8 rounded-3xl border border-slate-700 bg-slate-900/90 p-5 sm:p-7 shadow-2xl backdrop-blur-md max-w-5xl mx-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-3 gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                    <span className="h-3 w-3 rounded-full bg-amber-500/80" />
                    <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    countrydrive-host.central / {dashboardPreviewTab}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-semibold text-emerald-400">Backend Connected &amp; Live</span>
                </div>
              </div>

              {/* Dynamic Tab Mock Content */}
              {dashboardPreviewTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4">
                      <p className="text-[11px] font-semibold text-slate-400">Gross Revenue</p>
                      <p className="mt-1 text-2xl font-black text-white">₹24,850.00</p>
                      <p className="mt-1 text-[10px] text-emerald-400">Completed trips</p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4">
                      <p className="text-[11px] font-semibold text-slate-400">Owner Net Share (80%)</p>
                      <p className="mt-1 text-2xl font-black text-[#FF7900]">₹19,880.00</p>
                      <p className="mt-1 text-[10px] text-slate-400">Directly payable</p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4">
                      <p className="text-[11px] font-semibold text-slate-400">Available Vehicles</p>
                      <p className="mt-1 text-2xl font-black text-white">3 / 4</p>
                      <p className="mt-1 text-[10px] text-slate-400">1 on active trip</p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4">
                      <p className="text-[11px] font-semibold text-slate-400">Pending Bank Settlement</p>
                      <p className="mt-1 text-2xl font-black text-emerald-400">₹8,450.00</p>
                      <p className="mt-1 text-[10px] text-slate-400">Settling in next run</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-800/30 p-4">
                    <h4 className="text-sm font-bold text-white mb-1">Live Trip &amp; Fleet Monitor</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Instant visibility into customer pickups, drop schedules, and automatic countdown timers for returning vehicles.
                    </p>
                  </div>
                </div>
              )}

              {dashboardPreviewTab === 'fleet' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl bg-slate-700 flex items-center justify-center p-2">
                        <img
                          src="/uploads/icons/Bright Orange Front-Facing Car Icon.png"
                          alt="Car"
                          className="h-8 w-8 object-contain"
                        />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">Hyundai Creta SX (SUV)</h4>
                        <p className="text-xs text-slate-400">DL 01 AB 9988 • Petrol • Automatic</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 block">Rate / Hour</span>
                        <span className="font-bold text-white">₹190/hr</span>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-bold text-emerald-400">
                        Listed &amp; Active
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl bg-slate-700 flex items-center justify-center p-2">
                        <img
                          src="/uploads/icons/Vivid Orange Motorcycle Icon.png"
                          alt="Bike"
                          className="h-8 w-8 object-contain"
                        />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">Royal Enfield Hunter 350</h4>
                        <p className="text-xs text-slate-400">UP 70 CD 4432 • Petrol • Manual</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 block">Rate / Hour</span>
                        <span className="font-bold text-white">₹70/hr</span>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-bold text-emerald-400">
                        Listed &amp; Active
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {dashboardPreviewTab === 'bookings' && (
                <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-white">Active Rental Handover</h4>
                      <p className="text-xs text-slate-400">BMW Car Prime • Booking BK-MW564A7U</p>
                    </div>
                    <span className="rounded-full bg-[#FF7900]/20 px-3 py-1 text-xs font-bold text-[#FF7900]">
                      Trip In Progress
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                    <div className="rounded-xl bg-slate-900 p-3 border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">Start Odometer</span>
                      <span className="font-bold text-white">14,250 KM</span>
                    </div>
                    <div className="rounded-xl bg-slate-900 p-3 border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">Start Fuel</span>
                      <span className="font-bold text-white">85% Tank</span>
                    </div>
                    <div className="rounded-xl bg-slate-900 p-3 border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">Photos</span>
                      <span className="font-bold text-emerald-400">Verified</span>
                    </div>
                    <div className="rounded-xl bg-slate-900 p-3 border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">Digital Signature</span>
                      <span className="font-bold text-emerald-400">Confirmed</span>
                    </div>
                  </div>
                </div>
              )}

              {dashboardPreviewTab === 'settlements' && (
                <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="text-sm font-bold text-white">Automated Bank Settlement</h4>
                      <p className="text-xs text-slate-400">Direct deposits to your registered Account &amp; IFSC</p>
                    </div>
                    <span className="rounded-md bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-400">
                      Bank Verified
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-900/80 p-4 border border-slate-700/80 text-xs flex justify-between items-center">
                    <div>
                      <p className="font-bold text-white">State Bank of India</p>
                      <p className="text-slate-400 font-mono">A/C: ••••••••••8080 • IFSC: SBIN0001234</p>
                    </div>
                    <span className="text-xs font-bold text-emerald-400">Active Payout Account</span>
                  </div>
                </div>
              )}

              {/* Bottom CTA to Access Real Dashboard */}
              <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-slate-400 text-center sm:text-left">
                  Ready to test drive the dashboard? Log in with your host credentials or register now.
                </p>
                <button
                  type="button"
                  onClick={isAuthenticated ? onGoToDashboard : onHostLogin}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF7900] px-6 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-[#E86B00] transition active:scale-[0.98]"
                >
                  <span>{isAuthenticated ? 'Open Host Dashboard' : 'Explore Host Dashboard'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 9: Vehicle Requirements & Document Checklist
      ========================================================================= */}
      <section id="requirements" className="py-18 lg:py-22 bg-[#F7F9FC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF7900]">
              Safety &amp; Compliance Standards
            </span>
            <h2 className="mt-2 text-3xl font-black text-[#102A43] sm:text-4xl">
              Vehicle Requirements &amp; Documents
            </h2>
            <p className="mt-3 text-base text-[#64748B]">
              To protect both our hosts and renters, every listed vehicle must meet legal transport requirements.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Column 1: Vehicle Documents */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF3E8] text-[#FF7900]">
                <FileText className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#102A43]">
                1. Vehicle Documents
              </h3>
              <p className="mt-2 text-xs text-[#64748B]">
                Legally valid vehicle documents issued by the Regional Transport Office (RTO).
              </p>
              <ul className="mt-6 space-y-3.5 text-xs text-[#102A43]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span><strong>Valid Registration Certificate (RC)</strong> in host or fleet name</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span><strong>Active Comprehensive Insurance</strong> policy</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span><strong>Pollution Under Control (PUC)</strong> certificate</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span>Fitness certificate (if applicable)</span>
                </li>
              </ul>
            </div>

            {/* Column 2: Vehicle Condition & Media */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 p-2">
                <img
                  src="/uploads/icons/Bright Orange Front-Facing Car Icon.png"
                  alt="Car"
                  className="h-8 w-8 object-contain"
                />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#102A43]">
                2. Condition &amp; Photos
              </h3>
              <p className="mt-2 text-xs text-[#64748B]">
                Vehicles must be clean, roadworthy, and accurately photographed.
              </p>
              <ul className="mt-6 space-y-3.5 text-xs text-[#102A43]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span>Clean exterior &amp; interior condition</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span>Functional brakes, headlights, signals, and horn</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span>Accurate odometer &amp; fuel readings</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span><strong>Clear Photos:</strong> Front, Rear, Left, Right &amp; Dashboard</span>
                </li>
              </ul>
            </div>

            {/* Column 3: Host Identity & Payout */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 p-2">
                <img
                  src="/uploads/icons/Blue Shield Verification Badge1.png"
                  alt="Shield"
                  className="h-8 w-8 object-contain"
                />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#102A43]">
                3. Host KYC &amp; Bank Account
              </h3>
              <p className="mt-2 text-xs text-[#64748B]">
                Required for marketplace compliance and direct bank settlements.
              </p>
              <ul className="mt-6 space-y-3.5 text-xs text-[#102A43]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span><strong>Government Photo ID:</strong> Aadhaar or PAN card</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span><strong>Verified Mobile:</strong> OTP-authenticated access</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span><strong>Active Bank Account:</strong> Account Number &amp; IFSC for direct payouts</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <span>UPI ID for instant notification and matching</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 10: Frequently Asked Questions (FAQ Accordion)
      ========================================================================= */}
      <section id="faqs" className="py-18 lg:py-22 bg-white border-t border-[#E2E8F0]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF7900]">
              Have Questions?
            </span>
            <h2 className="mt-2 text-3xl font-black text-[#102A43] sm:text-4xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-base text-[#64748B]">
              Everything you need to know about listing your vehicle, earnings, payouts, and bookings.
            </p>
          </div>

          {/* Search Bar & Category Filter */}
          <div className="mt-10 flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full flex-1">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={faqSearchQuery}
                onChange={(e) => setFaqSearchQuery(e.target.value)}
                placeholder="Search questions (e.g. payout, documents, cancellation, inspection)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-xs text-[#102A43] focus:border-[#FF7900] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              {['ALL', 'Getting Started', 'Requirements', 'Bookings', 'Earnings'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFaqCategory(cat)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition ${faqCategory === cat ? 'bg-[#FF7900] text-white shadow-xs' : 'bg-slate-100 text-[#64748B] hover:text-[#102A43]'}`}
                >
                  {cat === 'ALL' ? 'All Questions' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Accordion List */}
          <div className="mt-8 space-y-3">
            {filteredFaqs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-xs text-[#64748B]">
                No matching questions found. Try searching with different keywords.
              </div>
            ) : (
              filteredFaqs.map((faq, index) => {
                const isOpen = openFaqIndex === index;
                return (
                  <div
                    key={index}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : index)}
                      className="flex w-full items-center justify-between p-5 text-left text-sm font-bold text-[#102A43] hover:text-[#FF7900] transition"
                    >
                      <span className="pr-4">{faq.q}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#FF7900]' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 pt-3 pb-5 text-xs leading-relaxed text-[#64748B] animate-in fade-in duration-150">
                        <p>{faq.a}</p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 11: Call to Action Banner
      ========================================================================= */}
      <section className="py-18 lg:py-22 bg-[#F7F9FC] border-t border-[#E2E8F0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-[#102A43] p-8 sm:p-12 lg:p-16 text-center text-white shadow-xl max-w-5xl mx-auto">
            <div className="relative mx-auto max-w-2xl space-y-5">
              <span className="inline-block rounded-full bg-[#FFF3E8]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#FF7900] border border-orange-500/20">
                Start Today
              </span>

              <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl leading-tight">
                Ready to Put Your Vehicle to Work?
              </h2>

              <p className="text-base text-slate-300 leading-relaxed">
                Join CountryDrive as a Host and manage your vehicle rental business from one simple dashboard.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-3">
                <button
                  type="button"
                  onClick={onStartHosting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF7900] px-8 py-3.5 text-sm font-black text-white shadow-lg shadow-orange-500/30 hover:bg-[#E86B00] transition active:scale-[0.98]"
                >
                  <span>Become a Host</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="/legal/contact"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-7 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition active:scale-[0.98]"
                >
                  <span>Talk to Our Team</span>
                  <ExternalLink className="h-4 w-4 text-slate-300" />
                </a>
              </div>

              <div className="pt-4 flex flex-wrap justify-center items-center gap-6 text-xs text-slate-300">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Free onboarding
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> No upfront subscription
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Direct bank settlements
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 12: Premium Footer (Matches User Website Branding)
      ========================================================================= */}
      <footer className="border-t border-[#E2E8F0] bg-white pt-14 pb-10 text-xs text-[#64748B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
            {/* Column 1: Brand Info */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E8] border border-orange-200/80 p-1">
                  <img
                    src="/uploads/icons/Bright Orange Front-Facing Car Icon.png"
                    alt="CountryDrive"
                    className="h-7 w-7 object-contain"
                  />
                </div>
                <div>
                  <span className="text-lg font-black tracking-tight text-[#102A43]">
                    Country<span className="text-[#FF7900]">Drive</span>
                  </span>
                  <span className="ml-2 rounded-md bg-[#FFF3E8] px-1.5 py-0.5 text-[10px] font-bold text-[#FF7900]">
                    Host Partner
                  </span>
                </div>
              </div>
              <p className="text-xs leading-relaxed max-w-sm text-[#64748B]">
                India's trusted vehicle sharing marketplace for cars and two-wheelers. Connect your idle vehicle with verified renters and earn with complete peace of mind.
              </p>
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={onStartHosting}
                  className="rounded-xl bg-[#FF7900] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#E86B00] transition active:scale-[0.98]"
                >
                  List Your Vehicle
                </button>
                <button
                  type="button"
                  onClick={onHostLogin}
                  className="rounded-xl border-2 border-[#102A43] px-4 py-2 text-xs font-bold text-[#102A43] hover:bg-[#102A43] hover:text-white transition active:scale-[0.98]"
                >
                  Host Sign In
                </button>
              </div>
            </div>

            {/* Column 2: Navigation Links */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#102A43]">
                Host Platform
              </h4>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('why-host')}
                    className="hover:text-[#FF7900] transition"
                  >
                    Why Host With Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('how-it-works')}
                    className="hover:text-[#FF7900] transition"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('earnings-calculator')}
                    className="hover:text-[#FF7900] transition"
                  >
                    Earnings Calculator
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('categories')}
                    className="hover:text-[#FF7900] transition"
                  >
                    Vehicle Categories
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('requirements')}
                    className="hover:text-[#FF7900] transition"
                  >
                    Requirements &amp; Documents
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('faqs')}
                    className="hover:text-[#FF7900] transition"
                  >
                    Host FAQs
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Legal & Policies */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#102A43]">
                Legal &amp; Policies
              </h4>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <a href="/legal/vendor-terms" className="hover:text-[#FF7900] transition">
                    Host Partner Terms
                  </a>
                </li>
                <li>
                  <a href="/legal/privacy" className="hover:text-[#FF7900] transition">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="/legal/commission-payouts" className="hover:text-[#FF7900] transition">
                    Payout &amp; Commission Policy
                  </a>
                </li>
                <li>
                  <a href="/legal/vendor-cancellations" className="hover:text-[#FF7900] transition">
                    Cancellations &amp; Claims
                  </a>
                </li>
                <li>
                  <a href="/legal/contact" className="hover:text-[#FF7900] transition">
                    Host Support Contact
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 4: Trust & Support */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#102A43]">
                Safety &amp; Support
              </h4>
              <ul className="mt-4 space-y-2.5">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#059669]" />
                  <span>100% KYC Verified Renters</span>
                </li>
                <li className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-[#FF7900]" />
                  <span>Digital Handover Inspection</span>
                </li>
                <li className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#2563EB]" />
                  <span>Secure Direct Bank Settlements</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright Strip */}
          <div className="mt-12 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#64748B]">
            <p>© {new Date().getFullYear()} CountryDrive Technologies. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <a href="/legal/vendor-terms" className="hover:text-[#FF7900]">Terms</a>
              <span>•</span>
              <a href="/legal/privacy" className="hover:text-[#FF7900]">Privacy</a>
              <span>•</span>
              <a href="/legal/contact" className="hover:text-[#FF7900]">Support</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
