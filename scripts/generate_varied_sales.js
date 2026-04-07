import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Manual .env parsing
const envPath = path.resolve(process.cwd(), '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) envVars[key.trim()] = value.trim();
});

const supabaseUrl = envVars.VITE_SUPABASE_URL;
const supabaseAnonKey = envVars.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Error: Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function generateVariedSales() {
  console.log('--- Generando datos de ventas variados para 2025 y 2026 ---');

  // 1. Obtener productos
  const { data: dbProducts, error: prodError } = await supabase
    .from('productos')
    .select('id, nombre, laboratorio_id, precio_base');

  if (prodError || !dbProducts) {
    console.error('Error al buscar productos:', prodError);
    return;
  }

  console.log(`Procesando ${dbProducts.length} productos...`);

  const salesToInsert = [];
  const years = [2025, 2026];
  const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  dbProducts.forEach(prod => {
    // Decidir una tendencia para este producto
    // 0: Crecimiento (Up), 1: Caída (Down), 2: Estable (Neutral)
    const trendType = Math.floor(Math.random() * 3);
    const baseQty = Math.floor(Math.random() * 100) + 20; // 20 a 120 base
    
    years.forEach(year => {
      months.forEach(month => {
        // En 2026 solo generamos hasta Abril (mes actual)
        if (year === 2026 && month > 4) return;

        let multiplier = 1.0;
        
        if (trendType === 0) { // Crecimiento
          multiplier = year === 2026 ? 1.4 : 0.9;
        } else if (trendType === 1) { // Caída
          multiplier = year === 2026 ? 0.6 : 1.1;
        } else { // Estable
          multiplier = 1.0 + (Math.random() * 0.2 - 0.1);
        }

        // Variación aleatoria por mes
        const monthVariation = 1 + (Math.random() * 0.4 - 0.2); 
        const finalQty = Math.max(1, Math.floor(baseQty * multiplier * monthVariation));
        const ingresos = finalQty * (prod.precio_base || 1000);
        
        const dateStr = `${year}-${String(month).padStart(2, '0')}-15`;

        salesToInsert.push({
          fecha: dateStr,
          producto_id: prod.id,
          laboratorio_id: prod.laboratorio_id,
          cantidad_vendida: finalQty,
          precio_unitario: prod.precio_base || 1000,
          ingresos_totales: ingresos,
          margen_real: 15 + Math.random() * 10
        });
      });
    });
  });

  console.log(`Insertando ${salesToInsert.length} registros de ventas...`);

  // Dividir en batches si es muy grande (Supabase tiene un límite por request)
  const batchSize = 500;
  for (let i = 0; i < salesToInsert.length; i += batchSize) {
    const batch = salesToInsert.slice(i, i + batchSize);
    const { error } = await supabase.from('ventas_historico').insert(batch);
    if (error) {
      console.error(`Error en batch ${i / batchSize}:`, error);
    }
  }

  console.log('¡Proceso completado con éxito!');
}

generateVariedSales();
