import React, { useState, useEffect, useMemo } from 'react';
import { MinusCircle, PlusCircle, Calculator, CheckCircle, XCircle } from 'lucide-react'; // Iconos modernos

// --- CONSTANTES ---
const NOTA_MAXIMA = 9.0;
const NOTA_MINIMA_APROBAR = 4.45;

// Mapa de conversión basado en la tabla (Porcentaje Mínimo -> Nota)
// Se lee: "Desde 95 en adelante, es 9.0", "Desde 94... es 8.9", etc.
const PERCENT_TO_GRADE_MAP = new Map([
    [95, 9.0], [94, 8.9], [93, 8.8], [92, 8.7], [91, 8.6], [90, 8.5], [89, 8.4], [88, 8.3], [87, 8.2], [86, 8.1], [84, 8.0],
    [83, 7.9], [82, 7.8], [81, 7.7], [80, 7.6], [79, 7.5], [78, 7.4], [77, 7.3], [76, 7.2], [75, 7.1], [73, 7.0],
    [72, 6.9], [71, 6.8], [70, 6.7], [69, 6.6], [68, 6.5], [67, 6.4], [66, 6.3], [65, 6.2], [64, 6.1], [62, 6.0],
    [61, 5.9], [60, 5.8], [59, 5.7], [58, 5.6], [57, 5.5], [56, 5.4], [54, 5.3], [53, 5.2], [52, 5.1], [51, 5.0],
    [50, 4.9], [48, 4.8], [47, 4.7], [46, 4.6], [45, 4.5], [44, 4.4], [43, 4.3], [42, 4.2], [41, 4.1], [39, 4.0],
    [38, 3.9], [37, 3.8], [36, 3.7], [35, 3.6], [34, 3.5], [33, 3.4], [32, 3.3], [31, 3.2], [30, 3.1], [28, 3.0],
    [27, 2.9], [26, 2.8], [25, 2.7], [24, 2.6], [23, 2.5], [22, 2.4], [21, 2.3], [20, 2.2], [19, 2.1], [17, 2.0],
    [16, 1.9], [15, 1.8], [14, 1.7], [13, 1.6], [12, 1.5], [11, 1.4], [10, 1.3], [9, 1.2], [8, 1.1], [0, 1.0]
]);

/**
 * Convierte una nota de 0-100 a la escala 0-9 según la tabla de rangos.
 * @param {number} nota100 - Nota en escala 0-100.
 * @returns {number} - Nota en escala 0-9.
 */
function convertirNota(nota100) {
    const notaRedondeada = Math.round(nota100);
    for (const [minPercent, grade] of PERCENT_TO_GRADE_MAP.entries()) {
        if (notaRedondeada >= minPercent) {
            return grade;
        }
    }
    return 1.0;
}

/**
 * Encuentra la nota mínima (0-100) necesaria para alcanzar una nota objetivo (0-9).
 * @param {number} nota9 - Nota objetivo en escala 0-9.
 * @returns {number} - Nota mínima requerida en escala 0-100.
 */
function convertirNotaInversa(nota9) {
    if (nota9 <= 1.0) return 0;
    
    for (let p = 0; p <= 100; p++) {
        if (convertirNota(p) >= nota9) {
            return p;
        }
    }
    return 101;
}

// Estructura de datos para un parcial
const initialExamen = {
    porcentaje: '',
    nota: '', // Nota de 0 a 100
};

// Componente principal de la aplicación
const App = () => {
    // Estado para la lista de exámenes
    const [examenes, setExamenes] = useState([]);
    // Estado para el resultado del cálculo
    const [resultado, setResultado] = useState(null);

    // --- MANEJO DE ESTADO ---

    // Maneja el cambio en el select de cantidad de parciales
    const handleNumExamenesChange = (event) => {
        const num = parseInt(event.target.value, 10);
        
        // Crea o recorta la lista de exámenes
        const newExamenes = Array.from({ length: num }, (_, i) => {
            // Reutilizar datos existentes si es posible
            return examenes[i] ? examenes[i] : { ...initialExamen };
        });
        
        setExamenes(newExamenes);
        setResultado(null);
    };

    // Maneja el cambio de porcentaje o nota para un examen específico
    const handleInputChange = (index, field, value) => {
        const valueNum = value === '' ? '' : parseFloat(value);
        
        const updatedExamenes = examenes.map((examen, i) => {
            if (i === index) {
                return { ...examen, [field]: valueNum };
            }
            return examen;
        });
        setExamenes(updatedExamenes);
        setResultado(null); // Borrar resultado al cambiar datos
    };

    // --- CÁLCULOS DERIVADOS (useMemo) ---

    // Calcula el total de porcentajes y verifica si suma 100
    const { totalPorcentaje, porcentajeValido } = useMemo(() => {
        const total = examenes.reduce((sum, examen) => sum + (parseFloat(examen.porcentaje) || 0), 0);
        return {
            totalPorcentaje: total,
            porcentajeValido: total === 100,
        };
    }, [examenes]);

    // Identifica el último parcial
    const ultimoParcialIndex = examenes.length - 1;

    // --- LÓGICA DE CÁLCULO PRINCIPAL ---

    const calcularNotaFaltante = () => {
        let notaAcumulada = 0;
        let errorValidacion = null;

        if (!porcentajeValido) {
            setResultado({ type: 'error', message: `Error: Los porcentajes deben sumar exactamente 100%. Actualmente suman ${totalPorcentaje.toFixed(0)}%.` });
            return;
        }

        const porcentajeFaltante = (parseFloat(examenes[ultimoParcialIndex]?.porcentaje) || 0) / 100;
        
        if (porcentajeFaltante <= 0) {
            setResultado({ type: 'error', message: 'Error: El porcentaje del último parcial debe ser mayor que 0.' });
            return;
        }

        // 1. Recorrer parciales cursados
        for (let i = 0; i < ultimoParcialIndex; i++) {
            const examen = examenes[i];
            const porcentaje = parseFloat(examen.porcentaje);
            const nota = parseFloat(examen.nota);

            if (isNaN(porcentaje) || porcentaje <= 0 || porcentaje > 100) {
                errorValidacion = `El porcentaje del Parcial ${i + 1} no es válido.`;
                break;
            }

            if (isNaN(nota) || nota < 0 || nota > 100) {
                errorValidacion = `La nota del Parcial ${i + 1} no es válida. Debe estar entre 0 y 100.`;
                break;
            }
            
            // Convertir y acumular
            const notaConvertida = convertirNota(nota);
            notaAcumulada += (notaConvertida * (porcentaje / 100));
        }

        if (errorValidacion) {
            setResultado({ type: 'error', message: errorValidacion });
            return;
        }

        // 2. Realizar Cálculo
        
        // Revisar si ya aprobó
        if (notaAcumulada >= NOTA_MINIMA_APROBAR) {
            setResultado({ 
                type: 'success', 
                message: `¡Felicidades! Ya aprobaste la materia con ${notaAcumulada.toFixed(2)} acumulado. Solo necesitas un 0.0 en el último parcial.` 
            });
            return;
        }

        // Calcular nota necesaria (en escala 0-9)
        const notaNecesaria9 = Math.max(0, (NOTA_MINIMA_APROBAR - notaAcumulada) / porcentajeFaltante);
        
        // Calcular qué nota (0-100) se necesita usando la tabla inversa
        const notaNecesaria100 = convertirNotaInversa(notaNecesaria9);

        // 3. Mostrar Resultados
        if (notaNecesaria100 > 100) {
            setResultado({ 
                type: 'error', 
                message: `Es imposible aprobar. Necesitarías sacar ${notaNecesaria100} sobre 100 para alcanzar la nota de ${notaNecesaria9.toFixed(2)}.` 
            });
        } else {
            const notaObtenida = convertirNota(notaNecesaria100);
            setResultado({ 
                type: 'info', 
                nota100: notaNecesaria100,
                nota9: notaObtenida,
                message: `Necesitas sacar al menos ${notaNecesaria100} (en escala 0-100) para el último parcial. Esto te dará un ${notaObtenida.toFixed(2)} en la escala 0-9.`
            });
        }
    };

    // --- COMPONENTES ANIDADOS PARA LA UI ---
    
    // Componente para manejar la nota y porcentaje de cada parcial
    const ParcialInput = ({ index, examen, isLast, onInputChange, total }) => {
        const partialNumber = index + 1;
        const notePlaceholder = isLast ? '(Nota a calcular)' : 'Ej: 85';
        
        return (
            <div className="flex flex-col md:flex-row gap-2 items-start md:items-center p-3 bg-white rounded-md border border-gray-200 shadow-sm">
                
                {/* Campo de Porcentaje */}
                <div className="flex-1 w-full md:w-auto">
                    <label htmlFor={`porcentaje-${index}`} className="block text-xs font-medium text-gray-500">
                        Parcial {partialNumber} (%)
                    </label>
                    <input
                        type="number"
                        id={`porcentaje-${index}`}
                        min="1"
                        max="100"
                        step="1"
                        value={examen.porcentaje}
                        onChange={(e) => onInputChange(index, 'porcentaje', e.target.value)}
                        className={`w-full p-2 mt-1 border rounded-md focus:ring-blue-500 focus:border-blue-500 transition ${total > 100 ? 'border-red-500' : 'border-gray-300'}`}
                        placeholder="Ej: 25"
                    />
                </div>

                {/* Campo de Nota */}
                <div className="flex-1 w-full md:w-auto">
                    <label htmlFor={`nota-${index}`} className="block text-xs font-medium text-gray-500">
                        Nota (0-100)
                    </label>
                    <input
                        type="number"
                        id={`nota-${index}`}
                        min="0"
                        max="100"
                        step="0.1"
                        value={examen.nota}
                        onChange={(e) => onInputChange(index, 'nota', e.target.value)}
                        disabled={isLast}
                        className={`w-full p-2 mt-1 border rounded-md transition 
                            ${isLast ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'}
                        `}
                        placeholder={notePlaceholder}
                    />
                </div>
            </div>
        );
    };

    // Componente para mostrar el resultado
    const ResultadoDisplay = ({ resultado }) => {
        if (!resultado) return null;

        let icon, colorClasses, title;

        if (resultado.type === 'success') {
            icon = <CheckCircle className="w-8 h-8 mr-3" />;
            colorClasses = 'bg-green-50 border-green-400 text-green-700';
            title = '¡Materia Aprobada!';
        } else if (resultado.type === 'error') {
            icon = <XCircle className="w-8 h-8 mr-3" />;
            colorClasses = 'bg-red-50 border-red-400 text-red-700';
            title = 'Resultado Imposible';
        } else { // info
            icon = <Calculator className="w-8 h-8 mr-3" />;
            colorClasses = 'bg-blue-50 border-blue-400 text-blue-700';
            title = 'Nota Requerida';
        }

        return (
            <div id="resultado" className={`flex items-center p-5 rounded-xl mt-6 font-semibold shadow-md border-2 ${colorClasses}`}>
                {icon}
                <div>
                    <h3 className="text-lg font-extrabold mb-1">{title}</h3>
                    {resultado.nota100 ? (
                        <p className="leading-tight">
                            Necesitas: <strong className="text-3xl block my-1">{resultado.nota100} / 100</strong>
                            <small className="font-medium text-sm block">Para un {resultado.nota9.toFixed(2)} en la escala 0-9.</small>
                        </p>
                    ) : (
                        <p className="leading-tight font-medium">{resultado.message}</p>
                    )}
                </div>
            </div>
        );
    };

    // --- RENDERIZADO PRINCIPAL ---
    return (
        <div className="w-full min-h-screen bg-gray-100 flex items-start justify-center p-4">
            <div className="w-full max-w-lg bg-white rounded-xl shadow-2xl p-6 md:p-8 my-8">
                
                <h1 className="text-3xl font-extrabold text-center text-blue-700 mb-8 tracking-tight">Calculadora de Aprobación</h1>

                {/* Paso 1: Seleccionar cantidad de parciales */}
                <div className="mb-8 bg-blue-50 p-4 rounded-xl border border-blue-200">
                    <label htmlFor="numExamenes" className="block text-sm font-bold text-blue-800 mb-3">1. Cantidad de Parciales</label>
                    <select 
                        id="numExamenes" 
                        onChange={handleNumExamenesChange} 
                        value={examenes.length || 0}
                        className="w-full p-3 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-150 ease-in-out"
                    >
                        <option value="0" disabled>Selecciona una opción...</option>
                        <option value="2">2 Parciales</option>
                        <option value="3">3 Parciales</option>
                        <option value="4">4 Parciales</option>
                    </select>
                </div>

                {examenes.length > 0 && (
                    <div id="pasosDinamicos" className="space-y-8">

                        {/* Paso 2 & 3: Definir Porcentajes e Ingresar Notas */}
                        <div>
                            <h2 className="text-xl font-bold text-gray-800 mb-4">2. Notas y Porcentajes</h2>
                            <div id="camposParciales" className="space-y-4">
                                {examenes.map((examen, index) => (
                                    <ParcialInput
                                        key={index}
                                        index={index}
                                        examen={examen}
                                        isLast={index === ultimoParcialIndex}
                                        onInputChange={handleInputChange}
                                        total={totalPorcentaje}
                                    />
                                ))}
                            </div>
                        </div>
                        
                        {/* Resumen de Porcentaje */}
                        <div className={`p-3 rounded-lg text-sm font-semibold text-center transition duration-300 
                            ${porcentajeValido ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-red-100 text-red-700 border border-red-300'}
                        `}>
                            {totalPorcentaje === 100 ? (
                                <span className="flex items-center justify-center">
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Total de Porcentaje: 100% (Correcto)
                                </span>
                            ) : (
                                <span className="flex items-center justify-center">
                                    <MinusCircle className="w-4 h-4 mr-2" />
                                    Total de Porcentaje: {totalPorcentaje.toFixed(0)}% (¡Debe sumar 100%!)
                                </span>
                            )}
                        </div>
                        
                        {/* Paso 4: Calcular */}
                        <button 
                            id="calcularButton" 
                            onClick={calcularNotaFaltante} 
                            disabled={!porcentajeValido || examenes.some(e => e.porcentaje === '' || (e.nota === '' && e !== examenes[ultimoParcialIndex]))}
                            className={`w-full font-bold py-4 px-4 rounded-xl transition duration-300 shadow-xl 
                                ${porcentajeValido ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/50' : 'bg-gray-400 text-gray-700 cursor-not-allowed'}
                                transform hover:scale-[1.01]
                            `}
                        >
                            <Calculator className="w-5 h-5 inline-block mr-2 align-text-bottom" />
                            Calcular Nota Faltante
                        </button>

                        {/* Resultado */}
                        <ResultadoDisplay resultado={resultado} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default App;
