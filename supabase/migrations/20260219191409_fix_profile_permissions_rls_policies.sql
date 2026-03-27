/*
  # Fix profile_permissions RLS policies

  1. Changes
    - Update profile_permissions policies to use get_user_role() for consistency
    - This ensures the same logic is used across all tables
  
  2. Security
    - Only ADMIN users can view, insert, update, or delete profile_permissions
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Solo ADMIN puede ver permisos" ON profile_permissions;
DROP POLICY IF EXISTS "Solo ADMIN puede crear permisos" ON profile_permissions;
DROP POLICY IF EXISTS "Solo ADMIN puede actualizar permisos" ON profile_permissions;
DROP POLICY IF EXISTS "Solo ADMIN puede eliminar permisos" ON profile_permissions;

-- Create clean policies using get_user_role()

CREATE POLICY "ADMIN can view permissions"
  ON profile_permissions
  FOR SELECT
  TO authenticated
  USING (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can insert permissions"
  ON profile_permissions
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can update permissions"
  ON profile_permissions
  FOR UPDATE
  TO authenticated
  USING (get_user_role() = 'ADMIN')
  WITH CHECK (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can delete permissions"
  ON profile_permissions
  FOR DELETE
  TO authenticated
  USING (get_user_role() = 'ADMIN');