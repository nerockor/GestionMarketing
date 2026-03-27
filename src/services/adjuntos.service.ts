import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Adjunto = Database['public']['Tables']['adjuntos']['Row'];
type AdjuntoInsert = Database['public']['Tables']['adjuntos']['Insert'];

const BUCKET_NAME = 'comprobantes';

export const adjuntosService = {
  async upload(pedidoId: string, file: File, tipo: 'FACTURA' | 'REMITO' | 'OTRO') {
    const { data: { user } } = await supabase.auth.getUser();

    const fileExt = file.name.split('.').pop();
    const fileName = `${pedidoId}/${Date.now()}.${fileExt}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data: adjuntoData, error: adjuntoError } = await supabase
      .from('adjuntos')
      .insert({
        pedido_id: pedidoId,
        nombre_archivo: file.name,
        storage_path: uploadData.path,
        tipo,
        creado_por: user?.id,
      })
      .select()
      .single();

    if (adjuntoError) {
      await supabase.storage.from(BUCKET_NAME).remove([uploadData.path]);
      throw adjuntoError;
    }

    return adjuntoData as Adjunto;
  },

  async getByPedido(pedidoId: string) {
    const { data, error } = await supabase
      .from('adjuntos')
      .select('*')
      .eq('pedido_id', pedidoId)
      .order('creado_en', { ascending: false });

    if (error) throw error;
    return data as Adjunto[];
  },

  async delete(id: string) {
    const { data: adjunto, error: fetchError } = await supabase
      .from('adjuntos')
      .select('storage_path')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    const { error: deleteError } = await supabase
      .from('adjuntos')
      .delete()
      .eq('id', id);

    if (deleteError) throw deleteError;

    await supabase.storage.from(BUCKET_NAME).remove([adjunto.storage_path]);
  },

  async getPublicUrl(storagePath: string) {
    const { data } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(storagePath);

    return data.publicUrl;
  },

  async getSignedUrl(storagePath: string, expiresIn: number = 3600) {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(storagePath, expiresIn);

    if (error) throw error;
    return data.signedUrl;
  },
};
