// Skin stagionali: grafiche temporanee che si appoggiano SOPRA la grafica del sito.
// I file di ogni skin stanno in public/skin/<id>/ (skin.css + skin.js) e vengono
// caricati solo quando la skin è attiva dal pannello di controllo.
// La grafica originale del sito non viene mai modificata: spegnendo la skin
// i suoi file non vengono più caricati e il sito torna esattamente com'era.
export interface SkinInfo {
  id: string;
  nome: string;
  descrizione: string;
  colori: string[];
}

export const SKINS: SkinInfo[] = [
  {
    id: 'natale',
    nome: 'Natale',
    descrizione: 'Aurora boreale, paesaggio artico innevato, ghirlanda con lucine, neve sui riquadri, pulsanti rossi e oro, conto alla rovescia.',
    colori: ['#1b5236', '#d8b25a', '#b8283a', '#0d2342'],
  },
  {
    id: 'capodanno',
    nome: 'Capodanno',
    descrizione: 'Roma di notte con i fuochi d\'artificio, coriandoli d\'oro, champagne e orologio della mezzanotte, pulsanti neri e oro, conto alla rovescia al 2027.',
    colori: ['#0a0a0c', '#e9c46a', '#f6e3a6', '#26262a'],
  },
];

export const SKIN_SETTING_KEY = 'skinAttiva';
