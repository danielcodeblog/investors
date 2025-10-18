'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import { supabase } from '@/lib/supabase'
import { api } from '@/lib/api'
import type { Pitch, Profile, Company } from '@/lib/supabase'
import SwipeDeck from '@/components/SwipeDeck'
import InvestorSidebar from '@/components/InvestorSidebar'
import LoadingSpinner from '@/components/LoadingSpinner'
import { TrendingUp, Menu, X } from 'lucide-react'

export default function InvestorDashboard() {
  const { user, profile } = useAuth()
  const router = useRouter()
  const [pitches, setPitches] = useState<Pitch[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'swipe' | 'matches' | 'shortlist' | 'profile'>('swipe')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (!user || !profile) {
      router.push('/auth/signin')
      return
    }

    if (profile.role !== 'investor') {
      router.push('/')
      return
    }

    loadData()
  }, [user, profile, router])

  const loadData = async () => {
    try {
      // Load pitches with company and founder info
      const { data: pitchesData, error: pitchesError } = await supabase
        .from('pitches')
        .select(`
          *,
          companies!inner (
            *,
            profiles!inner (*)
          )
        `)
        .eq('visibility', 'public')
        .order('created_at', { ascending: false })

      if (pitchesError) throw pitchesError

      setPitches(pitchesData || [])

      // Load user's swipes to filter out already swiped pitches
      const { data: swipesData } = await supabase
        .from('swipes')
        .select('pitch_id, action')
        .eq('investor_id', profile.id)

      // Filter out already swiped pitches
      const swipedPitchIds = new Set(swipesData?.map(s => s.pitch_id) || [])
      const availablePitches = pitchesData?.filter(p => !swipedPitchIds.has(p.id)) || []
      setPitches(availablePitches)

    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSwipe = async (pitchId: string, action: 'like' | 'skip' | 'shortlist' | 'superlike') => {
    if (!profile) return

    try {
      const result = await api.swipe(profile.id, pitchId, action)
      
      if (result.success) {
        // Remove the swiped pitch from the deck
        setPitches(prev => prev.filter(p => p.id !== pitchId))
        
        // If it was a like and created a match, show notification
        if (action === 'like' && result.match_id) {
          // You could show a toast notification here
          console.log('Match created!', result.match_id)
        }
      }
    } catch (error) {
      console.error('Swipe error:', error)
    }
  }

  const handleViewPitch = async (pitchId: string) => {
    if (!profile) return

    try {
      await api.viewPitch(pitchId, profile.id)
    } catch (error) {
      console.error('View pitch error:', error)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="md:hidden p-2 rounded-lg hover:bg-gray-100"
              >
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
              
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-gradient">InvestorSwipe</span>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-gray-900">{profile.full_name}</div>
                <div className="text-xs text-gray-500">Investor</div>
              </div>
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-medium text-gray-600">
                    {profile.full_name.charAt(0)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <InvestorSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        {/* Main Content */}
        <main className="flex-1 p-4">
          {activeTab === 'swipe' && (
            <div className="max-w-md mx-auto">
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Discover Startups</h1>
                <p className="text-gray-600">
                  Swipe through video pitches to find your next investment opportunity
                </p>
              </div>

              {pitches.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <TrendingUp className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No more pitches</h3>
                  <p className="text-gray-600 mb-4">
                    You've seen all available pitches. Check back later for new opportunities!
                  </p>
                  <button
                    onClick={loadData}
                    className="btn btn-primary"
                  >
                    Refresh
                  </button>
                </div>
              ) : (
                <SwipeDeck
                  pitches={pitches}
                  onSwipe={handleSwipe}
                  onViewPitch={handleViewPitch}
                />
              )}
            </div>
          )}

          {activeTab === 'matches' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-6">Matches</h1>
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No matches yet</h3>
                <p className="text-gray-600">
                  Start swiping to find your perfect investment match!
                </p>
              </div>
            </div>
          )}

          {activeTab === 'shortlist' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-6">Shortlist</h1>
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No shortlisted pitches</h3>
                <p className="text-gray-600">
                  Shortlist pitches you want to review later by swiping up.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-6">Profile</h1>
              <div className="card max-w-2xl">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center">
                    {profile.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt={profile.full_name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-xl font-medium text-gray-600">
                        {profile.full_name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">{profile.full_name}</h2>
                    <p className="text-gray-600">Investor</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                    <p className="text-gray-900">{profile.bio || 'No bio provided'}</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                    <p className="text-gray-900">{profile.location || 'Not specified'}</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Industry Focus</label>
                    <p className="text-gray-900">{profile.industry || 'Not specified'}</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">KYC Status</label>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      profile.kyc_status
                        ? 'bg-success-100 text-success-800'
                        : 'bg-warning-100 text-warning-800'
                    }`}>
                      {profile.kyc_status ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                </div>

                <div className="mt-6">
                  <button className="btn btn-primary">
                    Edit Profile
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
