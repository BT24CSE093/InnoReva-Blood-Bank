export type UserRole = 'donor' | 'receiver' | 'admin' | 'hospital' | 'ngo' | 'bloodbank';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  bloodGroup: string;
  role: UserRole;
  location: string;
  lastDonation?: string;
  totalDonations?: number;
  isEligible?: boolean;
  cooldownDays?: number;
  isAvailable?: boolean;
  rating?: number;
  verified?: boolean;
  licenseNo?: string;
  website?: string;
  operatingHours?: string;
  capacity?: number;
  orgType?: string;
  joinedDate?: string;
  badges?: string[];
}

export interface BloodRequest {
  id: string;
  _id?: string;
  patientName: string;
  bloodGroup: string;
  quantity: number;
  hospital: string;
  location: string;
  urgency: 'Critical' | 'Urgent' | 'Normal';
  status: 'Pending' | 'Accepted' | 'Completed' | 'Rejected';
  requestedBy: string;
  requestedByRole: string;
  date: string;
  timeAgo: string;
  contactPhone: string;
  notes?: string;
  distance?: string;
  respondedBy?: string;
  isEmergency?: boolean;
  createdAt?: string;
}

export interface Donor {
  id: string;
  name: string;
  bloodGroup: string;
  location: string;
  phone: string;
  lastDonation: string;
  totalDonations: number;
  isAvailable: boolean;
  distance: string;
  rating: number;
  verified: boolean;
  cooldownDays: number;
  badges: string[];
}

export interface BloodInventory {
  bloodGroup: string;
  units: number;
  lastUpdated: string;
  trend: 'up' | 'down' | 'stable';
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'emergency' | 'request' | 'approval' | 'donation' | 'info' | 'reminder';
  time: string;
  isRead: boolean;
  actionLabel?: string;
  actionType?: 'accept' | 'decline' | 'view';
  priority: 'high' | 'normal' | 'low';
}

export interface DonationHistory {
  id: string;
  date: string;
  hospital: string;
  units: number;
  status: 'Completed' | 'Pending' | 'Cancelled';
  bloodGroup: string;
  certificate?: boolean;
}

export interface BloodCamp {
  id: string;
  name: string;
  organizer: string;
  date: string;
  time: string;
  location: string;
  targetUnits: number;
  collectedUnits: number;
  status: 'Upcoming' | 'Ongoing' | 'Completed';
}

// ─── Constants ────────────────────────────────────────────────────────────────

export const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

