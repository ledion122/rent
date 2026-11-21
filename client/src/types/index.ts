export interface IUser {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'individual' | 'business' | 'admin';
  profilePhoto: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  driverLicense?: {
    frontImage: string;
    backImage: string;
    verified: boolean;
  };
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IVehicle {
  _id: string;
  title: string;
  brand: string;
  model: string;
  year: number;
  transmission: 'manual' | 'automatic';
  fuelType: 'petrol' | 'diesel' | 'electric' | 'hybrid';
  seats: number;
  doors: number;
  location: string;
  coordinates: { lat: number; lng: number };
  description: string;
  images: string[];
  dailyPrice: number;
  weeklyDiscount: number;
  monthlyDiscount: number;
  owner: IUser;
  business?: IBusiness | string;
  availability: boolean;
  status: 'pending' | 'approved' | 'rejected';
  category: 'economy' | 'compact' | 'mid-size' | 'suv' | 'luxury' | 'van' | 'truck';
  features: string[];
  insurance?: { type: string; provider: string; expiryDate: string };
  mileage?: number;
  fuelPolicy?: string;
  rating: number;
  numReviews: number;
  createdAt: string;
  updatedAt: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'refunded';

export interface IBookingVehicle {
  _id: string;
  title: string;
  brand: string;
  model: string;
  year: number;
  images: string[];
  dailyPrice: number;
  location: string;
  owner?: IUser;
}

export interface IBooking {
  _id: string;
  user: IUser;
  vehicle: IBookingVehicle;
  owner?: string;
  startDate: string;
  endDate: string;
  days?: number;
  dailyPrice?: number;
  subtotal?: number;
  discount?: number;
  insuranceCost?: number;
  totalPrice: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: 'cash' | 'card';
  pickupLocation?: string;
  returnLocation?: string;
  insurance: boolean;
  message?: string;
  driverInfo?: { phone?: string; licenseNumber?: string };
  cancelledBy?: 'renter' | 'owner' | 'admin';
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IReview {
  _id: string;
  user: IUser | string;
  vehicle: IVehicle | string;
  booking?: IBooking | string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface IMessage {
  _id: string;
  sender: IUser | string;
  receiver: IUser | string;
  listing?: IVehicle | string;
  message: string;
  read: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface INotification {
  _id: string;
  user: IUser | string;
  type: 'booking' | 'message' | 'review' | 'system' | 'payment';
  title: string;
  message: string;
  read: boolean;
  relatedId?: string;
  link?: string;
  createdAt: string;
}

export interface IBusiness {
  _id: string;
  companyName: string;
  registrationNumber: string;
  logo: string;
  banner: string;
  description: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  owner: IUser | string;
  employees: { user: IUser | string; role: string }[];
  rating: number;
  numReviews: number;
  totalVehicles: number;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IAnalytics {
  totalUsers: number;
  totalVehicles: number;
  totalBookings: number;
  totalRevenue: number;
  activeRentals: number;
  pendingApprovals: number;
  userGrowth: { date: string; count: number }[];
  revenueData: { date: string; amount: number }[];
  bookingStats: { date: string; count: number }[];
  mostRentedVehicles: { _id: string; title: string; count: number }[];
  vehicleCategories: { _id: string; count: number }[];
}

export type Language = 'sq' | 'en';
export type Theme = 'light' | 'dark';
