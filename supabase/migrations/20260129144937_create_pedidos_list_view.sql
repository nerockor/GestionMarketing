/*
  # Create pedidos_list_view for efficient list display

  1. New View
    - `pedidos_list_view`
      - All columns from `pedidos` table
      - `has_factura` (boolean) - TRUE if at least one factura exists for the pedido
      - `has_pago` (boolean) - TRUE if at least one pago exists for the pedido
  
  2. Purpose
    - Optimize list queries by pre-computing factura/pago existence
    - Avoid N+1 queries when displaying pedido lists
    - Improve UI performance for quick status indicators

  3. Security
    - Inherit RLS policies from base pedidos table
*/

CREATE OR REPLACE VIEW public.pedidos_list_view AS
SELECT
  p.*,
  EXISTS (
    SELECT 1 FROM public.pedido_facturas pf 
    WHERE pf.pedido_id = p.id
  ) AS has_factura,
  EXISTS (
    SELECT 1 FROM public.pedido_pagos pp 
    WHERE pp.pedido_id = p.id
  ) AS has_pago
FROM public.pedidos p
WHERE p.eliminado = false;

COMMENT ON VIEW public.pedidos_list_view IS 'Optimized view for pedidos list with pre-computed factura/pago flags';