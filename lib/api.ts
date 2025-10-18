import { supabase, type SwipeResult, type OfferResult, type MessageResult, type ViewPitchResult, type SignedUrlResult } from './supabase'

// RPC function calls
export const api = {
  // Swipe on a pitch
  async swipe(investorId: string, pitchId: string, action: 'like' | 'skip' | 'shortlist' | 'superlike'): Promise<SwipeResult> {
    const { data, error } = await supabase.rpc('rpc_swipe', {
      p_investor_id: investorId,
      p_pitch_id: pitchId,
      p_action: action
    })

    if (error) {
      console.error('Swipe error:', error)
      return { success: false, error: error.message }
    }

    return data as SwipeResult
  },

  // Make an investment offer
  async makeOffer(matchId: string, investorId: string, amount: number, terms: Record<string, any> = {}): Promise<OfferResult> {
    const { data, error } = await supabase.rpc('rpc_make_offer', {
      p_match_id: matchId,
      p_investor_id: investorId,
      p_amount: amount,
      p_terms: terms
    })

    if (error) {
      console.error('Make offer error:', error)
      return { success: false, error: error.message }
    }

    return data as OfferResult
  },

  // Send a message
  async sendMessage(matchId: string, senderId: string, content: string): Promise<MessageResult> {
    const { data, error } = await supabase.rpc('rpc_send_message', {
      p_match_id: matchId,
      p_sender_id: senderId,
      p_content: content
    })

    if (error) {
      console.error('Send message error:', error)
      return { success: false, error: error.message }
    }

    return data as MessageResult
  },

  // View a pitch (track analytics)
  async viewPitch(pitchId: string, viewerId: string): Promise<ViewPitchResult> {
    const { data, error } = await supabase.rpc('rpc_view_pitch', {
      p_pitch_id: pitchId,
      p_viewer_id: viewerId
    })

    if (error) {
      console.error('View pitch error:', error)
      return { success: false, error: error.message }
    }

    return data as ViewPitchResult
  },

  // Get signed URL for storage
  async getSignedUrl(bucket: string, path: string, expiresIn: number = 300): Promise<SignedUrlResult> {
    const { data, error } = await supabase.rpc('rpc_get_signed_url', {
      p_bucket: bucket,
      p_path: path,
      p_expires_in: expiresIn
    })

    if (error) {
      console.error('Get signed URL error:', error)
      return { success: false, error: error.message }
    }

    return data as SignedUrlResult
  },

  // Upload file to storage
  async uploadFile(bucket: string, path: string, file: File) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file)

    if (error) {
      console.error('Upload error:', error)
      throw error
    }

    return data
  },

  // Get public URL for storage
  getPublicUrl(bucket: string, path: string) {
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(path)

    return data.publicUrl
  },

  // Create signed URL for private files
  async createSignedUrl(bucket: string, path: string, expiresIn: number = 300) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn)

    if (error) {
      console.error('Create signed URL error:', error)
      throw error
    }

    return data.signedUrl
  }
}
