/*
  # Agregar columna forma_pago a pedidos

  1. Propósito
    - Agregar columna `forma_pago` a la tabla `pedidos` para registrar el método de pago PREVISTO/PLANEADO
    - Esta columna es independiente de `metodo_pago` que se usa cuando el pago es ejecutado
    
  2. Diferencia entre forma_pago y metodo_pago
    - `forma_pago`: Método de pago previsto o planeado (puede estar seteado aunque no haya pago ejecutado)
    - `metodo_pago`: Método de pago real usado cuando se ejecuta el pago (se setea al crear registro en pedido_pagos)

  3. Cambios
    - Agregar columna `forma_pago` (nullable) con valores permitidos
    - Constraint: TRANSFERENCIA, EFECTIVO, TARJETA_CREDITO, TARJETA_REGALOS, MERCADOPAGO, OTRO

  4. Notas
    - La columna es nullable porque un pedido en estado BORRADOR puede no tener forma de pago definida
    - No afecta el flujo de estados ni los triggers existentes
*/

-- Agregar columna forma_pago
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pedidos' AND column_name = 'forma_pago'
  ) THEN
    ALTER TABLE pedidos ADD COLUMN forma_pago text;
  END IF;
END $$;

-- Agregar constraint para valores permitidos
ALTER TABLE pedidos DROP CONSTRAINT IF EXISTS pedidos_forma_pago_check;
ALTER TABLE pedidos ADD CONSTRAINT pedidos_forma_pago_check 
  CHECK (forma_pago IN ('TRANSFERENCIA', 'EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_REGALOS', 'MERCADOPAGO', 'OTRO'));
