/* ==========================================================================
   Map Data — Schematic Floor Plan inspired by Hospital Universitario
   12 de Octubre (Madrid, Avda. de Córdoba s/n)
   All dimensions use exact 20px wall gaps bridged by 100px doorways.
   ========================================================================== */

const WORLD_W = 2280;
const WORLD_H = 1400;

const WING_COLORS = {
  green:   { main: '#22a885', soft: 'rgba(34, 168, 133, 0.14)', cad: '#0e7c61', label: 'Nuevo Hospital · Mód. A–E' },
  red:     { main: '#d94d4d', soft: 'rgba(217, 77, 77, 0.14)',  cad: '#b63030', label: 'Urgencias Generales' },
  mustard: { main: '#d99b26', soft: 'rgba(217, 155, 38, 0.14)', cad: '#ab740f', label: 'Centro de Act. Ambulatorias' },
  blue:    { main: '#347fd1', soft: 'rgba(52, 127, 209, 0.15)', cad: '#1f5fa8', label: 'Edificio Azul · Salida L3' },
  spine:   { main: '#6ca6b8', soft: 'rgba(108, 166, 184, 0.10)', cad: '#4f7a88', label: 'Eje de Pasarelas' },
  garden:  { main: '#41b56e', soft: 'rgba(65, 181, 110, 0.14)', cad: '#2d8a50', label: 'Jardín Terapéutico' },
  plaza:   { main: '#347fd1', soft: 'rgba(52, 127, 209, 0.12)', cad: '#1f5fa8', label: 'Exterior · Avda. de Córdoba' }
};

const ROOMS = [
  {
    id: 'vestibulo',
    code: 'PB · MÓD. A',
    name: 'Vestíbulo Principal',
    subtitle: 'Admisión General y Punto de Control',
    wing: 'green',
    x: 260, y: 460, w: 440, h: 420,
    floor: 'tile'
  },
  {
    id: 'urgencias',
    code: 'PB · URG',
    name: 'Urgencias Generales',
    subtitle: 'Triaje Manchester y Boxes de Atención',
    wing: 'red',
    x: 260, y: 90, w: 440, h: 350,
    floor: 'clinical'
  },
  {
    id: 'pasillo',
    code: 'EJE A–E',
    name: 'Pasillo Central',
    subtitle: 'Corredor Principal de Módulos',
    wing: 'spine',
    x: 720, y: 460, w: 1460, h: 160,
    floor: 'corridor'
  },
  {
    id: 'radiologia',
    code: 'PB · MÓD. B',
    name: 'Radiodiagnóstico',
    subtitle: 'Resonancia, TAC y Medicina Nuclear',
    wing: 'green',
    x: 720, y: 90, w: 460, h: 350,
    floor: 'clinical'
  },
  {
    id: 'farmacia',
    code: 'PB · MÓD. C',
    name: 'Farmacia Hospitalaria',
    subtitle: 'Dispensación y Almacén Seguro',
    wing: 'green',
    x: 1200, y: 90, w: 440, h: 350,
    floor: 'tile'
  },
  {
    id: 'quirofano',
    code: 'PB · MÓD. D',
    name: 'Quirófanos y UCI',
    subtitle: 'Bloque Técnico y Monitorización',
    wing: 'green',
    x: 1660, y: 90, w: 520, h: 350,
    floor: 'sterile'
  },
  {
    id: 'jardin',
    code: 'PATIO · J1',
    name: 'Jardín Terapéutico',
    subtitle: 'Patio Interior de Descanso',
    wing: 'garden',
    x: 720, y: 640, w: 460, h: 240,
    floor: 'garden'
  },
  {
    id: 'pasarela',
    code: 'PASARELA 15m',
    name: 'Pasarela de Vidrio',
    subtitle: 'Conexión al Edificio Mostaza (CAA)',
    wing: 'mustard',
    x: 1300, y: 640, w: 160, h: 300,
    floor: 'glass'
  },
  {
    id: 'materno',
    code: 'PB · MÓD. E',
    name: 'Materno-Infantil',
    subtitle: 'Consultas Pediátricas y Sala Sensorial',
    wing: 'green',
    x: 1660, y: 640, w: 520, h: 320,
    floor: 'pediatric'
  },
  {
    id: 'caa',
    code: 'ED. MOSTAZA',
    name: 'Centro de Act. Ambulatorias',
    subtitle: 'Archivo Técnico y Cuadro Eléctrico',
    wing: 'mustard',
    x: 1080, y: 960, w: 600, h: 300,
    floor: 'tile'
  },
  {
    id: 'galeria',
    code: 'GALERÍA SUR',
    name: 'Galería de Conexión',
    subtitle: 'Paso Subterráneo hacia Edificio Azul',
    wing: 'blue',
    x: 720, y: 1050, w: 340, h: 120,
    floor: 'corridor'
  },
  {
    id: 'azul',
    code: 'ED. AZUL',
    name: 'Edificio Azul · Salida',
    subtitle: 'Antiguo Materno-Infantil · Acceso L3',
    wing: 'blue',
    x: 260, y: 900, w: 440, h: 360,
    floor: 'tile'
  },
  {
    id: 'salida_plaza',
    code: 'EXTERIOR',
    name: 'Avda. de Córdoba · Metro L3',
    subtitle: 'Estación Hospital 12 de Octubre',
    wing: 'plaza',
    x: 80, y: 950, w: 160, h: 280,
    floor: 'plaza',
    isExitZone: true
  }
];

// Doors bridge exact 20px wall gaps between rooms
// orientation: 'h' = horizontal wall (door runs along X), 'v' = vertical wall (door runs along Y)
const DOORS = [
  { id: 'door_urgencias',       x: 430, y: 440, w: 100, h: 20, orientation: 'h', reqKey: null,      open: true,  label: 'Urgencias' },
  { id: 'door_pasillo',         x: 700, y: 490, w: 20,  h: 100, orientation: 'v', reqKey: 'verde',   open: false, label: 'Eje A–E' },
  { id: 'door_radiologia',      x: 900, y: 440, w: 100, h: 20, orientation: 'h', reqKey: null,      open: true,  label: 'Módulo B' },
  { id: 'door_farmacia',        x: 1370,y: 440, w: 100, h: 20, orientation: 'h', reqKey: null,      open: true,  label: 'Módulo C' },
  { id: 'door_quirofano',       x: 1870,y: 440, w: 100, h: 20, orientation: 'h', reqKey: 'blanca',  open: false, label: 'Módulo D' },
  { id: 'door_jardin',          x: 900, y: 620, w: 100, h: 20, orientation: 'h', reqKey: null,      open: true,  label: 'Jardín' },
  { id: 'door_pasarela',        x: 1330,y: 620, w: 100, h: 20, orientation: 'h', reqKey: 'mostaza', open: false, label: 'Pasarela CAA' },
  { id: 'door_materno',         x: 1870,y: 620, w: 100, h: 20, orientation: 'h', reqKey: 'blanca',  open: false, label: 'Módulo E' },
  { id: 'door_caa_norte',       x: 1330,y: 940, w: 100, h: 20, orientation: 'h', reqKey: null,      open: true,  label: 'CAA' },
  { id: 'door_galeria_este',    x: 1060,y: 1060,w: 20,  h: 100, orientation: 'v', reqKey: null,      open: true,  label: 'Galería' },
  { id: 'door_azul',            x: 700, y: 1060,w: 20,  h: 100, orientation: 'v', reqKey: 'azul',    open: false, label: 'Ed. Azul' },
  { id: 'door_vestibulo_azul',  x: 430, y: 880, w: 100, h: 20, orientation: 'h', reqKey: 'azul',    open: false, label: 'Acceso Directo' },
  { id: 'door_salida',          x: 240, y: 1030,w: 20,  h: 100, orientation: 'v', reqKey: 'codigo',  open: false, label: 'SALIDA L3', isExit: true }
];

// Architectural furniture & hospital equipment (used for both CAD rendering and collision)
// Keep solid: false for rugs, floor markings, benches you can walk near, or decorative zones
const PROPS = [
  // VESTÍBULO PRINCIPAL (Módulo A: x 260..700, y 460..880)
  { type: 'desk',     x: 320, y: 635, w: 170, h: 48, solid: true, label: 'ADMISIÓN' },
  { type: 'bench',    x: 300, y: 760, w: 90,  h: 28, solid: true },
  { type: 'bench',    x: 560, y: 760, w: 90,  h: 28, solid: true },
  { type: 'plant',    x: 642, y: 650, w: 32,  h: 32, solid: true },
  { type: 'kiosk',    x: 565, y: 495, w: 38,  h: 38, solid: true },

  // URGENCIAS GENERALES (x 260..700, y 90..440)
  { type: 'bed',      x: 295, y: 120, w: 90,  h: 52, solid: true },
  { type: 'bed',      x: 295, y: 200, w: 90,  h: 52, solid: true },
  { type: 'bed',      x: 295, y: 280, w: 90,  h: 52, solid: true },
  { type: 'counter',  x: 540, y: 130, w: 120, h: 44, solid: true, label: 'TRIAJE' },
  { type: 'monitor',  x: 580, y: 255, w: 68,  h: 46, solid: true, accent: '#d94d4d' },
  { type: 'ambulance',x: 445, y: 95,  w: 62,  h: 20, solid: false, text: 'AMBULANCIAS' },

  // PASILLO CENTRAL (x 720..2180, y 460..620)
  { type: 'column',   x: 1090, y: 526, w: 28, h: 28, solid: true },
  { type: 'column',   x: 1580, y: 526, w: 28, h: 28, solid: true },
  { type: 'column',   x: 2050, y: 526, w: 28, h: 28, solid: true },
  { type: 'bench',    x: 1160, y: 582, w: 84, h: 22, solid: true },
  { type: 'bench',    x: 1660, y: 582, w: 84, h: 22, solid: true },
  { type: 'signmat',  x: 745,  y: 526, w: 90, h: 28, solid: false, text: '◄ A · URG' },
  { type: 'signmat',  x: 1210, y: 472, w: 100,h: 20, solid: false, text: 'MÓD. B–C' },
  { type: 'signmat',  x: 1920, y: 472, w: 110,h: 20, solid: false, text: 'MÓD. D–E ►' },

  // RADIODIAGNÓSTICO (Módulo B: x 720..1180, y 90..440)
  { type: 'mri',      x: 785, y: 145, w: 130, h: 110, solid: true },
  { type: 'console',  x: 1015,y: 145, w: 120, h: 48, solid: true, label: 'NEGATOSCOPIO' },
  { type: 'desk',     x: 1030,y: 280, w: 110, h: 42, solid: true },
  { type: 'radiation',x: 760, y: 315, w: 36,  h: 36, solid: false },

  // FARMACIA HOSPITALARIA (Módulo C: x 1200..1640, y 90..440)
  { type: 'shelf',    x: 1235,y: 120, w: 115, h: 32, solid: true },
  { type: 'shelf',    x: 1235,y: 190, w: 115, h: 32, solid: true },
  { type: 'shelf',    x: 1235,y: 260, w: 115, h: 32, solid: true },
  { type: 'cabinet',  x: 1480,y: 128, w: 115, h: 48, solid: true, label: 'VITRINA' },
  { type: 'desk',     x: 1485,y: 280, w: 110, h: 42, solid: true, label: 'ENTREGA' },

  // QUIRÓFANOS Y UCI (Módulo D: x 1660..2180, y 90..440)
  { type: 'op_table', x: 1750,y: 155, w: 130, h: 74, solid: true },
  { type: 'bed',      x: 2040,y: 125, w: 100, h: 56, solid: true },
  { type: 'bed',      x: 2040,y: 225, w: 100, h: 56, solid: true },
  { type: 'monitor',  x: 1905,y: 148, w: 68,  h: 48, solid: true, accent: '#22a885' },
  { type: 'scrub',    x: 1715,y: 335, w: 92,  h: 34, solid: true, label: 'LAVABO' },

  // JARDÍN TERAPÉUTICO (x 720..1180, y 640..880)
  { type: 'fountain', x: 905, y: 725, w: 90,  h: 66, solid: true },
  { type: 'tree',     x: 765, y: 695, w: 58,  h: 58, solid: true },
  { type: 'tree',     x: 1070,y: 695, w: 58,  h: 58, solid: true },
  { type: 'tree',     x: 765, y: 790, w: 54,  h: 54, solid: true },
  { type: 'bench',    x: 1045,y: 805, w: 95,  h: 28, solid: true },

  // MATERNO-INFANTIL (Módulo E: x 1660..2180, y 640..960)
  { type: 'crib',     x: 1715,y: 735, w: 72,  h: 52, solid: true },
  { type: 'crib',     x: 1715,y: 825, w: 72,  h: 52, solid: true },
  { type: 'playrug',  x: 1860,y: 765, w: 140, h: 115, solid: false },
  { type: 'board',    x: 2045,y: 745, w: 92,  h: 52, solid: true, label: 'SENSORIAL' },
  { type: 'bench',    x: 2040,y: 870, w: 100, h: 28, solid: true },

  // CENTRO DE ACTIVIDADES AMBULATORIAS (Edificio Mostaza: x 1080..1680, y 960..1260)
  { type: 'shelf',    x: 1130,y: 1165,w: 150, h: 36, solid: true },
  { type: 'shelf',    x: 1475,y: 1165,w: 150, h: 36, solid: true },
  { type: 'desk',     x: 1140,y: 1005,w: 120, h: 42, solid: true, label: 'ARCHIVO' },
  { type: 'panel',    x: 1505,y: 1005,w: 120, h: 46, solid: true, label: 'CUADRO CAA' },
  { type: 'table_rd', x: 1345,y: 1110,w: 72,  h: 72, solid: true },

  // EDIFICIO AZUL (Salida: x 260..700, y 900..1260)
  { type: 'desk',     x: 425, y: 1165,w: 130, h: 44, solid: true, label: 'SEGURIDAD' },
  { type: 'keypad',   x: 286, y: 970, w: 42,  h: 46, solid: true },
  { type: 'plant',    x: 630, y: 935, w: 32,  h: 32, solid: true },
  { type: 'plant',    x: 630, y: 1195,w: 32,  h: 32, solid: true },
  { type: 'metro_sign', x: 112, y: 1030, w: 96, h: 100, solid: false }
];

// Interactive Points of Interest (POIs)
const POIS = [
  {
    id: 'poi_admision',
    roomId: 'vestibulo',
    x: 405, y: 695,
    kind: 'note',
    icon: 'file',
    label: 'Mostrador de Admisión',
    prompt: 'Leer parte de guardia',
    puzzleType: 'note_intro'
  },
  {
    id: 'poi_urg_nota',
    roomId: 'urgencias',
    x: 430, y: 205,
    kind: 'note',
    icon: 'file',
    label: 'Historia de 1973',
    prompt: 'Leer recorte mural',
    puzzleType: 'note_1973'
  },
  {
    id: 'poi_triaje',
    roomId: 'urgencias',
    x: 600, y: 318,
    kind: 'puzzle',
    icon: 'pulse',
    label: 'Monitor de Triaje',
    prompt: 'Resolver triaje',
    puzzleType: 'triage',
    givesKey: 'verde',
    givesDigitSlot: 0
  },
  {
    id: 'poi_jardin',
    roomId: 'jardin',
    x: 1055, y: 775,
    kind: 'note',
    icon: 'coffee',
    label: 'Nota del Celador y Café',
    prompt: 'Examinar banco',
    puzzleType: 'note_celador'
  },
  {
    id: 'poi_radiologia',
    roomId: 'radiologia',
    x: 1070, y: 215,
    kind: 'puzzle',
    icon: 'xray',
    label: 'Negatoscopio Rayos X',
    prompt: 'Inspeccionar placas',
    puzzleType: 'xray',
    givesDigitSlot: 1
  },
  {
    id: 'poi_farmacia',
    roomId: 'farmacia',
    x: 1538, y: 198,
    kind: 'puzzle',
    icon: 'flask',
    label: 'Vitrina de Dosificación',
    prompt: 'Abrir vitrina',
    puzzleType: 'pharmacy',
    givesKey: 'blanca'
  },
  {
    id: 'poi_quirofano',
    roomId: 'quirofano',
    x: 1938, y: 222,
    kind: 'puzzle',
    icon: 'ecg',
    label: 'Monitor ECG Quirófano',
    prompt: 'Sincronizar ECG',
    puzzleType: 'ecg',
    givesDigitSlot: 2
  },
  {
    id: 'poi_materno',
    roomId: 'materno',
    x: 2020, y: 790,
    kind: 'puzzle',
    icon: 'grid',
    label: 'Panel Sensorial Pediátrico',
    prompt: 'Activar secuencia',
    puzzleType: 'pediatric',
    givesKey: 'mostaza'
  },
  {
    id: 'poi_caa',
    roomId: 'caa',
    x: 1565, y: 1072,
    kind: 'puzzle',
    icon: 'bolt',
    label: 'Cuadro Eléctrico CAA',
    prompt: 'Restablecer circuitos',
    puzzleType: 'breakers',
    givesKey: 'azul',
    givesDigitSlot: 3
  },
  {
    id: 'poi_caa_nota',
    roomId: 'caa',
    x: 1200, y: 1070,
    kind: 'note',
    icon: 'file',
    label: 'Plano Histórico del Campus',
    prompt: 'Leer ficha',
    puzzleType: 'note_campus'
  },
  {
    id: 'poi_salida',
    roomId: 'azul',
    x: 342, y: 1010,
    kind: 'exit',
    icon: 'lock',
    label: 'Terminal Salida Metro L3',
    prompt: 'Introducir código',
    puzzleType: 'exit_keypad'
  }
];
