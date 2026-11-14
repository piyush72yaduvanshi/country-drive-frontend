export const SITE_NAME = 'Country Drive';
export const LOGO_PATH = '/uploads/logo/Glossy Orange, White, and Teal Swoosh.png';
export const HERO_BANNER = '/uploads/Banners/Banner1.png?v=20261028';

export const BANNER_ICONS = {
  clock: '/uploads/banner_icons/Minimal White Clock Icon.png',
  shield: '/uploads/banner_icons/Shield Checkmark Emblem.png',
  rupee: '/uploads/banner_icons/White Rupee Symbol in Circular Icon.png',
  headset: '/uploads/banner_icons/White Headset Support Icon.png',
};

export const ICONS = {
  carOrange: '/uploads/icons/Minimal Orange Front-Facing Car Icon.png',
  scooty: '/uploads/icons/Glowing Neon Orange Scooter Icon.png',
  bike: '/uploads/icons/Vivid Orange Motorcycle Icon.png',
  location: '/uploads/icons/Glossy Neon Orange Location Pin.png',
  calendar: '/uploads/icons/Glossy Neon Orange Calendar Icon.png',
  clockOrange: '/uploads/icons/Glossy Neon Orange Clock Icon.png',
  carBlue: '/uploads/icons/Minimalist Blue Car Badge2.png',
  shieldBlue: '/uploads/icons/Blue Shield Verification Badge1.png',
  calendarBlue: '/uploads/icons/Glowing Blue Calendar Button1.png',
  rupeeBlue: '/uploads/icons/Glossy Blue Rupee Icon1.png',
  headsetBlue: '/uploads/icons/Minimal Blue Headset Icon.png',
  searchBlue: '/uploads/icons/Blue Search Icon on Soft Circular Badge2.png',
  carApp: '/uploads/icons/Modern Blue Car App Icon1.png',
};

export const benefits = [
 
];

export const categories = [
  { id: 'all', name: 'All Vehicles', icon: ICONS.carOrange },
  { id: 'scooty', name: 'Scooty', icon: ICONS.scooty },
  { id: 'bike', name: 'Bike', icon: ICONS.bike },
  { id: 'car', name: 'Car', icon: ICONS.carOrange },
  { id: 'ev', name: 'EV', icon: ICONS.carOrange },
  { id: 'hybrid', name: 'Hybrid', icon: ICONS.carOrange },
  { id: 'diesel', name: 'Diesel', icon: ICONS.carOrange },
  { id: 'petrol', name: 'Petrol', icon: ICONS.carOrange },
];

export const navItems = [
  { label: 'Home', url: '#home' },
  { label: 'Vehicles', url: '#vehicles' },
  { label: 'Why Us', url: '#why-us' },
  { label: 'Top Picks', url: '#top-picks' },
  { label: 'Testimonials', url: '#testimonials' },
];

export const exploreCategories = [
  {
    name: 'Scooty',
    categoryKey: 'scooty',
    image: '/uploads/cards/Modern White Scooter Product Render.png',
    price: 49,
  },
  {
    name: 'Bike',
    categoryKey: 'bike',
    image: '/uploads/cards/Black and Orange Naked Street Motorcycle.png',
    price: 79,
  },
  {
    name: 'Car',
    categoryKey: 'car',
    image: '/uploads/cards/White Modern SUV Studio Render.png',
    price: 199,
  },
  {
    name: 'EV',
    categoryKey: 'ev',
    image: '/uploads/cards/Pastel Blue Modern Scooter Product Shot.png',
    price: 69,
  },
  {
    name: 'Hybrid',
    categoryKey: 'hybrid',
    image: '/uploads/cards/White Suzuki-Style MPV Studio Render.png',
    price: 249,
  },
  {
    name: 'Diesel',
    categoryKey: 'diesel',
    image: '/uploads/cards/Glossy Black Off-Road SUV on White.png',
    price: 299,
  },
];

export const vehiclesCatalog = [];

export const topPicks = [
  {
    id: 'top-1',
    name: 'TVS Jupiter 125',
    price: 59,
    priceUnit: 'hour',
    image: '/uploads/cards/Modern White Scooter Product Render.png',
    badge: 'Popular',
    badgeClass: '',
    seats: 2,
    fuel: 'Petrol',
    transmission: 'Automatic',
    specs: ['Automatic', 'Petrol', 'City Commute'],
  },
  {
    id: 'top-2',
    name: 'Royal Enfield Hunter 350',
    price: 99,
    priceUnit: 'hour',
    image: '/uploads/cards/Black and Orange Naked Street Motorcycle.png',
    badge: 'Cruiser',
    badgeClass: '',
    seats: 2,
    fuel: 'Petrol',
    transmission: 'Manual',
    specs: ['Manual', 'Petrol', 'Long Rides'],
  },
  {
    id: 'top-3',
    name: 'Hyundai Creta SX',
    price: 249,
    priceUnit: 'hour',
    image: '/uploads/cards/White Modern SUV Studio Render.png',
    badge: 'Trending',
    badgeClass: '',
    seats: 5,
    fuel: 'Petrol',
    transmission: 'Automatic',
    specs: ['Automatic', 'Petrol', '5 Seater SUV'],
  },
  {
    id: 'top-4',
    name: 'Mahindra Thar 4x4',
    price: 399,
    priceUnit: 'hour',
    image: '/uploads/cards/Glossy Black Off-Road SUV on White.png',
    badge: '4x4',
    badgeClass: '',
    seats: 4,
    fuel: 'Diesel',
    transmission: 'Automatic',
    specs: ['Automatic', 'Diesel', '4x4 Adventure'],
  },
  {
    id: 'top-5',
    name: 'Tata Nexon EV',
    price: 189,
    priceUnit: 'hour',
    image: '/uploads/cards/White Modern SUV Studio Render.png',
    badge: 'Electric',
    badgeClass: 'is-ev',
    seats: 5,
    fuel: 'Electric',
    transmission: 'Automatic',
    specs: ['Automatic', 'Electric (EV)', 'Eco Commute'],
  },
];

export const whyFeatures = [
  {
    title: 'Wide Vehicle Options',
    icon: ICONS.carBlue,
    desc: 'Scooty, Bike, Car,\nEV, Hybrid & more',
  },
  {
    title: 'Verified & Insured',
    icon: ICONS.shieldBlue,
    desc: 'Well maintained\nvehicles',
  },
  {
    title: 'Affordable Prices',
    icon: ICONS.rupeeBlue,
    desc: 'Best rates in\nyour city',
  },
  {
    title: 'Easy Booking',
    icon: ICONS.calendarBlue,
    desc: 'Quick, simple\nand hassle free',
  },
  {
    title: '24/7 Support',
    icon: ICONS.headsetBlue,
    desc: "We're always\nhere to help",
  },
];

export const testimonials = [
  {
    id: 1,
    name: 'Rahul Sharma',
    location: 'Delhi',
    text: 'Super easy booking process and well-maintained vehicles. Loved the service! Saved almost 40% on hourly rates.',
    avatar: '/uploads/testimonial/Professional Circular Headshot Avatar.png',
    stars: 5,
    role: 'Weekend Traveler'
  },
  {
    id: 2,
    name: 'Priya Mehta',
    location: 'Noida',
    text: 'Rented a scooter for my daily office commute. Affordable, clean, and hassle free. The EV option was super quiet!',
    avatar: '/uploads/testimonial/Professional Circular Headshot Portrait.png',
    stars: 5,
    role: 'Marketing Professional'
  },
  {
    id: 3,
    name: 'Amit Verma',
    location: 'Gurgaon',
    text: 'Used an MPV for a family road trip to Jaipur. 7 seats, clean interiors, and friendly vehicle owner. Five stars!',
    avatar: '/uploads/testimonial/Friendly Professional Avatar.png',
    stars: 5,
    role: 'Business Owner'
  },
  {
    id: 4,
    name: 'Sneha Patel',
    location: 'Bangalore',
    text: 'Country Drive made our road trip so effortless. The car was spotless, fully fueled, and delivered right on schedule. Seamless checkout!',
    avatar: '/uploads/testimonial/Professional Circular Headshot Portrait.png',
    stars: 5,
    role: 'Software Engineer'
  },
  {
    id: 5,
    name: 'Vikram Malhotra',
    location: 'Mumbai',
    text: 'Top-tier hourly self-drive service. Transparent pricing with zero hidden charges. Highly recommended for weekend getaways!',
    avatar: '/uploads/testimonial/Professional Circular Headshot Avatar.png',
    stars: 5,
    role: 'Creative Director'
  }
];

export const footerQuickLinks = [
  { label: 'Home', url: '#home' },
  { label: 'Vehicles', url: '#vehicles' },
  { label: 'Why Us', url: '#why-us' },
  { label: 'Top Picks', url: '#top-picks' },
  { label: 'Testimonials', url: '#testimonials' },
];

export const footerSupportLinks = [
  { label: 'Help Center', url: '#' },
  { label: 'Rental Policy', url: '#' },
  { label: 'Privacy Policy', url: '#' },
  { label: 'Terms & Conditions', url: '#' },
  { label: 'Contact Us', url: '#' },
];
