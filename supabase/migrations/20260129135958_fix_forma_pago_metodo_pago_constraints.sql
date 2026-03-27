/*
  # Corregir constraints de forma_pago y metodo_pago

  1. Propósito
    - Diferenciar claramente forma_pago (método previsto) y metodo_pago (método real ejecutado)
    - Agregar MERCADOPAGO a ambas columnas
    - Asegurar que ambas columnas tengan los mismos valores permitidos

  2. Diferencias conceptuales
    - `forma_pago`: Método de pago PREVISTO/PLANEADO (se setea manualmente en el pedido)
    - `metodo_pago`: Método de pago REAL usado cuando se ejecuta el pago (se setea automáticamente desde pedido_pagos)

  3. Cambios
    - Actualizar constraint de forma_pago para incluir MERCADOPAGO
    - Actualizar constraint de metodo_pago para incluir MERCADOPAGO
    - Mantener ambas columnas como nullable

  4. Valores permitidos
    - TRANSFERENCIA, EFECTIVO, TARJETA_CREDITO, TARJETA_REGALOS, MERCADOPAGO, OTRO
*/

-- Actualizar constraint de forma_pago
ALTER TABLE pedidos DROP CONSTRAINT IF EXISTS pedidos_forma_pago_check;
ALTER TABLE pedidos ADD CONSTRAINT pedidos_forma_pago_check 
  CHECK (forma_pago IN ('TRANSFERENCIA', 'EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_REGALOS', 'MERCADOPAGO', 'OTRO'));

-- Actualizar constraint de metodo_pago
ALTER TABLE pedidos DROP CONSTRAINT IF EXISTS pedidos_metodo_pago_check;
ALTER TABLE pedidos ADD CONSTRAINT pedidos_metodo_pago_check 
  CHECK (metodo_pago IN ('TRANSFERENCIA', 'EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_REGALOS', 'MERCADOPAGO', 'OTRO'));

-- Actualizar constraint de pedido_pagos para incluir MERCADOPAGO
ALTER TABLE pedido_pagos DROP CONSTRAINT IF EXISTS pedido_pagos_metodo_pago_check;
ALTER TABLE pedido_pagos ADD CONSTRAINT pedido_pagos_metodo_pago_check 
  CHECK (metodo_pago IN ('TRANSFERENCIA', 'EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_REGALOS', 'MERCADOPAGO', 'OTRO'));
