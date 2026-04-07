-- ============================================================================
-- SCHEMA CONSOLIDADO LOCAL
-- Basado en el schema de producción, adaptado para entorno local de pruebas.
-- Incluye los nuevos campos analíticos: stock_actual, proximo_aumento,
-- fecha_vencimiento, es_transfer, es_verde, es_repo, nombre_promo, esta_activa
-- ============================================================================

-- Tablas base (sin dependencias)
CREATE TABLE IF NOT EXISTS public.categorias (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre text NOT NULL UNIQUE,
  activa boolean DEFAULT true,
  creado_en timestamp with time zone DEFAULT now(),
  CONSTRAINT categorias_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre text NOT NULL UNIQUE,
  descripcion text,
  activo boolean DEFAULT true,
  creado_en timestamp with time zone DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.servicios (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre text NOT NULL UNIQUE,
  descripcion text,
  tipo text DEFAULT 'MENSUAL' CHECK (tipo = ANY (ARRAY['MENSUAL','UNICO','POR_PERIODO'])),
  duracion_meses_default integer DEFAULT 1,
  precio_referencia numeric,
  moneda_default text DEFAULT 'ARS' CHECK (moneda_default = ANY (ARRAY['ARS','USD'])),
  activo boolean DEFAULT true,
  creado_en timestamp with time zone DEFAULT now(),
  CONSTRAINT servicios_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.laboratorios (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre character varying(150),
  activo boolean DEFAULT true,
  CONSTRAINT laboratorios_pkey PRIMARY KEY (id)
);

-- users_profile (sin FK a auth.users para entorno local)
CREATE TABLE IF NOT EXISTS public.users_profile (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  email text NOT NULL,
  rol text NOT NULL CHECK (rol = ANY (ARRAY['ADMIN','EDITOR','VIEWER'])),
  profile_id uuid REFERENCES public.profiles(id),
  activo boolean NOT NULL DEFAULT true,
  ultimo_acceso timestamp with time zone,
  creado_en timestamp with time zone DEFAULT now(),
  CONSTRAINT users_profile_pkey PRIMARY KEY (id)
);

-- Tabla de productos con campos analíticos
CREATE TABLE IF NOT EXISTS public.productos (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre character varying(200),
  laboratorio_id uuid REFERENCES public.laboratorios(id),
  precio_base numeric,
  precio_anterior numeric,
  activo boolean DEFAULT true,
  -- Campos analíticos
  stock_actual integer DEFAULT 0,
  proximo_aumento date,
  fecha_vencimiento date,
  CONSTRAINT productos_pkey PRIMARY KEY (id)
);

-- Tabla de ofertas con flags de tipo de promoción
CREATE TABLE IF NOT EXISTS public.ofertas (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  producto_id uuid NOT NULL REFERENCES public.productos(id),
  laboratorio_id uuid NOT NULL REFERENCES public.laboratorios(id),
  descuento_porcentaje numeric,
  margen_estimado numeric,
  vigencia_dias integer,
  estado character varying(50) DEFAULT 'DRAFT',
  creado_por uuid REFERENCES public.users_profile(id),
  laboratorio_nombre character varying(100),
  producto_nombre character varying(200),
  fecha_activacion timestamp with time zone,
  fecha_termino timestamp with time zone,
  -- Flags de tipo de promoción (editables por el usuario)
  es_transfer boolean DEFAULT false,
  nombre_promo character varying(200),
  es_verde boolean DEFAULT false,
  es_repo boolean DEFAULT false,
  esta_activa boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT ofertas_pkey PRIMARY KEY (id)
);

-- Ventas históricas para cálculo de promedio/sobre-stock
CREATE TABLE IF NOT EXISTS public.ventas_historico (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  fecha date NOT NULL,
  producto_id uuid REFERENCES public.productos(id),
  laboratorio_id uuid REFERENCES public.laboratorios(id),
  cantidad_vendida integer,
  precio_unitario numeric,
  ingresos_totales numeric,
  margen_real numeric,
  oferta_id uuid REFERENCES public.ofertas(id),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT ventas_historico_pkey PRIMARY KEY (id)
);

-- Proveedores
CREATE TABLE IF NOT EXISTS public.proveedores (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  contacto_nombre text,
  telefono text,
  email text,
  cuit text,
  direccion text,
  notas text,
  activo boolean DEFAULT true,
  creado_en timestamp with time zone DEFAULT now(),
  creado_por uuid REFERENCES public.users_profile(id),
  actualizado_en timestamp with time zone,
  actualizado_por uuid REFERENCES public.users_profile(id),
  CONSTRAINT proveedores_pkey PRIMARY KEY (id)
);

-- Pedidos
CREATE TABLE IF NOT EXISTS public.pedidos (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  fecha_compra date NOT NULL,
  proveedor_id uuid REFERENCES public.proveedores(id),
  categoria_id uuid NOT NULL REFERENCES public.categorias(id),
  tipo_comprobante text NOT NULL CHECK (tipo_comprobante = ANY (ARRAY['FACTURA_A','FACTURA_B','REMITO','EFECTIVO'])),
  nro_comprobante text,
  metodo_pago text CHECK (metodo_pago = ANY (ARRAY['TRANSFERENCIA','EFECTIVO','TARJETA_CREDITO','TARJETA_REGALOS'])),
  moneda text DEFAULT 'ARS' CHECK (moneda = ANY (ARRAY['ARS','USD'])),
  observaciones text,
  total_calculado numeric DEFAULT 0,
  estado text DEFAULT 'BORRADOR' CHECK (estado = ANY (ARRAY['BORRADOR','FACTURADO','PAGADO','ANULADO'])),
  estado_recepcion text DEFAULT 'NO_RECIBIDO' CHECK (estado_recepcion = ANY (ARRAY['NO_RECIBIDO','RECIBIDO'])),
  fecha_factura date,
  nro_factura text,
  fecha_pago date,
  eliminado boolean DEFAULT false,
  creado_en timestamp with time zone DEFAULT now(),
  creado_por uuid REFERENCES public.users_profile(id),
  actualizado_en timestamp with time zone,
  actualizado_por uuid REFERENCES public.users_profile(id),
  CONSTRAINT pedidos_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.pedido_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES public.pedidos(id),
  producto text NOT NULL,
  cantidad numeric NOT NULL,
  precio_unitario numeric,
  subtotal numeric DEFAULT 0,
  notas_item text,
  CONSTRAINT pedido_items_pkey PRIMARY KEY (id)
);

-- Clientes
CREATE TABLE IF NOT EXISTS public.clientes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  razon_social text,
  cuit text,
  contacto_nombre text,
  telefono text,
  email text,
  direccion text,
  notas text,
  activo boolean DEFAULT true,
  creado_en timestamp with time zone DEFAULT now(),
  creado_por uuid REFERENCES public.users_profile(id),
  actualizado_en timestamp with time zone,
  actualizado_por uuid REFERENCES public.users_profile(id),
  CONSTRAINT clientes_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.profile_permissions (
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  permission_key text NOT NULL,
  allowed boolean DEFAULT false,
  CONSTRAINT profile_permissions_pkey PRIMARY KEY (profile_id, permission_key)
);

-- Índices para performance de Smart Insights
CREATE INDEX IF NOT EXISTS idx_productos_vencimiento ON public.productos(fecha_vencimiento);
CREATE INDEX IF NOT EXISTS idx_productos_stock ON public.productos(stock_actual);
CREATE INDEX IF NOT EXISTS idx_ofertas_estado ON public.ofertas(estado);
CREATE INDEX IF NOT EXISTS idx_ofertas_flags ON public.ofertas(es_transfer, es_verde, es_repo);
CREATE INDEX IF NOT EXISTS idx_ventas_fecha ON public.ventas_historico(fecha);
CREATE INDEX IF NOT EXISTS idx_ventas_producto ON public.ventas_historico(producto_id);

COMMENT ON COLUMN public.productos.stock_actual IS 'Unidades físicas en inventario actual';
COMMENT ON COLUMN public.productos.proximo_aumento IS 'Fecha estimada del siguiente aumento de precio del laboratorio';
COMMENT ON COLUMN public.productos.fecha_vencimiento IS 'Fecha de caducidad más próxima del lote (TVO)';
COMMENT ON COLUMN public.ofertas.es_transfer IS 'Marca si es una oferta tipo Transfer con el laboratorio';
COMMENT ON COLUMN public.ofertas.es_verde IS 'Marca si tiene condición de Oferta Verde activa';
COMMENT ON COLUMN public.ofertas.es_repo IS 'Marca si pertenece a la Promo de Reposición (Repo)';
COMMENT ON COLUMN public.ofertas.nombre_promo IS 'Nombre descriptivo de la promoción comercial';
