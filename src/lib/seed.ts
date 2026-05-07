
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const MOCK_MOMENTS = [
  {
    userName: "Yuki",
    city: "Tokyo",
    lat: 35.6762,
    lng: 139.6503,
    imageUrl: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=500&q=80",
    caption: "Midnight neon vibes in Shibuya. 🏮",
    giftCount: 42
  },
  {
    userName: "Mateo",
    city: "Barcelona",
    lat: 41.3851,
    lng: 2.1734,
    imageUrl: "https://images.unsplash.com/photo-1583422409516-2895a77efded?w=500&q=80",
    caption: "Gaudi's masterpiece is even better in person.",
    giftCount: 15
  },
  {
    userName: "Amara",
    city: "Nairobi",
    lat: -1.2921,
    lng: 36.8219,
    imageUrl: "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=500&q=80",
    caption: "The sunrise over the savannah is unmatched.",
    giftCount: 89
  },
  {
    userName: "Sven",
    city: "Stockholm",
    lat: 59.3293,
    lng: 18.0686,
    imageUrl: "https://images.unsplash.com/photo-1509356861248-038202573295?w=500&q=80",
    caption: "Fika time! Best cinnamon buns in the city.",
    giftCount: 12
  },
  {
    userName: "Chloe",
    city: "Paris",
    lat: 48.8566,
    lng: 2.3522,
    imageUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=500&q=80",
    caption: "City of lights, city of love. 🥐",
    giftCount: 156
  },
  {
    userName: "Liam",
    city: "Sydney",
    lat: -33.8688,
    lng: 151.2093,
    imageUrl: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=500&q=80",
    caption: "Opera House looking sharp today.",
    giftCount: 203
  },
  {
    userName: "Fatima",
    city: "Dubai",
    lat: 25.2048,
    lng: 55.2708,
    imageUrl: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=500&q=80",
    caption: "Top of the world at Burj Khalifa.",
    giftCount: 334
  },
  {
    userName: "Diego",
    city: "Rio de Janeiro",
    lat: -22.9068,
    lng: -43.1729,
    imageUrl: "https://images.unsplash.com/photo-1483729558449-99ef09a8c325?w=500&q=80",
    caption: "Life is better at the beach. 🏖️",
    giftCount: 77
  },
  {
    userName: "Zhang Wei",
    city: "Shanghai",
    lat: 31.2304,
    lng: 121.4737,
    imageUrl: "https://images.unsplash.com/photo-1474181487882-5abf3f0ba6c2?w=500&q=80",
    caption: "The Bund at night is purely magical.",
    giftCount: 512
  },
  {
    userName: "Isabella",
    city: "Rome",
    lat: 41.9028,
    lng: 12.4964,
    imageUrl: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=500&q=80",
    caption: "When in Rome, eat as much pasta as possible.",
    giftCount: 221
  }
];

async function seed() {
  console.log("🚀 Starting synchronization of global signals...");
  const momentsRef = collection(db, 'moments');
  
  for (const moment of MOCK_MOMENTS) {
    try {
      await addDoc(momentsRef, {
        ...moment,
        userId: "system_mock_" + Math.random().toString(36).substr(2, 9),
        userPhoto: `https://i.pravatar.cc/150?u=${moment.userName}`,
        createdAt: serverTimestamp(),
        lightIntensity: 1
      });
      console.log(`✅ Beam confirmed: ${moment.userName} @ ${moment.city}`);
    } catch (e) {
      console.error(`❌ Beam failed for ${moment.userName}:`, e);
    }
  }
  console.log("✨ All global signals synchronized.");
}

seed();
