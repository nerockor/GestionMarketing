/*
  # Crear Módulo de Clientes, Servicios y Contratos

  ## Resumen
  Esta migración crea el módulo completo para gestionar clientes, servicios que se ofrecen,
  y contratos/suscripciones de servicios. Este módulo permite:
  - Registrar clientes (laboratorios/marcas) a quienes se venden servicios
  - Definir catálogo de servicios (mensurales, únicos, por período)
  - Gestionar contratos/suscripciones activas con cada cliente

  ## 1. Nuevas Tablas

  ### clientes
  - `id` (uuid, primary key)
  - `nombre` (text, nombre comercial del cliente)
  - `razon_social` (text, razón social legal)
  - `cuit` (text, CUIT/CUIL del cliente)
  - `contacto_nombre` (text, persona de contacto)
  - `telefono` (text, teléfono de contacto)
  - `email` (text, email de contacto)
  - `direccion` (text, dirección física)
  - `notas` (text, observaciones adicionales)
  - `activo` (boolean, para soft delete)
  - Campos de auditoría: creado_en, creado_por, actualizado_en, actualizado_por

  ### servicios
  - `id` (uuid, primary key)
  - `nombre` (text unique, nombre del servicio)
  - `descripcion` (text, descripción detallada)
  - `tipo` (text, MENSUAL/UNICO/POR_PERIODO)
  - `duracion_meses_default` (int, duración típica en meses)
  - `precio_referencia` (numeric, precio de referencia)
  - `moneda_default` (text, ARS/USD)
  - `activo` (boolean, para soft delete)
  - Campo de auditoría: creado_en

  ### contratos_servicios
  - `id` (uuid, primary key)
  - `cliente_id` (uuid, FK a clientes)
  - `servicio_id` (uuid, FK a servicios)
  - `fecha_inicio` (date, inicio del contrato)
  - `fecha_fin` (date, fin del contrato o null si indefinido)
  - `duracion_meses` (int, duración pactada)
  - `periodicidad` (text, MENSUAL/UNICO)
  - `precio_acordado` (numeric, precio específico acordado)
  - `moneda` (text, ARS/USD)
  - `forma_cobro` (text, DINERO/UNIDADES/MIXTO)
  - `estado` (text, ACTIVO/PAUSADO/FINALIZADO)
  - `notas` (text, observaciones del contrato)
  - Campos de auditoría: creado_en, creado_por, actualizado_en, actualizado_por

  ## 2. Seguridad (RLS)

  ### Políticas para clientes
  - VIEWER, EDITOR, ADMIN pueden leer clientes activos
  - EDITOR y ADMIN pueden crear y actualizar clientes
  - Solo ADMIN puede desactivar clientes (activo=false)

  ### Políticas para servicios
  - Todos los autenticados pueden leer servicios activos
  - EDITOR y ADMIN pueden crear y actualizar servicios
  - Solo ADMIN puede desactivar servicios

  ### Políticas para contratos_servicios
  - Todos los autenticados pueden leer contratos
  - EDITOR y ADMIN pueden crear y actualizar contratos
  - Solo ADMIN puede cambiar estado a FINALIZADO

  ## 3. Datos Iniciales

  Se insertan servicios por defecto:
  - Presencia en catálogo impreso (MENSUAL, 3 meses)
  - Boletín informativo A3 (UNICO)
  - Flyer digital WhatsApp (UNICO)
  - Video WhatsApp (UNICO)
  - Email a clientes Mailchimp (UNICO)
  - Integhra suscripción mensual (MENSUAL, 1 mes)

  ## 4. Índices
  - Índices en campos de relación para mejorar joins
  - Índices en campos de búsqueda frecuente
*/

-- ============================================================================
-- TABLA: clientes
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.clientes (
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
  creado_por uuid REFERENCES public.users_profile(id) ON DELETE SET NULL,
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES public.users_profile(id) ON DELETE SET NULL
);

-- Índices para clientes
CREATE INDEX IF NOT EXISTS idx_clientes_activo ON public.clientes(activo);
CREATE INDEX IF NOT EXISTS idx_clientes_nombre ON public.clientes(nombre);
CREATE INDEX IF NOT EXISTS idx_clientes_creado_por ON public.clientes(creado_por);
CREATE INDEX IF NOT EXISTS idx_clientes_actualizado_por ON public.clientes(actualizado_por);

-- RLS para clientes
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;

-- Todos los autenticados pueden leer clientes activos
CREATE POLICY "usuarios_pueden_leer_clientes"
  ON public.clientes
  FOR SELECT
  TO authenticated
  USING (activo = true OR get_user_role() = 'ADMIN');

-- EDITOR y ADMIN pueden crear clientes
CREATE POLICY "editor_admin_pueden_crear_clientes"
  ON public.clientes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    get_user_role() IN ('EDITOR', 'ADMIN')
  );

-- EDITOR y ADMIN pueden actualizar clientes (pero solo ADMIN puede desactivar)
CREATE POLICY "editor_admin_pueden_actualizar_clientes"
  ON public.clientes
  FOR UPDATE
  TO authenticated
  USING (
    get_user_role() IN ('EDITOR', 'ADMIN')
  )
  WITH CHECK (
    get_user_role() IN ('EDITOR', 'ADMIN')
    AND (
      activo = (SELECT activo FROM public.clientes WHERE id = clientes.id)
      OR get_user_role() = 'ADMIN'
    )
  );

-- ============================================================================
-- TABLA: servicios
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.servicios (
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

-- Índices para servicios
CREATE INDEX IF NOT EXISTS idx_servicios_activo ON public.servicios(activo);
CREATE INDEX IF NOT EXISTS idx_servicios_tipo ON public.servicios(tipo);

-- RLS para servicios
ALTER TABLE public.servicios ENABLE ROW LEVEL SECURITY;

-- Todos los autenticados pueden leer servicios activos
CREATE POLICY "usuarios_pueden_leer_servicios"
  ON public.servicios
  FOR SELECT
  TO authenticated
  USING (activo = true OR get_user_role() = 'ADMIN');

-- EDITOR y ADMIN pueden crear servicios
CREATE POLICY "editor_admin_pueden_crear_servicios"
  ON public.servicios
  FOR INSERT
  TO authenticated
  WITH CHECK (
    get_user_role() IN ('EDITOR', 'ADMIN')
  );

-- EDITOR y ADMIN pueden actualizar servicios (pero solo ADMIN puede desactivar)
CREATE POLICY "editor_admin_pueden_actualizar_servicios"
  ON public.servicios
  FOR UPDATE
  TO authenticated
  USING (
    get_user_role() IN ('EDITOR', 'ADMIN')
  )
  WITH CHECK (
    get_user_role() IN ('EDITOR', 'ADMIN')
    AND (
      activo = (SELECT activo FROM public.servicios WHERE id = servicios.id)
      OR get_user_role() = 'ADMIN'
    )
  );

-- ============================================================================
-- TABLA: contratos_servicios
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.contratos_servicios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  servicio_id uuid NOT NULL REFERENCES public.servicios(id) ON DELETE RESTRICT,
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
  creado_por uuid REFERENCES public.users_profile(id) ON DELETE SET NULL,
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES public.users_profile(id) ON DELETE SET NULL
);

-- Índices para contratos_servicios
CREATE INDEX IF NOT EXISTS idx_contratos_cliente_id ON public.contratos_servicios(cliente_id);
CREATE INDEX IF NOT EXISTS idx_contratos_servicio_id ON public.contratos_servicios(servicio_id);
CREATE INDEX IF NOT EXISTS idx_contratos_estado ON public.contratos_servicios(estado);
CREATE INDEX IF NOT EXISTS idx_contratos_fecha_inicio ON public.contratos_servicios(fecha_inicio);
CREATE INDEX IF NOT EXISTS idx_contratos_creado_por ON public.contratos_servicios(creado_por);
CREATE INDEX IF NOT EXISTS idx_contratos_actualizado_por ON public.contratos_servicios(actualizado_por);

-- RLS para contratos_servicios
ALTER TABLE public.contratos_servicios ENABLE ROW LEVEL SECURITY;

-- Todos los autenticados pueden leer contratos
CREATE POLICY "usuarios_pueden_leer_contratos"
  ON public.contratos_servicios
  FOR SELECT
  TO authenticated
  USING (true);

-- EDITOR y ADMIN pueden crear contratos
CREATE POLICY "editor_admin_pueden_crear_contratos"
  ON public.contratos_servicios
  FOR INSERT
  TO authenticated
  WITH CHECK (
    get_user_role() IN ('EDITOR', 'ADMIN')
  );

-- EDITOR y ADMIN pueden actualizar contratos (pero solo ADMIN puede finalizar)
CREATE POLICY "editor_admin_pueden_actualizar_contratos"
  ON public.contratos_servicios
  FOR UPDATE
  TO authenticated
  USING (
    get_user_role() IN ('EDITOR', 'ADMIN')
  )
  WITH CHECK (
    get_user_role() IN ('EDITOR', 'ADMIN')
    AND (
      estado != 'FINALIZADO'
      OR estado = (SELECT estado FROM public.contratos_servicios WHERE id = contratos_servicios.id)
      OR get_user_role() = 'ADMIN'
    )
  );

-- ============================================================================
-- DATOS INICIALES: Servicios por defecto
-- ============================================================================

INSERT INTO public.servicios (nombre, descripcion, tipo, duracion_meses_default, activo)
VALUES
  ('Presencia en catálogo impreso', 'Presencia de la marca en catálogo impreso trimestral', 'MENSUAL', 3, true),
  ('Boletín informativo A3', 'Diseño y distribución de boletín informativo formato A3', 'UNICO', 1, true),
  ('Flyer digital WhatsApp', 'Diseño de flyer digital para distribución por WhatsApp', 'UNICO', 1, true),
  ('Video WhatsApp', 'Producción de video promocional para WhatsApp', 'UNICO', 1, true),
  ('Email a clientes (Mailchimp)', 'Envío de email marketing a base de clientes vía Mailchimp', 'UNICO', 1, true),
  ('Integhra (suscripción mensual)', 'Suscripción mensual a plataforma Integhra', 'MENSUAL', 1, true)
ON CONFLICT (nombre) DO NOTHING;
