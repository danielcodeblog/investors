'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import { supabase } from '@/lib/supabase'
import type { Pitch, Company, Match, Message } from '@/lib/supabase'
import FounderSidebar from '@/components/FounderSidebar'
import PitchUpload from '@/components/PitchUpload'
import PitchAnalytics from '@/components/PitchAnalytics'
import MatchesList from '@/components/MatchesList'
import LoadingSpinner from '@/components/LoadingSpinner'
import { TrendingUp, Menu, X, Plus, BarChart3, MessageCircle, Video } from 'lucide-react'

export default function FounderDashboard() {
  const { user, profile } = useAuth()
  const router = useRouter()
  const [pitches, setPitches] = useState<Pitch[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'pitches' | 'analytics' | 'matches' | 'profile'>('pitches')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (!user || !profile) {
      router.push('/auth/signin')
      return
    }

    if (profile.role !== 'founder') {
      router.push('/')
      return
    }

    loadData()
  }, [user, profile, router])

  const loadData = async () => {
    try {
      // Load user's companies
      const { data: companiesData, error: companiesError } = await supabase
        .from('companies')
        .select('*')
        .eq('founder_id', profile.id)

      if (companiesError) throw companiesError
      setCompanies(companiesData || [])

      // Load pitches for user's companies
      if (companiesData && companiesData.length > 0) {
        const companyIds = companiesData.map(c => c.id)
        
        const { data: pitchesData, error: pitchesError } = await supabase
          .from('pitches')
          .select('*')
          .in('company_id', companyIds)
          .order('created_at', { ascending: false })

        if (pitchesError) throw pitchesError
        setPitches(pitchesData || [])
      }

      // Load matches
      const { data: matchesData, error: matchesError } = await supabase
        .from('matches')
        .select(`
          *,
          profiles!matches_investor_id_fkey (*),
          pitches (*)
        `)
        .eq('founder_id', profile.id)
        .order('created_at', { ascending: false })

      if (matchesError) throw matchesError
      setMatches(matchesData || [])

    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handlePitchUpload = (newPitch: Pitch) => {
    setPitches(prev => [newPitch, ...prev])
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
                <div className="text-xs text-gray-500">Founder</div>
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
        <FounderSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          pitchCount={pitches.length}
          matchCount={matches.length}
        />

        {/* Main Content */}
        <main className="flex-1 p-4">
          {activeTab === 'pitches' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">Your Pitches</h1>
                  <p className="text-gray-600">
                    Manage and upload your video pitches
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('upload')}
                  className="btn btn-primary"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Upload Pitch
                </button>
              </div>

              {pitches.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Video className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No pitches yet</h3>
                  <p className="text-gray-600 mb-4">
                    Upload your first video pitch to start attracting investors
                  </p>
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="btn btn-primary"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Upload Your First Pitch
                  </button>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {pitches.map((pitch) => (
                    <div key={pitch.id} className="card">
                      <div className="aspect-video bg-gray-100 rounded-lg mb-4 overflow-hidden">
                        {pitch.thumbnail_path ? (
                          <img
                            src={pitch.thumbnail_path}
                            alt={pitch.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Video className="w-12 h-12 text-gray-400" />
                          </div>
                        )}
                      </div>
                      
                      <h3 className="font-semibold text-gray-900 mb-2">{pitch.title}</h3>
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {pitch.description}
                      </p>
                      
                      <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                        <div className="flex items-center space-x-4">
                          <span>{pitch.metrics.views} views</span>
                          <span>{pitch.metrics.likes} likes</span>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          pitch.visibility === 'public' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {pitch.visibility}
                        </span>
                      </div>
                      
                      <div className="flex space-x-2">
                        <button className="flex-1 btn btn-outline text-sm">
                          Edit
                        </button>
                        <button className="flex-1 btn btn-primary text-sm">
                          View Analytics
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'analytics' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h1>
              <PitchAnalytics pitches={pitches} />
            </div>
          )}

          {activeTab === 'matches' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-6">Matches</h1>
              <MatchesList matches={matches} />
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
                    <p className="text-gray-600">Founder</p>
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
                    <label className="block text-sm font-medium text-gray-700 mb-1">Industry</label>
                    <p className="text-gray-900">{profile.industry || 'Not specified'}</p>
                  </div>

                  {companies.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Companies</label>
                      <div className="space-y-2">
                        {companies.map((company) => (
                          <div key={company.id} className="p-3 bg-gray-50 rounded-lg">
                            <div className="font-medium text-gray-900">{company.name}</div>
                            <div className="text-sm text-gray-600">{company.tagline}</div>
                            <div className="text-xs text-gray-500 mt-1">
                              {company.industry} • {company.stage}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-6">
                  <button className="btn btn-primary">
                    Edit Profile
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'upload' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-6">Upload Pitch</h1>
              <PitchUpload
                companies={companies}
                onPitchUploaded={handlePitchUpload}
                onCancel={() => setActiveTab('pitches')}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
