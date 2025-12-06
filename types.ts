
export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN', // Platform Owner
  BRAND_OWNER = 'BRAND_OWNER', // Owner of the Brand (Multiple Branches)
  ADMIN = 'ADMIN',             // Branch Manager
  STAFF = 'STAFF',             // Shop Employee
  CUSTOMER = 'CUSTOMER',       // End User
  GUEST = 'GUEST'
}

export interface Brand {
  id: string;
  name: string;
  ownerEmail: string;
  logoUrl?: string;
  status: 'ACTIVE' | 'INACTIVE';
  maxBranches: number; // Limit defined by Super Admin
  joinedDate: string;
}

export interface Shop {
  id: string;
  brandId: string; // Link to Parent Brand
  name: string; // Branch Name (e.g., "Downtown Branch")
  adminEmail: string; // Branch Manager Email
  phone: string;
  status: 'ACTIVE' | 'INACTIVE'; 
  address?: string;
}

export interface UserProfile {
  id: string;
  brandId?: string; // Required for Brand Owner & Branch Manager
  shopId?: string; // Required for Branch Manager & Staff
  name: string;
  email: string;
  phone: string;
  password?: string;
  role: UserRole;
  joinedDate: string;
}

export interface Service {
  id: string;
  shopId: string;
  name: string;
  duration: number; // in minutes
  price: number;
  inventoryImpact?: { itemId: string; amount: number }[];
}

export interface Package {
  id: string;
  shopId: string;
  name: string;
  description: string;
  price: number;
  originalPrice: number; // To show discount like "Was 2000, Now 1500"
  active: boolean;
}

export interface Staff extends UserProfile {
  role: UserRole.STAFF;
  shopId: string;
  jobTitle: 'Barber' | 'Senior Barber' | 'Stylist';
  imageUrl: string;
  specialties: string[];
  portfolio?: string[]; // URLs of their work
  rating: number;
  totalEarnings: number;
  baseSalary: number;
  commissionRate: number;
  status: 'ONLINE' | 'OFFLINE';
  lastCheckIn?: string;
  lastCheckOut?: string;
}

export interface Customer extends UserProfile {
  role: UserRole.CUSTOMER;
  loyaltyPoints: number;
}

export interface AttendanceRecord {
  id: string;
  shopId: string;
  staffId: string;
  date: string;
  checkIn: string;
  checkOut?: string;
}

export interface InventoryItem {
  id: string;
  shopId: string;
  name: string;
  stock: number;
  unit: string;
  cost: number;
  threshold: number;
}

export type PaymentMode = 'FULL_ONLINE' | 'HALF_DEPOSIT' | 'ONSITE';

export interface Appointment {
  id: string;
  shopId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  serviceIds: string[];
  packageId?: string; // If a package was selected
  totalPrice: number;
  discountApplied: number;
  paymentMode: PaymentMode;
  amountPaid: number;
  staffId: string;
  date: string;
  time: string;
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  referenceImage?: string; // For "Book This Look"
}

export interface Review {
  id: string;
  shopId: string;
  appointmentId: string;
  staffId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface GlobalSettings {
  shopId: string;
  isDiscountEnabled: boolean;
  discountPercentage: number;
  adminPhone: string;
}

export interface ChatSession {
  id: string;
  shopId: string;
  customerId: string;
  customerName: string;
  participantIds: string[]; // IDs of everyone in chat (Customer, Admin, added Staff)
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number; 
  isArchived?: boolean;
  isMuted?: boolean;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  senderId: string;
  senderName: string;
  role: 'CUSTOMER' | 'ADMIN' | 'STAFF' | 'SYSTEM';
  content: string;
  type: 'TEXT' | 'IMAGE';
  timestamp: string;
}
