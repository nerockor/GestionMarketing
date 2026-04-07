/*
  # Fix users_profile RLS policies - Remove duplicates and conflicts

  1. Changes
    - Drop all existing RLS policies on users_profile table
    - Create clean, non-conflicting policies
    - Ensure ADMIN users can view and manage all profiles
    - Ensure regular users can view their own profile
  
  2. Security
    - Users can view their own profile (required for AuthContext)
    - ADMIN role can view all profiles
    - ADMIN role can insert new profiles
    - ADMIN role can update profiles
    - ADMIN role can delete profiles (if needed)
*/

-- Drop all existing policies on users_profile
DROP POLICY IF EXISTS "usuarios_pueden_ver_su_perfil" ON users_profile;
DROP POLICY IF EXISTS "usuarios_autenticados_pueden_ver_perfiles" ON users_profile;
DROP POLICY IF EXISTS "solo_admin_puede_crear_perfiles" ON users_profile;
DROP POLICY IF EXISTS "solo_admin_puede_actualizar_perfiles" ON users_profile;
DROP POLICY IF EXISTS "Admin can view all profiles" ON users_profile;
DROP POLICY IF EXISTS "Admin can insert profiles" ON users_profile;
DROP POLICY IF EXISTS "Admin can update profiles" ON users_profile;
DROP POLICY IF EXISTS "Users can view own profile" ON users_profile;

-- Create clean policies

-- Policy 1: Users can view their own profile (required for auth context)
CREATE POLICY "Users can view own profile"
  ON users_profile
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Policy 2: ADMIN can view all profiles
CREATE POLICY "ADMIN can view all profiles"
  ON users_profile
  FOR SELECT
  TO authenticated
  USING (get_user_role() = 'ADMIN');

-- Policy 3: ADMIN can insert profiles
CREATE POLICY "ADMIN can insert profiles"
  ON users_profile
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() = 'ADMIN');

-- Policy 4: ADMIN can update profiles
CREATE POLICY "ADMIN can update profiles"
  ON users_profile
  FOR UPDATE
  TO authenticated
  USING (get_user_role() = 'ADMIN')
  WITH CHECK (get_user_role() = 'ADMIN');

-- Policy 5: ADMIN can delete profiles
CREATE POLICY "ADMIN can delete profiles"
  ON users_profile
  FOR DELETE
  TO authenticated
  USING (get_user_role() = 'ADMIN');