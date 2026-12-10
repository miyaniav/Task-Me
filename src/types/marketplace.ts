export type EscrowStatus = 'pending' | 'held' | 'released';

export type ChatSender = 'customer' | 'tasker';

export type UserRole = 'poster' | 'tasker';

export interface PosterProfile {
  uid: string;
  displayName: string;
  neighborhood: string;
  bio: string;
  photoUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TaskerProfileCloud {
  uid: string;
  displayName: string;
  headline: string;
  neighborhood: string;
  bio: string;
  skills: string[];
  hourlyRate: number;
  idVerified: boolean;
  insured: boolean;
  rating: number;
  completedTasks: number;
  photoUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  sender: ChatSender;
  senderName: string;
  authorUid?: string;
  text: string;
  timestamp: string;
  proposedAmount?: number;
}

export interface TaskOffer {
  id: string;
  taskerUid?: string;
  taskerName: string;
  taskerRating: number;
  completedTasks: number;
  amount: number;
  message: string;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  posterUid?: string;
  posterName?: string;
  isCloud?: boolean;
  title: string;
  category: string;
  location: string;
  budget: number;
  offersCount: number;
  messagesCount?: number;
  when: string;
  desc: string;
  lat: number;
  lng: number;
  offsetLat: number;
  offsetLng: number;
  escrowStatus: EscrowStatus;
  escrowAmount: number;
  assignedTasker?: string;
  assignedTaskerUid?: string;
  completedAt?: string;
  offers: TaskOffer[];
  messages: ChatMessage[];
}

export interface UserLocation {
  label: string;
  lat: number;
  lng: number;
  isLiveGps?: boolean;
}

export interface TaskerProfile {
  uid: string;
  name: string;
  initial: string;
  image?: string;
  rating: string;
  ratingsCount: string;
  completion: string;
  hourlyRate: number;
  neighborhood: string;
  skills: string[];
  idVerified: boolean;
  insured: boolean;
  specialities: string;
  bio: string;
  badges: string[];
  review: string;
  reviewer: string;
}

export interface CategoryInfo {
  name: string;
  desc: string;
  iconKey:
    | 'truck'
    | 'sparkles'
    | 'armchair'
    | 'package'
    | 'trees'
    | 'paintbrush'
    | 'wrench'
    | 'briefcase'
    | 'palette'
    | 'frame';
}
