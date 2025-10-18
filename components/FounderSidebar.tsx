'use client'

import { motion } from 'framer-motion'
import { 
  Video, 
  BarChart3, 
  MessageCircle, 
  User, 
  X,
  TrendingUp,
  Settings,
  LogOut,
  Plus
} from 'lucide-react'

interface FounderSidebarProps {
  isOpen: boolean
  onClose: () => void
  activeTab: 'pitches' | 'analytics' | 'matches' | 'profile' | 'upload'
  onTabChange: (tab: 'pitches' | 'analytics' | 'matches' | 'profile' | 'upload') => void
  pitchCount: number
  matchCount: number
}

export default function FounderSidebar({ 
  isOpen, 
  onClose, 
  activeTab, 
  onTabChange,
  pitchCount,
  matchCount
}: FounderSidebarProps) {
  const menuItems = [
    {
      id: 'pitches' as const,
      label: 'Pitches',
      icon: Video,
      description: 'Manage your pitches',
      count: pitchCount
    },
    {
      id: 'analytics' as const,
      label: 'Analytics',
      icon: BarChart3,
      description: 'View performance data'
    },
    {
      id: 'matches' as const,
      label: 'Matches',
      icon: MessageCircle,
      description: 'Your connections',
      count: matchCount
    },
    {
      id: 'profile' as const,
      label: 'Profile',
      icon: User,
      description: 'Your profile'
    }
  ]

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <motion.div
        initial={{ x: -300 }}
        animate={{ x: isOpen ? 0 : -300 }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className={`fixed left-0 top-0 h-full w-80 bg-white shadow-xl z-50 md:relative md:translate-x-0 md:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gradient">InvestorSwipe</span>
            </div>
            <button
              onClick={onClose}
              className="md:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Upload Button */}
          <div className="p-4 border-b border-gray-200">
            <button
              onClick={() => {
                onTabChange('upload')
                onClose()
              }}
              className="w-full btn btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Upload Pitch
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onTabChange(item.id)
                    onClose()
                  }}
                  className={`w-full flex items-center space-x-3 p-3 rounded-lg text-left transition-colors ${
                    isActive
                      ? 'bg-primary-50 text-primary-700 border border-primary-200'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className={`p-2 rounded-lg ${
                    isActive ? 'bg-primary-100' : 'bg-gray-100'
                  }`}>
                    <Icon className={`w-5 h-5 ${
                      isActive ? 'text-primary-600' : 'text-gray-600'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{item.label}</div>
                      {item.count !== undefined && item.count > 0 && (
                        <span className="bg-primary-600 text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                          {item.count}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">{item.description}</div>
                  </div>
                </button>
              )
            })}
          </nav>

          {/* Bottom Actions */}
          <div className="p-4 border-t border-gray-200 space-y-2">
            <button className="w-full flex items-center space-x-3 p-3 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
              <div className="p-2 rounded-lg bg-gray-100">
                <Settings className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <div className="font-medium">Settings</div>
                <div className="text-sm text-gray-500">Preferences & privacy</div>
              </div>
            </button>

            <button className="w-full flex items-center space-x-3 p-3 rounded-lg text-red-600 hover:bg-red-50 transition-colors">
              <div className="p-2 rounded-lg bg-red-100">
                <LogOut className="w-5 h-5" />
              </div>
              <div>
                <div className="font-medium">Sign Out</div>
                <div className="text-sm text-red-500">End your session</div>
              </div>
            </button>
          </div>
        </div>
      </motion.div>
    </>
  )
}
