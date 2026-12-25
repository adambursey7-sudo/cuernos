// Guía «Contra zona»: por cada zona o defensa mixta, cómo se reconoce, dónde están sus huecos (dibujados en la pista),
// cómo colocarse, qué hacer y qué jugadas de la biblioteca valen. Los textos son propios y citan de dónde sale la idea;
// los puntos de la pista son orientativos. `revisar`: lo que las fuentes leídas no cubren y Adam debe confirmar.
import type { Fuente } from './enciclopedia/formato';
import type { Punto } from './tipos';

export interface Hueco {
  nombre: string;
  en: Punto;
}

export interface GuiaZona {
  id: string;
  nombre: string;
  /** Una frase para reconocerla desde el banquillo. */
  reconocer: string;
  /** Dónde se colocan los cinco defensores con el balón arriba. */
  defensores: [Punto, Punto, Punto, Punto, Punto];
  huecos: Hueco[];
  /** Colocación recomendada del ataque: nombre y puntos de los puestos 1 a 5. */
  colocacion: string;
  ataque: [Punto, Punto, Punto, Punto, Punto];
  hacer: string[];
  evitar: string[];
  /** Jugadas de la biblioteca para atacarla. */
  jugadas: string[];
  /** Ficha de la biblioteca para jugarla nosotros. */
  defenderla?: string;
  fuentes: Fuente[];
  revisar?: string;
}

const CC: Fuente = { titulo: "Coach's Clipboard: ataque contra zonas", url: 'https://coachesclipboard.net/ZoneOffense.html' };
const CC122: Fuente = { titulo: "Coach's Clipboard: ataque contra la 1-2-2", url: 'https://coachesclipboard.net/122zoneoffense.html' };
const CCMIX: Fuente = { titulo: "Coach's Clipboard: ataque contra defensas mixtas", url: 'https://www.coachesclipboard.net/BasketballOffensevsJunkDefenses.html' };
const BFC32: Fuente = { titulo: 'Basketball For Coaches: cómo ganar a una 3-2', url: 'https://www.basketballforcoaches.com/how-to-beat-a-3-2-zone-defense/' };
const BFC131: Fuente = { titulo: 'Basketball For Coaches: cómo ganar a una 1-3-1', url: 'https://www.basketballforcoaches.com/?p=9394' };
const HG: Fuente = { titulo: 'The Hoops Geek: cómo ganar a una 2-3', url: 'https://www.thehoopsgeek.com/how-to-beat-2-3-zone-defense' };

export const ZONAS: GuiaZona[] = [
  {
    id: '2-3', nombre: 'Zona 2-3',
    reconocer: 'Dos defensores arriba, dos a los lados y uno en el centro, cerca del aro.',
    defensores: [[58, 80], [92, 80], [32, 40], [75, 30], [118, 40]],
    huecos: [{ nombre: 'Poste alto', en: [75, 58] }, { nombre: 'Esquina corta', en: [36, 14] }, { nombre: 'Esquina corta', en: [114, 14] }],
    colocacion: '1-3-1: un solo base arriba, que parte a los dos de delante',
    ataque: [[75, 104], [22, 68], [128, 68], [75, 58], [114, 14]],
    hacer: ['Mover rápido el balón de lado a lado para que la zona corra.', 'Meter el balón al poste alto y, desde ahí, buscar la esquina corta.', 'Cargar un lado con más gente de la que pueden cubrir y tener paciencia.', 'Bloquear al defensor de abajo del lado débil y pasar largo a la esquina para el triple.'],
    evitar: ['Pasarla por fuera sin atacar los huecos.', 'Tirar de fuera antes de que el balón haya entrado al poste.'],
    jugadas: ['ataque-zona-2-3', 'zona-esquina-corta', 'ataque-zona-1-4-alto', 'bob-zona-tres-en-linea', 'sob-zona-sobrecarga'],
    defenderla: 'zona-2-3', fuentes: [CC, HG],
  },
  {
    id: '3-2', nombre: 'Zona 3-2',
    reconocer: 'Tres defensores arriba en línea y dos abajo. El del medio se hunde hacia el tiro libre.',
    defensores: [[75, 84], [38, 70], [112, 70], [52, 28], [98, 28]],
    huecos: [{ nombre: 'Esquina', en: [12, 14] }, { nombre: 'Esquina', en: [138, 14] }, { nombre: 'Poste alto', en: [75, 56] }],
    colocacion: '2-1-2: dos arriba, uno en el poste alto y tiradores abajo',
    ataque: [[52, 104], [98, 104], [138, 14], [75, 56], [12, 14]],
    hacer: ['Llevar el balón a la esquina: allí la zona se deforma.', 'Dar el balón en el poste alto a quien mejor pase.', 'Pase largo al lado débil cuando la zona se va hacia el balón.', 'Fintar el pase para mover a los defensores antes de darlo.'],
    evitar: ['Quedarse quietos esperando el balón.', 'Que el balón se pare en una mano.', 'No ir al rebote de ataque: en zona les cuesta cerrar.'],
    jugadas: ['ataque-zona-3-2', 'bob-zona-tres-en-linea', 'sob-zona-sobrecarga'],
    defenderla: 'zona-3-2', fuentes: [BFC32, CC],
  },
  {
    id: '1-3-1', nombre: 'Zona 1-3-1',
    reconocer: 'Uno arriba, tres en línea a media altura y uno abajo que corre de esquina a esquina. Suele buscar dos contra uno.',
    defensores: [[75, 98], [35, 66], [75, 58], [115, 66], [75, 24]],
    huecos: [{ nombre: 'Esquina', en: [12, 14] }, { nombre: 'Esquina', en: [138, 14] }, { nombre: 'Poste bajo débil', en: [48, 20] }],
    colocacion: '2-1-2: dos arriba, uno a cada lado del defensor de delante',
    ataque: [[48, 108], [102, 108], [138, 14], [75, 74], [48, 20]],
    hacer: ['Cambiar el balón de lado para salir del dos contra uno.', 'Bloquear al defensor de arriba.', 'Pase por alto al poste bajo del lado débil.', 'Cargar cuatro jugadores en un lado.', 'Ir al rebote: es su punto flojo.'],
    evitar: ['Recibir y ponerse a mirar: hay que saber el siguiente pase antes.', 'Poner en el poste alto al más alto en vez de a quien mejor pasa.'],
    jugadas: ['ataque-zona-1-3-1', 'ataque-zona-1-3-1-fondo', 'sob-zona-sobrecarga'],
    defenderla: 'zona-1-3-1', fuentes: [BFC131, CC],
  },
  {
    id: '1-2-2', nombre: 'Zona 1-2-2',
    reconocer: 'Uno arriba que sale al base, dos en las alas y dos abajo.',
    defensores: [[75, 94], [44, 66], [106, 66], [52, 28], [98, 28]],
    huecos: [{ nombre: 'Centro de la zona', en: [75, 48] }, { nombre: 'Esquina', en: [138, 14] }, { nombre: 'Esquina', en: [12, 14] }],
    colocacion: 'Dos arriba, dos dentro y el mejor tirador corriendo por la línea de fondo',
    ataque: [[52, 106], [98, 106], [138, 14], [75, 48], [110, 22]],
    hacer: ['El tirador corre de esquina a esquina hacia el lado del balón.', 'Con el balón arriba, el poste entra al centro de la zona y vuelve.', 'Fintar el pase a la esquina y darlo dentro.', 'Cortar por detrás y pasar largo al tirador de la esquina.'],
    evitar: ['Usar de corredor a alguien que no tira: sin tiro, la esquina no obliga a salir.'],
    jugadas: ['ataque-zona-3-2', 'bob-zona-tres-en-linea', 'sob-zona-sobrecarga'],
    fuentes: [CC122, CC],
    revisar: 'La biblioteca no tiene una jugada propia contra la 1-2-2. Se enlaza la de la 3-2 porque las dos dejan libres las esquinas.',
  },
  {
    id: '2-1-2', nombre: 'Zona 2-1-2',
    reconocer: 'Como la 2-3, pero el del centro sube al tiro libre y tapa el poste alto.',
    defensores: [[58, 84], [92, 84], [75, 54], [48, 28], [102, 28]],
    huecos: [{ nombre: 'Esquina', en: [12, 14] }, { nombre: 'Esquina', en: [138, 14] }, { nombre: 'Bajo el aro', en: [75, 26] }],
    colocacion: '1-3-1: un solo base arriba, igual que contra la 2-3',
    ataque: [[75, 108], [22, 68], [128, 68], [75, 70], [112, 14]],
    hacer: ['Poner a alguien en el poste alto para que el del centro no pueda bajar.', 'Con el del centro arriba, buscar el pase por detrás, cerca del aro.', 'Llevar el balón a la esquina y volver a sacarlo rápido.'],
    evitar: ['Forzar el pase al poste alto: es justo lo que tapa.'],
    jugadas: ['ataque-zona-2-3', 'zona-esquina-corta', 'ataque-zona-1-4-alto'],
    defenderla: 'zona-2-1-2', fuentes: [CC],
    revisar: 'Las fuentes solo dicen que contra dos defensores arriba se ataca con un base. Los huecos y qué hacer son criterio propio.',
  },
  {
    id: 'match-up', nombre: 'Zona que se empareja (match-up)',
    reconocer: 'Empieza como una zona, pero cada defensor acaba pegado a quien entra en su sitio. Parece individual.',
    defensores: [[60, 88], [92, 88], [35, 46], [75, 32], [115, 46]],
    huecos: [{ nombre: 'Poste alto', en: [75, 58] }, { nombre: 'Lado débil', en: [22, 66] }, { nombre: 'Esquina corta', en: [114, 14] }],
    colocacion: 'Colocación distinta a la suya y cambiarla con cortes',
    ataque: [[75, 108], [22, 66], [128, 68], [75, 58], [114, 14]],
    hacer: ['Cortar de un lado a otro: tienen que decidir quién sigue a quién.', 'Llenar enseguida el sitio que deja el que corta.', 'Bloquear dentro de la zona para que dos defensores duden.'],
    evitar: ['Quedarse quietos: así se convierte en una individual cómoda.'],
    jugadas: ['ataque-zona-matchup'],
    defenderla: 'def-zona-emparejamiento', fuentes: [],
    revisar: 'No he encontrado una fuente abierta que la explique. Sale de la ficha que ya había en la biblioteca y de criterio propio.',
  },
  {
    id: 'caja-1', nombre: 'Caja y uno',
    reconocer: 'Cuatro en cuadrado y uno persiguiendo a tu mejor jugador por toda la pista.',
    defensores: [[30, 74], [55, 62], [95, 62], [55, 26], [95, 26]],
    huecos: [{ nombre: 'Centro de la caja', en: [75, 44] }, { nombre: 'Ala libre', en: [128, 66] }, { nombre: 'Esquina', en: [138, 14] }],
    colocacion: 'Tu ataque de zona de siempre, con el jugador perseguido de corredor',
    ataque: [[75, 104], [20, 74], [128, 66], [75, 44], [138, 14]],
    hacer: ['Usar el ataque contra zona que ya sabe el equipo.', 'Que el perseguido corra por la línea de fondo y pase por los bloqueos.', 'Aprovechar que los otros cuatro atacan a cuatro que defienden en zona.'],
    evitar: ['Buscar siempre al jugador perseguido.', 'Inventar un ataque nuevo en mitad del partido.'],
    jugadas: ['ataque-caja-y-uno'],
    defenderla: 'def-caja-y-uno', fuentes: [CCMIX, CC122],
  },
  {
    id: 'triangulo-2', nombre: 'Triángulo y dos',
    reconocer: 'Tres en triángulo cerca del aro y dos persiguiendo a tus dos mejores de fuera.',
    defensores: [[30, 74], [120, 74], [75, 62], [55, 26], [95, 26]],
    huecos: [{ nombre: 'Arriba', en: [75, 90] }, { nombre: 'Codo', en: [51, 56] }, { nombre: 'Codo', en: [99, 56] }],
    colocacion: 'Los dos perseguidos en las alas, el base arriba, un grande en el poste alto y otro en el fondo',
    ataque: [[75, 108], [20, 74], [130, 74], [75, 72], [112, 14]],
    hacer: ['El base bota hacia dentro para atraer al de arriba del triángulo.', 'El grande bloquea al que persigue y el alero sale a tirar al tiro libre.', 'Si el de abajo se adelanta, el grande corta por detrás.', 'Si el base tira bien, bajar los aleros a las esquinas para dejarle dos contra uno arriba.'],
    evitar: ['Que los dos perseguidos se queden parados en las alas.'],
    jugadas: ['ataque-caja-y-uno'],
    defenderla: 'def-triangulo-y-dos', fuentes: [CCMIX],
    revisar: 'La biblioteca no tiene una jugada propia contra el triángulo y dos; se enlaza la de la caja y uno, que es la más parecida.',
  },
];

export const zonaPorId = (id: string): GuiaZona | undefined => ZONAS.find((z) => z.id === id);

/** Lo que cabe en el plan de un partido. */
export const TOPE_PLAN = 600;

/** Resumen corto de una zona para el plan del partido. */
export const textoPlan = (z: GuiaZona): string => `Si nos hacen ${z.nombre.toLowerCase()}: ${z.colocacion}. ${z.hacer.slice(0, 2).join(' ')}`;

/** Añade la zona al plan. Dice si ya estaba o si no cabe, para no cortar nada sin avisar. */
export function sumarAlPlan(plan: string | undefined, z: GuiaZona): { plan: string; estado: 'puesto' | 'ya' | 'no-cabe' } {
  const antes = plan?.trim() ?? '';
  if (antes.includes(`Si nos hacen ${z.nombre.toLowerCase()}:`)) return { plan: antes, estado: 'ya' };
  const nuevo = [antes, textoPlan(z)].filter(Boolean).join('\n');
  return nuevo.length > TOPE_PLAN ? { plan: antes, estado: 'no-cabe' } : { plan: nuevo, estado: 'puesto' };
}
