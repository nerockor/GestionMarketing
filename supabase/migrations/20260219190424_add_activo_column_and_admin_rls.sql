/*
  # Add activo column and enhance admin security

  1. Changes
    - Add `activo` column to users_profile table (default true)
    - Update RLS policies for admin-only access to users_profile
    - Add check constraint to prevent admin from removing their own admin role
  
  2. Security
    - Only ADMIN role can view/modify users_profile
    - Users cannot deactivate themselves
    - Admins cannot demote themselves
*/

-- Add activo column to users_profile
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users_profile' AND column_name = 'activo'
  ) THEN
    ALTER TABLE users_profile ADD COLUMN activo boolean DEFAULT true NOT NULL;
  END IF;
END $$;

-- Add ultimo_acceso column for tracking last login
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users_profile' AND column_name = 'ultimo_acceso'
  ) THEN
    ALTER TABLE users_profile ADD COLUMN ultimo_acceso timestamptz;
  END IF;
END $$;

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Users can view own profile" ON users_profile;
DROP POLICY IF EXISTS "Users can update own profile" ON users_profile;
DROP POLICY IF EXISTS "System can insert profiles on user creation" ON users_profile;

-- Create admin-only policies for SELECT
CREATE POLICY "Admin can view all profiles"
  ON users_profile FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile up
      WHERE up.id = auth.uid() AND up.rol = 'ADMIN'
    )
  );

-- Create admin-only policies for UPDATE
CREATE POLICY "Admin can update profiles"
  ON users_profile FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile up
      WHERE up.id = auth.uid() AND up.rol = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile up
      WHERE up.id = auth.uid() AND up.rol = 'ADMIN'
    )
  );

-- Create admin-only policies for INSERT
CREATE POLICY "Admin can insert profiles"
  ON users_profile FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile up
      WHERE up.id = auth.uid() AND up.rol = 'ADMIN'
    )
  );

-- Allow users to view their own profile (for auth context)
CREATE POLICY "Users can view own profile"
  ON users_profile FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Create function to prevent admin from demoting themselves
CREATE OR REPLACE FUNCTION prevent_self_demotion()
RETURNS TRIGGER AS $$
BEGIN
  -- Prevent admin from changing their own role
  IF OLD.id = auth.uid() AND OLD.rol = 'ADMIN' AND NEW.rol != 'ADMIN' THEN
    RAISE EXCEPTION 'No puedes quitarte el rol de ADMIN';
  END IF;
  
  -- Prevent admin from deactivating themselves
  IF OLD.id = auth.uid() AND NEW.activo = false THEN
    RAISE EXCEPTION 'No puedes desactivarte a ti mismo';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for self-demotion prevention
DROP TRIGGER IF EXISTS prevent_self_demotion_trigger ON users_profile;
CREATE TRIGGER prevent_self_demotion_trigger
  BEFORE UPDATE ON users_profile
  FOR EACH ROW
  EXECUTE FUNCTION prevent_self_demotion();