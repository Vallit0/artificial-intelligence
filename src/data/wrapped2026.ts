/**
 * Contenido del "Wrapped" 2026 de Margarita (ruta /wrapped): el uso de la
 * plataforma en todo el año, con el Torneo de la Excelencia como capítulo.
 *
 * Todo lo que se muestra en la página sale de este archivo. Para cambiar
 * textos, cifras, fotos o música no hace falta tocar el componente.
 *
 * El Wrapped cubre el uso de Margarita en TODO 2026 (19 de abril, primera
 * sesión, al 21 de diciembre). Las cifras de actividad y el desglose por país,
 * sede y mes salen de la base de datos de producción (corte 2026-12-21); el
 * ranking de escenarios sale de ElevenLabs (conversaciones por agente en
 * 2026). El Torneo de la Excelencia (19 ago – 23 sep) es un capítulo del año:
 * aparece en "El camino" y en el podio. Las frases son citas reales de las
 * conversaciones, sin nombres.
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
  /** Conversaciones con ese agente en 2026 (ElevenLabs). */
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
  /** Título de la pieza (portada, pie de las tarjetas, título del documento). */
  titulo: "Un año con Margarita",
  /** El torneo es un capítulo del año: se nombra en El camino y en el podio. */
  torneo: { titulo: "Torneo de la Excelencia", ventana: "19 de agosto – 23 de septiembre" },
  /** Texto que acompaña al enlace al compartir en redes. */
  compartir: {
    texto: "Así fue 2026 con Margarita, nuestra coach de IA. #AcademiaDeLaExcelencia #CentroDeNegocios",
  },
  coach: {
    nombre: "Margarita",
    rol: "Tu coach de IA",
    intro:
      "Hola. Soy Margarita, su coach de inteligencia artificial. Acompañé a cada Consultor de Éxito durante todo 2026, y hoy les cuento cómo fue el año.",
  },

  /** El camino del año (fechas reales de la base de datos y del torneo). */
  hitos: [
    { fecha: "19 de abril", texto: "Primera práctica con Margarita. Arrancó la plataforma." },
    { fecha: "22 de junio", texto: "Primeros exámenes finales de Prospección y de Manejo de Objeciones." },
    { fecha: "Julio y agosto", texto: "Se suman Xela y las sedes de México: Morelia, Tapachula, Mérida, Campeche y Tuxtla." },
    { fecha: "19 de agosto – 23 de septiembre", texto: "Torneo de la Excelencia: 4,048 prácticas en cinco semanas y el día más intenso del año, el 8 de septiembre." },
    { fecha: "Diciembre", texto: "873 asesores en la plataforma, 8 sedes, 2 países.", final: true },
  ] as WrappedHito[],

  /** Actividad real con Margarita en todo 2026 (base de datos de producción). */
  actividad: {
    practicas: 13110,
    horas: 446,
    minutos: 26732,
    diaPico: { fecha: "8 de septiembre", practicas: 580 },
    sedes: ["Guatemala · 3 sedes", "México · 5 sedes"],
    fuente: "base de datos de la plataforma, 19 de abril – 21 de diciembre de 2026",
  },

  /**
   * Escenarios ordenados por conversaciones en 2026 (ElevenLabs, 1 ene – 21 dic,
   * consulta del 2026-12-21). Nombre del agente en ElevenLabs en el comentario.
   * Los stands de familia joven (STAND1 + STAND3) van sumados.
   */
  escenarios: [
    { nombre: "Llamada en frío con Margarita", practicas: 4637 }, // ROLE PLAY CLIENTE NIVEL 1
    { nombre: "Coach de Prospección", practicas: 3964 }, // Coach de Prospeccion
    { nombre: "Margarita, asesora modelo", practicas: 2157 }, // Alvaro / Role Play Asesor
    { nombre: "Supermercado: Daniela y Álvaro", practicas: 1221 }, // N1-PROSPECCION SUPERMERCADO
    { nombre: "Pareja Rodríguez (Objeciones)", practicas: 940 }, // H003-N2-MARTA-ROLEPLAY-CLIENTE
    { nombre: "Examen de Objeciones", practicas: 536 }, // H001-ALVARO-EXAMEN-FINAL-OBJECIONES
    { nombre: "Coach de Objeciones", practicas: 483 }, // H005-N2-ROLEPLAY-ASESOR (ELEVENLABS_AGENT_COACH_NIVEL2)
    { nombre: "Stand de prospección: familia joven", practicas: 445 }, // STAND1 + STAND3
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
      "A todos los que practicaron conmigo este año, en el torneo o fuera de él: 2026 termina, pero las habilidades que practicamos juntos se quedan con ustedes. Soy su mejor amiga, porque mi objetivo es que practiquemos y mejoremos juntos.",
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
