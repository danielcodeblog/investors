'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Upload, Video, X, Check, AlertCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { api } from '@/lib/api'
import type { Pitch, Company } from '@/lib/supabase'
import toast from 'react-hot-toast'

interface PitchUploadProps {
  companies: Company[]
  onPitchUploaded: (pitch: Pitch) => void
  onCancel: () => void
}

export default function PitchUpload({ companies, onPitchUploaded, onCancel }: PitchUploadProps) {
  const [formData, setFormData] = useState({
    companyId: '',
    title: '',
    description: '',
    fundingSeek: '',
    equityOffered: '',
    visibility: 'public' as 'public' | 'private'
  })
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'video' | 'thumbnail') => {
    const file = e.target.files?.[0]
    if (file) {
      if (type === 'video') {
        setVideoFile(file)
      } else {
        setThumbnailFile(file)
      }
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    const files = e.dataTransfer.files
    if (files && files[0]) {
      const file = files[0]
      if (file.type.startsWith('video/')) {
        setVideoFile(file)
      } else if (file.type.startsWith('image/')) {
        setThumbnailFile(file)
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!videoFile) {
      toast.error('Please select a video file')
      return
    }

    if (!formData.companyId) {
      toast.error('Please select a company')
      return
    }

    setIsUploading(true)
    setUploadProgress(0)

    try {
      // Upload video file
      const videoExt = videoFile.name.split('.').pop()
      const videoFileName = `${formData.companyId}-${Date.now()}.${videoExt}`
      const videoPath = `pitch-videos/${videoFileName}`

      setUploadProgress(20)
      const { error: videoError } = await supabase.storage
        .from('pitch-videos')
        .upload(videoPath, videoFile)

      if (videoError) throw videoError

      setUploadProgress(40)

      // Upload thumbnail if provided
      let thumbnailPath = ''
      if (thumbnailFile) {
        const thumbnailExt = thumbnailFile.name.split('.').pop()
        const thumbnailFileName = `${formData.companyId}-thumb-${Date.now()}.${thumbnailExt}`
        const thumbnailPathUpload = `pitch-thumbs/${thumbnailFileName}`

        const { error: thumbnailError } = await supabase.storage
          .from('pitch-thumbs')
          .upload(thumbnailPathUpload, thumbnailFile)

        if (thumbnailError) throw thumbnailError

        const { data: { publicUrl } } = supabase.storage
          .from('pitch-thumbs')
          .getPublicUrl(thumbnailPathUpload)

        thumbnailPath = publicUrl
      }

      setUploadProgress(60)

      // Create video element to get duration
      const video = document.createElement('video')
      video.preload = 'metadata'
      
      const duration = await new Promise<number>((resolve) => {
        video.onloadedmetadata = () => {
          resolve(video.duration)
        }
        video.src = URL.createObjectURL(videoFile)
      })

      setUploadProgress(80)

      // Create pitch record
      const { data: pitchData, error: pitchError } = await supabase
        .from('pitches')
        .insert({
          company_id: formData.companyId,
          title: formData.title,
          description: formData.description,
          video_path: videoPath,
          thumbnail_path: thumbnailPath,
          duration_seconds: Math.round(duration),
          funding_seek: formData.fundingSeek ? parseFloat(formData.fundingSeek) : null,
          equity_offered: formData.equityOffered ? parseFloat(formData.equityOffered) : null,
          visibility: formData.visibility
        })
        .select()
        .single()

      if (pitchError) throw pitchError

      setUploadProgress(100)

      toast.success('Pitch uploaded successfully!')
      onPitchUploaded(pitchData)
      onCancel()

    } catch (error: any) {
      console.error('Upload error:', error)
      toast.error(error.message || 'Failed to upload pitch')
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
    }
  }

  if (companies.length === 0) {
    return (
      <div className="card max-w-2xl">
        <div className="text-center py-8">
          <AlertCircle className="w-12 h-12 text-warning-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Companies Found</h3>
          <p className="text-gray-600 mb-4">
            You need to create a company profile before uploading pitches.
          </p>
          <button
            onClick={onCancel}
            className="btn btn-primary"
          >
            Go to Profile
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Company Selection */}
        <div>
          <label htmlFor="companyId" className="block text-sm font-medium text-gray-700 mb-2">
            Company
          </label>
          <select
            id="companyId"
            name="companyId"
            value={formData.companyId}
            onChange={handleInputChange}
            className="input"
            required
          >
            <option value="">Select a company</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </div>

        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
            Pitch Title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleInputChange}
            className="input"
            placeholder="e.g., Revolutionary AI-Powered Healthcare Platform"
            required
          />
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            className="textarea h-24"
            placeholder="Brief description of your pitch..."
            required
          />
        </div>

        {/* Video Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Video File
          </label>
          <div
            className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
              dragActive
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => handleFileChange(e, 'video')}
              className="hidden"
            />
            
            {videoFile ? (
              <div className="space-y-2">
                <Check className="w-8 h-8 text-success-500 mx-auto" />
                <p className="text-sm font-medium text-gray-900">{videoFile.name}</p>
                <p className="text-xs text-gray-500">
                  {(videoFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
                <button
                  type="button"
                  onClick={() => setVideoFile(null)}
                  className="text-xs text-danger-600 hover:text-danger-500"
                >
                  Remove file
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Video className="w-8 h-8 text-gray-400 mx-auto" />
                <p className="text-sm text-gray-600">
                  Drag and drop your video here, or{' '}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-primary-600 hover:text-primary-500"
                  >
                    browse
                  </button>
                </p>
                <p className="text-xs text-gray-500">
                  MP4, MOV, AVI up to 100MB
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Thumbnail Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Thumbnail (Optional)
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, 'thumbnail')}
              className="hidden"
              id="thumbnail-upload"
            />
            
            {thumbnailFile ? (
              <div className="space-y-2">
                <img
                  src={URL.createObjectURL(thumbnailFile)}
                  alt="Thumbnail preview"
                  className="w-20 h-20 object-cover rounded mx-auto"
                />
                <p className="text-sm font-medium text-gray-900">{thumbnailFile.name}</p>
                <button
                  type="button"
                  onClick={() => setThumbnailFile(null)}
                  className="text-xs text-danger-600 hover:text-danger-500"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload className="w-6 h-6 text-gray-400 mx-auto" />
                <label
                  htmlFor="thumbnail-upload"
                  className="text-sm text-primary-600 hover:text-primary-500 cursor-pointer"
                >
                  Upload thumbnail
                </label>
                <p className="text-xs text-gray-500">
                  JPG, PNG up to 5MB
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Funding Details */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="fundingSeek" className="block text-sm font-medium text-gray-700 mb-2">
              Funding Seeking ($)
            </label>
            <input
              id="fundingSeek"
              name="fundingSeek"
              type="number"
              value={formData.fundingSeek}
              onChange={handleInputChange}
              className="input"
              placeholder="5000000"
            />
          </div>
          <div>
            <label htmlFor="equityOffered" className="block text-sm font-medium text-gray-700 mb-2">
              Equity Offered (%)
            </label>
            <input
              id="equityOffered"
              name="equityOffered"
              type="number"
              value={formData.equityOffered}
              onChange={handleInputChange}
              className="input"
              placeholder="15"
              min="0"
              max="100"
            />
          </div>
        </div>

        {/* Visibility */}
        <div>
          <label htmlFor="visibility" className="block text-sm font-medium text-gray-700 mb-2">
            Visibility
          </label>
          <select
            id="visibility"
            name="visibility"
            value={formData.visibility}
            onChange={handleInputChange}
            className="input"
          >
            <option value="public">Public - Visible to all investors</option>
            <option value="private">Private - Only visible to matched investors</option>
          </select>
        </div>

        {/* Upload Progress */}
        {isUploading && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Uploading...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <motion.div
                className="bg-primary-600 h-2 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${uploadProgress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex space-x-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 btn btn-secondary"
            disabled={isUploading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 btn btn-primary"
            disabled={isUploading || !videoFile}
          >
            {isUploading ? 'Uploading...' : 'Upload Pitch'}
          </button>
        </div>
      </form>
    </div>
  )
}
