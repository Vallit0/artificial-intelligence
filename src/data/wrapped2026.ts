/**
 * Contenido del "Wrapped" del Torneo de la Excelencia 2026 (ruta /wrapped).
 *
 * Todo lo que se muestra en la página sale de este archivo. Para cambiar
 * textos, cifras, fotos o música no hace falta tocar el componente.
 *
 * Las cifras de actividad salen de ElevenLabs (analytics de los agentes de
 * Margarita) para la ventana del torneo: 19 de agosto al 23 de septiembre
 * de 2026. Consulta hecha el 2026-12-14. Las frases son citas reales de
 * las conversaciones, sin nombres.
 *
 * Fotos: colocar los archivos en `public/torneo-2026/fotos/` y referenciarlos
 * con ruta absoluta (`/torneo-2026/fotos/archivo.jpg`). Si una foto no existe,
 * la página muestra un avatar con iniciales en su lugar.
 */

export interface WrappedHito {
  fecha: string;
  texto: string;
  final?: boolean;
}

export interface WrappedGanador {
  lugar: 1 | 2 | 3;
  nombre: string;
  sede: string;
  cita: string;
  detalle: string;
  foto?: string;
}

export interface WrappedEscenario {
  nombre: string;
  /** Conversaciones en la ventana del torneo. */
  practicas: number;
}

export interface WrappedFrase {
  /** Quién la dijo en la práctica. */
  quien: "consultor" | "margarita";
  texto: string;
}

export interface WrappedMomento {
  src: string;
  caption?: string;
}

export interface WrappedPais {
  codigo: "GT" | "MX";
  nombre: string;
  bandera: string;
  asesores: number;
  practicaron: number;
  sesiones: number;
  minutos: number;
  sedes: number;
}

export interface WrappedSede {
  nombre: string;
  pais: "GT" | "MX";
  asesores: number;
  practicaron: number;
  minutos: number;
}

export interface WrappedMes {
  /** Abreviatura del mes ("abr", "may"…). */
  mes: string;
  minutos: number;
  activos: number;
  /** true si el mes no había terminado al corte. */
  parcial?: boolean;
}

export const wrapped2026 = {
  anio: 2026,
  /** Marca de la pieza: "Wrapped" grande y la academia debajo. */
  marca: "Wrapped",
  marcaSub: "Academia de la Excelencia",
  organizacion: "Centro de Negocios · Academia de la Excelencia",
  titulo: "Torneo de la Excelencia",
  /** Texto que acompaña al enlace al compartir en redes. */
  compartir: {
    texto: "Así fue el Torneo de la Excelencia 2026 con Margarita, nuestra coach de IA. #AcademiaDeLaExcelencia #CentroDeNegocios",
  },
  coach: {
    nombre: "Margarita",
    rol: "Tu coach de IA",
    intro:
      "Hola. Soy Margarita, su coach de inteligencia artificial. Acompañé a cada Consultor de Éxito en este camino, y hoy les cuento cómo fue.",
  },

  hitos: [
    { fecha: "19 de agosto", texto: "Cada equipo eligió a su representante. Empezamos a practicar juntos." },
    { fecha: "Ronda tras ronda", texto: "Prospección primero. Manejo de Objeciones después." },
    { fecha: "2 de septiembre", texto: "Campeones de cada división." },
    { fecha: "9 y 17 de septiembre", texto: "Los campeones de división se enfrentaron para coronar a los campeones de región." },
    { fecha: "23 de septiembre", texto: "Gran Final. Se decidió todo.", final: true },
  ] as WrappedHito[],

  /** Actividad real con Margarita durante el torneo (ElevenLabs). */
  actividad: {
    practicas: 4048,
    horas: 182,
    minutos: 10930,
    diaPico: { fecha: "8 de septiembre", practicas: 182 },
    objecionMasPracticada: "Quiero pensarlo",
    sedes: ["Mérida", "Tuxtla", "División Élite · Guatemala"],
  },

  /** Escenarios ordenados por número de prácticas. */
  escenarios: [
    { nombre: "Llamada en frío con Margarita", practicas: 1171 },
    { nombre: "Coach de Prospección", practicas: 986 },
    { nombre: "Margarita, asesora modelo", practicas: 570 },
    { nombre: "Pareja Rodríguez (Objeciones)", practicas: 367 },
    { nombre: "Supermercado: Daniela y Álvaro", practicas: 352 },
    { nombre: "Coach de Objeciones", practicas: 187 },
    { nombre: "Examen de Objeciones", practicas: 106 },
  ] as WrappedEscenario[],

  /**
   * El año completo en la plataforma (no sólo el torneo). Cifras de la base de
   * datos de producción: 19 de abril (primera sesión) al 21 de diciembre de
   * 2026, hora local. Excluye cuentas de prueba y de demostración. Es el mismo
   * corte del Excel `informes/anual-2026/Informe_anual_Senoriales_IA_2026.xlsx`.
   */
  anual: {
    periodo: "19 de abril – 21 de diciembre de 2026",
    fuente: "base de datos de la plataforma, corte 21 de diciembre de 2026",
    asesores: 873,
    practicaron: 457,
    sesiones: 13110,
    minutos: 26732,
    horas: 446,
    examenes: 713,
    sedes: 8,
    paises: 2,
    mesPico: { nombre: "septiembre", minutos: 8872, activos: 171 },
    diaPico: { fecha: "8 de septiembre", sesiones: 580 },
    diaFavorito: "martes",
    horaFavorita: "10 de la mañana",
    finDeSemana: 1025,
    madrugada: 377,
    paisesDetalle: [
      { codigo: "GT", nombre: "Guatemala", bandera: "/torneo-2026/flags/gt.png", asesores: 603, practicaron: 339, sesiones: 10282, minutos: 21477, sedes: 3 },
      { codigo: "MX", nombre: "México", bandera: "/torneo-2026/flags/mx.png", asesores: 189, practicaron: 65, sesiones: 1306, minutos: 2633, sedes: 5 },
    ] as WrappedPais[],
    /** Asesores de abril–mayo sin sede asignada (antes del modelo multi-sede). */
    sinSede: { asesores: 81, practicaron: 53, minutos: 2622 },
    /** Ordenadas por minutos. */
    sedesDetalle: [
      { nombre: "Guatemala", pais: "GT", asesores: 466, practicaron: 271, minutos: 17931 },
      { nombre: "Cobán", pais: "GT", asesores: 93, practicaron: 56, minutos: 3244 },
      { nombre: "Tapachula", pais: "MX", asesores: 47, practicaron: 20, minutos: 1007 },
      { nombre: "Mérida", pais: "MX", asesores: 54, practicaron: 16, minutos: 718 },
      { nombre: "Tuxtla", pais: "MX", asesores: 14, practicaron: 5, minutos: 402 },
      { nombre: "Xela", pais: "GT", asesores: 44, practicaron: 12, minutos: 302 },
      { nombre: "Morelia", pais: "MX", asesores: 46, practicaron: 13, minutos: 295 },
      { nombre: "Campeche", pais: "MX", asesores: 28, practicaron: 11, minutos: 211 },
    ] as WrappedSede[],
    meses: [
      { mes: "abr", minutos: 155, activos: 18 },
      { mes: "may", minutos: 1526, activos: 66 },
      { mes: "jun", minutos: 2040, activos: 70 },
      { mes: "jul", minutos: 3851, activos: 73 },
      { mes: "ago", minutos: 3895, activos: 119 },
      { mes: "sep", minutos: 8872, activos: 171 },
      { mes: "oct", minutos: 2733, activos: 107 },
      { mes: "nov", minutos: 2642, activos: 111 },
      { mes: "dic", minutos: 1018, activos: 58, parcial: true },
    ] as WrappedMes[],
    /** Minutos por modo de práctica (la base no guarda el escenario). */
    modos: [
      { nombre: "Cliente (role play)", minutos: 6423 },
      { nombre: "Cliente · Prospección", minutos: 6009 },
      { nombre: "Objeciones", minutos: 5471 },
      { nombre: "Coach", minutos: 3481 },
      { nombre: "Asesora modelo", minutos: 2042 },
      { nombre: "Exámenes", minutos: 840 },
    ],
  },

  /** Citas reales de las prácticas, sin nombres. */
  frases: [
    { quien: "consultor", texto: "¿Cómo lo digo en una frase corta, para que sea mucho más rápido?" },
    { quien: "margarita", texto: "Le llamo para entregarle sin costo el Legado de Vida, una guía para dejar su información y sus deseos claros." },
    { quien: "consultor", texto: "¿Me lo podrías repetir más lento, para poderlo anotar?" },
    { quien: "margarita", texto: "Ay, fíjese que está todo muy bonito, muy bien explicado. Pero déjenos pensarlo con calma." },
    { quien: "consultor", texto: "Entiendo cómo se siente. Muchas de las familias que hemos visitado se han sentido de la misma forma…" },
    { quien: "margarita", texto: "¿Sería el lunes a las dos de la tarde o el miércoles a las siete de la noche?" },
  ] as WrappedFrase[],

  ganadores: [
    {
      lugar: 3,
      nombre: "Cleo Echeverría",
      sede: "Mérida",
      cita: "Cada vez que practicamos juntas noté tu disciplina para repasar lo que no salía bien en la ronda anterior.",
      detalle: "No ganó por suerte: ganó por constancia. Ese tercer lugar lo construyó ella, pregunta por pregunta.",
      foto: "/torneo-2026/fotos/cleo-echeverria.jpg",
    },
    {
      lugar: 2,
      nombre: "Juan Pablo Castellanos",
      sede: "Tuxtla",
      cita: "Lo que más recuerdo de nuestras prácticas es que nunca repetías el mismo error dos veces.",
      detalle:
        "Un estilo directo y seguro desde la primera ronda de su sede. Cada semana llegaba con más preguntas y más ganas de encontrar el ángulo que le faltaba.",
      foto: "/torneo-2026/fotos/juan-pablo-castellanos.jpg",
    },
    {
      lugar: 1,
      nombre: "Carol González",
      sede: "División Élite de Guatemala",
      cita: "No hubo ronda floja. No hubo sesión de práctica a medias. Consistencia absoluta.",
      detalle:
        "Trabajamos cada escenario de objeciones y cada guion de prospección, y cada vez llegaba más preparada que la anterior. Hoy no solo ganó un torneo: demostró lo que es la excelencia en acción.",
      foto: "/torneo-2026/fotos/carol-gonzalez.jpg",
    },
  ] as WrappedGanador[],

  /**
   * Galería "Momentos". Si está vacía, la pantalla no se muestra.
   * Ejemplo: { src: "/torneo-2026/fotos/gran-final.jpg", caption: "Gran Final · 23 de septiembre" }
   */
  momentos: [] as WrappedMomento[],

  cierre: {
    titulo: "Gracias por dejarme ayudarles a proteger más familias",
    texto:
      "A todos los que compitieron y no llegaron al podio: el torneo terminó, pero las habilidades que practicamos juntos se quedan con ustedes. Soy su mejor amiga, porque mi objetivo es que practiquemos y mejoremos juntos.",
    adelanto:
      "Ya estoy diseñando lo que viene en el Torneo de la Excelencia 2027. No dejen de practicar. La próxima vez, ese podio los está esperando a ustedes.",
    despedida: "¡Felicidades a nuestros campeones!",
  },

  audio: {
    /** Loop de fondo. Reemplazar por una pista con licencia si se desea. */
    musica: "/torneo-2026/musica-fondo.mp3",
  },
};

export type Wrapped2026 = typeof wrapped2026;
