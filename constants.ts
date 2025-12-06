
import { InventoryItem, Service, Staff, Appointment, AttendanceRecord, Customer, UserRole, Review, GlobalSettings, Shop, UserProfile, Package, ChatSession, ChatMessage, Brand } from "./types";

export const SUPER_ADMIN_EMAIL = "super@platform.com";

// --- Multi-Branch Mock Data ---

export const MOCK_BRANDS: Brand[] = [
  { id: 'brand1', name: 'Elite Gents Group', ownerEmail: 'owner@elite.com', maxBranches: 5, status: 'ACTIVE', joinedDate: '2023-01-01', logoUrl: 'https://cdn-icons-png.flaticon.com/512/3504/3504018.png' },
  { id: 'brand2', name: 'Urban Styles Inc', ownerEmail: 'ceo@urban.com', maxBranches: 2, status: 'ACTIVE', joinedDate: '2023-06-01', logoUrl: 'https://cdn-icons-png.flaticon.com/512/3063/3063032.png' }
];

export const MOCK_SHOPS: Shop[] = [
  { id: 'shop1', brandId: 'brand1', name: 'Elite Gents - Downtown', adminEmail: 'manager1@elite.com', phone: '923000000001', status: 'ACTIVE', address: '123 Main St, Downtown' },
  { id: 'shop2', brandId: 'brand2', name: 'Urban Cuts - Mall Road', adminEmail: 'manager2@urban.com', phone: '923000000002', status: 'ACTIVE', address: '45 Mall Road' },
  { id: 'shop3', brandId: 'brand1', name: 'Elite Gents - Defence', adminEmail: 'manager3@elite.com', phone: '923000000003', status: 'INACTIVE', address: '78 Defence Phase 6' }
];

// Mock Users
export const MOCK_ADMINS: UserProfile[] = [
  // Super Admin
  { id: 'super1', name: 'Platform Owner', email: SUPER_ADMIN_EMAIL, phone: '0000', role: UserRole.SUPER_ADMIN, joinedDate: '2022-01-01' },
  
  // Brand Owners
  { id: 'bo1', brandId: 'brand1', name: 'Mr. Elite (Owner)', email: 'owner@elite.com', phone: '923331112222', role: UserRole.BRAND_OWNER, joinedDate: '2023-01-01' },
  
  // Branch Managers (Shop Admins)
  { id: 'admin1', brandId: 'brand1', shopId: 'shop1', name: 'Downtown Manager', email: 'manager1@elite.com', phone: '923000000001', role: UserRole.ADMIN, joinedDate: '2023-01-01' },
  { id: 'admin2', brandId: 'brand2', shopId: 'shop2', name: 'Mall Manager', email: 'manager2@urban.com', phone: '923000000002', role: UserRole.ADMIN, joinedDate: '2023-06-15' },
];

export const MOCK_SERVICES: Service[] = [
  // Shop 1 Services
  { id: 's1', shopId: 'shop1', name: 'Classic Haircut', duration: 30, price: 1500, inventoryImpact: [{ itemId: 'inv2', amount: 1 }] },
  { id: 's2', shopId: 'shop1', name: 'Beard Trim', duration: 20, price: 800, inventoryImpact: [{ itemId: 'inv3', amount: 2 }] },
  { id: 's5', shopId: 'shop1', name: 'Charcoal Facial', duration: 45, price: 2500, inventoryImpact: [{ itemId: 'inv1', amount: 5 }] },
  // Shop 2 Services (Different Pricing)
  { id: 's3', shopId: 'shop2', name: 'Urban Fade', duration: 45, price: 2000, inventoryImpact: [] },
  { id: 's4', shopId: 'shop2', name: 'Express Cut', duration: 20, price: 1000, inventoryImpact: [] },
];

export const MOCK_PACKAGES: Package[] = [
  { id: 'pkg1', shopId: 'shop1', name: 'Eid Glow Up', description: 'Complete Haircut + Beard Styling + Gold Facial. Look your best!', price: 3500, originalPrice: 4800, active: true },
  { id: 'pkg2', shopId: 'shop1', name: 'Groom Special', description: 'Premium Haircut + Massage + Scrub.', price: 5000, originalPrice: 6500, active: true }
];

export const MOCK_STAFF: Staff[] = [
  // Shop 1 Staff
  { 
    id: 'st1', shopId: 'shop1', name: 'Ahmed Razor', email: 'ahmed@elite.com', phone: '0000', role: UserRole.STAFF, joinedDate: '2022-01-01',
    jobTitle: 'Senior Barber', imageUrl: 'https://picsum.photos/100/100?random=1', specialties: ['Fades', 'Beard'], 
    rating: 4.8, totalEarnings: 45000, baseSalary: 30000, commissionRate: 0.5, status: 'OFFLINE',
    portfolio: [
      'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&q=80&w=300&h=300',
      'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&q=80&w=300&h=300',
      'https://images.unsplash.com/photo-1593702288056-405451267444?auto=format&fit=crop&q=80&w=300&h=300'
    ]
  },
  { 
    id: 'st2', shopId: 'shop1', name: 'Zain Stylist', email: 'zain@elite.com', phone: '0000', role: UserRole.STAFF, joinedDate: '2022-03-01',
    jobTitle: 'Barber', imageUrl: 'https://picsum.photos/100/100?random=4', specialties: ['Kids', 'Design'], 
    rating: 4.6, totalEarnings: 30000, baseSalary: 25000, commissionRate: 0.4, status: 'OFFLINE',
    portfolio: [
      'https://images.unsplash.com/photo-1503951914290-934c483a187b?auto=format&fit=crop&q=80&w=300&h=300'
    ]
  },
  // Shop 2 Staff
  { 
    id: 'st3', shopId: 'shop2', name: 'John Doe', email: 'john@urban.com', phone: '0000', role: UserRole.STAFF, joinedDate: '2023-06-01',
    jobTitle: 'Stylist', imageUrl: 'https://picsum.photos/100/100?random=3', specialties: ['Coloring'], 
    rating: 4.9, totalEarnings: 12000, baseSalary: 28000, commissionRate: 0.4, status: 'OFFLINE'
  },
];

export const MOCK_INVENTORY: InventoryItem[] = [
  { id: 'inv1', shopId: 'shop1', name: 'Gold Facial Cream', stock: 500, unit: 'ml', cost: 5, threshold: 100 },
  { id: 'inv2', shopId: 'shop2', name: 'Urban Wax', stock: 50, unit: 'pcs', cost: 300, threshold: 10 },
];

export const MOCK_CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'Sameer Khan', email: 'sameer@test.com', phone: '923001234567', role: UserRole.CUSTOMER, joinedDate: '2023-01-01', loyaltyPoints: 150 },
  { id: 'c2', name: 'Ali Raza', email: 'ali@test.com', phone: '923211234567', role: UserRole.CUSTOMER, joinedDate: '2023-02-15', loyaltyPoints: 50 },
];

export const MOCK_APPOINTMENTS: Appointment[] = [
  { 
    id: 'apt1', shopId: 'shop1', customerId: 'c1', customerName: 'Sameer Khan', customerPhone: '923001234567', 
    serviceIds: ['s1'], totalPrice: 1500, discountApplied: 0, amountPaid: 1500, paymentMode: 'ONSITE',
    staffId: 'st1', date: new Date().toISOString().split('T')[0], time: '14:00', status: 'COMPLETED' 
  },
];

export const MOCK_REVIEWS: Review[] = [
  { id: 'r1', shopId: 'shop1', appointmentId: 'apt1', staffId: 'st1', customerId: 'c1', customerName: 'Sameer Khan', rating: 5, comment: 'Best fade in town! The vibe is amazing.', date: '2023-10-25' },
  { id: 'r2', shopId: 'shop1', appointmentId: 'apt2', staffId: 'st1', customerId: 'c2', customerName: 'Ali Raza', rating: 4, comment: 'Great service but waited 5 mins.', date: '2023-10-20' },
  { id: 'r3', shopId: 'shop1', appointmentId: 'apt3', staffId: 'st2', customerId: 'c1', customerName: 'Sameer Khan', rating: 5, comment: 'Zain is an artist with the scissors!', date: '2023-10-28' }
];

export const INITIAL_SETTINGS: GlobalSettings[] = [
  { shopId: 'shop1', isDiscountEnabled: true, discountPercentage: 10, adminPhone: '923000000001' },
  { shopId: 'shop2', isDiscountEnabled: false, discountPercentage: 0, adminPhone: '923000000002' },
];

export const MOCK_ATTENDANCE_HISTORY: AttendanceRecord[] = [
  { id: 'hist1', shopId: 'shop1', staffId: 'st1', date: '2023-10-25', checkIn: '2023-10-25T10:00:00.000Z', checkOut: '2023-10-25T20:00:00.000Z' },
];

export const TIME_SLOTS = [
  '11:00', '11:30', '12:00', '12:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00'
];

export const MOCK_CHATS: ChatSession[] = [
  { 
    id: 'chat1', shopId: 'shop1', customerId: 'c1', customerName: 'Sameer Khan', 
    participantIds: ['c1', 'admin1'], lastMessage: 'Is the salon open today?', lastMessageAt: '2023-10-26T10:00:00Z', unreadCount: 1 
  }
];

export const MOCK_MESSAGES: ChatMessage[] = [
  { id: 'm1', sessionId: 'chat1', senderId: 'c1', senderName: 'Sameer Khan', role: 'CUSTOMER', content: 'Is the salon open today?', type: 'TEXT', timestamp: '2023-10-26T10:00:00Z' }
];
