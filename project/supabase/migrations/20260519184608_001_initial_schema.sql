/*
  # Smart Parking Management System Schema

  ## Overview
  Complete schema for user authentication, vehicle management, and parking session tracking.

  ## New Tables
  
  1. **users** (extends Supabase auth.users)
     - id: uuid (FK to auth.users)
     - full_name: text
     - phone_number: text (unique)
     - email: text (unique, from auth)
     - created_at: timestamp
     - updated_at: timestamp

  2. **vehicles**
     - id: uuid (primary key)
     - user_id: uuid (FK to users)
     - vehicle_type: 'two-wheeler' | 'four-wheeler'
     - company: text
     - model: text
     - license_plate: text (unique)
     - created_at: timestamp

  3. **parking_sessions**
     - id: uuid (primary key)
     - vehicle_id: uuid (FK to vehicles)
     - user_id: uuid (FK to users)
     - slot_id: text (parking slot identifier)
     - entry_time: timestamp
     - exit_time: timestamp (nullable until exit)
     - duration_hours: numeric (calculated on exit)
     - vehicle_type: 'two-wheeler' | 'four-wheeler'
     - base_rate: numeric (₹/hour)
     - total_fare: numeric (calculated on exit)
     - status: 'active' | 'completed'
     - created_at: timestamp
     - updated_at: timestamp

  ## Security
  - Enable RLS on all tables
  - Users can only access their own data
  - Parking sessions linked to user_id for audit trail
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone_number text UNIQUE NOT NULL,
  email text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create vehicles table
CREATE TABLE IF NOT EXISTS vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_type text NOT NULL CHECK (vehicle_type IN ('two-wheeler', 'four-wheeler')),
  company text NOT NULL,
  model text NOT NULL,
  license_plate text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own vehicles"
  ON vehicles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own vehicles"
  ON vehicles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own vehicles"
  ON vehicles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create parking_sessions table
CREATE TABLE IF NOT EXISTS parking_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slot_id text NOT NULL,
  entry_time timestamptz NOT NULL,
  exit_time timestamptz,
  duration_hours numeric,
  vehicle_type text NOT NULL CHECK (vehicle_type IN ('two-wheeler', 'four-wheeler')),
  base_rate numeric NOT NULL,
  total_fare numeric,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE parking_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sessions"
  ON parking_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sessions"
  ON parking_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions"
  ON parking_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_vehicles_user_id ON vehicles(user_id);
CREATE INDEX IF NOT EXISTS idx_parking_sessions_user_id ON parking_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_parking_sessions_vehicle_id ON parking_sessions(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_parking_sessions_status ON parking_sessions(status);
CREATE INDEX IF NOT EXISTS idx_parking_sessions_slot_id ON parking_sessions(slot_id);
