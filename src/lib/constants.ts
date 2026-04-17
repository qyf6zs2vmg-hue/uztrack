import { Region } from './types';

export const REGIONS: Region[] = [
  { name: 'Toshkent', distance: 20, duration: 2 },
  { name: 'Samarqand', distance: 300, duration: 6 },
  { name: 'Buxoro', distance: 570, duration: 10 },
  { name: 'Xiva', distance: 1000, duration: 17 },
  { name: 'Nukus', distance: 1100, duration: 19 },
  { name: 'Andijon', distance: 350, duration: 8 },
  { name: 'Namangan', distance: 280, duration: 8 },
  { name: 'Fargʻona', distance: 320, duration: 7 },
  { name: 'Navoiy', distance: 450, duration: 8 },
  { name: 'Termiz', distance: 660, duration: 12 },
  { name: 'Qarshi', distance: 520, duration: 9 },
  { name: 'Guliston', distance: 120, duration: 3 },
  { name: 'Jizzax', distance: 200, duration: 4 },
];

export const DELIVERY_DURATIONS: Record<string, number> = {
  'Samarqand': 6,
  'Qarshi': 9,
  'Buxoro': 10,
  'Navoiy': 8,
  'Andijon': 8,
  'Fargʻona': 7,
  'Namangan': 8,
  'Urgench': 18, // Also Nukus/Xiva area
  'Xiva': 17,
  'Nukus': 19,
  'Termiz': 12,
  'Guliston': 3,
  'Jizzax': 4,
  'Toshkent': 2
};

export const ORDER_STATUSES = [
  'SENT_TO_WAREHOUSE',
  'PREPARING',
  'READY',
  'WAITING_DRIVER',
  'TAKEN',
  'IN_TRANSIT',
  'DELIVERED',
] as const;

export const STATUS_LABELS: Record<string, string> = {
  SENT_TO_WAREHOUSE: 'Omborga yuborildi',
  PREPARING: 'Tayyorlanmoqda',
  READY: 'Tayyor',
  WAITING_DRIVER: 'Haydovchi kutilmoqda',
  TAKEN: 'Haydovchi qabul qildi',
  IN_TRANSIT: 'Yoʻlda',
  DELIVERED: 'Yetkazib berildi',
};

export const STATUS_COLORS: Record<string, { bg: string; text: string; ring: string }> = {
  SENT_TO_WAREHOUSE: { bg: 'bg-slate-100', text: 'text-slate-600', ring: 'ring-slate-200' },
  PREPARING: { bg: 'bg-amber-100', text: 'text-amber-700', ring: 'ring-amber-200' },
  READY: { bg: 'bg-blue-100', text: 'text-blue-700', ring: 'ring-blue-200' },
  WAITING_DRIVER: { bg: 'bg-indigo-100', text: 'text-indigo-700', ring: 'ring-indigo-200' },
  TAKEN: { bg: 'bg-orange-100', text: 'text-orange-700', ring: 'ring-orange-200' },
  IN_TRANSIT: { bg: 'bg-emerald-100', text: 'text-emerald-700', ring: 'ring-emerald-200' },
  DELIVERED: { bg: 'bg-green-800', text: 'text-white', ring: 'ring-green-900' },
};

export const DELIVERY_SPEED_KMH = 70;
