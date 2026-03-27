export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Rol = 'ADMIN' | 'EDITOR' | 'VIEWER'

export interface Database {
  public: {
    Tables: {
      users_profile: {
        Row: {
          id: string
          nombre: string
          email: string
          rol: Rol
          profile_id: string | null
          activo: boolean
          ultimo_acceso: string | null
          creado_en: string
        }
        Insert: {
          id: string
          nombre: string
          email: string
          rol: Rol
          profile_id?: string | null
          activo?: boolean
          ultimo_acceso?: string | null
          creado_en?: string
        }
        Update: {
          id?: string
          nombre?: string
          email?: string
          rol?: Rol
          profile_id?: string | null
          activo?: boolean
          ultimo_acceso?: string | null
          creado_en?: string
        }
      }
      profiles: {
        Row: {
          id: string
          nombre: string
          descripcion: string | null
          activo: boolean
          creado_en: string
        }
        Insert: {
          id?: string
          nombre: string
          descripcion?: string | null
          activo?: boolean
          creado_en?: string
        }
        Update: {
          id?: string
          nombre?: string
          descripcion?: string | null
          activo?: boolean
          creado_en?: string
        }
      }
      profile_permissions: {
        Row: {
          profile_id: string
          permission_key: string
          allowed: boolean
        }
        Insert: {
          profile_id: string
          permission_key: string
          allowed?: boolean
        }
        Update: {
          profile_id?: string
          permission_key?: string
          allowed?: boolean
        }
      }
      proveedores: {
        Row: {
          id: string
          nombre: string
          contacto_nombre: string | null
          telefono: string | null
          email: string | null
          cuit: string | null
          direccion: string | null
          notas: string | null
          activo: boolean
          creado_en: string
          creado_por: string | null
          actualizado_en: string | null
          actualizado_por: string | null
        }
        Insert: {
          id?: string
          nombre: string
          contacto_nombre?: string | null
          telefono?: string | null
          email?: string | null
          cuit?: string | null
          direccion?: string | null
          notas?: string | null
          activo?: boolean
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
        }
        Update: {
          id?: string
          nombre?: string
          contacto_nombre?: string | null
          telefono?: string | null
          email?: string | null
          cuit?: string | null
          direccion?: string | null
          notas?: string | null
          activo?: boolean
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
        }
      }
      categorias: {
        Row: {
          id: string
          nombre: string
          activa: boolean
          creado_en: string
        }
        Insert: {
          id?: string
          nombre: string
          activa?: boolean
          creado_en?: string
        }
        Update: {
          id?: string
          nombre?: string
          activa?: boolean
          creado_en?: string
        }
      }
      pedidos: {
        Row: {
          id: string
          fecha_compra: string
          proveedor_id: string | null
          categoria_id: string
          tipo_comprobante: string
          nro_comprobante: string | null
          metodo_pago: string | null
          moneda: string
          observaciones: string | null
          total_calculado: number
          estado: string
          eliminado: boolean
          creado_en: string
          creado_por: string | null
          actualizado_en: string | null
          actualizado_por: string | null
          estado_recepcion: string
          fecha_factura: string | null
          nro_factura: string | null
          fecha_pago: string | null
          forma_pago: string | null
        }
        Insert: {
          id?: string
          fecha_compra: string
          proveedor_id?: string | null
          categoria_id: string
          tipo_comprobante: string
          nro_comprobante?: string | null
          metodo_pago?: string | null
          moneda?: string
          observaciones?: string | null
          total_calculado?: number
          estado?: string
          eliminado?: boolean
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
          estado_recepcion?: string
          fecha_factura?: string | null
          nro_factura?: string | null
          fecha_pago?: string | null
          forma_pago?: string | null
        }
        Update: {
          id?: string
          fecha_compra?: string
          proveedor_id?: string | null
          categoria_id?: string
          tipo_comprobante?: string
          nro_comprobante?: string | null
          metodo_pago?: string | null
          moneda?: string
          observaciones?: string | null
          total_calculado?: number
          estado?: string
          eliminado?: boolean
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
          estado_recepcion?: string
          fecha_factura?: string | null
          nro_factura?: string | null
          fecha_pago?: string | null
          forma_pago?: string | null
        }
      }
      pedido_items: {
        Row: {
          id: string
          pedido_id: string
          producto: string
          cantidad: number
          precio_unitario: number | null
          subtotal: number
          notas_item: string | null
        }
        Insert: {
          id?: string
          pedido_id: string
          producto: string
          cantidad: number
          precio_unitario?: number | null
          subtotal?: number
          notas_item?: string | null
        }
        Update: {
          id?: string
          pedido_id?: string
          producto?: string
          cantidad?: number
          precio_unitario?: number | null
          subtotal?: number
          notas_item?: string | null
        }
      }
      adjuntos: {
        Row: {
          id: string
          pedido_id: string
          archivo_url: string | null
          tipo: string
          nombre_archivo: string | null
          creado_en: string
          creado_por: string | null
        }
        Insert: {
          id?: string
          pedido_id: string
          archivo_url?: string | null
          tipo?: string
          nombre_archivo?: string | null
          creado_en?: string
          creado_por?: string | null
        }
        Update: {
          id?: string
          pedido_id?: string
          archivo_url?: string | null
          tipo?: string
          nombre_archivo?: string | null
          creado_en?: string
          creado_por?: string | null
        }
      }
      audit_log: {
        Row: {
          id: string
          entidad: string | null
          entidad_id: string | null
          accion: string | null
          payload: Json | null
          user_id: string | null
          creado_en: string
        }
        Insert: {
          id?: string
          entidad?: string | null
          entidad_id?: string | null
          accion?: string | null
          payload?: Json | null
          user_id?: string | null
          creado_en?: string
        }
        Update: {
          id?: string
          entidad?: string | null
          entidad_id?: string | null
          accion?: string | null
          payload?: Json | null
          user_id?: string | null
          creado_en?: string
        }
      }
      clientes: {
        Row: {
          id: string
          nombre: string
          razon_social: string | null
          cuit: string | null
          contacto_nombre: string | null
          telefono: string | null
          email: string | null
          direccion: string | null
          notas: string | null
          activo: boolean
          creado_en: string
          creado_por: string | null
          actualizado_en: string | null
          actualizado_por: string | null
        }
        Insert: {
          id?: string
          nombre: string
          razon_social?: string | null
          cuit?: string | null
          contacto_nombre?: string | null
          telefono?: string | null
          email?: string | null
          direccion?: string | null
          notas?: string | null
          activo?: boolean
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
        }
        Update: {
          id?: string
          nombre?: string
          razon_social?: string | null
          cuit?: string | null
          contacto_nombre?: string | null
          telefono?: string | null
          email?: string | null
          direccion?: string | null
          notas?: string | null
          activo?: boolean
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
        }
      }
      servicios: {
        Row: {
          id: string
          nombre: string
          descripcion: string | null
          tipo: string
          duracion_meses_default: number
          precio_referencia: number | null
          moneda_default: string
          activo: boolean
          creado_en: string
        }
        Insert: {
          id?: string
          nombre: string
          descripcion?: string | null
          tipo?: string
          duracion_meses_default?: number
          precio_referencia?: number | null
          moneda_default?: string
          activo?: boolean
          creado_en?: string
        }
        Update: {
          id?: string
          nombre?: string
          descripcion?: string | null
          tipo?: string
          duracion_meses_default?: number
          precio_referencia?: number | null
          moneda_default?: string
          activo?: boolean
          creado_en?: string
        }
      }
      contratos_servicios: {
        Row: {
          id: string
          cliente_id: string
          servicio_id: string
          fecha_inicio: string
          fecha_fin: string | null
          duracion_meses: number | null
          periodicidad: string
          precio_acordado: number | null
          moneda: string
          forma_cobro: string
          estado: string
          notas: string | null
          creado_en: string
          creado_por: string | null
          actualizado_en: string | null
          actualizado_por: string | null
        }
        Insert: {
          id?: string
          cliente_id: string
          servicio_id: string
          fecha_inicio: string
          fecha_fin?: string | null
          duracion_meses?: number | null
          periodicidad?: string
          precio_acordado?: number | null
          moneda?: string
          forma_cobro?: string
          estado?: string
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
        }
        Update: {
          id?: string
          cliente_id?: string
          servicio_id?: string
          fecha_inicio?: string
          fecha_fin?: string | null
          duracion_meses?: number | null
          periodicidad?: string
          precio_acordado?: number | null
          moneda?: string
          forma_cobro?: string
          estado?: string
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
        }
      }
      cuentas_por_cobrar: {
        Row: {
          id: string
          contrato_id: string
          cliente_id: string
          servicio_id: string
          periodo_anio: number
          periodo_mes: number
          fecha_vencimiento: string | null
          importe: number | null
          moneda: string
          estado: string
          factura_id: string | null
          pago_id: string | null
          notas: string | null
          creado_en: string
          creado_por: string | null
          actualizado_en: string | null
          actualizado_por: string | null
        }
        Insert: {
          id?: string
          contrato_id: string
          cliente_id: string
          servicio_id: string
          periodo_anio: number
          periodo_mes: number
          fecha_vencimiento?: string | null
          importe?: number | null
          moneda?: string
          estado?: string
          factura_id?: string | null
          pago_id?: string | null
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
        }
        Update: {
          id?: string
          contrato_id?: string
          cliente_id?: string
          servicio_id?: string
          periodo_anio?: number
          periodo_mes?: number
          fecha_vencimiento?: string | null
          importe?: number | null
          moneda?: string
          estado?: string
          factura_id?: string | null
          pago_id?: string | null
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
          actualizado_en?: string | null
          actualizado_por?: string | null
        }
      }
      facturas_cliente: {
        Row: {
          id: string
          cliente_id: string
          fecha_emision: string
          tipo: string
          nro_factura: string | null
          importe: number | null
          moneda: string
          archivo_url: string | null
          notas: string | null
          creado_en: string
          creado_por: string | null
        }
        Insert: {
          id?: string
          cliente_id: string
          fecha_emision: string
          tipo?: string
          nro_factura?: string | null
          importe?: number | null
          moneda?: string
          archivo_url?: string | null
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
        }
        Update: {
          id?: string
          cliente_id?: string
          fecha_emision?: string
          tipo?: string
          nro_factura?: string | null
          importe?: number | null
          moneda?: string
          archivo_url?: string | null
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
        }
      }
      pagos_cliente: {
        Row: {
          id: string
          cliente_id: string
          fecha_pago: string
          metodo: string
          importe_dinero: number | null
          moneda: string
          comprobante_url: string | null
          notas: string | null
          creado_en: string
          creado_por: string | null
        }
        Insert: {
          id?: string
          cliente_id: string
          fecha_pago: string
          metodo?: string
          importe_dinero?: number | null
          moneda?: string
          comprobante_url?: string | null
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
        }
        Update: {
          id?: string
          cliente_id?: string
          fecha_pago?: string
          metodo?: string
          importe_dinero?: number | null
          moneda?: string
          comprobante_url?: string | null
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
        }
      }
      pagos_unidades_detalle: {
        Row: {
          id: string
          pago_id: string
          producto: string
          cantidad_unidades: number
          valor_referencia_unitario: number | null
          notas: string | null
        }
        Insert: {
          id?: string
          pago_id: string
          producto: string
          cantidad_unidades: number
          valor_referencia_unitario?: number | null
          notas?: string | null
        }
        Update: {
          id?: string
          pago_id?: string
          producto?: string
          cantidad_unidades?: number
          valor_referencia_unitario?: number | null
          notas?: string | null
        }
      }
      pedido_facturas: {
        Row: {
          id: string
          pedido_id: string
          tipo: string
          archivo_url: string
          nombre_archivo: string | null
          fecha_factura: string | null
          nro_factura: string | null
          creado_en: string
          creado_por: string | null
        }
        Insert: {
          id?: string
          pedido_id: string
          tipo?: string
          archivo_url: string
          nombre_archivo?: string | null
          fecha_factura?: string | null
          nro_factura?: string | null
          creado_en?: string
          creado_por?: string | null
        }
        Update: {
          id?: string
          pedido_id?: string
          tipo?: string
          archivo_url?: string
          nombre_archivo?: string | null
          fecha_factura?: string | null
          nro_factura?: string | null
          creado_en?: string
          creado_por?: string | null
        }
      }
      pedido_pagos: {
        Row: {
          id: string
          pedido_id: string
          metodo_pago: string
          fecha_pago: string
          importe: number | null
          moneda: string
          comprobante_url: string | null
          notas: string | null
          creado_en: string
          creado_por: string | null
        }
        Insert: {
          id?: string
          pedido_id: string
          metodo_pago: string
          fecha_pago: string
          importe?: number | null
          moneda?: string
          comprobante_url?: string | null
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
        }
        Update: {
          id?: string
          pedido_id?: string
          metodo_pago?: string
          fecha_pago?: string
          importe?: number | null
          moneda?: string
          comprobante_url?: string | null
          notas?: string | null
          creado_en?: string
          creado_por?: string | null
        }
      }
      laboratorios: {
        Row: {
          id: string
          nombre: string
          logo_url: string | null
          contacto_email: string | null
          transfer_disponible: number
          activo: boolean
        }
        Insert: { id?: string; nombre: string; transfer_disponible?: number; activo?: boolean }
        Update: { id?: string; nombre?: string; transfer_disponible?: number; activo?: boolean }
      }
      productos: {
        Row: {
          id: string
          nombre: string
          codigo_interno: string | null
          categoria_id: string | null
          precio_base: number | null
          activo: boolean
        }
        Insert: { id?: string; nombre: string; categoria_id?: string | null; activo?: boolean }
        Update: { id?: string; nombre?: string; categoria_id?: string | null; activo?: boolean }
      }
      ofertas: {
        Row: {
          id: string
          producto_id: string
          laboratorio_id: string
          descuento_porcentaje: number | null
          margen_estimado: number | null
          vigencia_dias: number | null
          estado: 'DRAFT' | 'IN_REVIEW' | 'IN_PROGRESS' | 'READY_TO_DISTRIBUTE' | 'DISTRIBUTION_PENDING' | 'DISTRIBUTED' | 'ACTIVE' | 'COMPLETED' | 'REJECTED'
          creado_por: string
          actualizado_por: string | null
          revisor_id: string | null
          comentario_revision: string | null
          laboratorio_nombre: string | null
          producto_nombre: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          producto_id: string
          laboratorio_id: string
          descuento_porcentaje?: number | null
          margen_estimado?: number | null
          vigencia_dias?: number | null
          estado?: string
          creado_por: string
          actualizado_por?: string | null
          revisor_id?: string | null
          comentario_revision?: string | null
          laboratorio_nombre?: string | null
          producto_nombre?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          producto_id?: string
          laboratorio_id?: string
          descuento_porcentaje?: number | null
          margen_estimado?: number | null
          vigencia_dias?: number | null
          estado?: string
          creado_por?: string
          actualizado_por?: string | null
          revisor_id?: string | null
          comentario_revision?: string | null
          laboratorio_nombre?: string | null
          producto_nombre?: string | null
          updated_at?: string
        }
      }
      ofertas_subtareas: {
        Row: {
          id: string
          oferta_id: string
          nombre: string | null
          descripcion: string | null
          completada: boolean
          archivo_url: string | null
          asignado_a: string | null
        }
        Insert: { id?: string; oferta_id: string; nombre?: string | null; completada?: boolean; archivo_url?: string | null; asignado_a?: string | null }
        Update: { id?: string; oferta_id?: string; nombre?: string | null; completada?: boolean; archivo_url?: string | null; asignado_a?: string | null }
      }
      distribuciones: {
        Row: {
          id: string
          oferta_id: string
          destinatario_id: string | null
          rol: string | null
          estado: string
        }
        Insert: { id?: string; oferta_id: string; destinatario_id?: string | null; rol?: string | null; estado?: string }
        Update: { id?: string; oferta_id?: string; destinatario_id?: string | null; rol?: string | null; estado?: string }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
