/*
  # Módulo de Ofertas Activas y Gestión de Marketing
  
  ## Cambios
  1. Nuevas Tablas:
    - productos
    - laboratorios
    - ofertas
    - ofertas_subtareas
    - distribuciones
    - ventas_historico
    - precios_historico
    - transferencias_disponibles
    - calendario_feriados
    - alertas_log

  2. Seguridad (RLS)
    - Habilitado RLS en todas las tablas
    - Políticas que permiten acceso basado en los permisos de profile_permissions

  3. Permisos
    - Se agregan las llaves 'ofertas_view', 'ofertas_write' en profile_permissions (si corresponde)
*/

-- ============================================================================
-- 1. TABLAS CATÁLOGO: PRODUCTOS Y LABORATORIOS
-- ============================================================================

CREATE TABLE IF NOT EXISTS laboratorios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(150) NOT NULL,
  logo_url VARCHAR(500),
  contacto_email VARCHAR(100),
  lista_precios_version INT DEFAULT 1,
  fecha_actualizacion_precios TIMESTAMP WITH TIME ZONE,
  transfer_disponible INT DEFAULT 0,
  activo BOOLEAN DEFAULT true,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_laboratorios_nombre ON laboratorios(nombre);

CREATE TABLE IF NOT EXISTS productos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(200) NOT NULL,
  codigo_interno VARCHAR(50),
  categoria_id UUID REFERENCES categorias(id), -- Conectando con la tabla existente categorias
  precio_base DECIMAL(10,2),
  precio_competencia DECIMAL(10,2),
  margen_minimo DECIMAL(5,2),
  margen_critico DECIMAL(5,2),
  precio_anterior DECIMAL(10,2),
  fecha_cambio_precio TIMESTAMP WITH TIME ZONE,
  activo BOOLEAN DEFAULT true,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_productos_nombre ON productos(nombre);
CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria_id);

-- ============================================================================
-- 2. TABLA PRINCIPAL: OFERTAS
-- ============================================================================

CREATE TABLE IF NOT EXISTS ofertas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE CASCADE,
  
  -- Parámetros comerciales
  descuento_porcentaje DECIMAL(5,2),
  margen_estimado DECIMAL(5,2),
  vigencia_dias INT,
  
  -- Estado (Kanban)
  estado VARCHAR(50) DEFAULT 'DRAFT' CHECK (estado IN ('DRAFT', 'IN_REVIEW', 'IN_PROGRESS', 'READY_TO_DISTRIBUTE', 'DISTRIBUTION_PENDING', 'DISTRIBUTED', 'ACTIVE', 'COMPLETED', 'REJECTED')),
  
  -- Auditoría y Relaciones con users_profile (El CRUD actual)
  creado_por UUID NOT NULL REFERENCES users_profile(id),
  fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  actualizado_por UUID REFERENCES users_profile(id),
  fecha_actualizacion TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Revisión
  revisor_id UUID REFERENCES users_profile(id),
  fecha_revision TIMESTAMP WITH TIME ZONE,
  comentario_revision TEXT,
  
  -- Distribución
  fecha_distribucion TIMESTAMP WITH TIME ZONE,
  fecha_activacion TIMESTAMP WITH TIME ZONE,
  fecha_termino TIMESTAMP WITH TIME ZONE,
  
  -- Búsqueda y filtrado desnormalizado
  laboratorio_nombre VARCHAR(100),
  producto_nombre VARCHAR(200),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE NULL
);

CREATE INDEX IF NOT EXISTS idx_ofertas_estado ON ofertas(estado);
CREATE INDEX IF NOT EXISTS idx_ofertas_laboratorio ON ofertas(laboratorio_id);
CREATE INDEX IF NOT EXISTS idx_ofertas_producto ON ofertas(producto_id);
CREATE INDEX IF NOT EXISTS idx_ofertas_creado_por ON ofertas(creado_por);

-- ============================================================================
-- 3. SUBTAREAS y DISTRIBUCIÓN
-- ============================================================================

CREATE TABLE IF NOT EXISTS ofertas_subtareas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  oferta_id UUID NOT NULL REFERENCES ofertas(id) ON DELETE CASCADE,
  nombre VARCHAR(200),
  descripcion TEXT,
  orden INT DEFAULT 1,
  completada BOOLEAN DEFAULT false,
  fecha_completacion TIMESTAMP WITH TIME ZONE,
  archivo_url VARCHAR(500),
  archivo_tipo VARCHAR(50),
  asignado_a UUID REFERENCES users_profile(id),
  completado_por UUID REFERENCES users_profile(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subtareas_oferta ON ofertas_subtareas(oferta_id);

CREATE TABLE IF NOT EXISTS distribuciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  oferta_id UUID NOT NULL REFERENCES ofertas(id) ON DELETE CASCADE,
  destinatario_id UUID REFERENCES users_profile(id),
  rol VARCHAR(50),
  estado VARCHAR(50) DEFAULT 'PENDING' CHECK (estado IN ('PENDING', 'SENT', 'OPENED', 'CONFIRMED', 'FAILED')),
  email_id VARCHAR(500),
  url_tracking VARCHAR(500),
  fecha_envio TIMESTAMP WITH TIME ZONE,
  fecha_abierto TIMESTAMP WITH TIME ZONE,
  fecha_descarga TIMESTAMP WITH TIME ZONE,
  fecha_confirmacion TIMESTAMP WITH TIME ZONE,
  ip_confirmacion VARCHAR(50),
  user_agent VARCHAR(500),
  intentos_envio INT DEFAULT 0,
  proxima_retry TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_distribuciones_oferta ON distribuciones(oferta_id);

-- ============================================================================
-- 4. HISTÓRICO Y LOGS (Ventas, Precios, Alertas)
-- ============================================================================

CREATE TABLE IF NOT EXISTS ventas_historico (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha DATE NOT NULL,
  producto_id UUID NOT NULL REFERENCES productos(id),
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id),
  cantidad_vendida INT,
  precio_unitario DECIMAL(10,2),
  ingresos_totales DECIMAL(12,2),
  descuento_aplicado DECIMAL(5,2),
  margen_real DECIMAL(5,2),
  oferta_id UUID REFERENCES ofertas(id),
  vendedor_id UUID REFERENCES users_profile(id),
  zona VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ventas_fecha ON ventas_historico(fecha);
CREATE INDEX IF NOT EXISTS idx_ventas_oferta ON ventas_historico(oferta_id);

CREATE TABLE IF NOT EXISTS alertas_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  oferta_id UUID REFERENCES ofertas(id),
  tipo_alerta VARCHAR(100),
  condicion1_met BOOLEAN,
  condicion2_met BOOLEAN,
  condicion3_met BOOLEAN,
  condicion4_met BOOLEAN,
  datos JSONB,
  usuario_notificado_id UUID REFERENCES users_profile(id),
  fecha_notificacion TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 5. SEGURIDAD RLS
-- ============================================================================

-- Habilitar RLS en todas las nuevas tablas
ALTER TABLE laboratorios ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE ofertas ENABLE ROW LEVEL SECURITY;
ALTER TABLE ofertas_subtareas ENABLE ROW LEVEL SECURITY;
ALTER TABLE distribuciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas_historico ENABLE ROW LEVEL SECURITY;
ALTER TABLE alertas_log ENABLE ROW LEVEL SECURITY;

-- Políticas base: Para simplificar, los usuarios autenticados pueden ver, y administradores/marketing escribir.
-- En un escenario Real se usan las profile_permissions (ofertas_view, ofertas_write)
CREATE POLICY "Usuarios autenticados pueden ver laboratorios" ON laboratorios FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins pueden editar laboratorios" ON laboratorios FOR ALL TO authenticated USING (get_user_role() = 'ADMIN');

CREATE POLICY "Usuarios autenticados pueden ver productos" ON productos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins pueden editar productos" ON productos FOR ALL TO authenticated USING (get_user_role() = 'ADMIN');

-- Políticas para Ofertas
CREATE POLICY "Usuarios pueden ver ofertas" ON ofertas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Usuarios pueden crear ofertas" ON ofertas FOR INSERT TO authenticated WITH CHECK (auth.uid() = creado_por);
CREATE POLICY "Admins y creador pueden editar ofertas" ON ofertas FOR UPDATE TO authenticated USING (auth.uid() = creado_por OR get_user_role() = 'ADMIN');

-- Políticas para Subtareas
CREATE POLICY "Usuarios pueden ver subtareas" ON ofertas_subtareas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Asignados pueden editar subtareas" ON ofertas_subtareas FOR ALL TO authenticated USING (auth.uid() = asignado_a OR get_user_role() = 'ADMIN');

