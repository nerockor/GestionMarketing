import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Categoria = Database['public']['Tables']['categorias']['Row'];
type CategoriaInsert = Database['public']['Tables']['categorias']['Insert'];
type CategoriaUpdate = Database['public']['Tables']['categorias']['Update'];

export const categoriasService = {
  async getAll(filters?: { search?: string; activa?: boolean | null }) {
    let query = supabase
      .from('categorias')
      .select('*')
      .order('nombre', { ascending: true });

    if (filters?.search) {
      query = query.ilike('nombre', `%${filters.search}%`);
    }

    if (filters?.activa !== undefined && filters?.activa !== null) {
      query = query.eq('activa', filters.activa);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data as Categoria[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('categorias')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as Categoria | null;
  },

  async create(categoria: Omit<CategoriaInsert, 'id' | 'creado_en'>) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('categorias')
      .insert(categoria)
      .select()
      .single();

    if (error) throw error;

    await supabase.from('audit_log').insert({
      entidad: 'categorias',
      entidad_id: data.id,
      accion: 'CREATE',
      payload: data,
      user_id: user?.id,
    });

    return data as Categoria;
  },

  async update(id: string, categoria: Partial<Omit<CategoriaUpdate, 'id' | 'creado_en'>>) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('categorias')
      .update(categoria)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    await supabase.from('audit_log').insert({
      entidad: 'categorias',
      entidad_id: id,
      accion: 'UPDATE',
      payload: data,
      user_id: user?.id,
    });

    return data as Categoria;
  },

  async toggleActiva(id: string, activa: boolean) {
    return this.update(id, { activa });
  },
};
