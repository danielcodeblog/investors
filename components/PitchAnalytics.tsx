'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Eye, 
  Heart, 
  TrendingUp, 
  Users, 
  Calendar,
  BarChart3,
  Activity
} from 'lucide-react'
import type { Pitch } from '@/lib/supabase'

interface PitchAnalyticsProps {
  pitches: Pitch[]
}

export default function PitchAnalytics({ pitches }: PitchAnalyticsProps) {
  const [selectedPitch, setSelectedPitch] = useState<Pitch | null>(null)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d')

  // Calculate total metrics
  const totalViews = pitches.reduce((sum, pitch) => sum + (pitch.metrics.views || 0), 0)
  const totalLikes = pitches.reduce((sum, pitch) => sum + (pitch.metrics.likes || 0), 0)
  const totalSwipes = pitches.reduce((sum, pitch) => sum + (pitch.metrics.swipes || 0), 0)
  const averageEngagement = totalSwipes > 0 ? (totalLikes / totalSwipes) * 100 : 0

  const stats = [
    {
      title: 'Total Views',
      value: totalViews.toLocaleString(),
      icon: Eye,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      title: 'Total Likes',
      value: totalLikes.toLocaleString(),
      icon: Heart,
      color: 'text-red-600',
      bgColor: 'bg-red-100'
    },
    {
      title: 'Total Swipes',
      value: totalSwipes.toLocaleString(),
      icon: Activity,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      title: 'Engagement Rate',
      value: `${averageEngagement.toFixed(1)}%`,
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    }
  ]

  const topPerformingPitches = [...pitches]
    .sort((a, b) => (b.metrics.views || 0) - (a.metrics.views || 0))
    .slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Time Range Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Analytics Overview</h2>
        <div className="flex space-x-2">
          {[
            { value: '7d', label: '7 days' },
            { value: '30d', label: '30 days' },
            { value: '90d', label: '90 days' },
            { value: 'all', label: 'All time' }
          ].map((range) => (
            <button
              key={range.value}
              onClick={() => setTimeRange(range.value as any)}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                timeRange === range.value
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="card"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Top Performing Pitches */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Top Performing Pitches</h3>
          <BarChart3 className="w-5 h-5 text-gray-400" />
        </div>

        {topPerformingPitches.length === 0 ? (
          <div className="text-center py-8">
            <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No pitch data available</p>
          </div>
        ) : (
          <div className="space-y-4">
            {topPerformingPitches.map((pitch, index) => (
              <motion.div
                key={pitch.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                    <span className="text-sm font-bold text-primary-600">#{index + 1}</span>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">{pitch.title}</h4>
                    <p className="text-sm text-gray-600">
                      {pitch.companies?.name || 'Unknown Company'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-6 text-sm text-gray-600">
                  <div className="flex items-center space-x-1">
                    <Eye className="w-4 h-4" />
                    <span>{pitch.metrics.views || 0}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Heart className="w-4 h-4" />
                    <span>{pitch.metrics.likes || 0}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Activity className="w-4 h-4" />
                    <span>{pitch.metrics.swipes || 0}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Pitch Details */}
      {selectedPitch && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Pitch Details: {selectedPitch.title}
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Views</label>
                <p className="text-2xl font-bold text-gray-900">
                  {selectedPitch.metrics.views || 0}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Likes</label>
                <p className="text-2xl font-bold text-gray-900">
                  {selectedPitch.metrics.likes || 0}
                </p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Swipes</label>
                <p className="text-2xl font-bold text-gray-900">
                  {selectedPitch.metrics.swipes || 0}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Engagement Rate</label>
                <p className="text-2xl font-bold text-gray-900">
                  {selectedPitch.metrics.swipes > 0 
                    ? `${((selectedPitch.metrics.likes / selectedPitch.metrics.swipes) * 100).toFixed(1)}%`
                    : '0%'
                  }
                </p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Created</label>
                <p className="text-sm text-gray-900">
                  {new Date(selectedPitch.created_at).toLocaleDateString()}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Visibility</label>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  selectedPitch.visibility === 'public'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {selectedPitch.visibility}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pitch List */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">All Pitches</h3>
        
        {pitches.length === 0 ? (
          <div className="text-center py-8">
            <Video className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No pitches uploaded yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pitches.map((pitch) => (
              <div
                key={pitch.id}
                onClick={() => setSelectedPitch(selectedPitch?.id === pitch.id ? null : pitch)}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Video className="w-6 h-6 text-gray-400" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">{pitch.title}</h4>
                    <p className="text-sm text-gray-600">
                      {pitch.companies?.name || 'Unknown Company'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-6 text-sm text-gray-600">
                  <div className="flex items-center space-x-1">
                    <Eye className="w-4 h-4" />
                    <span>{pitch.metrics.views || 0}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Heart className="w-4 h-4" />
                    <span>{pitch.metrics.likes || 0}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Activity className="w-4 h-4" />
                    <span>{pitch.metrics.swipes || 0}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
