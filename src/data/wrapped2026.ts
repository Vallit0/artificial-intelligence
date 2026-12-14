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
