/*
  # Trigger Automático para Generar Cuentas por Cobrar

  1. Nueva Función
    - `auto_generar_cuenta_cobro(contrato_id)`: Genera automáticamente cuentas por cobrar
      cuando se crea o activa un contrato
      - Para contratos MENSUALES: genera cuenta del mes actual
      - Para contratos ÚNICOS: genera cuenta inmediata
      - Es idempotente (no duplica si ya existe)

  2. Nuevo Trigger
    - Se ejecuta AFTER INSERT/UPDATE en contratos_servicios
    - Solo cuando el estado es ACTIVO
    - Llama automáticamente a la función de generación

  3. Notas Importantes
    - El trigger asegura que siempre haya cuentas por cobrar para contratos activos
    - Los usuarios pueden generar meses adicionales manualmente desde la UI
    - La función respeta el constraint UNIQUE existente
*/

-- Función para generar cuenta por cobrar automáticamente para un contrato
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
  -- Obtener datos del contrato
  SELECT 
    id,
    cliente_id,
    servicio_id,
    periodicidad,
    precio_acordado,
    moneda,
    forma_cobro,
    estado,
    fecha_inicio
  INTO v_contrato
  FROM contratos_servicios
  WHERE id = p_contrato_id;

  -- Solo procesar si el contrato está ACTIVO
  IF v_contrato.estado != 'ACTIVO' THEN
    RETURN;
  END IF;

  -- Determinar período según periodicidad
  IF v_contrato.periodicidad = 'MENSUAL' THEN
    -- Para MENSUAL: generar cuenta del mes actual
    v_anio := EXTRACT(YEAR FROM CURRENT_DATE);
    v_mes := EXTRACT(MONTH FROM CURRENT_DATE);
    
    -- Fecha de vencimiento: último día del mes actual
    v_fecha_vencimiento := (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::date;
    
  ELSIF v_contrato.periodicidad = 'UNICO' THEN
    -- Para ÚNICO: usar el mes de la fecha de inicio del contrato
    v_anio := EXTRACT(YEAR FROM v_contrato.fecha_inicio);
    v_mes := EXTRACT(MONTH FROM v_contrato.fecha_inicio);
    
    -- Fecha de vencimiento: 30 días desde la fecha de inicio
    v_fecha_vencimiento := (v_contrato.fecha_inicio + INTERVAL '30 days')::date;
    
  ELSE
    -- Para otras periodicidades (TRIMESTRAL, SEMESTRAL, ANUAL), no generar automáticamente
    RETURN;
  END IF;

  -- Verificar si ya existe una cuenta para este período
  SELECT EXISTS(
    SELECT 1 FROM cuentas_por_cobrar
    WHERE contrato_id = p_contrato_id
      AND periodo_anio = v_anio
      AND periodo_mes = v_mes
  ) INTO v_cuenta_existe;

  -- Si no existe, crear la cuenta
  IF NOT v_cuenta_existe THEN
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
      p_contrato_id,
      v_contrato.cliente_id,
      v_contrato.servicio_id,
      v_anio,
      v_mes,
      v_fecha_vencimiento,
      CASE 
        WHEN v_contrato.forma_cobro IN ('DINERO', 'MIXTO') THEN v_contrato.precio_acordado 
        ELSE NULL 
      END,
      v_contrato.moneda,
      'PENDIENTE',
      auth.uid()
    );
  END IF;
END;
$$;

-- Trigger para generar cuentas automáticamente al crear/actualizar contratos
CREATE OR REPLACE FUNCTION trigger_auto_generar_cuenta_cobro()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Solo ejecutar si el contrato está ACTIVO
  IF NEW.estado = 'ACTIVO' THEN
    -- Si es INSERT o si cambió de estado a ACTIVO
    IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.estado != 'ACTIVO') THEN
      PERFORM auto_generar_cuenta_cobro(NEW.id);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Crear trigger si no existe
DROP TRIGGER IF EXISTS trigger_contrato_generar_cuenta ON contratos_servicios;

CREATE TRIGGER trigger_contrato_generar_cuenta
  AFTER INSERT OR UPDATE ON contratos_servicios
  FOR EACH ROW
  EXECUTE FUNCTION trigger_auto_generar_cuenta_cobro();

-- Generar cuentas para contratos ACTIVOS existentes que no tengan cuentas
DO $$
DECLARE
  v_contrato RECORD;
BEGIN
  FOR v_contrato IN 
    SELECT DISTINCT cs.id
    FROM contratos_servicios cs
    WHERE cs.estado = 'ACTIVO'
      AND NOT EXISTS (
        SELECT 1 FROM cuentas_por_cobrar cpc
        WHERE cpc.contrato_id = cs.id
      )
  LOOP
    PERFORM auto_generar_cuenta_cobro(v_contrato.id);
  END LOOP;
END $$;
