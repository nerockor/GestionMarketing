/**
 * "Base Local" de Datos Mock — Sistema de Ofertas v2
 * 5 tipos: TRANSFER, VERDE, AZUL, REPO, ACUMULAR
 */

export type TipoOferta = 'TRANSFER' | 'VERDE' | 'AZUL' | 'REPO' | 'ACUMULAR';

export interface ProductInsight {
  id: string;
  nombre: string;
  laboratorio: string;
  laboratorio_id: string;
  familia: string;
  stock_actual: number;
  ventas_mes_anterior: number;
  proximo_aumento_fecha?: string;
  fecha_vencimiento: string;
  precio_base: number;
}

export interface OfferInsight {
  id: string;
  producto_id: string;
  tipo_oferta: TipoOferta;
  nombre_promo: string;
  descuento: number;
  estado: string;
  esta_activa: boolean;
  // Campos Transfer
  unidades_promo?: number;
  obsequio?: string;
  fecha_transfer?: string;
  // Campos Acumular
  unidades_meta?: number;
  familia_acumular?: string;
}

export const MOCK_LABORATORIOS = [
  { id: 'lab1', nombre: 'MSD' },
  { id: 'lab2', nombre: 'ZOETIS' },
  { id: 'lab3', nombre: 'BROUWER' },
  { id: 'lab4', nombre: 'BOEHRINGER' },
  { id: 'lab5', nombre: 'PAUL' },
];

export const MOCK_PRODUCTS: ProductInsight[] = [
  {
    id: 'p1',
    nombre: 'BRAVECTO 10 A 20 KG. (500 MG)',
    laboratorio: 'MSD',
    laboratorio_id: 'lab1',
    familia: 'ANTIPARASITARIO EXTERNO',
    stock_actual: 450,
    ventas_mes_anterior: 100,
    proximo_aumento_fecha: '2026-05-01',
    fecha_vencimiento: '2026-12-31',
    precio_base: 58413
  },
  {
    id: 'p2',
    nombre: 'SIMPARICA 40 MG 10 A 20 KG.',
    laboratorio: 'ZOETIS',
    laboratorio_id: 'lab2',
    familia: 'ANTIPARASITARIO EXTERNO',
    stock_actual: 50,
    ventas_mes_anterior: 80,
    fecha_vencimiento: '2026-04-15',
    precio_base: 18664
  },
  {
    id: 'p3',
    nombre: 'SIMPARICA TRIO H20 AZUL',
    laboratorio: 'ZOETIS',
    laboratorio_id: 'lab2',
    familia: 'ANTIPARASITARIO EXTERNO',
    stock_actual: 120,
    ventas_mes_anterior: 40,
    fecha_vencimiento: '2027-06-30',
    precio_base: 18741
  },
  {
    id: 'p4',
    nombre: 'POWER 1 MES GOLD DE 10 A 20 KG',
    laboratorio: 'BROUWER',
    laboratorio_id: 'lab3',
    familia: 'ANTIPARASITARIO EXTERNO',
    stock_actual: 300,
    ventas_mes_anterior: 20,
    proximo_aumento_fecha: '2026-04-10',
    fecha_vencimiento: '2026-11-20',
    precio_base: 20685
  },
  {
    id: 'p5',
    nombre: 'MELTRA ENDECTOCIDA 1% X 50 ML.',
    laboratorio: 'BROUWER',
    laboratorio_id: 'lab3',
    familia: 'ANTIPARASITARIO INTERNO',
    stock_actual: 15,
    ventas_mes_anterior: 30,
    fecha_vencimiento: '2028-01-01',
    precio_base: 11948
  },
  {
    id: 'p6',
    nombre: 'NEXGARD COMBO GATO 2.6-7.5 KG L',
    laboratorio: 'BOEHRINGER',
    laboratorio_id: 'lab4',
    familia: 'ANTIPARASITARIO EXTERNO',
    stock_actual: 200,
    ventas_mes_anterior: 50,
    fecha_vencimiento: '2026-08-15',
    precio_base: 15741
  },
  {
    id: 'p7',
    nombre: 'Vanguard PLUS 5 X DOSIS',
    laboratorio: 'ZOETIS',
    laboratorio_id: 'lab2',
    familia: 'BIOLOGICO',
    stock_actual: 1000,
    ventas_mes_anterior: 500,
    proximo_aumento_fecha: '2026-04-20',
    fecha_vencimiento: '2027-03-01',
    precio_base: 7773
  },
  {
    id: 'p8',
    nombre: 'NEXGARD SPECTRA H15 KG.(M)',
    laboratorio: 'BOEHRINGER',
    laboratorio_id: 'lab4',
    familia: 'ANTIPARASITARIO EXTERNO',
    stock_actual: 200,
    ventas_mes_anterior: 60,
    fecha_vencimiento: '2027-06-30',
    precio_base: 18716
  },
  {
    id: 'p9',
    nombre: 'BRAVECTO GATO SPOTON MED.',
    laboratorio: 'MSD',
    laboratorio_id: 'lab1',
    familia: 'ANTIPARASITARIO EXTERNO',
    stock_actual: 90,
    ventas_mes_anterior: 30,
    fecha_vencimiento: '2027-09-15',
    precio_base: 42768
  },
  {
    id: 'p10',
    nombre: 'MELTRA GOLD 20 KG X 2 COMP',
    laboratorio: 'BROUWER',
    laboratorio_id: 'lab3',
    familia: 'ANTIPARASITARIO INTERNO',
    stock_actual: 400,
    ventas_mes_anterior: 120,
    fecha_vencimiento: '2027-01-15',
    precio_base: 4517
  },
  {
    id: 'p11',
    nombre: 'ROYAL CANIN GASTROINTESTINAL 2KG',
    laboratorio: 'ROYAL CANIN',
    laboratorio_id: 'lab6',
    familia: 'ALIMENTO',
    stock_actual: 10,
    ventas_mes_anterior: 45,
    fecha_vencimiento: '2026-10-15',
    precio_base: 25000
  },
  {
    id: 'p12',
    nombre: 'OSTEOARTIL 30 COMPRIMIDOS',
    laboratorio: 'MAYORS',
    laboratorio_id: 'lab7',
    familia: 'ANTIARTROSICO',
    stock_actual: 30,
    ventas_mes_anterior: 15,
    fecha_vencimiento: '2027-05-20',
    precio_base: 12000
  },
  {
    id: 'p13',
    nombre: 'ENALAPRIL 5MG 20 COMPRIMIDOS',
    laboratorio: 'KLONAL',
    laboratorio_id: 'lab8',
    familia: 'CARDIOLOGICO',
    stock_actual: 100,
    ventas_mes_anterior: 60,
    fecha_vencimiento: '2028-02-10',
    precio_base: 4500
  },
  {
    id: 'p14',
    nombre: 'CEFALEXINA 500MG 10 COMP',
    laboratorio: 'HOLLIDAY',
    laboratorio_id: 'lab9',
    familia: 'CLINICO',
    stock_actual: 5,
    ventas_mes_anterior: 50,
    fecha_vencimiento: '2026-07-05',
    precio_base: 3200
  },
  {
    id: 'p15',
    nombre: 'JERINGA 3ML AGUJA 21G X 100',
    laboratorio: 'TERUMO',
    laboratorio_id: 'lab10',
    familia: 'DESCARTABLES',
    stock_actual: 50,
    ventas_mes_anterior: 120,
    fecha_vencimiento: '2029-12-31',
    precio_base: 15000
  },
  {
    id: 'p16',
    nombre: 'SHAMPOO ANTIPULGAS 250ML',
    laboratorio: 'OSSPRET',
    laboratorio_id: 'lab11',
    familia: 'HIGIENE Y BELLEZA',
    stock_actual: 200,
    ventas_mes_anterior: 40,
    fecha_vencimiento: '2027-08-30',
    precio_base: 8500
  },
  { id: 'p17', nombre: 'NOBIVAC DHPPi', laboratorio: 'MSD', laboratorio_id: 'lab1', familia: 'BIOLOGICO', stock_actual: 500, ventas_mes_anterior: 150, fecha_vencimiento: '2027-10-01', precio_base: 9500 },
  { id: 'p18', nombre: 'NOBIVAC L4', laboratorio: 'MSD', laboratorio_id: 'lab1', familia: 'BIOLOGICO', stock_actual: 600, ventas_mes_anterior: 180, fecha_vencimiento: '2027-11-01', precio_base: 8200 },
  { id: 'p19', nombre: 'NOBIVAC KC', laboratorio: 'MSD', laboratorio_id: 'lab1', familia: 'BIOLOGICO', stock_actual: 300, ventas_mes_anterior: 120, fecha_vencimiento: '2027-12-01', precio_base: 11000 },
  { id: 'p20', nombre: 'NOBIVAC PUPPY DP', laboratorio: 'MSD', laboratorio_id: 'lab1', familia: 'BIOLOGICO', stock_actual: 400, ventas_mes_anterior: 140, fecha_vencimiento: '2028-01-01', precio_base: 8800 },
  { id: 'p21', nombre: 'VANGUARD PLUS 5', laboratorio: 'ZOETIS', laboratorio_id: 'lab2', familia: 'BIOLOGICO', stock_actual: 500, ventas_mes_anterior: 150, fecha_vencimiento: '2027-10-01', precio_base: 9200 },
  { id: 'p22', nombre: 'VANGUARD PLUS 5/L', laboratorio: 'ZOETIS', laboratorio_id: 'lab2', familia: 'BIOLOGICO', stock_actual: 600, ventas_mes_anterior: 180, fecha_vencimiento: '2027-11-01', precio_base: 10100 },
  { id: 'p23', nombre: 'VANGUARD PLUS CPV/CV', laboratorio: 'ZOETIS', laboratorio_id: 'lab2', familia: 'BIOLOGICO', stock_actual: 300, ventas_mes_anterior: 120, fecha_vencimiento: '2027-12-01', precio_base: 8500 },
  { id: 'p24', nombre: 'BRONCHICINE CA', laboratorio: 'ZOETIS', laboratorio_id: 'lab2', familia: 'BIOLOGICO', stock_actual: 450, ventas_mes_anterior: 200, fecha_vencimiento: '2028-02-01', precio_base: 12500 },
  { id: 'p25', nombre: 'ARTROSAN CANINOS', laboratorio: 'RICHMOND', laboratorio_id: 'lab12', familia: 'ANTIARTROSICO', stock_actual: 100, ventas_mes_anterior: 30, fecha_vencimiento: '2027-06-01', precio_base: 15000 },
  { id: 'p26', nombre: 'OSTEOCART', laboratorio: 'HOLLIDAY', laboratorio_id: 'lab9', familia: 'ANTIARTROSICO', stock_actual: 200, ventas_mes_anterior: 50, fecha_vencimiento: '2027-08-01', precio_base: 12500 },
  { id: 'p27', nombre: 'GERIOOX', laboratorio: 'HOLLIDAY', laboratorio_id: 'lab9', familia: 'ANTIARTROSICO', stock_actual: 150, ventas_mes_anterior: 40, fecha_vencimiento: '2027-10-01', precio_base: 18900 },
  { id: 'p28', nombre: 'FLEXITRIL', laboratorio: 'CEVASA', laboratorio_id: 'lab13', familia: 'ANTIARTROSICO', stock_actual: 80, ventas_mes_anterior: 20, fecha_vencimiento: '2027-12-01', precio_base: 9800 },
  { id: 'p29', nombre: 'CARDIAL 5MG X 30 COMP', laboratorio: 'HOLLIDAY', laboratorio_id: 'lab9', familia: 'CARDIOLOGICO', stock_actual: 50, ventas_mes_anterior: 12, fecha_vencimiento: '2027-04-15', precio_base: 8500 },
  { id: 'p30', nombre: 'CARDIAL 10MG X 30 COMP', laboratorio: 'HOLLIDAY', laboratorio_id: 'lab9', familia: 'CARDIOLOGICO', stock_actual: 40, ventas_mes_anterior: 8, fecha_vencimiento: '2027-05-15', precio_base: 12300 },
  { id: 'p31', nombre: 'CARDIVAS', laboratorio: 'RICHMOND', laboratorio_id: 'lab12', familia: 'CARDIOLOGICO', stock_actual: 30, ventas_mes_anterior: 6, fecha_vencimiento: '2027-06-15', precio_base: 10200 },
  { id: 'p32', nombre: 'VASAL', laboratorio: 'MAYORS', laboratorio_id: 'lab7', familia: 'CARDIOLOGICO', stock_actual: 60, ventas_mes_anterior: 15, fecha_vencimiento: '2027-07-15', precio_base: 7600 },
  { id: 'p33', nombre: 'VETMEDIN 5MG', laboratorio: 'BOEHRINGER', laboratorio_id: 'lab14', familia: 'CARDIOLOGICO', stock_actual: 20, ventas_mes_anterior: 5, fecha_vencimiento: '2027-09-15', precio_base: 35000 },
];

// Ofertas de ejemplo, ahora con tipo_oferta
let _mockOffers: OfferInsight[] = [
  {
    id: 'o1', producto_id: 'p1', tipo_oferta: 'TRANSFER',
    nombre_promo: 'Transfer MSD Bravecto Abril', descuento: 20, estado: 'DRAFT',
    esta_activa: true, unidades_promo: 10, obsequio: '2 unidades gratis x caja', fecha_transfer: '2026-04-01'
  },
  {
    id: 'o2', producto_id: 'p3', tipo_oferta: 'VERDE',
    nombre_promo: 'Oferta Verde Simparica Trio', descuento: 35, estado: 'IN_PROGRESS',
    esta_activa: true
  },
  { id: 'o10', producto_id: 'p17', tipo_oferta: 'VERDE', nombre_promo: 'Verde Nobivac DHPPi', descuento: 15, estado: 'IN_PROGRESS', esta_activa: true },
  { id: 'o11', producto_id: 'p18', tipo_oferta: 'ACUMULAR', nombre_promo: 'Acumular Nobivac L4', descuento: 20, estado: 'DRAFT', esta_activa: true, obsequio: 'Mochila MSD x 70u', unidades_promo: 70 },
  { id: 'o12', producto_id: 'p19', tipo_oferta: 'ACUMULAR', nombre_promo: 'Acumular Nobivac KC', descuento: 25, estado: 'DRAFT', esta_activa: true, obsequio: 'Vaso MSD x 120u', unidades_promo: 120 },
  { id: 'o13', producto_id: 'p21', tipo_oferta: 'VERDE', nombre_promo: 'Verde Vanguard 5', descuento: 12, estado: 'IN_PROGRESS', esta_activa: true },
  { id: 'o14', producto_id: 'p22', tipo_oferta: 'ACUMULAR', nombre_promo: 'Acumular Vanguard 5L', descuento: 18, estado: 'DRAFT', esta_activa: true, obsequio: 'Mochila Zoetis x 70u', unidades_promo: 70 },
  { id: 'o15', producto_id: 'p23', tipo_oferta: 'ACUMULAR', nombre_promo: 'Acumular Vanguard CPV', descuento: 20, estado: 'DRAFT', esta_activa: true, obsequio: 'Gorra Zoetis x 120u', unidades_promo: 120 },
  { id: 'o20', producto_id: 'p25', tipo_oferta: 'VERDE', nombre_promo: 'Verde Artrosan', descuento: 15, estado: 'IN_PROGRESS', esta_activa: true },
  { id: 'o21', producto_id: 'p26', tipo_oferta: 'ACUMULAR', nombre_promo: 'Acumular Osteocart', descuento: 22, estado: 'DRAFT', esta_activa: true, obsequio: 'Balanza Holliday x 100u', unidades_promo: 100 },
  { id: 'o22', producto_id: 'p27', tipo_oferta: 'ACUMULAR', nombre_promo: 'Acumular Gerioox', descuento: 25, estado: 'DRAFT', esta_activa: true, obsequio: 'Cucha Premium x 60u', unidades_promo: 60 },
  { id: 'o23', producto_id: 'p28', tipo_oferta: 'VERDE', nombre_promo: 'Verde Flexitril', descuento: 12, estado: 'IN_PROGRESS', esta_activa: true },
  { id: 'o30', producto_id: 'p29', tipo_oferta: 'VERDE', nombre_promo: 'Verde Cardial 5', descuento: 10, estado: 'IN_PROGRESS', esta_activa: true },
  { id: 'o31', producto_id: 'p30', tipo_oferta: 'ACUMULAR', nombre_promo: 'Acumular Cardial 10', descuento: 15, estado: 'DRAFT', esta_activa: true, obsequio: 'Vaso Térmico x 40u', unidades_promo: 40 },
  { id: 'o32', producto_id: 'p31', tipo_oferta: 'VERDE', nombre_promo: 'Verde Cardivas', descuento: 8, estado: 'IN_PROGRESS', esta_activa: true },
  { id: 'o33', producto_id: 'p32', tipo_oferta: 'ACUMULAR', nombre_promo: 'Acumular Vasal', descuento: 12, estado: 'DRAFT', esta_activa: true, obsequio: 'Toalla Mayors x 50u', unidades_promo: 50 },
  { id: 'o34', producto_id: 'p33', tipo_oferta: 'VERDE', nombre_promo: 'Verde Vetmedin', descuento: 5, estado: 'IN_PROGRESS', esta_activa: true },
  {
    id: 'o3', producto_id: 'p4', tipo_oferta: 'REPO',
    nombre_promo: 'Repo Power Gold - Liquidación', descuento: 40, estado: 'DRAFT',
    esta_activa: false
  },
  {
    id: 'o4', producto_id: 'p6', tipo_oferta: 'AZUL',
    nombre_promo: 'Azul Nexgard Combo + Regalo', descuento: 25, estado: 'READY_TO_DISTRIBUTE',
    esta_activa: true, unidades_promo: 5, obsequio: '1 pipeta extra por cada 5', fecha_transfer: '2026-03-20'
  },
  {
    id: 'o5', producto_id: 'p7', tipo_oferta: 'ACUMULAR',
    nombre_promo: 'Acumula Biológicos Zoetis', descuento: 0, estado: 'DISTRIBUTED',
    esta_activa: true, unidades_meta: 50, familia_acumular: 'Biológicos'
  },
  {
    id: 'o6', producto_id: 'p8', tipo_oferta: 'TRANSFER',
    nombre_promo: 'Transfer Boehringer Spectra', descuento: 15, estado: 'IN_REVIEW',
    esta_activa: true, unidades_promo: 8, obsequio: '1 unidad gratis c/8', fecha_transfer: '2026-04-05'
  },
  {
    id: 'o7', producto_id: 'p9', tipo_oferta: 'VERDE',
    nombre_promo: 'Verde Bravecto Gato Premium', descuento: 30, estado: 'DISTRIBUTION_PENDING',
    esta_activa: true
  },
  {
    id: 'o8', producto_id: 'p10', tipo_oferta: 'AZUL',
    nombre_promo: 'Azul Meltra Gold + Regalos', descuento: 20, estado: 'DISTRIBUTED',
    esta_activa: true, unidades_promo: 12, obsequio: '2 comp gratis c/12', fecha_transfer: '2026-03-15'
  },
];

export const MOCK_OFFERS = {
  getAll: () => _mockOffers,
  add: (offer: OfferInsight) => {
    _mockOffers = [..._mockOffers, offer];
  }
};

// ─── Feriados / Eventos Comerciales ───
export interface FeriadoEvento {
  id: string;
  nombre: string;
  fecha: string;
  familias_relevantes: string[]; // Familias de productos que se benefician
  icono: string;
}

export const MOCK_FERIADOS: FeriadoEvento[] = [
  { id: 'f1', nombre: 'Día del Animal', fecha: '2026-04-29', familias_relevantes: ['Antiparasitarios', 'Felinos', 'Biológicos', 'Endectocidas'], icono: '🐾' },
  { id: 'f2', nombre: 'Día de la Madre', fecha: '2026-05-10', familias_relevantes: ['Felinos'], icono: '💐' },
  { id: 'f3', nombre: 'Semana Veterinaria', fecha: '2026-06-01', familias_relevantes: ['Antiparasitarios', 'Biológicos', 'Endectocidas', 'Felinos'], icono: '🩺' },
  { id: 'f4', nombre: 'Hot Sale', fecha: '2026-05-18', familias_relevantes: ['Antiparasitarios', 'Felinos', 'Biológicos', 'Endectocidas'], icono: '🔥' },
  { id: 'f5', nombre: 'Black Friday', fecha: '2026-11-27', familias_relevantes: ['Antiparasitarios', 'Felinos', 'Biológicos', 'Endectocidas'], icono: '🏷️' },
];

// ─── Aumentos por Laboratorio (información global) ───
export interface AumentoLab {
  laboratorio_id: string;
  laboratorio: string;
  fecha_aumento: string;
  porcentaje_estimado: number;
}

export const MOCK_AUMENTOS_LAB: AumentoLab[] = [
  { laboratorio_id: 'lab1', laboratorio: 'MSD', fecha_aumento: '2026-05-01', porcentaje_estimado: 12 },
  { laboratorio_id: 'lab3', laboratorio: 'BROUWER', fecha_aumento: '2026-04-10', porcentaje_estimado: 8 },
  { laboratorio_id: 'lab2', laboratorio: 'ZOETIS', fecha_aumento: '2026-04-20', porcentaje_estimado: 10 },
];
