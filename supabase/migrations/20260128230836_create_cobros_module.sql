/*
  # Módulo de Cobros - Cuentas por Cobrar, Facturas y Pagos

  1. Nuevas Tablas
    - `cuentas_por_cobrar`: Registra cada cuota/período a cobrar de un contrato
      - `id` (uuid, primary key)
      - `contrato_id` (uuid, references contratos_servicios)
      - `cliente_id` (uuid, references clientes)
      - `servicio_id` (uuid, references servicios)
      - `periodo_anio` (int, año del período)
      - `periodo_mes` (int, mes del período 1-12)
      - `fecha_vencimiento` (date, fecha límite de cobro)
      - `importe` (numeric, monto a cobrar - null si es por UNIDADES)
      - `moneda` (text, ARS/USD)
      - `estado` (text, PENDIENTE/FACTURADO/COBRADO/VENCIDO/ANULADO)
      - `factura_id` (uuid, references facturas_cliente)
      - `pago_id` (uuid, references pagos_cliente)
      - `notas` (text)
      - Campos de auditoría (creado_en, creado_por, actualizado_en, actualizado_por)
      - Constraint unique (contrato_id, periodo_anio, periodo_mes)

    - `facturas_cliente`: Facturas emitidas a clientes
      - `id` (uuid, primary key)
      - `cliente_id` (uuid, references clientes)
      - `fecha_emision` (date)
      - `tipo` (text, A/B)
      - `nro_factura` (text, número de factura)
      - `importe` (numeric)
      - `moneda` (text, ARS/USD)
      - `archivo_url` (text, URL del PDF en storage)
      - `notas` (text)
      - Campos de auditoría (creado_en, creado_por)

    - `pagos_cliente`: Pagos recibidos de clientes
      - `id` (uuid, primary key)
      - `cliente_id` (uuid, references clientes)
      - `fecha_pago` (date)
      - `metodo` (text, TRANSFERENCIA/EFECTIVO/TARJETA/MERCADOPAGO/UNIDADES/MIXTO/OTRO)
      - `importe_dinero` (numeric, monto en dinero - null si es solo UNIDADES)
      - `moneda` (text, ARS/USD)
      - `comprobante_url` (text, URL del comprobante en storage)
      - `notas` (text)
      - Campos de auditoría (creado_en, creado_por)

    - `pagos_unidades_detalle`: Detalle de pagos en unidades
      - `id` (uuid, primary key)
      - `pago_id` (uuid, references pagos_cliente)
      - `producto` (text, descripción del producto/servicio entregado)
      - `cantidad_unidades` (numeric, cantidad entregada)
      - `valor_referencia_unitario` (numeric, valor opcional de referencia)
      - `notas` (text)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
    - INSERT/UPDATE: EDITOR and ADMIN only
    - ANULAR (DELETE): ADMIN only

  3. Storage
    - Assumes bucket "comprobantes" exists or will be created
*/

-- Create facturas_cliente table first (referenced by cuentas_por_cobrar)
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
  creado_por uuid REFERENCES users_profile(id)
);

-- Create pagos_cliente table (referenced by cuentas_por_cobrar)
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
  creado_por uuid REFERENCES users_profile(id)
);

-- Create cuentas_por_cobrar table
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
  creado_por uuid REFERENCES users_profile(id),
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES users_profile(id),
  CONSTRAINT unique_contrato_periodo UNIQUE (contrato_id, periodo_anio, periodo_mes)
);

-- Create pagos_unidades_detalle table
CREATE TABLE IF NOT EXISTS pagos_unidades_detalle (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pago_id uuid NOT NULL REFERENCES pagos_cliente(id) ON DELETE CASCADE,
  producto text NOT NULL,
  cantidad_unidades numeric NOT NULL,
  valor_referencia_unitario numeric,
  notas text
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_cuentas_por_cobrar_contrato ON cuentas_por_cobrar(contrato_id);
CREATE INDEX IF NOT EXISTS idx_cuentas_por_cobrar_cliente ON cuentas_por_cobrar(cliente_id);
CREATE INDEX IF NOT EXISTS idx_cuentas_por_cobrar_estado ON cuentas_por_cobrar(estado);
CREATE INDEX IF NOT EXISTS idx_cuentas_por_cobrar_periodo ON cuentas_por_cobrar(periodo_anio, periodo_mes);
CREATE INDEX IF NOT EXISTS idx_facturas_cliente_cliente ON facturas_cliente(cliente_id);
CREATE INDEX IF NOT EXISTS idx_pagos_cliente_cliente ON pagos_cliente(cliente_id);

-- Enable Row Level Security
ALTER TABLE cuentas_por_cobrar ENABLE ROW LEVEL SECURITY;
ALTER TABLE facturas_cliente ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagos_cliente ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagos_unidades_detalle ENABLE ROW LEVEL SECURITY;

-- RLS Policies for cuentas_por_cobrar
CREATE POLICY "Authenticated users can view cuentas por cobrar"
  ON cuentas_por_cobrar FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Editors and admins can insert cuentas por cobrar"
  ON cuentas_por_cobrar FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  );

CREATE POLICY "Editors and admins can update cuentas por cobrar"
  ON cuentas_por_cobrar FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  );

CREATE POLICY "Only admins can delete cuentas por cobrar"
  ON cuentas_por_cobrar FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- RLS Policies for facturas_cliente
CREATE POLICY "Authenticated users can view facturas cliente"
  ON facturas_cliente FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Editors and admins can insert facturas cliente"
  ON facturas_cliente FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  );

CREATE POLICY "Editors and admins can update facturas cliente"
  ON facturas_cliente FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  );

-- RLS Policies for pagos_cliente
CREATE POLICY "Authenticated users can view pagos cliente"
  ON pagos_cliente FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Editors and admins can insert pagos cliente"
  ON pagos_cliente FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  );

CREATE POLICY "Editors and admins can update pagos cliente"
  ON pagos_cliente FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  );

-- RLS Policies for pagos_unidades_detalle
CREATE POLICY "Authenticated users can view pagos unidades detalle"
  ON pagos_unidades_detalle FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Editors and admins can insert pagos unidades detalle"
  ON pagos_unidades_detalle FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  );

CREATE POLICY "Editors and admins can update pagos unidades detalle"
  ON pagos_unidades_detalle FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol IN ('EDITOR', 'ADMIN')
    )
  );

-- Function to generate cuentas por cobrar for active monthly contracts
CREATE OR REPLACE FUNCTION generar_cuotas_contratos(
  p_anio int,
  p_mes int,
  p_meses_adelante int DEFAULT 0
)
RETURNS TABLE (
  contratos_procesados int,
  cuotas_generadas int,
  cuotas_existentes int
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_contratos_count int := 0;
  v_cuotas_generadas int := 0;
  v_cuotas_existentes int := 0;
  v_contrato RECORD;
  v_mes_actual int;
  v_anio_actual int;
  v_fecha_vencimiento date;
  v_cuenta_existe boolean;
BEGIN
  -- Process each active monthly contract
  FOR v_contrato IN
    SELECT 
      cs.id as contrato_id,
      cs.cliente_id,
      cs.servicio_id,
      cs.fecha_inicio,
      cs.fecha_fin,
      cs.duracion_meses,
      cs.precio_acordado,
      cs.moneda,
      cs.forma_cobro
    FROM contratos_servicios cs
    WHERE cs.estado = 'ACTIVO'
      AND cs.periodicidad = 'MENSUAL'
  LOOP
    v_contratos_count := v_contratos_count + 1;
    
    -- Generate for requested months
    FOR i IN 0..p_meses_adelante LOOP
      v_mes_actual := p_mes + i;
      v_anio_actual := p_anio;
      
      -- Adjust year if month overflows
      WHILE v_mes_actual > 12 LOOP
        v_mes_actual := v_mes_actual - 12;
        v_anio_actual := v_anio_actual + 1;
      END LOOP;
      
      -- Check if contract is active for this period
      IF v_contrato.fecha_inicio <= make_date(v_anio_actual, v_mes_actual, 1) THEN
        -- Check if contract has ended
        IF v_contrato.fecha_fin IS NULL OR 
           v_contrato.fecha_fin >= make_date(v_anio_actual, v_mes_actual, 1) THEN
          
          -- Calculate due date (last day of month)
          v_fecha_vencimiento := (make_date(v_anio_actual, v_mes_actual, 1) + interval '1 month - 1 day')::date;
          
          -- Check if cuenta already exists
          SELECT EXISTS(
            SELECT 1 FROM cuentas_por_cobrar
            WHERE contrato_id = v_contrato.contrato_id
              AND periodo_anio = v_anio_actual
              AND periodo_mes = v_mes_actual
          ) INTO v_cuenta_existe;
          
          IF NOT v_cuenta_existe THEN
            -- Create cuenta por cobrar
            INSERT INTO cuentas_por_cobrar (
              contrato_id,
              cliente_id,
              servicio_id,
              periodo_anio,
              periodo_mes,
              fecha_vencimiento,
              importe,
              moneda,
              estado,
              creado_por
            ) VALUES (
              v_contrato.contrato_id,
              v_contrato.cliente_id,
              v_contrato.servicio_id,
              v_anio_actual,
              v_mes_actual,
              v_fecha_vencimiento,
              CASE WHEN v_contrato.forma_cobro IN ('DINERO', 'MIXTO') THEN v_contrato.precio_acordado ELSE NULL END,
              v_contrato.moneda,
              'PENDIENTE',
              auth.uid()
            );
            
            v_cuotas_generadas := v_cuotas_generadas + 1;
          ELSE
            v_cuotas_existentes := v_cuotas_existentes + 1;
          END IF;
        END IF;
      END IF;
    END LOOP;
  END LOOP;
  
  RETURN QUERY SELECT v_contratos_count, v_cuotas_generadas, v_cuotas_existentes;
END;
$$;
