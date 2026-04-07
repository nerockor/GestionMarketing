/*
  # Seed Initial Data

  ## Summary
  This migration seeds the database with initial data required for the application to function.

  ## 1. Categories (categorias)
  - Default expense categories for marketing expenses

  ## 2. Services (servicios)
  - Default services offered to clients
  - Includes Integhra monthly subscription and printed catalog

  ## 3. Profiles (RBAC profiles)
  - Administrador de Compras: Full access to proveedores and pedidos
  - Administrador de Cobranzas: Full access to clientes, servicios, contratos, cobros
  - Solo Lectura: View-only access to all modules

  ## 4. Profile Permissions
  - Assigns specific permissions to each profile

  ## Notes
  - Uses ON CONFLICT DO NOTHING to avoid duplicate entries
  - Safe to run multiple times (idempotent)
*/

-- ============================================================================
-- SEED CATEGORIES
-- ============================================================================

INSERT INTO categorias (nombre) VALUES
  ('Merch'),
  ('Impresiones/Flyers'),
  ('Regalos/Promos'),
  ('Logística'),
  ('Eventos'),
  ('Suscripciones'),
  ('Otros')
ON CONFLICT (nombre) DO NOTHING;

-- ============================================================================
-- SEED SERVICES
-- ============================================================================

INSERT INTO servicios (nombre, descripcion, tipo, duracion_meses_default, activo)
VALUES
  ('Presencia en catálogo impreso', 'Presencia de la marca en catálogo impreso trimestral', 'MENSUAL', 3, true),
  ('Boletín informativo A3', 'Diseño y distribución de boletín informativo formato A3', 'UNICO', 1, true),
  ('Flyer digital WhatsApp', 'Diseño de flyer digital para distribución por WhatsApp', 'UNICO', 1, true),
  ('Video WhatsApp', 'Producción de video promocional para WhatsApp', 'UNICO', 1, true),
  ('Email a clientes (Mailchimp)', 'Envío de email marketing a base de clientes vía Mailchimp', 'UNICO', 1, true),
  ('Integhra (suscripción mensual)', 'Suscripción mensual a plataforma Integhra', 'MENSUAL', 1, true)
ON CONFLICT (nombre) DO NOTHING;

-- ============================================================================
-- SEED RBAC PROFILES
-- ============================================================================

INSERT INTO profiles (nombre, descripcion, activo)
VALUES 
  ('Administrador de Compras', 'Acceso completo a proveedores y pedidos', true),
  ('Administrador de Cobranzas', 'Acceso completo a clientes, servicios, contratos y cobros', true),
  ('Solo Lectura', 'Puede ver todo pero no modificar', true)
ON CONFLICT (nombre) DO NOTHING;

-- ============================================================================
-- SEED PROFILE PERMISSIONS
-- ============================================================================

-- Permissions for "Administrador de Compras"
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

-- Permissions for "Administrador de Cobranzas"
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

-- Permissions for "Solo Lectura"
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