# InvestorSwipe - Tinder-style Investor Marketplace

A mobile-first web application that connects investors with startups through short video pitches, enabling swiping, matching, chatting, and investment negotiations - all powered by Supabase.

## 🚀 Features

### Core Functionality
- **Video Pitch System**: Upload and view short video pitches (30-120 seconds)
- **Swipe Interface**: Tinder-style swiping for investors to discover startups
- **Real-time Matching**: Instant matches when both parties express interest
- **Live Chat**: Real-time messaging between matched users
- **Investment Offers**: Create and manage investment proposals
- **Document Sharing**: Secure NDA and document exchange
- **Analytics Dashboard**: Track pitch performance and engagement

### User Roles
- **Investors**: Discover, swipe, match, and invest in startups
- **Founders**: Upload pitches, manage companies, track analytics
- **Admins**: Platform management and user verification

## 🛠 Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: 100% Supabase (PostgreSQL, Auth, Storage, Realtime)
- **UI Components**: Framer Motion, Lucide React
- **Video Player**: React Player
- **State Management**: React Hooks, Context API

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account
- Modern web browser

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd investorswipe
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Set up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your project URL and anon key
3. Copy `env.example` to `.env.local`:

```bash
cp env.example .env.local
```

4. Update `.env.local` with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Set up Database

1. Open your Supabase project dashboard
2. Go to SQL Editor
3. Copy and paste the contents of `supabase-schema.sql`
4. Run the SQL to create all tables, policies, and functions

### 5. Set up Storage Buckets

Create the following storage buckets in your Supabase dashboard:

1. **pitch-videos** (Private)
   - Purpose: Store video pitch files
   - Settings: Private access, 100MB file size limit

2. **pitch-thumbs** (Public)
   - Purpose: Store video thumbnails
   - Settings: Public access, 5MB file size limit

3. **docs** (Private)
   - Purpose: Store documents and NDAs
   - Settings: Private access, 50MB file size limit

4. **avatars** (Public)
   - Purpose: Store user profile pictures
   - Settings: Public access, 2MB file size limit

### 6. Run the Development Server

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
investorswipe/
├── app/                    # Next.js app directory
│   ├── auth/              # Authentication pages
│   ├── investor/          # Investor dashboard
│   ├── founder/           # Founder dashboard
│   ├── onboarding/        # User onboarding
│   └── globals.css        # Global styles
├── components/            # React components
│   ├── AuthProvider.tsx   # Authentication context
│   ├── SwipeDeck.tsx      # Main swipe interface
│   ├── PitchUpload.tsx    # Video upload component
│   ├── PitchAnalytics.tsx # Analytics dashboard
│   └── MatchesList.tsx    # Chat and matches
├── lib/                   # Utility functions
│   ├── supabase.ts        # Supabase client & types
│   ├── auth.ts           # Authentication helpers
│   └── api.ts            # API functions
├── supabase-schema.sql    # Database schema
└── README.md             # This file
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (for admin functions) | No |

### Storage Configuration

The app uses Supabase Storage with the following buckets:

- **pitch-videos**: Private bucket for video files
- **pitch-thumbs**: Public bucket for thumbnails  
- **docs**: Private bucket for documents
- **avatars**: Public bucket for profile pictures

## 🎯 Usage

### For Investors

1. **Sign Up**: Create an account and select "Investor" role
2. **Complete Profile**: Add bio, location, and investment focus
3. **Discover**: Swipe through video pitches
4. **Match**: Like pitches to create matches
5. **Chat**: Message with founders
6. **Invest**: Make investment offers

### For Founders

1. **Sign Up**: Create an account and select "Founder" role
2. **Complete Profile**: Add bio, location, and industry
3. **Create Company**: Add company details
4. **Upload Pitch**: Create and upload video pitches
5. **Track Analytics**: Monitor pitch performance
6. **Manage Matches**: Chat with interested investors

## 🔒 Security Features

- **Row Level Security (RLS)**: Database-level access control
- **Signed URLs**: Secure file access with expiration
- **Authentication**: Supabase Auth with email/password
- **Role-based Access**: Different permissions for investors/founders/admins
- **Input Validation**: Client and server-side validation

## 📊 Database Schema

### Core Tables

- **profiles**: User information and roles
- **companies**: Startup company details
- **pitches**: Video pitch metadata
- **swipes**: Investor swipe actions
- **matches**: Mutual interest connections
- **messages**: Real-time chat messages
- **offers**: Investment proposals
- **documents**: File attachments
- **events**: Analytics and logging

### RPC Functions

- `rpc_swipe()`: Handle swipe actions and create matches
- `rpc_make_offer()`: Create investment offers
- `rpc_send_message()`: Send chat messages
- `rpc_view_pitch()`: Track pitch views
- `rpc_get_signed_url()`: Generate secure file URLs

## 🚀 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Other Platforms

The app can be deployed to any platform that supports Next.js:
- Netlify
- Railway
- Render
- AWS Amplify

## 🧪 Testing

### Manual Testing Checklist

- [ ] User registration and authentication
- [ ] Profile creation and onboarding
- [ ] Video pitch upload and playback
- [ ] Swipe functionality (like, skip, shortlist, superlike)
- [ ] Match creation and management
- [ ] Real-time chat messaging
- [ ] Investment offer creation
- [ ] Document upload and sharing
- [ ] Analytics dashboard
- [ ] Mobile responsiveness

### RLS Testing

Test Row Level Security policies:

```sql
-- Test investor can only see their own swipes
SELECT * FROM swipes WHERE investor_id = 'your-investor-id';

-- Test founder can only see their own pitches
SELECT * FROM pitches WHERE company_id IN (
  SELECT id FROM companies WHERE founder_id = 'your-founder-id'
);
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Test thoroughly
5. Commit your changes: `git commit -m 'Add feature'`
6. Push to the branch: `git push origin feature-name`
7. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:

1. Check the [Issues](https://github.com/your-repo/issues) page
2. Create a new issue with detailed description
3. Join our community discussions

## 🎉 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Powered by [Supabase](https://supabase.com/)
- UI components from [Tailwind CSS](https://tailwindcss.com/)
- Icons from [Lucide](https://lucide.dev/)

---

**InvestorSwipe** - Swipe. Match. Invest. 🚀
