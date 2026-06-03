-- AgriFriend Database Schema
-- PostgreSQL 15+

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  whatsapp_id VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  location VARCHAR(255),
  crops_cultivated TEXT[] DEFAULT '{}',
  total_interactions INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_whatsapp_id ON users(whatsapp_id);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = true;

-- ============================================
-- GROUPS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_jid VARCHAR(255) UNIQUE NOT NULL,
  group_name VARCHAR(255) NOT NULL,
  member_count INTEGER DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_groups_jid ON groups(group_jid);

-- ============================================
-- CONVERSATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  group_id UUID REFERENCES groups(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  response TEXT NOT NULL,
  is_farming_related BOOLEAN DEFAULT false,
  confidence_score DECIMAL(5,4) DEFAULT 0.0000,
  flagged BOOLEAN DEFAULT false,
  flag_reason VARCHAR(255),
  tokens_used INTEGER DEFAULT 0,
  response_time_ms INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_conversations_user_id ON conversations(user_id);
CREATE INDEX idx_conversations_group_id ON conversations(group_id);
CREATE INDEX idx_conversations_created_at ON conversations(created_at DESC);
CREATE INDEX idx_conversations_farming ON conversations(is_farming_related) WHERE is_farming_related = true;
CREATE INDEX idx_conversations_flagged ON conversations(flagged) WHERE flagged = true;

-- ============================================
-- IMAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  file_path VARCHAR(500) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_images_user_id ON images(user_id);

-- ============================================
-- DIAGNOSES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS diagnoses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  image_id UUID REFERENCES images(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  plant_type VARCHAR(255),
  growth_stage VARCHAR(100),
  condition_type VARCHAR(50) NOT NULL CHECK (condition_type IN ('healthy', 'nutrient_deficiency', 'pest_infestation', 'disease', 'harvest', 'unknown')),
  condition_name VARCHAR(255),
  confidence_score DECIMAL(5,4) NOT NULL DEFAULT 0.0000,
  recommendations TEXT,
  is_harvest BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_diagnoses_user_id ON diagnoses(user_id);
CREATE INDEX idx_diagnoses_image_id ON diagnoses(image_id);
CREATE INDEX idx_diagnoses_condition ON diagnoses(condition_type);
CREATE INDEX idx_diagnoses_harvest ON diagnoses(is_harvest) WHERE is_harvest = true;

-- ============================================
-- CROPS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS crops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  crop_name VARCHAR(255) NOT NULL,
  stage VARCHAR(20) NOT NULL CHECK (stage IN ('planting', 'growing', 'flowering', 'fruiting', 'harvested')),
  planted_date DATE,
  harvest_date DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_crops_user_id ON crops(user_id);
CREATE INDEX idx_crops_stage ON crops(stage);

-- ============================================
-- MEMORY EMBEDDINGS TABLE (ChromaDB reference)
-- ============================================
CREATE TABLE IF NOT EXISTS memory_embeddings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding_id VARCHAR(255) NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_memory_user_id ON memory_embeddings(user_id);
CREATE INDEX idx_memory_embedding_id ON memory_embeddings(embedding_id);

-- ============================================
-- ANALYTICS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  questions_answered INTEGER DEFAULT 0,
  image_analyses INTEGER DEFAULT 0,
  active_farmers INTEGER DEFAULT 0,
  positive_feedback INTEGER DEFAULT 0,
  flagged_responses INTEGER DEFAULT 0,
  unique_users INTEGER DEFAULT 0,
  avg_confidence_score DECIMAL(5,4) DEFAULT 0.0000,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(date)
);

CREATE INDEX idx_analytics_date ON analytics(date DESC);

-- ============================================
-- FEEDBACK TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
  diagnosis_id UUID REFERENCES diagnoses(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_feedback_user_id ON feedback(user_id);
CREATE INDEX idx_feedback_rating ON feedback(rating);

-- ============================================
-- SAFETY FLAGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS safety_flags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  original_message TEXT NOT NULL,
  ai_response TEXT NOT NULL,
  flag_type VARCHAR(50) NOT NULL CHECK (flag_type IN ('dangerous_pesticide', 'harmful_instruction', 'unsafe_practice')),
  severity VARCHAR(10) NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  reviewed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_safety_flags_reviewed ON safety_flags(reviewed) WHERE reviewed = false;

-- ============================================
-- ADMIN USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'viewer' CHECK (role IN ('admin', 'viewer')),
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to tables with updated_at
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_groups_updated_at
    BEFORE UPDATE ON groups
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_crops_updated_at
    BEFORE UPDATE ON crops
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_users_updated_at
    BEFORE UPDATE ON admin_users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- DAILY ANALYTICS AGGREGATION FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION aggregate_daily_analytics()
RETURNS void AS $$
BEGIN
    INSERT INTO analytics (date, questions_answered, image_analyses, active_farmers, positive_feedback, flagged_responses, unique_users, avg_confidence_score)
    SELECT
        CURRENT_DATE,
        (SELECT COUNT(*) FROM conversations WHERE DATE(created_at) = CURRENT_DATE),
        (SELECT COUNT(*) FROM diagnoses WHERE DATE(created_at) = CURRENT_DATE),
        (SELECT COUNT(DISTINCT user_id) FROM conversations WHERE DATE(created_at) = CURRENT_DATE),
        (SELECT COUNT(*) FROM feedback WHERE DATE(created_at) = CURRENT_DATE AND rating >= 4),
        (SELECT COUNT(*) FROM safety_flags WHERE DATE(created_at) = CURRENT_DATE),
        (SELECT COUNT(DISTINCT user_id) FROM (
            SELECT user_id FROM conversations WHERE DATE(created_at) = CURRENT_DATE
            UNION
            SELECT user_id FROM diagnoses WHERE DATE(created_at) = CURRENT_DATE
        ) AS active_users),
        (SELECT COALESCE(AVG(confidence_score), 0) FROM conversations WHERE DATE(created_at) = CURRENT_DATE AND is_farming_related = true)
    ON CONFLICT (date)
    DO UPDATE SET
        questions_answered = EXCLUDED.questions_answered,
        image_analyses = EXCLUDED.image_analyses,
        active_farmers = EXCLUDED.active_farmers,
        positive_feedback = EXCLUDED.positive_feedback,
        flagged_responses = EXCLUDED.flagged_responses,
        unique_users = EXCLUDED.unique_users,
        avg_confidence_score = EXCLUDED.avg_confidence_score;
END;
$$ LANGUAGE plpgsql;
