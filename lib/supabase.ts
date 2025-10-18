import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})

// Database types
export interface Profile {
  id: string
  auth_uid: string
  email: string
  full_name: string
  role: 'investor' | 'founder' | 'admin'
  bio?: string
  avatar_url?: string
  kyc_status: boolean
  location?: string
  industry?: string
  metadata: Record<string, any>
  created_at: string
  updated_at: string
}

export interface Company {
  id: string
  founder_id: string
  name: string
  tagline?: string
  industry?: string
  stage?: string
  website?: string
  location?: string
  founded_year?: number
  employee_count?: number
  created_at: string
  updated_at: string
}

export interface Pitch {
  id: string
  company_id: string
  title: string
  description?: string
  video_path: string
  thumbnail_path?: string
  duration_seconds?: number
  funding_seek?: number
  equity_offered?: number
  visibility: 'public' | 'private'
  metrics: {
    views: number
    likes: number
    swipes: number
  }
  created_at: string
  updated_at: string
}

export interface Swipe {
  id: string
  investor_id: string
  pitch_id: string
  action: 'like' | 'skip' | 'shortlist' | 'superlike'
  created_at: string
}

export interface Match {
  id: string
  investor_id: string
  founder_id: string
  pitch_id: string
  status: 'pending' | 'connected' | 'rejected' | 'closed'
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  match_id: string
  sender_id: string
  content: string
  attachments: any[]
  read_at?: string
  created_at: string
}

export interface Offer {
  id: string
  match_id: string
  investor_id: string
  pitch_id: string
  amount: number
  valuation?: number
  equity_percentage?: number
  terms: Record<string, any>
  status: 'open' | 'accepted' | 'rejected' | 'withdrawn'
  expires_at?: string
  created_at: string
  updated_at: string
}

export interface Document {
  id: string
  company_id?: string
  pitch_id?: string
  name: string
  storage_path: string
  doc_type: 'nda' | 'pitch_deck' | 'financials' | 'term_sheet' | 'other'
  uploaded_by: string
  file_size?: number
  mime_type?: string
  is_nda_required: boolean
  created_at: string
}

export interface Event {
  id: number
  type: string
  payload: Record<string, any>
  user_id?: string
  created_at: string
}

// RPC function types
export interface SwipeResult {
  success: boolean
  match_id?: string
  action: string
  error?: string
}

export interface OfferResult {
  success: boolean
  offer_id?: string
  error?: string
}

export interface MessageResult {
  success: boolean
  message_id?: string
  error?: string
}

export interface ViewPitchResult {
  success: boolean
  views?: number
  error?: string
}

export interface SignedUrlResult {
  success: boolean
  signed_url?: string
  expires_in?: number
  error?: string
}
