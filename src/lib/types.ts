import { Timestamp } from 'firebase/firestore';

export type UserRole = 'manager' | 'warehouse' | 'driver';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  createdAt: Timestamp;
}

export type OrderStatus =
  | 'SENT_TO_WAREHOUSE'
  | 'PREPARING'
  | 'READY'
  | 'WAITING_DRIVER'
  | 'TAKEN'
  | 'IN_TRANSIT'
  | 'DELIVERED';

export interface Order {
  id: string;
  clientName: string;
  phone?: string;
  description: string;
  destinationRegion: string;
  status: OrderStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  expectedDeliveryAt: Timestamp;
  deliveryStartTime?: Timestamp;
  deliveryDuration: number;
  deliveredAt?: Timestamp;
  driverPhone?: string;
  driverPhoto?: string;
  etaHours?: number;
  confirmed?: boolean;
  clientConfirmed?: boolean;
}

export interface Region {
  name: string;
  distance: number; // in km from Tashkent
  duration: number; // in hours
}
