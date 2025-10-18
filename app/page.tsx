'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { auth } from '@/lib/auth'
import { AuthProvider } from '@/components/AuthProvider'
import LandingPage from '@/components/LandingPage'
import LoadingSpinner from '@/components/LoadingSpinner'

export default function Home() {
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState(null)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const currentUser = await auth.getCurrentUser()
        setUser(currentUser)
        
        if (currentUser) {
          // Check if user has completed onboarding
          const hasOnboarding = await auth.hasCompletedOnboarding(currentUser.id)
          if (!hasOnboarding) {
            router.push('/onboarding')
          } else {
            // Redirect based on role
            if (currentUser.profile?.role === 'investor') {
              router.push('/investor')
            } else if (currentUser.profile?.role === 'founder') {
              router.push('/founder')
            } else if (currentUser.profile?.role === 'admin') {
              router.push('/admin')
            }
          }
        }
      } catch (error) {
        console.error('Auth check error:', error)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <AuthProvider>
      <LandingPage />
    </AuthProvider>
  )
}
