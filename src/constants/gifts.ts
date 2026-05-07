import { MapGift } from '../types';

const MAJOR_CITIES = [
  { name: 'Tokyo', lat: 35.6762, lng: 139.6503 },
  { name: 'New York', lat: 40.7128, lng: -74.0060 },
  { name: 'London', lat: 51.5074, lng: -0.1278 },
  { name: 'Paris', lat: 48.8566, lng: 2.3522 },
  { name: 'Shanghai', lat: 31.2304, lng: 121.4737 },
  { name: 'Seoul', lat: 37.5665, lng: 126.9780 },
  { name: 'Los Angeles', lat: 34.0522, lng: -118.2437 },
  { name: 'Sydney', lat: -33.8688, lng: 151.2093 },
  { name: 'Berlin', lat: 52.5200, lng: 13.4050 },
  { name: 'Singapore', lat: 1.3521, lng: 103.8198 }
];

const GIFT_TEMPLATES = [
  { type: 'Dining', value: 50, textureUrl: 'https://img.icons8.com/color/100/hamburger.png', label: 'McDonald\'s Coupon' },
  { type: 'Nightlife', value: 100, textureUrl: 'https://img.icons8.com/color/100/cocktail.png', label: 'Bar Voucher' },
  { type: 'Fashion', value: 200, textureUrl: 'https://img.icons8.com/color/100/shirt.png', label: 'Clothing Discount' },
  { type: 'Tech', value: 1000, textureUrl: 'https://img.icons8.com/color/100/iphone.png', label: 'iPhone 15' },
  { type: 'Rare', value: 5000, textureUrl: 'https://img.icons8.com/color/100/diamond.png', label: 'Mega Prize' },
  { type: 'Food', value: 75, textureUrl: 'https://img.icons8.com/color/100/pizza.png', label: 'Pizza Perk' },
  { type: 'Coffee', value: 30, textureUrl: 'https://img.icons8.com/color/100/coffee-to-go.png', label: 'Starbucks Gift' },
  { type: 'Activity', value: 150, textureUrl: 'https://img.icons8.com/color/100/ticket.png', label: 'Cinema Ticket' },
  { type: 'Shopping', value: 500, textureUrl: 'https://img.icons8.com/color/100/shopping-bag.png', label: 'Mall Gift Card' }
];

const generateGifts = (): MapGift[] => {
  const gifts: MapGift[] = [];
  
  // Generate ~20 gifts around each major city
  MAJOR_CITIES.forEach((city, cityIdx) => {
    for (let i = 0; i < 15; i++) {
      const template = GIFT_TEMPLATES[Math.floor(Math.random() * GIFT_TEMPLATES.length)];
      gifts.push({
        id: `gift-${cityIdx}-${i}`,
        lat: city.lat + (Math.random() - 0.5) * 0.5,
        lng: city.lng + (Math.random() - 0.5) * 0.5,
        type: template.type,
        label: template.label,
        value: template.value,
        textureUrl: template.textureUrl
      });
    }
  });

  // Generate random global gifts to fill to 200
  const remaining = 200 - gifts.length;
  for (let i = 0; i < remaining; i++) {
    const template = GIFT_TEMPLATES[Math.floor(Math.random() * GIFT_TEMPLATES.length)];
    gifts.push({
      id: `gift-global-${i}`,
      lat: (Math.random() - 0.5) * 120, // Focus more on inhabited latitudes
      lng: (Math.random() - 0.5) * 360,
      type: template.type,
      label: template.label,
      value: template.value,
      textureUrl: template.textureUrl
    });
  }

  return gifts;
};

export const STATIC_GIFTS: MapGift[] = generateGifts();
