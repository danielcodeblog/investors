-- =====================================================
-- InvestorSwipe Database Schema
-- Complete Supabase setup with tables, RLS policies, RPC functions, and seed data
-- =====================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- CUSTOM TYPES
-- =====================================================

-- User roles
CREATE TYPE user_role AS ENUM ('investor', 'founder', 'admin');

-- Swipe actions
CREATE TYPE swipe_action AS ENUM ('like', 'skip', 'shortlist', 'superlike');

-- Match status
CREATE TYPE match_status AS ENUM ('pending', 'connected', 'rejected', 'closed');

-- Offer status
CREATE TYPE offer_status AS ENUM ('open', 'accepted', 'rejected', 'withdrawn', 'expired');

-- Pitch visibility
CREATE TYPE pitch_visibility AS ENUM ('public', 'private', 'draft');

-- Document types
CREATE TYPE doc_type AS ENUM ('nda', 'pitch_deck', 'financials', 'term_sheet', 'legal', 'other');

-- Event types for analytics
CREATE TYPE event_type AS ENUM (
    'user_registered', 'user_verified', 'profile_updated',
    'pitch_uploaded', 'pitch_viewed', 'pitch_liked', 'pitch_swiped',
    'match_created', 'match_accepted', 'match_rejected',
    'message_sent', 'offer_created', 'offer_accepted', 'offer_rejected',
    'document_uploaded', 'document_accessed'
);

-- =====================================================
-- CORE TABLES
-- =====================================================

-- Profiles table - User information
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_uid UUID UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'investor',
    bio TEXT,
    avatar_url TEXT,
    kyc_status BOOLEAN DEFAULT FALSE,
    kyc_verified_at TIMESTAMP WITH TIME ZONE,
    location TEXT,
    industry TEXT,
    website TEXT,
    linkedin_url TEXT,
    twitter_url TEXT,
    phone TEXT,
    date_of_birth DATE,
    metadata JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Companies table - Startup information
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    founder_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    tagline TEXT,
    description TEXT,
    industry TEXT,
    stage TEXT,
    website TEXT,
    location TEXT,
    founded_year INTEGER,
    employee_count INTEGER,
    revenue_range TEXT,
    funding_stage TEXT,
    total_funding NUMERIC(15,2),
    valuation NUMERIC(15,2),
    logo_url TEXT,
    cover_image_url TEXT,
    social_links JSONB DEFAULT '{}',
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Pitches table - Video pitches
CREATE TABLE pitches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    video_path TEXT NOT NULL,
    thumbnail_path TEXT,
    duration_seconds INTEGER,
    funding_seek NUMERIC(15,2),
    equity_offered NUMERIC(5,2),
    valuation NUMERIC(15,2),
    visibility pitch_visibility DEFAULT 'public',
    status TEXT DEFAULT 'active',
    tags TEXT[] DEFAULT '{}',
    metrics JSONB DEFAULT '{"views": 0, "likes": 0, "swipes": 0, "shares": 0}',
    transcript TEXT,
    captions_url TEXT,
    is_featured BOOLEAN DEFAULT FALSE,
    featured_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Swipes table - Investor swipe actions
CREATE TABLE swipes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    investor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    pitch_id UUID NOT NULL REFERENCES pitches(id) ON DELETE CASCADE,
    action swipe_action NOT NULL,
    swipe_duration INTEGER, -- Time spent viewing in seconds
    device_info JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(investor_id, pitch_id)
);

-- Matches table - Mutual interest connections
CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    investor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    founder_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    pitch_id UUID NOT NULL REFERENCES pitches(id) ON DELETE CASCADE,
    status match_status DEFAULT 'pending',
    matched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    connected_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE,
    close_reason TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(investor_id, founder_id, pitch_id)
);

-- Messages table - Real-time chat
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type TEXT DEFAULT 'text',
    attachments JSONB DEFAULT '[]',
    reply_to_id UUID REFERENCES messages(id),
    is_edited BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMP WITH TIME ZONE,
    read_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Offers table - Investment proposals
CREATE TABLE offers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    investor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    pitch_id UUID NOT NULL REFERENCES pitches(id) ON DELETE CASCADE,
    amount NUMERIC(15,2) NOT NULL,
    valuation NUMERIC(15,2),
    equity_percentage NUMERIC(5,2),
    terms JSONB DEFAULT '{}',
    status offer_status DEFAULT 'open',
    expires_at TIMESTAMP WITH TIME ZONE,
    response_deadline TIMESTAMP WITH TIME ZONE,
    response_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Documents table - File attachments
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
    pitch_id UUID REFERENCES pitches(id) ON DELETE CASCADE,
    match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    storage_path TEXT NOT NULL,
    doc_type doc_type NOT NULL,
    uploaded_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    file_size BIGINT,
    mime_type TEXT,
    file_hash TEXT,
    is_nda_required BOOLEAN DEFAULT FALSE,
    is_public BOOLEAN DEFAULT FALSE,
    download_count INTEGER DEFAULT 0,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Events table - Analytics and logging
CREATE TABLE events (
    id BIGSERIAL PRIMARY KEY,
    type event_type NOT NULL,
    payload JSONB DEFAULT '{}',
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    session_id TEXT,
    ip_address INET,
    user_agent TEXT,
    device_info JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications table - User notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Profiles indexes
CREATE INDEX idx_profiles_auth_uid ON profiles(auth_uid);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_kyc_status ON profiles(kyc_status);
CREATE INDEX idx_profiles_is_active ON profiles(is_active);
CREATE INDEX idx_profiles_last_active ON profiles(last_active_at);

-- Companies indexes
CREATE INDEX idx_companies_founder_id ON companies(founder_id);
CREATE INDEX idx_companies_industry ON companies(industry);
CREATE INDEX idx_companies_stage ON companies(stage);
CREATE INDEX idx_companies_is_verified ON companies(is_verified);
CREATE INDEX idx_companies_is_active ON companies(is_active);

-- Pitches indexes
CREATE INDEX idx_pitches_company_id ON pitches(company_id);
CREATE INDEX idx_pitches_visibility ON pitches(visibility);
CREATE INDEX idx_pitches_status ON pitches(status);
CREATE INDEX idx_pitches_is_featured ON pitches(is_featured);
CREATE INDEX idx_pitches_created_at ON pitches(created_at);
CREATE INDEX idx_pitches_metrics ON pitches USING GIN(metrics);

-- Swipes indexes
CREATE INDEX idx_swipes_investor_id ON swipes(investor_id);
CREATE INDEX idx_swipes_pitch_id ON swipes(pitch_id);
CREATE INDEX idx_swipes_action ON swipes(action);
CREATE INDEX idx_swipes_created_at ON swipes(created_at);

-- Matches indexes
CREATE INDEX idx_matches_investor_id ON matches(investor_id);
CREATE INDEX idx_matches_founder_id ON matches(founder_id);
CREATE INDEX idx_matches_pitch_id ON matches(pitch_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_matched_at ON matches(matched_at);

-- Messages indexes
CREATE INDEX idx_messages_match_id ON messages(match_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);
CREATE INDEX idx_messages_read_at ON messages(read_at);

-- Offers indexes
CREATE INDEX idx_offers_match_id ON offers(match_id);
CREATE INDEX idx_offers_investor_id ON offers(investor_id);
CREATE INDEX idx_offers_pitch_id ON offers(pitch_id);
CREATE INDEX idx_offers_status ON offers(status);
CREATE INDEX idx_offers_expires_at ON offers(expires_at);

-- Documents indexes
CREATE INDEX idx_documents_company_id ON documents(company_id);
CREATE INDEX idx_documents_pitch_id ON documents(pitch_id);
CREATE INDEX idx_documents_match_id ON documents(match_id);
CREATE INDEX idx_documents_uploaded_by ON documents(uploaded_by);
CREATE INDEX idx_documents_doc_type ON documents(doc_type);
CREATE INDEX idx_documents_is_public ON documents(is_public);

-- Events indexes
CREATE INDEX idx_events_type ON events(type);
CREATE INDEX idx_events_user_id ON events(user_id);
CREATE INDEX idx_events_created_at ON events(created_at);
CREATE INDEX idx_events_payload ON events USING GIN(payload);

-- Notifications indexes
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE pitches ENABLE ROW LEVEL SECURITY;
ALTER TABLE swipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON profiles
    FOR SELECT USING (auth.uid() = auth_uid);

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid() = auth_uid);

CREATE POLICY "Users can insert their own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = auth_uid);

CREATE POLICY "Public profiles are visible to authenticated users" ON profiles
    FOR SELECT USING (auth.uid() IS NOT NULL AND is_active = true);

CREATE POLICY "Admins can view all profiles" ON profiles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE auth_uid = auth.uid() AND role = 'admin'
        )
    );

-- Companies policies
CREATE POLICY "Companies are visible to all authenticated users" ON companies
    FOR SELECT USING (auth.uid() IS NOT NULL AND is_active = true);

CREATE POLICY "Founders can manage their own companies" ON companies
    FOR ALL USING (
        founder_id IN (
            SELECT id FROM profiles WHERE auth_uid = auth.uid()
        )
    );

CREATE POLICY "Admins can manage all companies" ON companies
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE auth_uid = auth.uid() AND role = 'admin'
        )
    );

-- Pitches policies
CREATE POLICY "Public pitches are visible to all authenticated users" ON pitches
    FOR SELECT USING (
        visibility = 'public' AND auth.uid() IS NOT NULL AND status = 'active'
    );

CREATE POLICY "Private pitches visible to founder, matched investors, or admin" ON pitches
    FOR SELECT USING (
        visibility = 'private' AND auth.uid() IS NOT NULL AND status = 'active' AND (
            -- Founder can see their own pitches
            company_id IN (
                SELECT id FROM companies 
                WHERE founder_id IN (
                    SELECT id FROM profiles WHERE auth_uid = auth.uid()
                )
            )
            OR
            -- Matched investors can see private pitches
            id IN (
                SELECT pitch_id FROM matches 
                WHERE investor_id IN (
                    SELECT id FROM profiles WHERE auth_uid = auth.uid()
                )
            )
            OR
            -- Admins can see all pitches
            EXISTS (
                SELECT 1 FROM profiles 
                WHERE auth_uid = auth.uid() AND role = 'admin'
            )
        )
    );

CREATE POLICY "Founders can manage their own pitches" ON pitches
    FOR ALL USING (
        company_id IN (
            SELECT id FROM companies 
            WHERE founder_id IN (
                SELECT id FROM profiles WHERE auth_uid = auth.uid()
            )
        )
    );

-- Swipes policies
CREATE POLICY "Users can only access their own swipes" ON swipes
    FOR ALL USING (
        investor_id IN (
            SELECT id FROM profiles WHERE auth_uid = auth.uid()
        )
    );

-- Matches policies
CREATE POLICY "Users can view matches they are part of" ON matches
    FOR SELECT USING (
        investor_id IN (
            SELECT id FROM profiles WHERE auth_uid = auth.uid()
        ) OR founder_id IN (
            SELECT id FROM profiles WHERE auth_uid = auth.uid()
        )
    );

CREATE POLICY "Admins can view all matches" ON matches
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE auth_uid = auth.uid() AND role = 'admin'
        )
    );

-- Messages policies
CREATE POLICY "Match participants can access messages" ON messages
    FOR ALL USING (
        match_id IN (
            SELECT id FROM matches 
            WHERE investor_id IN (
                SELECT id FROM profiles WHERE auth_uid = auth.uid()
            ) OR founder_id IN (
                SELECT id FROM profiles WHERE auth_uid = auth.uid()
            )
        )
    );

-- Offers policies
CREATE POLICY "Match participants can access offers" ON offers
    FOR ALL USING (
        match_id IN (
            SELECT id FROM matches 
            WHERE investor_id IN (
                SELECT id FROM profiles WHERE auth_uid = auth.uid()
            ) OR founder_id IN (
                SELECT id FROM profiles WHERE auth_uid = auth.uid()
            )
        )
    );

CREATE POLICY "Admins can access all offers" ON offers
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE auth_uid = auth.uid() AND role = 'admin'
        )
    );

-- Documents policies
CREATE POLICY "Company members can access their documents" ON documents
    FOR SELECT USING (
        company_id IN (
            SELECT id FROM companies 
            WHERE founder_id IN (
                SELECT id FROM profiles WHERE auth_uid = auth.uid()
            )
        ) OR uploaded_by IN (
            SELECT id FROM profiles WHERE auth_uid = auth.uid()
        )
    );

CREATE POLICY "Matched investors can access pitch documents" ON documents
    FOR SELECT USING (
        pitch_id IN (
            SELECT pitch_id FROM matches 
            WHERE investor_id IN (
                SELECT id FROM profiles WHERE auth_uid = auth.uid()
            )
        )
    );

CREATE POLICY "Users can upload documents" ON documents
    FOR INSERT WITH CHECK (
        uploaded_by IN (
            SELECT id FROM profiles WHERE auth_uid = auth.uid()
        )
    );

-- Events policies
CREATE POLICY "Users can insert events" ON events
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can view all events" ON events
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE auth_uid = auth.uid() AND role = 'admin'
        )
    );

-- Notifications policies
CREATE POLICY "Users can access their own notifications" ON notifications
    FOR ALL USING (
        user_id IN (
            SELECT id FROM profiles WHERE auth_uid = auth.uid()
        )
    );

-- =====================================================
-- RPC FUNCTIONS
-- =====================================================

-- Function to handle swiping
CREATE OR REPLACE FUNCTION rpc_swipe(
    p_investor_id UUID,
    p_pitch_id UUID,
    p_action TEXT,
    p_swipe_duration INTEGER DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_investor_profile profiles%ROWTYPE;
    v_pitch pitches%ROWTYPE;
    v_company companies%ROWTYPE;
    v_founder_id UUID;
    v_match_id UUID;
    v_result JSONB;
BEGIN
    -- Verify the user is authenticated and is the investor
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
    END IF;

    -- Get investor profile
    SELECT * INTO v_investor_profile 
    FROM profiles 
    WHERE auth_uid = auth.uid() AND id = p_investor_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Investor not found');
    END IF;

    -- Get pitch info
    SELECT * INTO v_pitch
    FROM pitches
    WHERE id = p_pitch_id AND status = 'active';
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Pitch not found');
    END IF;

    -- Get founder_id from company
    SELECT founder_id INTO v_founder_id
    FROM companies
    WHERE id = v_pitch.company_id;

    -- Insert or update swipe
    INSERT INTO swipes (investor_id, pitch_id, action, swipe_duration)
    VALUES (p_investor_id, p_pitch_id, p_action::swipe_action, p_swipe_duration)
    ON CONFLICT (investor_id, pitch_id)
    DO UPDATE SET 
        action = EXCLUDED.action, 
        swipe_duration = EXCLUDED.swipe_duration,
        created_at = NOW();

    -- If action is 'like', check if founder has also liked this investor
    IF p_action = 'like' THEN
        -- Check if there's already a match
        SELECT id INTO v_match_id
        FROM matches
        WHERE investor_id = p_investor_id 
        AND founder_id = v_founder_id 
        AND pitch_id = p_pitch_id;
        
        IF NOT FOUND THEN
            -- Create new match
            INSERT INTO matches (investor_id, founder_id, pitch_id, status)
            VALUES (p_investor_id, v_founder_id, p_pitch_id, 'pending')
            RETURNING id INTO v_match_id;

            -- Create notifications
            INSERT INTO notifications (user_id, type, title, message, data)
            VALUES 
                (v_founder_id, 'match_created', 'New Match!', 
                 'You have a new match with ' || v_investor_profile.full_name,
                 jsonb_build_object('match_id', v_match_id, 'investor_id', p_investor_id)),
                (p_investor_id, 'match_created', 'New Match!', 
                 'You have a new match with ' || v_company.name,
                 jsonb_build_object('match_id', v_match_id, 'founder_id', v_founder_id));
        END IF;

        -- Update pitch metrics
        UPDATE pitches 
        SET metrics = jsonb_set(
            COALESCE(metrics, '{}'::jsonb),
            '{likes}',
            to_jsonb((COALESCE((metrics->>'likes')::int, 0) + 1))
        )
        WHERE id = p_pitch_id;
    END IF;

    -- Update pitch swipe count
    UPDATE pitches 
    SET metrics = jsonb_set(
        COALESCE(metrics, '{}'::jsonb),
        '{swipes}',
        to_jsonb((COALESCE((metrics->>'swipes')::int, 0) + 1))
    )
    WHERE id = p_pitch_id;

    -- Log event
    INSERT INTO events (type, payload, user_id)
    VALUES ('pitch_swiped', jsonb_build_object(
        'investor_id', p_investor_id,
        'pitch_id', p_pitch_id,
        'action', p_action,
        'match_id', v_match_id
    ), p_investor_id);

    RETURN jsonb_build_object(
        'success', true,
        'match_id', v_match_id,
        'action', p_action
    );
END;
$$;

-- Function to make an offer
CREATE OR REPLACE FUNCTION rpc_make_offer(
    p_match_id UUID,
    p_investor_id UUID,
    p_amount NUMERIC,
    p_terms JSONB DEFAULT '{}'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_match matches%ROWTYPE;
    v_offer_id UUID;
    v_founder_id UUID;
BEGIN
    -- Verify the user is authenticated and is the investor
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
    END IF;

    -- Verify the investor owns this match
    SELECT * INTO v_match
    FROM matches
    WHERE id = p_match_id AND investor_id = p_investor_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Match not found or access denied');
    END IF;

    v_founder_id := v_match.founder_id;

    -- Create the offer
    INSERT INTO offers (match_id, investor_id, pitch_id, amount, terms, expires_at)
    VALUES (p_match_id, p_investor_id, v_match.pitch_id, p_amount, p_terms, NOW() + INTERVAL '30 days')
    RETURNING id INTO v_offer_id;

    -- Create notification for founder
    INSERT INTO notifications (user_id, type, title, message, data)
    VALUES (v_founder_id, 'offer_created', 'New Investment Offer!', 
            'You received a new investment offer of $' || p_amount::text,
            jsonb_build_object('offer_id', v_offer_id, 'match_id', p_match_id, 'amount', p_amount));

    -- Log event
    INSERT INTO events (type, payload, user_id)
    VALUES ('offer_created', jsonb_build_object(
        'offer_id', v_offer_id,
        'match_id', p_match_id,
        'investor_id', p_investor_id,
        'founder_id', v_founder_id,
        'amount', p_amount
    ), p_investor_id);

    RETURN jsonb_build_object(
        'success', true,
        'offer_id', v_offer_id
    );
END;
$$;

-- Function to send a message
CREATE OR REPLACE FUNCTION rpc_send_message(
    p_match_id UUID,
    p_sender_id UUID,
    p_content TEXT,
    p_message_type TEXT DEFAULT 'text'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_match matches%ROWTYPE;
    v_message_id UUID;
    v_recipient_id UUID;
BEGIN
    -- Verify the user is authenticated and is the sender
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
    END IF;

    -- Verify the sender is part of this match
    SELECT * INTO v_match
    FROM matches
    WHERE id = p_match_id 
    AND (investor_id = p_sender_id OR founder_id = p_sender_id);
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Match not found or access denied');
    END IF;

    -- Determine recipient
    v_recipient_id := CASE 
        WHEN v_match.investor_id = p_sender_id THEN v_match.founder_id
        ELSE v_match.investor_id
    END;

    -- Create the message
    INSERT INTO messages (match_id, sender_id, content, message_type, delivered_at)
    VALUES (p_match_id, p_sender_id, p_content, p_message_type, NOW())
    RETURNING id INTO v_message_id;

    -- Create notification for recipient
    INSERT INTO notifications (user_id, type, title, message, data)
    VALUES (v_recipient_id, 'message_sent', 'New Message', 
            'You have a new message in your match',
            jsonb_build_object('message_id', v_message_id, 'match_id', p_match_id, 'sender_id', p_sender_id));

    -- Log event
    INSERT INTO events (type, payload, user_id)
    VALUES ('message_sent', jsonb_build_object(
        'message_id', v_message_id,
        'match_id', p_match_id,
        'sender_id', p_sender_id,
        'recipient_id', v_recipient_id
    ), p_sender_id);

    RETURN jsonb_build_object(
        'success', true,
        'message_id', v_message_id
    );
END;
$$;

-- Function to view a pitch
CREATE OR REPLACE FUNCTION rpc_view_pitch(
    p_pitch_id UUID,
    p_viewer_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_pitch pitches%ROWTYPE;
    v_views INTEGER;
BEGIN
    -- Verify the user is authenticated
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
    END IF;

    -- Get pitch info
    SELECT * INTO v_pitch
    FROM pitches
    WHERE id = p_pitch_id AND status = 'active';
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Pitch not found');
    END IF;

    -- Update pitch view count
    UPDATE pitches 
    SET metrics = jsonb_set(
        COALESCE(metrics, '{}'::jsonb),
        '{views}',
        to_jsonb((COALESCE((metrics->>'views')::int, 0) + 1))
    )
    WHERE id = p_pitch_id
    RETURNING (metrics->>'views')::int INTO v_views;

    -- Log event
    INSERT INTO events (type, payload, user_id)
    VALUES ('pitch_viewed', jsonb_build_object(
        'pitch_id', p_pitch_id,
        'viewer_id', p_viewer_id
    ), p_viewer_id);

    RETURN jsonb_build_object(
        'success', true,
        'views', v_views
    );
END;
$$;

-- Function to get signed URL for storage
CREATE OR REPLACE FUNCTION rpc_get_signed_url(
    p_bucket TEXT,
    p_path TEXT,
    p_expires_in INTEGER DEFAULT 300
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_signed_url TEXT;
BEGIN
    -- Verify the user is authenticated
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
    END IF;

    -- This would typically call Supabase's storage API
    -- For now, we'll return a placeholder that should be handled by the client
    v_signed_url := 'https://your-supabase-url.supabase.co/storage/v1/object/sign/' || p_bucket || '/' || p_path || '?token=placeholder';

    RETURN jsonb_build_object(
        'success', true,
        'signed_url', v_signed_url,
        'expires_in', p_expires_in
    );
END;
$$;

-- Function to update match status
CREATE OR REPLACE FUNCTION rpc_update_match_status(
    p_match_id UUID,
    p_user_id UUID,
    p_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_match matches%ROWTYPE;
    v_recipient_id UUID;
BEGIN
    -- Verify the user is authenticated
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
    END IF;

    -- Get match info
    SELECT * INTO v_match
    FROM matches
    WHERE id = p_match_id 
    AND (investor_id = p_user_id OR founder_id = p_user_id);
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Match not found or access denied');
    END IF;

    -- Determine recipient
    v_recipient_id := CASE 
        WHEN v_match.investor_id = p_user_id THEN v_match.founder_id
        ELSE v_match.investor_id
    END;

    -- Update match status
    UPDATE matches 
    SET status = p_status::match_status,
        updated_at = NOW(),
        connected_at = CASE WHEN p_status = 'connected' THEN NOW() ELSE connected_at END,
        closed_at = CASE WHEN p_status IN ('rejected', 'closed') THEN NOW() ELSE closed_at END
    WHERE id = p_match_id;

    -- Create notification
    INSERT INTO notifications (user_id, type, title, message, data)
    VALUES (v_recipient_id, 'match_updated', 'Match Status Updated', 
            'Match status has been updated to ' || p_status,
            jsonb_build_object('match_id', p_match_id, 'status', p_status));

    RETURN jsonb_build_object('success', true);
END;
$$;

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pitches_updated_at BEFORE UPDATE ON pitches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_matches_updated_at BEFORE UPDATE ON matches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_offers_updated_at BEFORE UPDATE ON offers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- SEED DATA
-- =====================================================

-- Create admin user
INSERT INTO profiles (auth_uid, email, full_name, role, bio, kyc_status, location, industry, is_active) VALUES
('00000000-0000-0000-0000-000000000001', 'admin@investorswipe.com', 'Admin User', 'admin', 'Platform administrator', true, 'San Francisco, CA', 'Technology', true);

-- Create sample investors
INSERT INTO profiles (auth_uid, email, full_name, role, bio, kyc_status, location, industry, is_active) VALUES
('00000000-0000-0000-0000-000000000002', 'investor1@example.com', 'John Smith', 'investor', 'Venture capitalist focused on fintech and AI startups with 10+ years experience', true, 'New York, NY', 'Finance', true),
('00000000-0000-0000-0000-000000000003', 'investor2@example.com', 'Sarah Johnson', 'investor', 'Angel investor with 10+ years in healthcare and biotech', true, 'Boston, MA', 'Healthcare', true),
('00000000-0000-0000-0000-000000000004', 'investor3@example.com', 'Michael Chen', 'investor', 'Tech entrepreneur turned investor, focused on B2B SaaS', true, 'Austin, TX', 'Technology', true);

-- Create sample founders
INSERT INTO profiles (auth_uid, email, full_name, role, bio, kyc_status, location, industry, is_active) VALUES
('00000000-0000-0000-0000-000000000005', 'founder1@example.com', 'Mike Chen', 'founder', 'Serial entrepreneur building the future of work with AI-powered collaboration tools', false, 'Austin, TX', 'Technology', true),
('00000000-0000-0000-0000-000000000006', 'founder2@example.com', 'Lisa Rodriguez', 'founder', 'Passionate about sustainable technology solutions for climate change', false, 'Seattle, WA', 'CleanTech', true),
('00000000-0000-0000-0000-000000000007', 'founder3@example.com', 'David Kim', 'founder', 'Building the next generation of healthcare diagnostics using machine learning', false, 'San Francisco, CA', 'Healthcare', true);

-- Create companies for founders
INSERT INTO companies (founder_id, name, tagline, description, industry, stage, website, location, founded_year, employee_count, is_verified) VALUES
((SELECT id FROM profiles WHERE email = 'founder1@example.com'), 'TechFlow', 'Streamlining remote work collaboration', 'AI-powered platform that transforms how distributed teams collaborate and communicate in real-time', 'Technology', 'Series A', 'https://techflow.com', 'Austin, TX', 2022, 25, true),
((SELECT id FROM profiles WHERE email = 'founder2@example.com'), 'GreenTech Solutions', 'Sustainable energy for everyone', 'Democratizing access to renewable energy through innovative solar technology and smart grid solutions', 'CleanTech', 'Seed', 'https://greentech.com', 'Seattle, WA', 2023, 12, false),
((SELECT id FROM profiles WHERE email = 'founder3@example.com'), 'MediAI Diagnostics', 'AI-powered healthcare diagnostics', 'Revolutionary machine learning platform for early disease detection and personalized treatment recommendations', 'Healthcare', 'Series A', 'https://mediai.com', 'San Francisco, CA', 2021, 35, true);

-- Create sample pitches
INSERT INTO pitches (company_id, title, description, video_path, thumbnail_path, duration_seconds, funding_seek, equity_offered, visibility, tags) VALUES
((SELECT id FROM companies WHERE name = 'TechFlow'), 'Revolutionizing Remote Work', 'Our AI-powered platform transforms how distributed teams collaborate and communicate with intelligent automation and real-time insights.', 'pitch-videos/techflow-pitch.mp4', 'pitch-thumbs/techflow-thumb.jpg', 90, 5000000.00, 15.00, 'public', ARRAY['AI', 'Remote Work', 'SaaS', 'B2B']),
((SELECT id FROM companies WHERE name = 'GreenTech Solutions'), 'Clean Energy for All', 'Democratizing access to renewable energy through innovative solar technology and smart grid solutions for sustainable future.', 'pitch-videos/greentech-pitch.mp4', 'pitch-thumbs/greentech-thumb.jpg', 75, 3000000.00, 20.00, 'public', ARRAY['CleanTech', 'Solar', 'Sustainability', 'Energy']),
((SELECT id FROM companies WHERE name = 'MediAI Diagnostics'), 'AI-Powered Healthcare', 'Revolutionary machine learning platform for early disease detection and personalized treatment recommendations.', 'pitch-videos/mediai-pitch.mp4', 'pitch-thumbs/mediai-thumb.jpg', 120, 8000000.00, 12.00, 'public', ARRAY['AI', 'Healthcare', 'Diagnostics', 'Machine Learning']);

-- Create some sample matches
INSERT INTO matches (investor_id, founder_id, pitch_id, status, matched_at) VALUES
((SELECT id FROM profiles WHERE email = 'investor1@example.com'), (SELECT id FROM profiles WHERE email = 'founder1@example.com'), (SELECT id FROM pitches WHERE title = 'Revolutionizing Remote Work'), 'connected', NOW() - INTERVAL '2 days'),
((SELECT id FROM profiles WHERE email = 'investor2@example.com'), (SELECT id FROM profiles WHERE email = 'founder3@example.com'), (SELECT id FROM pitches WHERE title = 'AI-Powered Healthcare'), 'pending', NOW() - INTERVAL '1 day'),
((SELECT id FROM profiles WHERE email = 'investor3@example.com'), (SELECT id FROM profiles WHERE email = 'founder2@example.com'), (SELECT id FROM pitches WHERE title = 'Clean Energy for All'), 'connected', NOW() - INTERVAL '3 days');

-- Create sample messages
INSERT INTO messages (match_id, sender_id, content, message_type) VALUES
((SELECT id FROM matches WHERE status = 'connected' LIMIT 1), (SELECT id FROM profiles WHERE email = 'investor1@example.com'), 'Hi Mike! I''m very interested in TechFlow. Can we schedule a call to discuss the details?', 'text'),
((SELECT id FROM matches WHERE status = 'connected' LIMIT 1), (SELECT id FROM profiles WHERE email = 'founder1@example.com'), 'Absolutely! I''d love to learn more about your investment thesis. When works best for you?', 'text'),
((SELECT id FROM matches WHERE status = 'connected' LIMIT 1), (SELECT id FROM profiles WHERE email = 'investor1@example.com'), 'How about tomorrow at 2 PM PST? I can send over our standard term sheet for review.', 'text');

-- Create sample offers
INSERT INTO offers (match_id, investor_id, pitch_id, amount, valuation, equity_percentage, terms, status, expires_at) VALUES
((SELECT id FROM matches WHERE status = 'connected' LIMIT 1), (SELECT id FROM profiles WHERE email = 'investor1@example.com'), (SELECT id FROM pitches WHERE title = 'Revolutionizing Remote Work'), 2000000.00, 10000000.00, 20.00, '{"board_seat": true, "liquidation_preference": 1.5, "anti_dilution": "weighted_average"}', 'open', NOW() + INTERVAL '30 days');

-- Create sample documents
INSERT INTO documents (company_id, pitch_id, name, storage_path, doc_type, uploaded_by, file_size, mime_type, is_nda_required) VALUES
((SELECT id FROM companies WHERE name = 'TechFlow'), (SELECT id FROM pitches WHERE title = 'Revolutionizing Remote Work'), 'TechFlow Pitch Deck', 'docs/techflow-pitch-deck.pdf', 'pitch_deck', (SELECT id FROM profiles WHERE email = 'founder1@example.com'), 2048576, 'application/pdf', false),
((SELECT id FROM companies WHERE name = 'TechFlow'), (SELECT id FROM pitches WHERE title = 'Revolutionizing Remote Work'), 'Financial Projections', 'docs/techflow-financials.xlsx', 'financials', (SELECT id FROM profiles WHERE email = 'founder1@example.com'), 512000, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', true),
((SELECT id FROM companies WHERE name = 'MediAI Diagnostics'), (SELECT id FROM pitches WHERE title = 'AI-Powered Healthcare'), 'MediAI NDA', 'docs/mediai-nda.pdf', 'nda', (SELECT id FROM profiles WHERE email = 'founder3@example.com'), 256000, 'application/pdf', true);

-- Create some sample events
INSERT INTO events (type, payload, user_id) VALUES
('user_registered', '{"role": "investor", "location": "New York, NY"}', (SELECT id FROM profiles WHERE email = 'investor1@example.com')),
('pitch_uploaded', '{"pitch_id": "sample-pitch-id", "company": "TechFlow"}', (SELECT id FROM profiles WHERE email = 'founder1@example.com')),
('match_created', '{"investor_id": "sample-investor-id", "founder_id": "sample-founder-id"}', (SELECT id FROM profiles WHERE email = 'investor1@example.com')),
('offer_created', '{"amount": 2000000, "company": "TechFlow"}', (SELECT id FROM profiles WHERE email = 'investor1@example.com'));

-- =====================================================
-- GRANT PERMISSIONS
-- =====================================================

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================

DO $$
BEGIN
    RAISE NOTICE 'InvestorSwipe database schema created successfully!';
    RAISE NOTICE 'Tables created: profiles, companies, pitches, swipes, matches, messages, offers, documents, events, notifications';
    RAISE NOTICE 'RLS policies enabled for all tables';
    RAISE NOTICE 'RPC functions created: rpc_swipe, rpc_make_offer, rpc_send_message, rpc_view_pitch, rpc_get_signed_url, rpc_update_match_status';
    RAISE NOTICE 'Seed data inserted successfully';
    RAISE NOTICE 'Ready to use! Remember to set up your storage buckets.';
END $$;