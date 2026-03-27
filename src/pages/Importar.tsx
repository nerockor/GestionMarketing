import { useState } from 'react';
import { Upload, AlertCircle, CheckCircle, Loader2, FileText } from 'lucide-react';
import Papa from 'papaparse';
import { supabase } from '../lib/supabase';
import { proveedoresService } from '../services/proveedores.service';
import { format, parse } from 'date-fns';

export default function Importar() {
  const [step, setStep] = useState<'upload' | 'preview' | 'result'>('upload');
  const [csvData, setCsvData] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ success: number; errors: number; warnings: string[] }>({
    success: 0,
    errors: 0,
    warnings: [],
  });

  const normalizePrice = (priceStr: string): number | null => {
    if (!priceStr) return null;
    const cleaned = priceStr.toString().replace(/[^0-9,.-]/g, '').replace(',', '.');
    const number = parseFloat(cleaned);
    return isNaN(number) ? null : number;
  };

  const normalizeDate = (dateStr: string): string => {
    if (!dateStr) return format(new Date(), 'yyyy-MM-dd');
    try {
      if (dateStr.includes('/')) {
        const parsed = parse(dateStr, 'dd/MM/yyyy', new Date());
        return format(parsed, 'yyyy-MM-dd');
      }
      return dateStr;
    } catch {
      return format(new Date(), 'yyyy-MM-dd');
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setCsvData(results.data);
        setStep('preview');
      },
    });
  };

  const handleTextPaste = (text: string) => {
    Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setCsvData(results.data);
        setStep('preview');
      },
    });
  };

  const handleImport = async () => {
    setImporting(true);
    const warnings: string[] = [];
    let success = 0;
    let errors = 0;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const categorias = await supabase.from('categorias').select('*').limit(1);
      const defaultCategoriaId = categorias.data?.[0]?.id;

      for (const row of csvData) {
        try {
          const producto = row['Producto'] || row['producto'] || row['Descripción'] || '';
          const proveedorNombre = row['Proveedor'] || row['proveedor'] || 'Sin proveedor';
          const cantidadStr = row['Cantidad'] || row['cantidad'] || '1';
          const precioStr = row['Precio'] || row['precio'] || row['Precio Unitario'] || row['precio_unitario'] || '';
          const fechaStr = row['Fecha'] || row['fecha'] || row['Fecha de compra'] || format(new Date(), 'dd/MM/yyyy');
          const notasStr = row['Notas'] || row['notas'] || row['Origen'] || '';

          if (!producto.trim()) {
            warnings.push(`Fila sin producto, omitida`);
            continue;
          }

          let proveedorId = null;
          const proveedoresData = await proveedoresService.getAll();
          const proveedorExistente = proveedoresData.find(
            (p: any) => p.nombre.toLowerCase() === proveedorNombre.trim().toLowerCase()
          );

          if (proveedorExistente) {
            proveedorId = proveedorExistente.id;
          } else {
            const nuevoProveedor = await proveedoresService.create({
              nombre: proveedorNombre.trim(),
              contacto_nombre: null,
              telefono: null,
              email: null,
              cuit: null,
              direccion: null,
              notas: 'Creado por importación',
            });
            proveedorId = nuevoProveedor.id;
            warnings.push(`Proveedor "${proveedorNombre}" creado automáticamente`);
          }

          const cantidad = parseInt(cantidadStr) || 1;
          const precioUnitario = normalizePrice(precioStr);
          const fechaCompra = normalizeDate(fechaStr);

          if (precioUnitario === null) {
            warnings.push(`Producto "${producto}": no se pudo parsear el precio "${precioStr}"`);
          }

          const { data: pedido, error: pedidoError } = await supabase
            .from('pedidos')
            .insert({
              fecha_compra: fechaCompra,
              proveedor_id: proveedorId,
              categoria_id: defaultCategoriaId,
              tipo_comprobante: 'EFECTIVO',
              forma_pago: 'OTRO',
              moneda: 'ARS',
              estado: 'CONFIRMADO',
              observaciones: notasStr ? `Importado - ${notasStr}` : 'Importado desde CSV',
              creado_por: user?.id,
            })
            .select()
            .single();

          if (pedidoError) throw pedidoError;

          await supabase.from('pedido_items').insert({
            pedido_id: pedido.id,
            producto,
            cantidad,
            precio_unitario: precioUnitario,
            notas_item: notasStr || null,
          });

          await supabase.from('audit_log').insert({
            entidad: 'pedidos',
            entidad_id: pedido.id,
            accion: 'IMPORT',
            payload: { row },
            user_id: user?.id,
          });

          success++;
        } catch (err: any) {
          errors++;
          warnings.push(`Error importando fila: ${err.message}`);
        }
      }

      setResult({ success, errors, warnings });
      setStep('result');
    } catch (err: any) {
      alert('Error en la importación: ' + err.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Importar CSV</h1>
        <p className="text-slate-600 mt-1">Importación masiva de pedidos desde archivo CSV</p>
      </div>

      {step === 'upload' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <div className="max-w-2xl mx-auto">
            <div className="mb-8">
              <h2 className="text-lg font-bold text-slate-900 mb-2">Subir Archivo CSV</h2>
              <p className="text-sm text-slate-600 mb-4">
                El archivo debe contener las columnas: Producto, Proveedor, Cantidad, Precio, Fecha
              </p>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg p-8 cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-colors">
                <Upload className="w-12 h-12 text-slate-400 mb-4" />
                <span className="text-slate-700 font-medium">Haz clic para seleccionar archivo</span>
                <span className="text-sm text-slate-500 mt-1">o arrastra y suelta aquí</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-slate-500">O pegar datos</span>
              </div>
            </div>

            <div className="mt-8">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Pegar CSV o tabla
              </label>
              <textarea
                rows={8}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent font-mono text-sm"
                placeholder="Producto,Proveedor,Cantidad,Precio,Fecha&#10;Flyers,Imprenta ABC,1000,$ 4,174.90,01/01/2024"
                onPaste={(e) => {
                  const text = e.clipboardData.getData('text');
                  handleTextPaste(text);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Preview de Importación</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Se encontraron {csvData.length} filas para importar
                </p>
              </div>
              <button
                onClick={() => setStep('upload')}
                className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
              >
                Cancelar
              </button>
            </div>

            <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-lg text-sm mb-4">
              <p className="font-medium mb-1">Información importante:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Los proveedores que no existan se crearán automáticamente</li>
                <li>Se intentará normalizar precios y fechas</li>
                <li>Los pedidos se crearán como CONFIRMADOS</li>
              </ul>
            </div>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    {Object.keys(csvData[0] || {}).map((key) => (
                      <th key={key} className="px-4 py-2 text-left font-semibold text-slate-700">
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {csvData.slice(0, 20).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      {Object.values(row).map((val: any, i) => (
                        <td key={i} className="px-4 py-2 text-slate-600">
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {csvData.length > 20 && (
                <p className="text-sm text-slate-500 text-center mt-4">
                  Mostrando 20 de {csvData.length} filas
                </p>
              )}
            </div>

            <button
              onClick={handleImport}
              disabled={importing}
              className="w-full px-6 py-3 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {importing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Importando...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Importar {csvData.length} pedidos
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {step === 'result' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <div className="text-center mb-6">
            <div className="inline-flex p-4 bg-green-100 rounded-full mb-4">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Importación Completada</h2>
            <p className="text-slate-600">Los datos han sido importados</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-green-600">{result.success}</p>
              <p className="text-sm text-green-700 mt-1">Importados</p>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-red-600">{result.errors}</p>
              <p className="text-sm text-red-700 mt-1">Errores</p>
            </div>
          </div>

          {result.warnings.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-yellow-900 mb-2 flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                Advertencias
              </h3>
              <ul className="text-sm text-yellow-800 space-y-1 max-h-60 overflow-y-auto">
                {result.warnings.map((warning, idx) => (
                  <li key={idx}>• {warning}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => {
                setStep('upload');
                setCsvData([]);
                setResult({ success: 0, errors: 0, warnings: [] });
              }}
              className="flex-1 px-6 py-3 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors font-medium"
            >
              Importar Más
            </button>
            <button
              onClick={() => (window.location.href = '/pedidos')}
              className="flex-1 px-6 py-3 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium"
            >
              Ver Pedidos
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
