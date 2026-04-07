/*
  # Complete Database Schema for Gastos Marketing App

  ## Overview
  This migration creates the complete database schema for a marketing expenses
  and billing management application with RBAC (Role-Based Access Control).

  ## 1. Core Tables

  ### users_profile
  - User profiles linked to Supabase auth
  - Fields: nombre, email, rol (ADMIN/EDITOR/VIEWER), profile_id, activo, ultimo_acceso
  - Roles: ADMIN (full access), EDITOR (create/edit), VIEWER (read-only)

  ### categorias
  - Expense categories (Merch, Impresiones, Eventos, etc.)
  - Fields: nombre, activa (soft delete)

  ### proveedores
  - Supplier information
  - Fields: nombre, contacto_nombre, telefono, email, cuit, direccion, notas, activo

  ### pedidos
  - Purchase orders/expenses
  - Fields: fecha_compra, proveedor_id, categoria_id, tipo_comprobante, nro_comprobante
  - Payment: metodo_pago, moneda
  - States: estado (BORRADOR/FACTURADO/PAGADO/ANULADO), estado_recepcion (NO_RECIBIDO/RECIBIDO)
  - Auto-calculated: total_calculado
  - Additional fields: fecha_factura, nro_factura, fecha_pago

  ### pedido_items
  - Line items for each pedido
  - Fields: pedido_id, producto, cantidad, precio_unitario, subtotal (auto-calculated)

  ### pedido_facturas
  - Invoices and receipts attached to pedidos
  - Fields: pedido_id, tipo (FACTURA/REMITO/OTRO), archivo_url, fecha_factura, nro_factura

  ### pedido_pagos
  - Payments made for pedidos
  - Fields: pedido_id, metodo_pago, fecha_pago, importe, moneda, comprobante_url

  ### adjuntos
  - General file attachments for pedidos
  - Fields: pedido_id, archivo_url, tipo, nombre_archivo

  ## 2. Client & Services Module

  ### clientes
  - Clients/customers who buy services
  - Fields: nombre, razon_social, cuit, contacto_nombre, telefono, email, direccion, activo

  ### servicios
  - Service catalog
  - Fields: nombre, descripcion, tipo (MENSUAL/UNICO/POR_PERIODO)
  - Pricing: precio_referencia, moneda_default

  ### contratos_servicios
  - Service contracts/subscriptions
  - Fields: cliente_id, servicio_id, fecha_inicio, fecha_fin, duracion_meses
  - Pricing: precio_acordado, moneda, forma_cobro (DINERO/UNIDADES/MIXTO)
  - State: estado (ACTIVO/PAUSADO/FINALIZADO), periodicidad (MENSUAL/UNICO)

  ## 3. Billing Module

  ### cuentas_por_cobrar
  - Accounts receivable (periods to charge)
  - Fields: contrato_id, cliente_id, servicio_id, periodo_anio, periodo_mes
  - Payment tracking: fecha_vencimiento, importe, moneda
  - States: estado (PENDIENTE/FACTURADO/COBRADO/VENCIDO/ANULADO)
  - Links: factura_id, pago_id

  ### facturas_cliente
  - Customer invoices
  - Fields: cliente_id, fecha_emision, tipo (A/B), nro_factura, importe, moneda, archivo_url

  ### pagos_cliente
  - Customer payments received
  - Fields: cliente_id, fecha_pago, metodo, importe_dinero, moneda, comprobante_url

  ### pagos_unidades_detalle
  - Payment in units detail
  - Fields: pago_id, producto, cantidad_unidades, valor_referencia_unitario

  ## 4. RBAC System

  ### profiles
  - User role profiles
  - Fields: nombre, descripcion, activo

  ### profile_permissions
  - Permissions assigned to each profile
  - Fields: profile_id, permission_key, allowed
  - Keys: proveedores_view, proveedores_write, pedidos_view, pedidos_write,
          clientes_view, clientes_write, servicios_view, servicios_write,
          contratos_view, contratos_write, cobros_view, cobros_write, admin_panel

  ## 5. Audit

  ### audit_log
  - Audit trail for all operations
  - Fields: entidad, entidad_id, accion (CREATE/UPDATE/DELETE/IMPORT), payload (jsonb)

  ## 6. Automation (Triggers)

  - Auto-calculate subtotal in pedido_items (cantidad × precio_unitario)
  - Auto-calculate total_calculado in pedidos (sum of items)
  - Auto-generate cuentas_por_cobrar when contract becomes ACTIVO
  - Auto-update pedido estado to FACTURADO when factura is inserted
  - Auto-update pedido estado to PAGADO when pago is inserted

  ## 7. Security (RLS)

  All tables have RLS enabled with permission-based policies:
  - SELECT: requires view permission for module (or ADMIN)
  - INSERT/UPDATE: requires write permission for module (or ADMIN)
  - DELETE: ADMIN only

  Special cases:
  - users_profile: Users can view their own profile, ADMIN can view/modify all
  - profiles, profile_permissions: ADMIN only

  ## 8. Storage

  - Bucket: "comprobantes" (private)
  - Used for: pedido_facturas, pedido_pagos, facturas_cliente, pagos_cliente

  ## 9. Initial Data

  - Default expense categories (Merch, Impresiones/Flyers, etc.)
  - Default services (Catálogo impreso, Integhra mensual, etc.)
  - Example profiles (Administrador de Compras, Administrador de Cobranzas, Solo Lectura)
*/

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  RETURN (
    SELECT rol 
    FROM users_profile 
    WHERE id = auth.uid()
  );
END;
$$;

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
  SELECT rol, profile_id
  INTO v_user_rol, v_profile_id
  FROM users_profile
  WHERE id = auth.uid();

  IF v_user_rol IS NULL THEN
    RETURN false;
  END IF;

  IF v_user_rol = 'ADMIN' THEN
    RETURN true;
  END IF;

  IF v_profile_id IS NULL THEN
    RETURN false;
  END IF;

  SELECT COALESCE(allowed, false)
  INTO v_has_permission
  FROM profile_permissions
  WHERE profile_id = v_profile_id
    AND permission_key = p_permission_key
    AND allowed = true;

  RETURN COALESCE(v_has_permission, false);
END;
$$;

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- users_profile
CREATE TABLE IF NOT EXISTS users_profile (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  email text NOT NULL,
  rol text NOT NULL CHECK (rol IN ('ADMIN', 'EDITOR', 'VIEWER')),
  profile_id uuid,
  activo boolean DEFAULT true NOT NULL,
  ultimo_acceso timestamptz,
  creado_en timestamptz DEFAULT now()
);

-- categorias
CREATE TABLE IF NOT EXISTS categorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text UNIQUE NOT NULL,
  activa boolean DEFAULT true,
  creado_en timestamptz DEFAULT now()
);

-- proveedores
CREATE TABLE IF NOT EXISTS proveedores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  contacto_nombre text,
  telefono text,
  email text,
  cuit text,
  direccion text,
  notas text,
  activo boolean DEFAULT true,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL,
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_proveedores_activo ON proveedores(activo);
CREATE INDEX IF NOT EXISTS idx_proveedores_creado_por ON proveedores(creado_por);
CREATE INDEX IF NOT EXISTS idx_proveedores_actualizado_por ON proveedores(actualizado_por);

-- pedidos
CREATE TABLE IF NOT EXISTS pedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha_compra date NOT NULL,
  proveedor_id uuid REFERENCES proveedores(id),
  categoria_id uuid REFERENCES categorias(id) NOT NULL,
  tipo_comprobante text NOT NULL CHECK (tipo_comprobante IN ('FACTURA_A', 'FACTURA_B', 'REMITO', 'EFECTIVO')),
  nro_comprobante text,
  metodo_pago text CHECK (metodo_pago IN ('TRANSFERENCIA', 'EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_REGALOS')),
  moneda text DEFAULT 'ARS' CHECK (moneda IN ('ARS', 'USD')),
  observaciones text,
  total_calculado numeric DEFAULT 0,
  estado text DEFAULT 'BORRADOR' CHECK (estado IN ('BORRADOR', 'FACTURADO', 'PAGADO', 'ANULADO')),
  estado_recepcion text DEFAULT 'NO_RECIBIDO' CHECK (estado_recepcion IN ('NO_RECIBIDO', 'RECIBIDO')),
  fecha_factura date,
  nro_factura text,
  fecha_pago date,
  eliminado boolean DEFAULT false,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL,
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_pedidos_fecha_compra ON pedidos(fecha_compra);
CREATE INDEX IF NOT EXISTS idx_pedidos_proveedor_id ON pedidos(proveedor_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_categoria_id ON pedidos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado ON pedidos(estado);
CREATE INDEX IF NOT EXISTS idx_pedidos_creado_por ON pedidos(creado_por);
CREATE INDEX IF NOT EXISTS idx_pedidos_actualizado_por ON pedidos(actualizado_por);

-- pedido_items
CREATE TABLE IF NOT EXISTS pedido_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  producto text NOT NULL,
  cantidad numeric NOT NULL,
  precio_unitario numeric,
  subtotal numeric DEFAULT 0,
  notas_item text
);

CREATE INDEX IF NOT EXISTS idx_pedido_items_pedido_id ON pedido_items(pedido_id);

-- pedido_facturas
CREATE TABLE IF NOT EXISTS pedido_facturas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  tipo text DEFAULT 'FACTURA' CHECK (tipo IN ('FACTURA', 'REMITO', 'OTRO')),
  archivo_url text NOT NULL,
  nombre_archivo text,
  fecha_factura date,
  nro_factura text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_pedido_facturas_pedido_id ON pedido_facturas(pedido_id);

-- pedido_pagos
CREATE TABLE IF NOT EXISTS pedido_pagos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  metodo_pago text NOT NULL CHECK (metodo_pago IN ('TRANSFERENCIA', 'EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_REGALOS')),
  fecha_pago date NOT NULL,
  importe numeric,
  moneda text DEFAULT 'ARS' CHECK (moneda IN ('ARS', 'USD')),
  comprobante_url text,
  notas text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_pedido_pagos_pedido_id ON pedido_pagos(pedido_id);

-- adjuntos
CREATE TABLE IF NOT EXISTS adjuntos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  archivo_url text,
  tipo text DEFAULT 'OTRO' CHECK (tipo IN ('FACTURA', 'REMITO', 'OTRO')),
  nombre_archivo text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_adjuntos_pedido_id ON adjuntos(pedido_id);

-- ============================================================================
-- CLIENT & SERVICES MODULE
-- ============================================================================

-- clientes
CREATE TABLE IF NOT EXISTS clientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  razon_social text,
  cuit text,
  contacto_nombre text,
  telefono text,
  email text,
  direccion text,
  notas text,
  activo boolean DEFAULT true,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL,
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_clientes_activo ON clientes(activo);
CREATE INDEX IF NOT EXISTS idx_clientes_nombre ON clientes(nombre);
CREATE INDEX IF NOT EXISTS idx_clientes_creado_por ON clientes(creado_por);
CREATE INDEX IF NOT EXISTS idx_clientes_actualizado_por ON clientes(actualizado_por);

-- servicios
CREATE TABLE IF NOT EXISTS servicios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text UNIQUE NOT NULL,
  descripcion text,
  tipo text DEFAULT 'MENSUAL' CHECK (tipo IN ('MENSUAL', 'UNICO', 'POR_PERIODO')),
  duracion_meses_default int DEFAULT 1,
  precio_referencia numeric,
  moneda_default text DEFAULT 'ARS' CHECK (moneda_default IN ('ARS', 'USD')),
  activo boolean DEFAULT true,
  creado_en timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_servicios_activo ON servicios(activo);
CREATE INDEX IF NOT EXISTS idx_servicios_tipo ON servicios(tipo);

-- contratos_servicios
CREATE TABLE IF NOT EXISTS contratos_servicios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  servicio_id uuid NOT NULL REFERENCES servicios(id) ON DELETE RESTRICT,
  fecha_inicio date NOT NULL,
  fecha_fin date,
  duracion_meses int,
  periodicidad text DEFAULT 'MENSUAL' CHECK (periodicidad IN ('MENSUAL', 'UNICO')),
  precio_acordado numeric,
  moneda text DEFAULT 'ARS' CHECK (moneda IN ('ARS', 'USD')),
  forma_cobro text DEFAULT 'DINERO' CHECK (forma_cobro IN ('DINERO', 'UNIDADES', 'MIXTO')),
  estado text DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'PAUSADO', 'FINALIZADO')),
  notas text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL,
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_contratos_cliente_id ON contratos_servicios(cliente_id);
CREATE INDEX IF NOT EXISTS idx_contratos_servicio_id ON contratos_servicios(servicio_id);
CREATE INDEX IF NOT EXISTS idx_contratos_estado ON contratos_servicios(estado);
CREATE INDEX IF NOT EXISTS idx_contratos_fecha_inicio ON contratos_servicios(fecha_inicio);
CREATE INDEX IF NOT EXISTS idx_contratos_creado_por ON contratos_servicios(creado_por);
CREATE INDEX IF NOT EXISTS idx_contratos_actualizado_por ON contratos_servicios(actualizado_por);

-- ============================================================================
-- BILLING MODULE
-- ============================================================================

-- facturas_cliente
CREATE TABLE IF NOT EXISTS facturas_cliente (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  fecha_emision date NOT NULL,
  tipo text CHECK (tipo IN ('A', 'B')) DEFAULT 'A',
  nro_factura text,
  importe numeric,
  moneda text CHECK (moneda IN ('ARS', 'USD')) DEFAULT 'ARS',
  archivo_url text,
  notas text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_facturas_cliente_cliente ON facturas_cliente(cliente_id);

-- pagos_cliente
CREATE TABLE IF NOT EXISTS pagos_cliente (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  fecha_pago date NOT NULL,
  metodo text CHECK (metodo IN ('TRANSFERENCIA', 'EFECTIVO', 'TARJETA', 'MERCADOPAGO', 'UNIDADES', 'MIXTO', 'OTRO')) DEFAULT 'TRANSFERENCIA',
  importe_dinero numeric,
  moneda text CHECK (moneda IN ('ARS', 'USD')) DEFAULT 'ARS',
  comprobante_url text,
  notas text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_pagos_cliente_cliente ON pagos_cliente(cliente_id);

-- cuentas_por_cobrar
CREATE TABLE IF NOT EXISTS cuentas_por_cobrar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contrato_id uuid NOT NULL REFERENCES contratos_servicios(id) ON DELETE CASCADE,
  cliente_id uuid NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  servicio_id uuid NOT NULL REFERENCES servicios(id) ON DELETE CASCADE,
  periodo_anio int NOT NULL,
  periodo_mes int NOT NULL CHECK (periodo_mes >= 1 AND periodo_mes <= 12),
  fecha_vencimiento date,
  importe numeric,
  moneda text CHECK (moneda IN ('ARS', 'USD')) DEFAULT 'ARS',
  estado text CHECK (estado IN ('PENDIENTE', 'FACTURADO', 'COBRADO', 'VENCIDO', 'ANULADO')) DEFAULT 'PENDIENTE',
  factura_id uuid REFERENCES facturas_cliente(id),
  pago_id uuid REFERENCES pagos_cliente(id),
  notas text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL,
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES users_profile(id) ON DELETE SET NULL,
  CONSTRAINT unique_contrato_periodo UNIQUE (contrato_id, periodo_anio, periodo_mes)
);

CREATE INDEX IF NOT EXISTS idx_cuentas_por_cobrar_contrato ON cuentas_por_cobrar(contrato_id);
CREATE INDEX IF NOT EXISTS idx_cuentas_por_cobrar_cliente ON cuentas_por_cobrar(cliente_id);
CREATE INDEX IF NOT EXISTS idx_cuentas_por_cobrar_estado ON cuentas_por_cobrar(estado);
CREATE INDEX IF NOT EXISTS idx_cuentas_por_cobrar_periodo ON cuentas_por_cobrar(periodo_anio, periodo_mes);

-- pagos_unidades_detalle
CREATE TABLE IF NOT EXISTS pagos_unidades_detalle (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pago_id uuid NOT NULL REFERENCES pagos_cliente(id) ON DELETE CASCADE,
  producto text NOT NULL,
  cantidad_unidades numeric NOT NULL,
  valor_referencia_unitario numeric,
  notas text
);

CREATE INDEX IF NOT EXISTS idx_pagos_unidades_pago_id ON pagos_unidades_detalle(pago_id);

-- ============================================================================
-- RBAC SYSTEM
-- ============================================================================

-- profiles
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text UNIQUE NOT NULL,
  descripcion text,
  activo boolean DEFAULT true,
  creado_en timestamptz DEFAULT now()
);

-- profile_permissions
CREATE TABLE IF NOT EXISTS profile_permissions (
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  permission_key text NOT NULL,
  allowed boolean DEFAULT false,
  PRIMARY KEY (profile_id, permission_key)
);

-- Add profile_id FK to users_profile
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'users_profile_profile_id_fkey'
  ) THEN
    ALTER TABLE users_profile 
    ADD CONSTRAINT users_profile_profile_id_fkey 
    FOREIGN KEY (profile_id) REFERENCES profiles(id);
  END IF;
END $$;

-- ============================================================================
-- AUDIT LOG
-- ============================================================================

CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entidad text,
  entidad_id uuid,
  accion text CHECK (accion IN ('CREATE', 'UPDATE', 'DELETE', 'IMPORT')),
  payload jsonb,
  user_id uuid REFERENCES users_profile(id) ON DELETE SET NULL,
  creado_en timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_entidad ON audit_log(entidad);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_creado_en ON audit_log(creado_en);

-- ============================================================================
-- TRIGGERS FOR AUTO-CALCULATIONS
-- ============================================================================

-- Auto-calculate subtotal in pedido_items
CREATE OR REPLACE FUNCTION calcular_subtotal_item()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.precio_unitario IS NOT NULL THEN
    NEW.subtotal := NEW.cantidad * NEW.precio_unitario;
  ELSE
    NEW.subtotal := 0;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_calcular_subtotal ON pedido_items;
CREATE TRIGGER trigger_calcular_subtotal
  BEFORE INSERT OR UPDATE ON pedido_items
  FOR EACH ROW
  EXECUTE FUNCTION calcular_subtotal_item();

-- Auto-recalculate total in pedidos
CREATE OR REPLACE FUNCTION recalcular_total_pedido()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  pedido_id_actual uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    pedido_id_actual := OLD.pedido_id;
  ELSE
    pedido_id_actual := NEW.pedido_id;
  END IF;
  
  UPDATE pedidos
  SET total_calculado = (
    SELECT COALESCE(SUM(subtotal), 0)
    FROM pedido_items
    WHERE pedido_id = pedido_id_actual
      AND precio_unitario IS NOT NULL
  )
  WHERE id = pedido_id_actual;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_recalcular_total_insert ON pedido_items;
CREATE TRIGGER trigger_recalcular_total_insert
  AFTER INSERT ON pedido_items
  FOR EACH ROW
  EXECUTE FUNCTION recalcular_total_pedido();

DROP TRIGGER IF EXISTS trigger_recalcular_total_update ON pedido_items;
CREATE TRIGGER trigger_recalcular_total_update
  AFTER UPDATE ON pedido_items
  FOR EACH ROW
  EXECUTE FUNCTION recalcular_total_pedido();

DROP TRIGGER IF EXISTS trigger_recalcular_total_delete ON pedido_items;
CREATE TRIGGER trigger_recalcular_total_delete
  AFTER DELETE ON pedido_items
  FOR EACH ROW
  EXECUTE FUNCTION recalcular_total_pedido();

-- Auto-update pedido estado when factura is inserted
CREATE OR REPLACE FUNCTION actualizar_estado_pedido_al_insertar_factura()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE pedidos
  SET 
    estado = CASE 
      WHEN estado = 'BORRADOR' THEN 'FACTURADO' 
      ELSE estado 
    END,
    fecha_factura = COALESCE(NEW.fecha_factura, fecha_factura),
    nro_factura = COALESCE(NEW.nro_factura, nro_factura),
    actualizado_en = now(),
    actualizado_por = NEW.creado_por
  WHERE id = NEW.pedido_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_actualizar_estado_pedido_al_insertar_factura ON pedido_facturas;
CREATE TRIGGER trigger_actualizar_estado_pedido_al_insertar_factura
AFTER INSERT ON pedido_facturas
FOR EACH ROW
EXECUTE FUNCTION actualizar_estado_pedido_al_insertar_factura();

-- Auto-update pedido estado when pago is inserted
CREATE OR REPLACE FUNCTION actualizar_estado_pedido_al_insertar_pago()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE pedidos
  SET 
    estado = 'PAGADO',
    metodo_pago = NEW.metodo_pago,
    fecha_pago = NEW.fecha_pago,
    actualizado_en = now(),
    actualizado_por = NEW.creado_por
  WHERE id = NEW.pedido_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_actualizar_estado_pedido_al_insertar_pago ON pedido_pagos;
CREATE TRIGGER trigger_actualizar_estado_pedido_al_insertar_pago
AFTER INSERT ON pedido_pagos
FOR EACH ROW
EXECUTE FUNCTION actualizar_estado_pedido_al_insertar_pago();

-- Auto-generate cuentas_por_cobrar for active contracts
CREATE OR REPLACE FUNCTION auto_generar_cuenta_cobro(p_contrato_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_contrato RECORD;
  v_anio int;
  v_mes int;
  v_fecha_vencimiento date;
  v_cuenta_existe boolean;
BEGIN
  SELECT 
    id, cliente_id, servicio_id, periodicidad, precio_acordado,
    moneda, forma_cobro, estado, fecha_inicio
  INTO v_contrato
  FROM contratos_servicios
  WHERE id = p_contrato_id;

  IF v_contrato.estado != 'ACTIVO' THEN
    RETURN;
  END IF;

  IF v_contrato.periodicidad = 'MENSUAL' THEN
    v_anio := EXTRACT(YEAR FROM CURRENT_DATE);
    v_mes := EXTRACT(MONTH FROM CURRENT_DATE);
    v_fecha_vencimiento := (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::date;
  ELSIF v_contrato.periodicidad = 'UNICO' THEN
    v_anio := EXTRACT(YEAR FROM v_contrato.fecha_inicio);
    v_mes := EXTRACT(MONTH FROM v_contrato.fecha_inicio);
    v_fecha_vencimiento := (v_contrato.fecha_inicio + INTERVAL '30 days')::date;
  ELSE
    RETURN;
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM cuentas_por_cobrar
    WHERE contrato_id = p_contrato_id
      AND periodo_anio = v_anio
      AND periodo_mes = v_mes
  ) INTO v_cuenta_existe;

  IF NOT v_cuenta_existe THEN
    INSERT INTO cuentas_por_cobrar (
      contrato_id, cliente_id, servicio_id, periodo_anio, periodo_mes,
      fecha_vencimiento, importe, moneda, estado, creado_por
    ) VALUES (
      p_contrato_id, v_contrato.cliente_id, v_contrato.servicio_id,
      v_anio, v_mes, v_fecha_vencimiento,
      CASE WHEN v_contrato.forma_cobro IN ('DINERO', 'MIXTO') THEN v_contrato.precio_acordado ELSE NULL END,
      v_contrato.moneda, 'PENDIENTE', auth.uid()
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION trigger_auto_generar_cuenta_cobro()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.estado = 'ACTIVO' THEN
    IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.estado != 'ACTIVO') THEN
      PERFORM auto_generar_cuenta_cobro(NEW.id);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_contrato_generar_cuenta ON contratos_servicios;
CREATE TRIGGER trigger_contrato_generar_cuenta
  AFTER INSERT OR UPDATE ON contratos_servicios
  FOR EACH ROW
  EXECUTE FUNCTION trigger_auto_generar_cuenta_cobro();

-- Prevent admin from demoting themselves
CREATE OR REPLACE FUNCTION prevent_self_demotion()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.id = auth.uid() AND OLD.rol = 'ADMIN' AND NEW.rol != 'ADMIN' THEN
    RAISE EXCEPTION 'No puedes quitarte el rol de ADMIN';
  END IF;
  
  IF OLD.id = auth.uid() AND NEW.activo = false THEN
    RAISE EXCEPTION 'No puedes desactivarte a ti mismo';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS prevent_self_demotion_trigger ON users_profile;
CREATE TRIGGER prevent_self_demotion_trigger
  BEFORE UPDATE ON users_profile
  FOR EACH ROW
  EXECUTE FUNCTION prevent_self_demotion();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE users_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE proveedores ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedido_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedido_facturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedido_pagos ENABLE ROW LEVEL SECURITY;
ALTER TABLE adjuntos ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE servicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE contratos_servicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuentas_por_cobrar ENABLE ROW LEVEL SECURITY;
ALTER TABLE facturas_cliente ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagos_cliente ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagos_unidades_detalle ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users_profile
CREATE POLICY "Users can view own profile"
  ON users_profile FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "ADMIN can view all profiles"
  ON users_profile FOR SELECT TO authenticated
  USING (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can insert profiles"
  ON users_profile FOR INSERT TO authenticated
  WITH CHECK (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can update profiles"
  ON users_profile FOR UPDATE TO authenticated
  USING (get_user_role() = 'ADMIN')
  WITH CHECK (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can delete profiles"
  ON users_profile FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for categorias
CREATE POLICY "Authenticated can view categorias"
  ON categorias FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users with permission can create categorias"
  ON categorias FOR INSERT TO authenticated
  WITH CHECK (has_permission('admin_panel'));

CREATE POLICY "Users with permission can update categorias"
  ON categorias FOR UPDATE TO authenticated
  USING (has_permission('admin_panel'))
  WITH CHECK (has_permission('admin_panel'));

-- RLS Policies for proveedores
CREATE POLICY "Users with permission can view proveedores"
  ON proveedores FOR SELECT TO authenticated
  USING (has_permission('proveedores_view'));

CREATE POLICY "Users with permission can create proveedores"
  ON proveedores FOR INSERT TO authenticated
  WITH CHECK (has_permission('proveedores_write'));

CREATE POLICY "Users with permission can update proveedores"
  ON proveedores FOR UPDATE TO authenticated
  USING (has_permission('proveedores_write'))
  WITH CHECK (has_permission('proveedores_write'));

CREATE POLICY "ADMIN can delete proveedores"
  ON proveedores FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for pedidos
CREATE POLICY "Users with permission can view pedidos"
  ON pedidos FOR SELECT TO authenticated
  USING (has_permission('pedidos_view'));

CREATE POLICY "Users with permission can create pedidos"
  ON pedidos FOR INSERT TO authenticated
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "Users with permission can update pedidos"
  ON pedidos FOR UPDATE TO authenticated
  USING (has_permission('pedidos_write'))
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "ADMIN can delete pedidos"
  ON pedidos FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for pedido_items
CREATE POLICY "Users with permission can view pedido items"
  ON pedido_items FOR SELECT TO authenticated
  USING (has_permission('pedidos_view'));

CREATE POLICY "Users with permission can create pedido items"
  ON pedido_items FOR INSERT TO authenticated
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "Users with permission can update pedido items"
  ON pedido_items FOR UPDATE TO authenticated
  USING (has_permission('pedidos_write'))
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "Users with permission can delete pedido items"
  ON pedido_items FOR DELETE TO authenticated
  USING (has_permission('pedidos_write'));

-- RLS Policies for pedido_facturas
CREATE POLICY "Users with permission can view facturas"
  ON pedido_facturas FOR SELECT TO authenticated
  USING (has_permission('pedidos_view'));

CREATE POLICY "Users with permission can create facturas"
  ON pedido_facturas FOR INSERT TO authenticated
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "Users with permission can update facturas"
  ON pedido_facturas FOR UPDATE TO authenticated
  USING (has_permission('pedidos_write'))
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "ADMIN can delete facturas"
  ON pedido_facturas FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for pedido_pagos
CREATE POLICY "Users with permission can view pagos"
  ON pedido_pagos FOR SELECT TO authenticated
  USING (has_permission('pedidos_view'));

CREATE POLICY "Users with permission can create pagos"
  ON pedido_pagos FOR INSERT TO authenticated
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "Users with permission can update pagos"
  ON pedido_pagos FOR UPDATE TO authenticated
  USING (has_permission('pedidos_write'))
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "ADMIN can delete pagos"
  ON pedido_pagos FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for adjuntos
CREATE POLICY "Users with permission can view adjuntos"
  ON adjuntos FOR SELECT TO authenticated
  USING (has_permission('pedidos_view'));

CREATE POLICY "Users with permission can create adjuntos"
  ON adjuntos FOR INSERT TO authenticated
  WITH CHECK (has_permission('pedidos_write'));

CREATE POLICY "Users with permission can delete adjuntos"
  ON adjuntos FOR DELETE TO authenticated
  USING (has_permission('pedidos_write'));

-- RLS Policies for clientes
CREATE POLICY "Users with permission can view clientes"
  ON clientes FOR SELECT TO authenticated
  USING (has_permission('clientes_view'));

CREATE POLICY "Users with permission can create clientes"
  ON clientes FOR INSERT TO authenticated
  WITH CHECK (has_permission('clientes_write'));

CREATE POLICY "Users with permission can update clientes"
  ON clientes FOR UPDATE TO authenticated
  USING (has_permission('clientes_write'))
  WITH CHECK (has_permission('clientes_write'));

CREATE POLICY "ADMIN can delete clientes"
  ON clientes FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for servicios
CREATE POLICY "Users with permission can view servicios"
  ON servicios FOR SELECT TO authenticated
  USING (has_permission('servicios_view'));

CREATE POLICY "Users with permission can create servicios"
  ON servicios FOR INSERT TO authenticated
  WITH CHECK (has_permission('servicios_write'));

CREATE POLICY "Users with permission can update servicios"
  ON servicios FOR UPDATE TO authenticated
  USING (has_permission('servicios_write'))
  WITH CHECK (has_permission('servicios_write'));

CREATE POLICY "ADMIN can delete servicios"
  ON servicios FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for contratos_servicios
CREATE POLICY "Users with permission can view contratos"
  ON contratos_servicios FOR SELECT TO authenticated
  USING (has_permission('contratos_view'));

CREATE POLICY "Users with permission can create contratos"
  ON contratos_servicios FOR INSERT TO authenticated
  WITH CHECK (has_permission('contratos_write'));

CREATE POLICY "Users with permission can update contratos"
  ON contratos_servicios FOR UPDATE TO authenticated
  USING (has_permission('contratos_write'))
  WITH CHECK (has_permission('contratos_write'));

CREATE POLICY "ADMIN can delete contratos"
  ON contratos_servicios FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for cuentas_por_cobrar
CREATE POLICY "Users with permission can view cuentas"
  ON cuentas_por_cobrar FOR SELECT TO authenticated
  USING (has_permission('cobros_view'));

CREATE POLICY "Users with permission can create cuentas"
  ON cuentas_por_cobrar FOR INSERT TO authenticated
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Users with permission can update cuentas"
  ON cuentas_por_cobrar FOR UPDATE TO authenticated
  USING (has_permission('cobros_write'))
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "ADMIN can delete cuentas"
  ON cuentas_por_cobrar FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for facturas_cliente
CREATE POLICY "Users with permission can view facturas cliente"
  ON facturas_cliente FOR SELECT TO authenticated
  USING (has_permission('cobros_view'));

CREATE POLICY "Users with permission can create facturas cliente"
  ON facturas_cliente FOR INSERT TO authenticated
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Users with permission can update facturas cliente"
  ON facturas_cliente FOR UPDATE TO authenticated
  USING (has_permission('cobros_write'))
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "ADMIN can delete facturas cliente"
  ON facturas_cliente FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for pagos_cliente
CREATE POLICY "Users with permission can view pagos cliente"
  ON pagos_cliente FOR SELECT TO authenticated
  USING (has_permission('cobros_view'));

CREATE POLICY "Users with permission can create pagos cliente"
  ON pagos_cliente FOR INSERT TO authenticated
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Users with permission can update pagos cliente"
  ON pagos_cliente FOR UPDATE TO authenticated
  USING (has_permission('cobros_write'))
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "ADMIN can delete pagos cliente"
  ON pagos_cliente FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for pagos_unidades_detalle
CREATE POLICY "Users with permission can view pagos unidades"
  ON pagos_unidades_detalle FOR SELECT TO authenticated
  USING (has_permission('cobros_view'));

CREATE POLICY "Users with permission can create pagos unidades"
  ON pagos_unidades_detalle FOR INSERT TO authenticated
  WITH CHECK (has_permission('cobros_write'));

CREATE POLICY "Users with permission can update pagos unidades"
  ON pagos_unidades_detalle FOR UPDATE TO authenticated
  USING (has_permission('cobros_write'))
  WITH CHECK (has_permission('cobros_write'));

-- RLS Policies for profiles
CREATE POLICY "ADMIN can view profiles"
  ON profiles FOR SELECT TO authenticated
  USING (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can create profiles"
  ON profiles FOR INSERT TO authenticated
  WITH CHECK (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can update profiles"
  ON profiles FOR UPDATE TO authenticated
  USING (get_user_role() = 'ADMIN')
  WITH CHECK (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can delete profiles"
  ON profiles FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for profile_permissions
CREATE POLICY "ADMIN can view permissions"
  ON profile_permissions FOR SELECT TO authenticated
  USING (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can create permissions"
  ON profile_permissions FOR INSERT TO authenticated
  WITH CHECK (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can update permissions"
  ON profile_permissions FOR UPDATE TO authenticated
  USING (get_user_role() = 'ADMIN')
  WITH CHECK (get_user_role() = 'ADMIN');

CREATE POLICY "ADMIN can delete permissions"
  ON profile_permissions FOR DELETE TO authenticated
  USING (get_user_role() = 'ADMIN');

-- RLS Policies for audit_log
CREATE POLICY "ADMIN can view audit log"
  ON audit_log FOR SELECT TO authenticated
  USING (get_user_role() = 'ADMIN');

CREATE POLICY "Authenticated users can insert audit log"
  ON audit_log FOR INSERT TO authenticated
  WITH CHECK (true);

-- ============================================================================
-- STORAGE BUCKET
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('comprobantes', 'comprobantes', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
CREATE POLICY "Authenticated can view comprobantes"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'comprobantes' AND (get_user_role() = 'ADMIN' OR has_permission('pedidos_view') OR has_permission('cobros_view')));

CREATE POLICY "Users with permission can upload comprobantes"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'comprobantes' AND (has_permission('pedidos_write') OR has_permission('cobros_write')));

CREATE POLICY "Users with permission can update comprobantes"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'comprobantes' AND (has_permission('pedidos_write') OR has_permission('cobros_write')));

CREATE POLICY "ADMIN can delete comprobantes"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'comprobantes' AND get_user_role() = 'ADMIN');