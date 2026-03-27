import fs from 'fs';
import Papa from 'papaparse';
import crypto from 'crypto';

const csvContent = fs.readFileSync('Vademecun.csv', 'utf8');
const parsed = Papa.parse(csvContent, { header: true, skipEmptyLines: true });

function uuidv4() {
  return crypto.randomUUID();
}

function parsePrice(priceStr) {
  if (!priceStr) return 0;
  // Limpia strings como "$  39.270,90" -> "39270.90"
  let clean = priceStr.replace('$', '').replace(/\./g, '').replace(',', '.').trim();
  return parseFloat(clean) || 0;
}

const labs = new Map();
const products = [];

parsed.data.forEach(row => {
  let labName = (row.Laboratorio || '').trim().toUpperCase();
  if (!labName) return;
  if (!labs.has(labName)) {
    labs.set(labName, uuidv4());
  }

  let price = parsePrice(row.Precio);
  let prodName = (row.Producto || '').trim().replace(/'/g, "''");
  if (prodName) {
    products.push({
      id: uuidv4(),
      nombre: prodName,
      lab_id: labs.get(labName),
      precio: price
    });
  }
});

let sql = `-- ================================================\n`;
sql += `-- ARCHIVO GENERADO AUTOMÁTICAMENTE PARA PRUEBAS \n`;
sql += `-- ================================================\n\n`;

// Obtenemos un usuario ADMIN para asignarle la creación
sql += `DO $$\n`;
sql += `DECLARE \n`;
sql += `  v_admin_id UUID;\n`;
sql += `BEGIN\n`;
sql += `  SELECT id INTO v_admin_id FROM users_profile WHERE rol = 'ADMIN' LIMIT 1;\n`;
sql += `  IF v_admin_id IS NULL THEN \n`;
sql += `     v_admin_id := '00000000-0000-0000-0000-000000000000';\n`;
sql += `  END IF;\n\n`;

sql += `  -- 1. Insertando Laboratorios\n`;
for (const [name, id] of labs.entries()) {
  sql += `  INSERT INTO laboratorios (id, nombre) VALUES ('${id}', '${name}');\n`;
}
sql += '\n';

sql += `  -- 2. Insertando Productos\n`;
products.forEach(p => {
  sql += `  INSERT INTO productos (id, nombre, precio_base, activo) VALUES ('${p.id}', '${p.nombre}', ${p.precio}, true);\n`;
});
sql += '\n';

sql += `  -- 3. Generando Ventas Históricas 2025 (Mes a Mes)\n`;
const months2025 = [
  '2025-01-15', '2025-02-15', '2025-03-15', '2025-04-15',
  '2025-05-15', '2025-06-15', '2025-07-15', '2025-08-15',
  '2025-09-15', '2025-10-15', '2025-11-15', '2025-12-15'
];

products.forEach(p => {
  // Simular tendencia de ventas aleatoria por producto
  let baseQuantity = Math.floor(Math.random() * 50) + 10;
  
  months2025.forEach(date => {
    // Variación aleatoria (-30% a +40%)
    let variation = 1 + ((Math.random() * 0.7) - 0.3);
    let qty = Math.max(1, Math.floor(baseQuantity * variation));
    
    // Pico en Diciembre
    if (date.startsWith('2025-12')) qty = Math.floor(qty * 1.5);

    let ingresos = qty * p.precio;
    let margen = 15 + Math.random() * 10; // Margen entre 15 y 25%
    
    sql += `  INSERT INTO ventas_historico (fecha, producto_id, laboratorio_id, cantidad_vendida, precio_unitario, ingresos_totales, margen_real) `;
    sql += `VALUES ('${date}', '${p.id}', '${p.lab_id}', ${qty}, ${p.precio}, ${ingresos}, ${margen.toFixed(2)});\n`;
  });
});
sql += '\n';

sql += `  -- 4. Generando Oferta Estándar Marzo 2026 (una por Laboratorio)\n`;
for (const [name, id] of labs.entries()) {
  // Tomamos el primer producto de este lab
  let prod = products.find(p => p.lab_id === id);
  if (prod) {
    let oferta_id = uuidv4();
    let descuento = Math.floor(Math.random() * 20) + 10; // 10% a 30%
    let estado = 'ACTIVE'; 
    let vigencia_dias = 30;
    
    sql += `  INSERT INTO ofertas (id, producto_id, laboratorio_id, descuento_porcentaje, margen_estimado, vigencia_dias, estado, creado_por, laboratorio_nombre, producto_nombre, fecha_activacion, fecha_termino) `;
    sql += `VALUES ('${oferta_id}', '${prod.id}', '${id}', ${descuento}, 15.00, ${vigencia_dias}, '${estado}', v_admin_id, '${name}', '${prod.nombre}', '2026-03-01 00:00:00', '2026-03-31 23:59:59');\n`;
  }
}

sql += `END $$;\n`;

fs.writeFileSync('supabase/migrations/20260318143000_seed_ofertas_mock_data.sql', sql);
console.log('Script SQL generado con éxito!');
