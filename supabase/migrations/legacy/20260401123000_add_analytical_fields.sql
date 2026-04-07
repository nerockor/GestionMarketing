-- ============================================================================
-- AGREGAR CAMPOS ANALÍTICOS Y DE NEGOCIO A PRODUCTOS Y OFERTAS
-- ============================================================================

-- 1. Actualizar Tabla PRODUCTOS con datos de inventario y precios
ALTER TABLE public.productos
  ADD COLUMN IF NOT EXISTS stock_actual INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS proximo_aumento DATE,
  ADD COLUMN IF NOT EXISTS fecha_vencimiento DATE;

-- 2. Actualizar Tabla OFERTAS con tipos de promoción específicos
ALTER TABLE public.ofertas
  ADD COLUMN IF NOT EXISTS es_transfer BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS nombre_promo VARCHAR(200),
  ADD COLUMN IF NOT EXISTS es_verde BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS es_repo BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS esta_activa BOOLEAN DEFAULT true;

-- 3. Índices para mejorar performance de filtros de Smart Insights
CREATE INDEX IF NOT EXISTS idx_productos_stock ON public.productos(stock_actual);
CREATE INDEX IF NOT EXISTS idx_productos_vencimiento ON public.productos(fecha_vencimiento);
CREATE INDEX IF NOT EXISTS idx_ofertas_tipos_promo ON public.ofertas(es_transfer, es_verde, es_repo);
CREATE INDEX IF NOT EXISTS idx_ofertas_esta_activa ON public.ofertas(esta_activa);

-- 4. Comentarios para documentación
COMMENT ON COLUMN public.productos.stock_actual IS 'Unidades físicas en inventario actual.';
COMMENT ON COLUMN public.productos.proximo_aumento IS 'Fecha estimada del siguiente incremento de precio del laboratorio.';
COMMENT ON COLUMN public.productos.fecha_vencimiento IS 'Fecha de caducidad más próxima (TVO).';
COMMENT ON COLUMN public.ofertas.es_transfer IS 'Marca si la oferta es tipo Transfer (Verde/Promo específica).';
COMMENT ON COLUMN public.ofertas.nombre_promo IS 'El nombre descriptivo de la promoción comercial.';
COMMENT ON COLUMN public.ofertas.es_verde IS 'Marca si la oferta tiene condición Verde activa.';
COMMENT ON COLUMN public.ofertas.es_repo IS 'Marca si la oferta pertenece a la promoción de Reposición (Repo).';
