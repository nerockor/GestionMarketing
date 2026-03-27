# Gastos y Compras Marketing - COMPLETO ✅

Sistema interno de gestión de gastos y compras del área de Marketing.

## Stack Tecnológico

- **Frontend**: React + TypeScript + Tailwind CSS + Vite
- **Backend/DB**: Supabase (PostgreSQL + Auth + Storage)
- **Routing**: React Router v6
- **Charts**: Recharts
- **CSV**: PapaParse

## Estado Actual - COMPLETO ✅

### Etapa 1 - Completada ✅
- ✅ Base de datos completa con RLS (Row Level Security)
- ✅ Sistema de autenticación con Supabase Auth
- ✅ Sistema de roles (ADMIN, EDITOR, VIEWER)
- ✅ Layout responsive con sidebar y topbar
- ✅ Rutas protegidas con guards de autenticación y rol
- ✅ Storage bucket para comprobantes
- ✅ Triggers automáticos para cálculos
- ✅ Auditoría básica (tabla audit_log)

### Etapa 2 - Completada ✅
- ✅ CRUD completo de Proveedores con búsqueda y filtros
- ✅ CRUD completo de Categorías (solo ADMIN)
- ✅ Paginación en tablas
- ✅ Validaciones en formularios
- ✅ Manejo de estados (loading, error, empty)
- ✅ Soft delete (activar/desactivar)
- ✅ Auditoría automática en todas las operaciones
- ✅ Permisos por rol en UI y DB (RLS)
- ✅ Manejo de errores (ej: nombre único en categorías)

### Etapa 3 - Completada ✅
- ✅ CRUD completo de Pedidos con cabecera e ítems múltiples
- ✅ Filtros avanzados (fecha, proveedor, categoría, estado, tipo, moneda, adjuntos)
- ✅ Exportación CSV de pedidos con filtros aplicados
- ✅ Gestión de adjuntos (upload, visualización, eliminación)
- ✅ Storage de archivos en Supabase (comprobantes)
- ✅ Importación masiva CSV con normalización de datos
- ✅ Creación automática de proveedores en importación
- ✅ Dashboard con KPIs (gasto mes, últimos 30 días, pedidos, ticket promedio)
- ✅ Gráficos interactivos (Recharts): por mes, proveedor, categoría, tipo
- ✅ Selector de moneda en dashboard (ARS/USD)
- ✅ Formulario completo de pedidos con:
  - Creación rápida de proveedores
  - Tabla editable de items con cálculo automático
  - Warning para items incompletos
  - Estados: Borrador/Confirmado/Anulado
- ✅ Acciones de ADMIN: Anular, Soft Delete, Restaurar pedidos

### Estructura de la Base de Datos

#### Tablas Principales

1. **users_profile** - Perfiles de usuario con roles
2. **categorias** - Categorías de gastos (Merch, Impresiones, Eventos, etc.)
3. **proveedores** - Información de proveedores
4. **pedidos** - Registro de compras/gastos
5. **pedido_items** - Ítems de cada pedido
6. **adjuntos** - Archivos vinculados a pedidos
7. **audit_log** - Registro de auditoría

#### Sistema de Roles

- **ADMIN**: Acceso completo, gestión de usuarios, soft delete
- **EDITOR**: Crear y editar registros (no gestiona usuarios)
- **VIEWER**: Solo lectura

#### Automatización

- Cálculo automático de `subtotal` en items (cantidad × precio_unitario)
- Recálculo automático de `total_calculado` en pedidos
- RLS habilitado en todas las tablas

## Configuración Inicial

### 1. Crear Usuario Administrador

Para comenzar, necesitas crear tu primer usuario ADMIN directamente en Supabase:

#### Opción A: Desde Supabase Dashboard

1. Ve a **Authentication** > **Users** en tu dashboard de Supabase
2. Clic en "Add User" > "Create new user"
3. Ingresa email y contraseña
4. Copia el UUID del usuario creado

5. Ve a **SQL Editor** y ejecuta:

```sql
INSERT INTO users_profile (id, nombre, email, rol)
VALUES (
  'UUID_DEL_USUARIO_COPIADO',
  'Tu Nombre',
  'tu@email.com',
  'ADMIN'
);
```

#### Opción B: Usando SQL directamente

```sql
-- Crear usuario en auth.users (Supabase lo hace automáticamente, pero si necesitas hacerlo manual):
-- Luego crear el perfil:
INSERT INTO users_profile (id, nombre, email, rol)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'tu@email.com'),
  'Tu Nombre',
  'tu@email.com',
  'ADMIN'
);
```

### 2. Crear Usuarios Adicionales

Una vez que tengas un ADMIN, podrás crear más usuarios:

1. Crea el usuario en **Authentication** > **Users**
2. Como ADMIN, ejecuta en SQL Editor:

```sql
INSERT INTO users_profile (id, nombre, email, rol)
VALUES (
  'UUID_DEL_NUEVO_USUARIO',
  'Nombre del Usuario',
  'email@ejemplo.com',
  'EDITOR' -- o 'VIEWER'
);
```

## Instalación y Ejecución

```bash
# Instalar dependencias
npm install

# Modo desarrollo
npm run dev

# Build para producción
npm run build

# Preview de producción
npm run preview
```

## Uso Rápido

### 1. Login
- Usuario: `admin@test.com`
- Contraseña: `admin123`

### 2. Flujo Típico

**Configuración inicial (ADMIN)**:
1. Ir a `/configuracion`
2. Agregar categorías personalizadas si es necesario
3. Ir a `/proveedores`
4. Agregar proveedores principales

**Crear pedido**:
1. Ir a `/pedidos`
2. Clic en "Nuevo Pedido"
3. Completar datos de cabecera
4. Agregar items (producto, cantidad, precio)
5. Guardar pedido
6. Subir adjuntos (facturas, remitos)

**Importación masiva**:
1. Ir a `/importar`
2. Subir CSV o pegar datos
3. Revisar preview
4. Confirmar importación
5. Ver resumen de resultados

**Dashboard**:
1. Ir a `/dashboard`
2. Seleccionar moneda (ARS/USD)
3. Ver KPIs y gráficos actualizados
4. Analizar gastos por proveedor, categoría, mes

**Exportar datos**:
1. Ir a `/pedidos`
2. Aplicar filtros deseados
3. Clic en "Exportar CSV"
4. Descargar archivo con datos filtrados

## Variables de Entorno

Las variables de Supabase ya están configuradas en `.env`:

```env
VITE_SUPABASE_URL=tu_url
VITE_SUPABASE_ANON_KEY=tu_anon_key
```

## Rutas Disponibles

- `/login` - Página de inicio de sesión
- `/dashboard` - **Dashboard con métricas y gráficos (FUNCIONAL)** ✅
  - KPIs: Gasto mes actual, últimos 30 días, pedidos del mes, ticket promedio
  - Gráfico de línea: Gasto por mes (últimos 12 meses)
  - Gráfico de barras: Top 10 proveedores
  - Gráfico circular: Gasto por categoría
  - Gráfico de barras: Gasto por tipo de comprobante
  - Selector de moneda (ARS/USD)
- `/proveedores` - **Gestión de proveedores (FUNCIONAL)** ✅
  - Tabla con búsqueda por nombre, contacto, email, CUIT
  - Filtro por estado (activo/inactivo)
  - Paginación (10 por página)
  - Crear/Editar proveedores (EDITOR/ADMIN)
  - Activar/Desactivar (solo ADMIN)
  - Campos: nombre, contacto, teléfono, email, CUIT, dirección, notas
- `/pedidos` - **Gestión de pedidos (FUNCIONAL)** ✅
  - Lista con búsqueda y filtros avanzados
  - Filtros: fecha, proveedor, categoría, tipo comprobante, estado, moneda, con/sin adjuntos
  - Paginación (15 por página)
  - Exportar CSV con filtros aplicados
  - Ver/Editar pedidos
  - Acciones ADMIN: Anular, Eliminar (soft), Restaurar
- `/pedidos/nuevo` - **Crear nuevo pedido (FUNCIONAL)** ✅
  - Formulario completo de cabecera
  - Tabla editable de items con cálculo automático
  - Creación rápida de proveedores
  - Warning para items incompletos
- `/pedidos/:id` - **Ver/Editar pedido (FUNCIONAL)** ✅
  - Edición de cabecera e items
  - Gestión de adjuntos (upload, ver, eliminar)
  - Drag & drop de archivos
  - Tipos de adjunto: Factura, Remito, Otro
- `/importar` - **Importación masiva CSV (FUNCIONAL)** ✅
  - Upload de archivo CSV o pegar texto
  - Preview de datos (20 primeras filas)
  - Normalización automática de precios y fechas
  - Creación automática de proveedores no existentes
  - Resumen de importación (éxitos, errores, warnings)
  - Auditoría de importaciones
- `/configuracion` - **Configuración del sistema (solo ADMIN, FUNCIONAL)** ✅
  - **Tab Categorías**: CRUD completo con búsqueda y filtros
  - **Tab Usuarios**: Preparado para futura expansión

## Seguridad

### Row Level Security (RLS)

Todas las tablas tienen RLS habilitado con políticas específicas:

- **VIEWER**: Solo lectura en todas las tablas
- **EDITOR**: Lectura + Crear/Editar (no puede gestionar usuarios ni hacer soft delete)
- **ADMIN**: Acceso completo incluyendo gestión de roles y soft delete

### Storage

El bucket `comprobantes` está configurado con:
- Acceso privado
- Límite de 5MB por archivo
- Formatos permitidos: PDF, JPG, JPEG, PNG, WEBP
- Solo EDITOR y ADMIN pueden subir/eliminar
- Todos los autenticados pueden ver

## Funcionalidades Implementadas

### Dashboard

**Acceso**: Todos los usuarios autenticados

**Características**:
- 4 KPIs principales con iconos y colores distintivos
- Selector de moneda global (ARS/USD) que actualiza todos los gráficos
- Gráfico de línea: Evolución del gasto mensual (últimos 12 meses)
- Gráfico de barras horizontal: Top 10 proveedores por gasto
- Gráfico circular (pie): Distribución de gasto por categoría con porcentajes
- Gráfico de barras: Distribución por tipo de comprobante
- Todos los gráficos son interactivos con tooltips
- Actualización en tiempo real según la moneda seleccionada

### Gestión de Pedidos

**Acceso**: VIEWER (lectura), EDITOR/ADMIN (escritura)

**Lista de Pedidos**:
- Tabla con paginación (15 registros por página)
- Búsqueda en tiempo real (proveedor, categoría, número, observaciones)
- Panel de filtros avanzados con 8 criterios:
  - Rango de fechas (desde/hasta)
  - Proveedor (select)
  - Categoría (select)
  - Tipo de comprobante (Factura A/B, Remito, Efectivo)
  - Estado (Borrador, Confirmado, Anulado)
  - Moneda (ARS, USD)
  - Con/Sin adjuntos
- Exportación CSV con filtros aplicados
- Vista de columnas: Fecha, Proveedor, Categoría, Comprobante, Total, Estado
- Acciones por fila: Ver/Editar (todos), Anular/Eliminar/Restaurar (ADMIN)
- Badges de color según estado del pedido

**Formulario de Pedidos**:
- Cabecera completa con todos los campos:
  - Fecha de compra (date picker)
  - Proveedor (select + botón crear rápido)
  - Categoría (select)
  - Tipo comprobante, Nro comprobante
  - Forma de pago, Moneda
  - Estado, Observaciones
- Tabla editable de items:
  - Producto, Cantidad, Precio unitario, Subtotal (auto), Notas
  - Botón "Agregar item"
  - Botón eliminar por fila
  - Cálculo automático de subtotales y total general
  - Warning visual si hay items sin precio
- Creación rápida de proveedores:
  - Modal compacto para crear proveedor al vuelo
  - Se agrega automáticamente a la lista
  - Nota de auditoría "Creado desde pedido"
- Validaciones en tiempo real:
  - Proveedor y categoría obligatorios
  - Al menos un item con producto
  - Formato de números y fechas
- Sección de adjuntos (solo en edición):
  - Lista de archivos cargados con metadata
  - Preview de información (nombre, tipo, fecha)
  - Botón ver (abre en nueva pestaña)
  - Botón eliminar (EDITOR/ADMIN)
  - Modal para subir nuevos archivos
- Estados de guardado con feedback visual
- Botones de acción: Cancelar, Guardar pedido

**Gestión de Adjuntos**:
- Upload drag & drop de archivos
- Tipos soportados: PDF, JPG, JPEG, PNG, WEBP
- Límite de 5MB por archivo
- Selector de tipo: Factura, Remito, Otro
- Almacenamiento en Supabase Storage bucket "comprobantes"
- URLs firmadas para acceso seguro
- Eliminación de archivo del storage al borrar adjunto
- Validaciones de formato y tamaño

### Importación CSV

**Acceso**: EDITOR/ADMIN

**Características**:
- 3 pasos: Upload → Preview → Resultado
- Múltiples métodos de entrada:
  - Upload de archivo CSV
  - Pegar texto/tabla directamente
- Mapeo flexible de columnas:
  - Producto, Proveedor, Cantidad, Precio, Fecha, Notas
  - Acepta variaciones de nombres de columnas
- Normalización inteligente:
  - Precios: Soporta formatos "$ 4,174.90", "4174.90", "4.174,90"
  - Fechas: Parsea formato dd/mm/yyyy automáticamente
  - Moneda: Default ARS si no se especifica
- Creación automática de proveedores no existentes
- Preview de datos (primeras 20 filas)
- Advertencias informativas:
  - Precios que no se pudieron parsear
  - Proveedores creados automáticamente
- Resumen final:
  - Contador de éxitos y errores
  - Lista completa de advertencias
  - Opciones: Importar más o Ver pedidos
- Auditoría: Cada importación genera registro con acción=IMPORT
- Manejo robusto de errores por fila

### Gestión de Proveedores

**Acceso**: VIEWER (lectura), EDITOR/ADMIN (escritura)

**Características**:
- Tabla con paginación (10 registros por página)
- Búsqueda en tiempo real (nombre, contacto, email, CUIT)
- Filtro por estado (Activo/Inactivo/Todos)
- Modal para crear/editar con validaciones
- Soft delete: activar/desactivar (solo ADMIN)
- Campos: nombre*, contacto, teléfono, email, CUIT, dirección, notas
- Auditoría automática en CREATE/UPDATE
- Estados de carga y manejo de errores
- Vista de última actualización por fila

### Gestión de Categorías

**Acceso**: Solo ADMIN

**Características**:
- Tabla con búsqueda en tiempo real
- Filtro por estado (Activa/Inactiva/Todas)
- Modal para crear/editar con validaciones
- Nombre único (validación en cliente y servidor)
- Soft delete: activar/desactivar
- Auditoría automática en CREATE/UPDATE
- Estados de carga y manejo de errores
- Categorías predefinidas del sistema
- Integrada en tab de Configuración

### Sistema de Permisos

**VIEWER**:
- Ver dashboard con todos los gráficos
- Ver listados de proveedores, categorías y pedidos
- Ver detalle de pedidos (solo lectura)
- No puede crear, editar ni cambiar estados
- No puede subir/eliminar adjuntos

**EDITOR**:
- Todo lo de VIEWER
- Crear y editar proveedores y pedidos
- Subir y eliminar adjuntos
- Importar CSV
- No puede activar/desactivar proveedores
- No puede anular/eliminar pedidos
- No puede acceder a configuración (categorías)

**ADMIN**:
- Acceso completo a todas las funcionalidades
- Gestionar categorías
- Activar/desactivar proveedores y categorías
- Anular pedidos (cambio de estado)
- Soft delete de pedidos (marcar eliminado=true)
- Restaurar pedidos eliminados
- Acceso a todas las configuraciones
- Ver todas las auditorías

## Estado del Proyecto

Este proyecto está **COMPLETO** y listo para uso en producción. Todas las funcionalidades principales han sido implementadas:

✅ Sistema de autenticación y roles
✅ Gestión completa de proveedores
✅ Gestión completa de categorías
✅ CRUD de pedidos con items múltiples
✅ Adjuntos y storage de comprobantes
✅ Importación masiva CSV
✅ Dashboard con KPIs y gráficos interactivos
✅ Exportación CSV
✅ Auditoría completa
✅ Permisos por rol en UI y DB

## Posibles Mejoras Futuras

- Gestión de usuarios desde la UI (crear, editar, cambiar roles)
- Exportación de reportes a PDF
- Filtros guardados y vistas personalizadas
- Notificaciones por email
- Historial de cambios visual en auditoría
- Dashboard personalizable por usuario
- Integración con sistemas de facturación
- App móvil

## Notas Técnicas

### Triggers SQL

- `trigger_calcular_subtotal`: Calcula automáticamente el subtotal de cada item
- `trigger_recalcular_total_*`: Recalcula el total del pedido cuando cambian sus items

### Categorías Predefinidas

El sistema viene con estas categorías por defecto:
- Merch
- Impresiones/Flyers
- Regalos/Promos
- Logística
- Eventos
- Suscripciones
- Otros

### Tipos y Enumeraciones

- **Tipos de Comprobante**: FACTURA_A, FACTURA_B, REMITO, EFECTIVO
- **Formas de Pago**: TRANSFERENCIA, TARJETA, EFECTIVO, MERCADOPAGO, OTRO
- **Monedas**: ARS, USD
- **Estados de Pedido**: BORRADOR, CONFIRMADO, ANULADO
- **Tipos de Adjunto**: FACTURA, REMITO, OTRO

## Soporte

Para más información o problemas, contacta al administrador del sistema.
