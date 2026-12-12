// Zentrale Textverwaltung. Weitere Sprachen: neues Objekt (z. B. "en") anlegen und in `dict` eintragen.
const de = {
  nav: { home: 'Home', training: 'Training', nutrition: 'Ernährung', recipes: 'Rezepte', progress: 'Fortschritt', profile: 'Profil' },
  muscles: { brust: 'Brust', ruecken: 'Rücken', schultern: 'Schultern', bizeps: 'Bizeps', trizeps: 'Trizeps', bauch: 'Bauch',
    quadrizeps: 'Quadrizeps', beinbeuger: 'Beinbeuger', gesaess: 'Gesäß', waden: 'Waden', unterarme: 'Unterarme' },
  meals: { breakfast: 'Frühstück', lunch: 'Mittagessen', dinner: 'Abendessen', snack: 'Snacks' },
  nutrients: { kcal: 'Kalorien', p: 'Protein', c: 'Kohlenhydrate', f: 'Fett', fiber: 'Ballaststoffe' },
  measures: { kg: 'Körpergewicht (kg)', fat: 'Körperfett (%)', chest: 'Brust (cm)', waist: 'Taille (cm)', hip: 'Hüfte (cm)',
    arm: 'Oberarm (cm)', thigh: 'Oberschenkel (cm)', calf: 'Waden (cm)' },
  activity: { low: 'Niedrig', medium: 'Mittel', high: 'Hoch' },
  level: { '': 'Nicht angegeben', beginner: 'Anfänger', advanced: 'Fortgeschritten', expert: 'Erfahren' },
  goals: { fitness: 'Allgemeine Fitness', muscle: 'Muskelaufbau', fatloss: 'Fettabbau', strength: 'Kraft' },
};
const dict = { de };
let lang = 'de';
export function t(path, fallback) {
  const v = path.split('.').reduce((o, k) => (o == null ? o : o[k]), dict[lang]);
  return v ?? fallback ?? path;
}
export const setLang = l => { if (dict[l]) lang = l; };
