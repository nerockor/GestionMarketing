/*
  # Sistema RBAC con Perfiles y Permisos Granulares

  1. Nuevas Tablas
    - `profiles`: Perfiles de usuario con nombre, descripción y estado
    - `profile_permissions`: Permisos asignados a cada perfil (checks)
  
  2. Modificaciones a Tablas Existentes
    - `users_profile`: Agregar columna `profile_id` para vincular usuarios con perfiles
  
  3. Permisos Iniciales (Permission Keys)
    - proveedores_view, proveedores_write
    - pedidos_view, pedidos_write
    - clientes_view, clientes_write
    - servicios_view, servicios_write
    - contratos_view, contratos_write
    - cobros_view, cobros_write
    - admin_panel
  
  4. Función Helper
    - `has_permission(permission_key)`: Verifica si el usuario actual tiene un permiso específico
      - Busca el profile_id del usuario en users_profile
      - Verifica si el permiso está habilitado en profile_permissions
      - Los usuarios con rol ADMIN tienen todos los permisos automáticamente
  
  5. Seguridad RLS
    - Actualiza políticas en todas las tablas principales
    - SELECT: permitido si has_permission('<modulo>_view') OR rol='ADMIN'
    - INSERT/UPDATE: permitido si has_permission('<modulo>_write') OR rol='ADMIN'
    - DELETE: solo rol='ADMIN'
  
  6. Notas Importantes
    - Los ADMIN mantienen acceso total independientemente de perfiles
    - Los permisos se evalúan dinámicamente en tiempo real
    - El sistema es compatible con usuarios existentes (profile_id puede ser NULL)
*/

-- =====================================================
-- 1. CREAR TABLA PROFILES
-- =====================================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text UNIQUE NOT NULL,
  descripcion text,
  activo boolean DEFAULT true,
  creado_en timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Solo ADMIN puede ver perfiles
CREATE POLICY "Solo ADMIN puede ver perfiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- Solo ADMIN puede crear perfiles
CREATE POLICY "Solo ADMIN puede crear perfiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- Solo ADMIN puede actualizar perfiles
CREATE POLICY "Solo ADMIN puede actualizar perfiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- Solo ADMIN puede eliminar perfiles
CREATE POLICY "Solo ADMIN puede eliminar perfiles"
  ON profiles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 2. CREAR TABLA PROFILE_PERMISSIONS
-- =====================================================
CREATE TABLE IF NOT EXISTS profile_permissions (
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  permission_key text NOT NULL,
  allowed boolean DEFAULT false,
  PRIMARY KEY (profile_id, permission_key)
);

ALTER TABLE profile_permissions ENABLE ROW LEVEL SECURITY;

-- Solo ADMIN puede ver permisos
CREATE POLICY "Solo ADMIN puede ver permisos"
  ON profile_permissions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- Solo ADMIN puede crear permisos
CREATE POLICY "Solo ADMIN puede crear permisos"
  ON profile_permissions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- Solo ADMIN puede actualizar permisos
CREATE POLICY "Solo ADMIN puede actualizar permisos"
  ON profile_permissions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- Solo ADMIN puede eliminar permisos
CREATE POLICY "Solo ADMIN puede eliminar permisos"
  ON profile_permissions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 3. ACTUALIZAR TABLA USERS_PROFILE
-- =====================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users_profile' AND column_name = 'profile_id'
  ) THEN
    ALTER TABLE users_profile ADD COLUMN profile_id uuid REFERENCES profiles(id);
  END IF;
END $$;

-- =====================================================
-- 4. FUNCIÓN HAS_PERMISSION
-- =====================================================
CREATE OR REPLACE FUNCTION has_permission(p_permission_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  v_user_rol text;
  v_profile_id uuid;
  v_has_permission boolean;
BEGIN
  -- Obtener rol y profile_id del usuario actual
  SELECT rol, profile_id
  INTO v_user_rol, v_profile_id
  FROM users_profile
  WHERE id = auth.uid();

  -- Si no se encuentra el usuario, no tiene permisos
  IF v_user_rol IS NULL THEN
    RETURN false;
  END IF;

  -- Los ADMIN tienen todos los permisos automáticamente
  IF v_user_rol = 'ADMIN' THEN
    RETURN true;
  END IF;

  -- Si no tiene perfil asignado, no tiene permisos
  IF v_profile_id IS NULL THEN
    RETURN false;
  END IF;

  -- Verificar si el permiso está habilitado en el perfil
  SELECT COALESCE(allowed, false)
  INTO v_has_permission
  FROM profile_permissions
  WHERE profile_id = v_profile_id
    AND permission_key = p_permission_key
    AND allowed = true;

  RETURN COALESCE(v_has_permission, false);
END;
$$;

-- =====================================================
-- 5. ACTUALIZAR RLS EN PROVEEDORES
-- =====================================================
DROP POLICY IF EXISTS "Usuarios pueden ver proveedores" ON proveedores;
DROP POLICY IF EXISTS "Usuarios pueden crear proveedores" ON proveedores;
DROP POLICY IF EXISTS "Usuarios pueden actualizar proveedores" ON proveedores;
DROP POLICY IF EXISTS "Usuarios pueden eliminar proveedores" ON proveedores;

CREATE POLICY "Usuarios con permiso pueden ver proveedores"
  ON proveedores FOR SELECT
  TO authenticated
  USING (has_permission('proveedores_view'));

CREATE POLICY "Usuarios con permiso pueden crear proveedores"
  ON proveedores FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('proveedores_write'));

CREATE POLICY "Usuarios con permiso pueden actualizar proveedores"
  ON proveedores FOR UPDATE
  TO authenticated
  USING (has_permission('proveedores_write'))
  WITH CHECK (has_permission('proveedores_write'));

CREATE POLICY "Solo ADMIN puede eliminar proveedores"
  ON proveedores FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 6. ACTUALIZAR RLS EN PEDIDOS
-- =====================================================
DROP POLICY IF EXISTS "Usuarios pueden ver pedidos" ON pedidos;
DROP POLICY IF EXISTS "Usuarios pueden crear pedidos" ON pedidos;
DROP POLICY IF EXISTS "Usuarios pueden actualizar pedidos" ON pedidos;
DROP POLICY IF EXISTS "Usuarios pueden eliminar pedidos" ON pedidos;

CREATE POLICY "Usuarios con permiso pueden ver pedidos"
  ON pedidos FOR SELECT
  TO authenticated
  USING (has_permission('pedidos_view'));

CREATE POLICY "Usuarios con permiso pueden crear pedidos"
  ON pedidos FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "Usuarios con permiso pueden actualizar pedidos"
  ON pedidos FOR UPDATE
  TO authenticated
  USING (has_permission('pedidos_write'))
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "Solo ADMIN puede eliminar pedidos"
  ON pedidos FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 7. ACTUALIZAR RLS EN CLIENTES
-- =====================================================
DROP POLICY IF EXISTS "Usuarios pueden ver clientes" ON clientes;
DROP POLICY IF EXISTS "Usuarios pueden crear clientes" ON clientes;
DROP POLICY IF EXISTS "Usuarios pueden actualizar clientes" ON clientes;
DROP POLICY IF EXISTS "Usuarios pueden eliminar clientes" ON clientes;

CREATE POLICY "Usuarios con permiso pueden ver clientes"
  ON clientes FOR SELECT
  TO authenticated
  USING (has_permission('clientes_view'));

CREATE POLICY "Usuarios con permiso pueden crear clientes"
  ON clientes FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('clientes_write'));

CREATE POLICY "Usuarios con permiso pueden actualizar clientes"
  ON clientes FOR UPDATE
  TO authenticated
  USING (has_permission('clientes_write'))
  WITH CHECK (has_permission('clientes_write'));

CREATE POLICY "Solo ADMIN puede eliminar clientes"
  ON clientes FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 8. ACTUALIZAR RLS EN SERVICIOS
-- =====================================================
DROP POLICY IF EXISTS "Usuarios pueden ver servicios" ON servicios;
DROP POLICY IF EXISTS "Usuarios pueden crear servicios" ON servicios;
DROP POLICY IF EXISTS "Usuarios pueden actualizar servicios" ON servicios;
DROP POLICY IF EXISTS "Usuarios pueden eliminar servicios" ON servicios;

CREATE POLICY "Usuarios con permiso pueden ver servicios"
  ON servicios FOR SELECT
  TO authenticated
  USING (has_permission('servicios_view'));

CREATE POLICY "Usuarios con permiso pueden crear servicios"
  ON servicios FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('servicios_write'));

CREATE POLICY "Usuarios con permiso pueden actualizar servicios"
  ON servicios FOR UPDATE
  TO authenticated
  USING (has_permission('servicios_write'))
  WITH CHECK (has_permission('servicios_write'));

CREATE POLICY "Solo ADMIN puede eliminar servicios"
  ON servicios FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 9. ACTUALIZAR RLS EN CONTRATOS_SERVICIOS
-- =====================================================
DROP POLICY IF EXISTS "Usuarios pueden ver contratos" ON contratos_servicios;
DROP POLICY IF EXISTS "Usuarios pueden crear contratos" ON contratos_servicios;
DROP POLICY IF EXISTS "Usuarios pueden actualizar contratos" ON contratos_servicios;
DROP POLICY IF EXISTS "Usuarios pueden eliminar contratos" ON contratos_servicios;

CREATE POLICY "Usuarios con permiso pueden ver contratos"
  ON contratos_servicios FOR SELECT
  TO authenticated
  USING (has_permission('contratos_view'));

CREATE POLICY "Usuarios con permiso pueden crear contratos"
  ON contratos_servicios FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('contratos_write'));

CREATE POLICY "Usuarios con permiso pueden actualizar contratos"
  ON contratos_servicios FOR UPDATE
  TO authenticated
  USING (has_permission('contratos_write'))
  WITH CHECK (has_permission('contratos_write'));

CREATE POLICY "Solo ADMIN puede eliminar contratos"
  ON contratos_servicios FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 10. ACTUALIZAR RLS EN CUENTAS_POR_COBRAR
-- =====================================================
DROP POLICY IF EXISTS "Usuarios pueden ver cuentas por cobrar" ON cuentas_por_cobrar;
DROP POLICY IF EXISTS "Usuarios pueden crear cuentas por cobrar" ON cuentas_por_cobrar;
DROP POLICY IF EXISTS "Usuarios pueden actualizar cuentas por cobrar" ON cuentas_por_cobrar;
DROP POLICY IF EXISTS "Usuarios pueden eliminar cuentas por cobrar" ON cuentas_por_cobrar;

CREATE POLICY "Usuarios con permiso pueden ver cuentas por cobrar"
  ON cuentas_por_cobrar FOR SELECT
  TO authenticated
  USING (has_permission('cobros_view'));

CREATE POLICY "Usuarios con permiso pueden crear cuentas por cobrar"
  ON cuentas_por_cobrar FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Usuarios con permiso pueden actualizar cuentas por cobrar"
  ON cuentas_por_cobrar FOR UPDATE
  TO authenticated
  USING (has_permission('cobros_write'))
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Solo ADMIN puede eliminar cuentas por cobrar"
  ON cuentas_por_cobrar FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 11. ACTUALIZAR RLS EN FACTURAS_CLIENTE
-- =====================================================
DROP POLICY IF EXISTS "Usuarios pueden ver facturas cliente" ON facturas_cliente;
DROP POLICY IF EXISTS "Usuarios pueden crear facturas cliente" ON facturas_cliente;
DROP POLICY IF EXISTS "Usuarios pueden actualizar facturas cliente" ON facturas_cliente;
DROP POLICY IF EXISTS "Usuarios pueden eliminar facturas cliente" ON facturas_cliente;

CREATE POLICY "Usuarios con permiso pueden ver facturas cliente"
  ON facturas_cliente FOR SELECT
  TO authenticated
  USING (has_permission('cobros_view'));

CREATE POLICY "Usuarios con permiso pueden crear facturas cliente"
  ON facturas_cliente FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Usuarios con permiso pueden actualizar facturas cliente"
  ON facturas_cliente FOR UPDATE
  TO authenticated
  USING (has_permission('cobros_write'))
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Solo ADMIN puede eliminar facturas cliente"
  ON facturas_cliente FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 12. ACTUALIZAR RLS EN PAGOS_CLIENTE
-- =====================================================
DROP POLICY IF EXISTS "Usuarios pueden ver pagos cliente" ON pagos_cliente;
DROP POLICY IF EXISTS "Usuarios pueden crear pagos cliente" ON pagos_cliente;
DROP POLICY IF EXISTS "Usuarios pueden actualizar pagos cliente" ON pagos_cliente;
DROP POLICY IF EXISTS "Usuarios pueden eliminar pagos cliente" ON pagos_cliente;

CREATE POLICY "Usuarios con permiso pueden ver pagos cliente"
  ON pagos_cliente FOR SELECT
  TO authenticated
  USING (has_permission('cobros_view'));

CREATE POLICY "Usuarios con permiso pueden crear pagos cliente"
  ON pagos_cliente FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Usuarios con permiso pueden actualizar pagos cliente"
  ON pagos_cliente FOR UPDATE
  TO authenticated
  USING (has_permission('cobros_write'))
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Solo ADMIN puede eliminar pagos cliente"
  ON pagos_cliente FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 13. CREAR PERFILES Y PERMISOS DE EJEMPLO
-- =====================================================

-- Perfil de ejemplo: Administrador de Compras
INSERT INTO profiles (nombre, descripcion, activo)
VALUES ('Administrador de Compras', 'Acceso completo a proveedores y pedidos', true)
ON CONFLICT (nombre) DO NOTHING;

-- Perfil de ejemplo: Administrador de Cobranzas
INSERT INTO profiles (nombre, descripcion, activo)
VALUES ('Administrador de Cobranzas', 'Acceso completo a clientes, servicios, contratos y cobros', true)
ON CONFLICT (nombre) DO NOTHING;

-- Perfil de ejemplo: Solo Lectura
INSERT INTO profiles (nombre, descripcion, activo)
VALUES ('Solo Lectura', 'Puede ver todo pero no modificar', true)
ON CONFLICT (nombre) DO NOTHING;

-- Asignar permisos al perfil de Compras
DO $$
DECLARE
  v_profile_id uuid;
BEGIN
  SELECT id INTO v_profile_id FROM profiles WHERE nombre = 'Administrador de Compras';
  
  IF v_profile_id IS NOT NULL THEN
    INSERT INTO profile_permissions (profile_id, permission_key, allowed)
    VALUES 
      (v_profile_id, 'proveedores_view', true),
      (v_profile_id, 'proveedores_write', true),
      (v_profile_id, 'pedidos_view', true),
      (v_profile_id, 'pedidos_write', true)
    ON CONFLICT (profile_id, permission_key) DO UPDATE SET allowed = EXCLUDED.allowed;
  END IF;
END $$;

-- Asignar permisos al perfil de Cobranzas
DO $$
DECLARE
  v_profile_id uuid;
BEGIN
  SELECT id INTO v_profile_id FROM profiles WHERE nombre = 'Administrador de Cobranzas';
  
  IF v_profile_id IS NOT NULL THEN
    INSERT INTO profile_permissions (profile_id, permission_key, allowed)
    VALUES 
      (v_profile_id, 'clientes_view', true),
      (v_profile_id, 'clientes_write', true),
      (v_profile_id, 'servicios_view', true),
      (v_profile_id, 'servicios_write', true),
      (v_profile_id, 'contratos_view', true),
      (v_profile_id, 'contratos_write', true),
      (v_profile_id, 'cobros_view', true),
      (v_profile_id, 'cobros_write', true)
    ON CONFLICT (profile_id, permission_key) DO UPDATE SET allowed = EXCLUDED.allowed;
  END IF;
END $$;

-- Asignar permisos al perfil Solo Lectura
DO $$
DECLARE
  v_profile_id uuid;
BEGIN
  SELECT id INTO v_profile_id FROM profiles WHERE nombre = 'Solo Lectura';
  
  IF v_profile_id IS NOT NULL THEN
    INSERT INTO profile_permissions (profile_id, permission_key, allowed)
    VALUES 
      (v_profile_id, 'proveedores_view', true),
      (v_profile_id, 'pedidos_view', true),
      (v_profile_id, 'clientes_view', true),
      (v_profile_id, 'servicios_view', true),
      (v_profile_id, 'contratos_view', true),
      (v_profile_id, 'cobros_view', true)
    ON CONFLICT (profile_id, permission_key) DO UPDATE SET allowed = EXCLUDED.allowed;
  END IF;
END $$;
