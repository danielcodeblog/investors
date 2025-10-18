'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, PanInfo, useAnimation } from 'framer-motion'
import ReactPlayer from 'react-player'
import { 
  Heart, 
  X, 
  Star, 
  Bookmark, 
  Play, 
  Pause,
  Volume2,
  VolumeX,
  ExternalLink
} from 'lucide-react'
import type { Pitch } from '@/lib/supabase'

interface SwipeDeckProps {
  pitches: Pitch[]
  onSwipe: (pitchId: string, action: 'like' | 'skip' | 'shortlist' | 'superlike') => void
  onViewPitch: (pitchId: string) => void
}

export default function SwipeDeck({ pitches, onSwipe, onViewPitch }: SwipeDeckProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [dragDirection, setDragDirection] = useState<'left' | 'right' | 'up' | 'down' | null>(null)
  const playerRef = useRef<ReactPlayer>(null)
  const controls = useAnimation()

  const currentPitch = pitches[currentIndex]

  useEffect(() => {
    if (currentPitch) {
      onViewPitch(currentPitch.id)
    }
  }, [currentPitch, onViewPitch])

  const handleDragEnd = (event: any, info: PanInfo) => {
    const threshold = 100
    const { offset, velocity } = info

    if (Math.abs(offset.x) > threshold || Math.abs(velocity.x) > 500) {
      if (offset.x > 0) {
        // Swipe right - Like
        handleSwipe('like')
      } else {
        // Swipe left - Skip
        handleSwipe('skip')
      }
    } else if (offset.y < -threshold || velocity.y < -500) {
      // Swipe up - Shortlist
      handleSwipe('shortlist')
    } else {
      // Return to center
      controls.start({ x: 0, y: 0, rotate: 0 })
    }
    
    setDragDirection(null)
  }

  const handleDrag = (event: any, info: PanInfo) => {
    const { offset } = info
    
    if (Math.abs(offset.x) > Math.abs(offset.y)) {
      setDragDirection(offset.x > 0 ? 'right' : 'left')
    } else if (offset.y < 0) {
      setDragDirection('up')
    } else {
      setDragDirection('down')
    }
  }

  const handleSwipe = (action: 'like' | 'skip' | 'shortlist' | 'superlike') => {
    if (!currentPitch) return

    onSwipe(currentPitch.id, action)
    setCurrentIndex(prev => prev + 1)
    setIsPlaying(false)
  }

  const getDragStyle = () => {
    if (!dragDirection) return {}
    
    switch (dragDirection) {
      case 'left':
        return { 
          rotate: -15,
          backgroundColor: '#ef4444',
          color: 'white'
        }
      case 'right':
        return { 
          rotate: 15,
          backgroundColor: '#22c55e',
          color: 'white'
        }
      case 'up':
        return { 
          backgroundColor: '#f59e0b',
          color: 'white'
        }
      default:
        return {}
    }
  }

  const getActionIcon = () => {
    switch (dragDirection) {
      case 'left':
        return <X className="w-8 h-8" />
      case 'right':
        return <Heart className="w-8 h-8" />
      case 'up':
        return <Bookmark className="w-8 h-8" />
      default:
        return null
    }
  }

  const getActionText = () => {
    switch (dragDirection) {
      case 'left':
        return 'SKIP'
      case 'right':
        return 'LIKE'
      case 'up':
        return 'SHORTLIST'
      default:
        return ''
    }
  }

  if (!currentPitch) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Heart className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No more pitches</h3>
        <p className="text-gray-600">
          You've seen all available pitches. Check back later for new opportunities!
        </p>
      </div>
    )
  }

  return (
    <div className="relative">
      {/* Swipe Card */}
      <motion.div
        drag
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={0.2}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        animate={controls}
        className="swipe-card aspect-[9/16] max-h-[600px]"
        style={getDragStyle()}
      >
        {/* Video Player */}
        <div className="relative w-full h-full bg-black rounded-2xl overflow-hidden">
          <ReactPlayer
            ref={playerRef}
            url={currentPitch.video_path}
            width="100%"
            height="100%"
            playing={isPlaying}
            muted={isMuted}
            loop
            playsinline
            onReady={() => setIsPlaying(true)}
            className="absolute inset-0"
          />

          {/* Video Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent">
            {/* Top Controls */}
            <div className="absolute top-4 left-4 right-4 flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <ExternalLink className="w-4 h-4 text-white" />
                </div>
                <span className="text-white text-sm font-medium">
                  {currentPitch.companies?.name}
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="w-8 h-8 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4 text-white" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-white" />
                  )}
                </button>
                
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-8 h-8 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 text-white" />
                  ) : (
                    <Play className="w-4 h-4 text-white" />
                  )}
                </button>
              </div>
            </div>

            {/* Drag Action Indicator */}
            {dragDirection && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="mb-2">
                    {getActionIcon()}
                  </div>
                  <div className="text-2xl font-bold">
                    {getActionText()}
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Content */}
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <div className="mb-4">
                <h2 className="text-2xl font-bold text-white mb-2">
                  {currentPitch.title}
                </h2>
                <p className="text-white/90 text-sm leading-relaxed">
                  {currentPitch.description}
                </p>
              </div>

              {/* Pitch Stats */}
              <div className="flex items-center space-x-4 mb-4 text-white/80 text-sm">
                {currentPitch.funding_seek && (
                  <div className="flex items-center space-x-1">
                    <span className="font-medium">${(currentPitch.funding_seek / 1000000).toFixed(1)}M</span>
                    <span>seeking</span>
                  </div>
                )}
                {currentPitch.equity_offered && (
                  <div className="flex items-center space-x-1">
                    <span className="font-medium">{currentPitch.equity_offered}%</span>
                    <span>equity</span>
                  </div>
                )}
                {currentPitch.duration_seconds && (
                  <div className="flex items-center space-x-1">
                    <span className="font-medium">{Math.floor(currentPitch.duration_seconds / 60)}:{(currentPitch.duration_seconds % 60).toString().padStart(2, '0')}</span>
                    <span>duration</span>
                  </div>
                )}
              </div>

              {/* Company Info */}
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <span className="text-white font-medium text-sm">
                    {currentPitch.companies?.name?.charAt(0)}
                  </span>
                </div>
                <div>
                  <div className="text-white font-medium">
                    {currentPitch.companies?.name}
                  </div>
                  <div className="text-white/70 text-sm">
                    {currentPitch.companies?.tagline}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Action Buttons */}
      <div className="swipe-actions">
        <button
          onClick={() => handleSwipe('skip')}
          className="swipe-btn swipe-btn-skip"
        >
          <X className="w-6 h-6" />
        </button>

        <button
          onClick={() => handleSwipe('shortlist')}
          className="swipe-btn swipe-btn-shortlist"
        >
          <Bookmark className="w-6 h-6" />
        </button>

        <button
          onClick={() => handleSwipe('superlike')}
          className="swipe-btn swipe-btn-superlike"
        >
          <Star className="w-6 h-6" />
        </button>

        <button
          onClick={() => handleSwipe('like')}
          className="swipe-btn swipe-btn-like"
        >
          <Heart className="w-6 h-6" />
        </button>
      </div>

      {/* Progress Indicator */}
      <div className="flex justify-center mt-4 space-x-2">
        {pitches.slice(0, 5).map((_, index) => (
          <div
            key={index}
            className={`w-2 h-2 rounded-full ${
              index === currentIndex ? 'bg-primary-600' : 'bg-gray-300'
            }`}
          />
        ))}
        {pitches.length > 5 && (
          <span className="text-xs text-gray-500 ml-2">
            +{pitches.length - 5} more
          </span>
        )}
      </div>
    </div>
  )
}
