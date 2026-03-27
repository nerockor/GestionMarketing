/*
  # Reemplazar Foreign Keys de auth.users por users_profile

  ## Resumen
  Esta migración reemplaza las foreign keys existentes que apuntan a `auth.users` 
  por nuevas foreign keys que apuntan a `users_profile`. Esto permite hacer joins
  con users_profile para obtener información adicional del usuario (nombre, rol, etc).

  ## 1. Foreign Keys Reemplazadas
  
  ### pedidos
  - Elimina: pedidos_creado_por_fkey (auth.users)
  - Elimina: pedidos_actualizado_por_fkey (auth.users)
  - Crea: pedidos_creado_por_profile_fkey (users_profile)
  - Crea: pedidos_actualizado_por_profile_fkey (users_profile)
  
  ### proveedores
  - Elimina: proveedores_creado_por_fkey (auth.users)
  - Elimina: proveedores_actualizado_por_fkey (auth.users)
  - Crea: proveedores_creado_por_profile_fkey (users_profile)
  - Crea: proveedores_actualizado_por_profile_fkey (users_profile)

  ## 2. Índices
  - Índices en campos creado_por y actualizado_por para mejorar performance de joins

  ## 3. Notas Importantes
  - Las foreign keys son DEFERRABLE INITIALLY DEFERRED para permitir transacciones complejas
  - Se valida que users_profile.id exista antes de permitir la inserción
  - Los índices mejoran significativamente el rendimiento de los joins
  - Como users_profile.id apunta a auth.users.id, la integridad referencial se mantiene
*/

-- Eliminar FK existentes de pedidos que apuntan a auth.users
ALTER TABLE public.pedidos
  DROP CONSTRAINT IF EXISTS pedidos_creado_por_fkey;

ALTER TABLE public.pedidos
  DROP CONSTRAINT IF EXISTS pedidos_actualizado_por_fkey;

-- Eliminar FK existentes de proveedores que apuntan a auth.users
ALTER TABLE public.proveedores
  DROP CONSTRAINT IF EXISTS proveedores_creado_por_fkey;

ALTER TABLE public.proveedores
  DROP CONSTRAINT IF EXISTS proveedores_actualizado_por_fkey;

-- Crear nuevas FK para pedidos que apuntan a users_profile
ALTER TABLE public.pedidos
  ADD CONSTRAINT pedidos_creado_por_profile_fkey
  FOREIGN KEY (creado_por) REFERENCES public.users_profile(id)
  ON DELETE SET NULL
  DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE public.pedidos
  ADD CONSTRAINT pedidos_actualizado_por_profile_fkey
  FOREIGN KEY (actualizado_por) REFERENCES public.users_profile(id)
  ON DELETE SET NULL
  DEFERRABLE INITIALLY DEFERRED;

-- Crear nuevas FK para proveedores que apuntan a users_profile
ALTER TABLE public.proveedores
  ADD CONSTRAINT proveedores_creado_por_profile_fkey
  FOREIGN KEY (creado_por) REFERENCES public.users_profile(id)
  ON DELETE SET NULL
  DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE public.proveedores
  ADD CONSTRAINT proveedores_actualizado_por_profile_fkey
  FOREIGN KEY (actualizado_por) REFERENCES public.users_profile(id)
  ON DELETE SET NULL
  DEFERRABLE INITIALLY DEFERRED;

-- Índices para mejorar performance de joins
CREATE INDEX IF NOT EXISTS idx_pedidos_creado_por ON public.pedidos(creado_por);
CREATE INDEX IF NOT EXISTS idx_pedidos_actualizado_por ON public.pedidos(actualizado_por);
CREATE INDEX IF NOT EXISTS idx_proveedores_creado_por ON public.proveedores(creado_por);
CREATE INDEX IF NOT EXISTS idx_proveedores_actualizado_por ON public.proveedores(actualizado_por);
