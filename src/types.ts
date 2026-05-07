export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  createdAt: any;
}

export interface Moment {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption: string;
  lat: number;
  lng: number;
  city?: string;
  country?: string;
  createdAt: any;
  visibilityDate?: any;
  giftCount: number;
  lightIntensity: number;
  tags?: string[];
}

export type ViewMode = 'standard' | 'ethereal' | 'cyber';
export type MapMode = 'globe' | 'city';
export type CityMapType = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

export interface Activity {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  title: string;
  description: string;
  type: 'travel' | 'cosplay' | 'hiking' | 'other';
  lat: number;
  lng: number;
  createdAt: string;
}

export interface MapGift {
  id: string;
  lat: number;
  lng: number;
  type: string;
  label?: string;
  value: number;
  textureUrl: string;
}

export interface PrivacySettings {
  mode: 'precise' | 'city' | 'hidden';
}

export interface CollectedGift extends MapGift {
  collectedAt: string;
}
