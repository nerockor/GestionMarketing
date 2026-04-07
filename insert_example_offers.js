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

async function insertOffers() {
  console.log('--- Iniciando inserción de 20 ofertas de ejemplo ---');

  // 1. Obtener un usuario ID válido (ADMIN preferiblemente)
  const { data: userData, error: userError } = await supabase
    .from('users_profile')
    .select('id')
    .eq('rol', 'ADMIN')
    .limit(1);

  let creatorId = userData?.[0]?.id;
  
  if (!creatorId) {
    const { data: allUsers } = await supabase.from('users_profile').select('id').limit(1);
    creatorId = allUsers?.[0]?.id;
  }

  if (!creatorId) {
    console.warn('Advertencia: No se encontró ningún usuario. Usando ID cero como fallback para pruebas.');
    creatorId = '00000000-0000-0000-0000-000000000000';
  }

  // 2. Buscar productos
  const { data: dbProducts, error: prodError } = await supabase
    .from('productos')
    .select('id, nombre, laboratorio_id');

  if (prodError) {
    console.error('Error al buscar productos:', prodError);
    return;
  }

  const getProd = (namePart) => dbProducts.find(p => p.nombre.toLowerCase().includes(namePart.toLowerCase()));

  // 3. Preparar las 20 ofertas
  const offersToInsert = [];
  const addOffer = (namePart, discount, status, displayName) => {
    const prod = getProd(namePart);
    if (prod) {
      offersToInsert.push({
        producto_id: prod.id,
        laboratorio_id: prod.laboratorio_id,
        descuento_porcentaje: discount,
        estado: status,
        creado_por: creatorId,
        producto_nombre: displayName || prod.nombre,
        laboratorio_nombre: 'Dinamico'
      });
    }
  };

  // Mes Actual
  addOffer('BRAVECTO', 30, 'IN_PROGRESS', 'Línea Bravecto (High Performance)');
  addOffer('SIMPARICA', 40, 'READY_TO_DISTRIBUTE', 'Línea Simparica (Premium)');
  addOffer('TRIO', 50, 'DISTRIBUTION_PENDING', 'Línea Simparica Trio (Bulk)');
  addOffer('GOLD', 20, 'READY_TO_DISTRIBUTE', 'Línea Power Gold (Seasonal)');
  addOffer('ULTRA', 45, 'DISTRIBUTION_PENDING', 'Línea Power Ultra (Mega Pack)');
  addOffer('ENDECTOCIDA', 25, 'DISTRIBUTED', 'Línea Meltra Endectocida (Active)');
  addOffer('MELTRA GOLD', 35, 'IN_PROGRESS', 'Línea Meltra Gold (Revision)');
  addOffer('COMBO', 50, 'DISTRIBUTION_PENDING', 'Línea Nexgard Combo (Flash Sale)');
  addOffer('SPECTRA', 40, 'DISTRIBUTED', 'Línea Nexgard Spectra (Live)');
  addOffer('FRONTLINE', 15, 'IN_PROGRESS', 'Línea Frontline Plus (Promotion)');

  // Mes Anterior
  addOffer('BRAVECTO', 20, 'DRAFT', 'Línea Bravecto (Old)');
  addOffer('SIMPARICA', 30, 'IN_REVIEW', 'Línea Simparica (Analysing)');
  addOffer('TRIO', 40, 'DRAFT', 'Línea Simparica Trio (Draft)');
  addOffer('GOLD', 15, 'IN_REVIEW', 'Línea Power Gold (Legacy)');
  addOffer('ULTRA', 35, 'DRAFT', 'Línea Power Ultra (Initial)');
  addOffer('MELTRA', 20, 'IN_REVIEW', 'Línea Meltra (Low Stock)');
  addOffer('Vanguard', 50, 'IN_PROGRESS', 'Vanguard Plus (Current)');
  addOffer('COMBO', 45, 'READY_TO_DISTRIBUTE', 'Nexgard Combo (Ready)');
  addOffer('SPECTRA', 35, 'DRAFT', 'Nexgard Spectra (Placeholder)');
  addOffer('FRONTLINE', 10, 'IN_REVIEW', 'Frontline (Minimal)');

  if (offersToInsert.length > 0) {
    const { error } = await supabase.from('ofertas').insert(offersToInsert);
    if (error) console.error('Error al insertar ofertas:', error);
    else console.log(`¡Éxito! Se insertaron ${offersToInsert.length} ofertas.`);
  } else {
    console.warn('No se encontraron productos.');
  }
}

insertOffers();
