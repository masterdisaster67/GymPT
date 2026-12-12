// Eingebaute Stammdaten: Übungen, Lebensmittel, Rezepte, Standard-Trainingsplan.
// Nährwerte der Lebensmittel sind gerundete ALLGEMEINE RICHTWERTE pro 100 g (estimated: true), keine Herstellerangaben.
export const MUSCLES = ['brust', 'ruecken', 'schultern', 'bizeps', 'trizeps', 'bauch', 'quadrizeps', 'beinbeuger', 'gesaess', 'waden', 'unterarme'];
export const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'];

const ex = (id, name, muscle, type, equipment, sets, min, max, desc) =>
  ({ id, name, muscle, type, equipment, sets, reps: [min, max], desc, media: null, builtin: true });

export const EXERCISES = [
  ex('bankdruecken', 'Bankdrücken', 'brust', 'Grundübung', 'Langhantel', 3, 6, 10, 'Flach auf der Bank liegen, Stange kontrolliert zur Brust senken und wieder hochdrücken.'),
  ex('schraegbank', 'Schrägbankdrücken', 'brust', 'Grundübung', 'Kurzhanteln', 3, 8, 12, 'Auf der leicht geneigten Bank Kurzhanteln über der oberen Brust nach oben drücken.'),
  ex('fliegende', 'Fliegende', 'brust', 'Isolation', 'Kabelzug', 3, 10, 15, 'Arme leicht gebeugt in einem Bogen vor der Brust zusammenführen.'),
  ex('latzug', 'Latzug', 'ruecken', 'Grundübung', 'Kabelzug', 3, 8, 12, 'Stange zur oberen Brust ziehen, Schulterblätter nach unten und hinten.'),
  ex('rudern', 'Rudern', 'ruecken', 'Grundübung', 'Kabelzug', 3, 8, 12, 'Griff zum Bauch ziehen, Rücken gerade halten, Ellbogen eng am Körper.'),
  ex('klimmzuege', 'Klimmzüge', 'ruecken', 'Grundübung', 'Klimmzugstange', 3, 5, 10, 'Aus dem Hang den Körper hochziehen, bis das Kinn über der Stange ist.'),
  ex('schulterdruecken', 'Schulterdrücken', 'schultern', 'Grundübung', 'Kurzhanteln', 3, 8, 12, 'Kurzhanteln auf Schulterhöhe über den Kopf drücken, ohne ins Hohlkreuz zu gehen.'),
  ex('seitheben', 'Seitheben', 'schultern', 'Isolation', 'Kurzhanteln', 3, 12, 15, 'Arme leicht gebeugt seitlich bis auf Schulterhöhe anheben.'),
  ex('facepull', 'Face Pulls', 'schultern', 'Isolation', 'Kabelzug', 3, 12, 15, 'Seil Richtung Gesicht ziehen, Ellbogen hoch, hintere Schulter anspannen.'),
  ex('bizepscurls', 'Bizepscurls', 'bizeps', 'Isolation', 'Kurzhanteln', 3, 8, 12, 'Kurzhanteln ohne Schwung zur Schulter beugen und kontrolliert absenken.'),
  ex('hammercurls', 'Hammercurls', 'bizeps', 'Isolation', 'Kurzhanteln', 3, 8, 12, 'Wie Curls, aber mit neutralem Griff (Daumen zeigen nach oben).'),
  ex('trizepsdruecken', 'Trizepsdrücken', 'trizeps', 'Isolation', 'Kabelzug', 3, 10, 15, 'Ellbogen am Körper fixieren und den Griff nach unten durchstrecken.'),
  ex('frenchpress', 'French Press', 'trizeps', 'Isolation', 'SZ-Stange', 3, 8, 12, 'Liegend die Stange hinter den Kopf senken und per Ellbogenstreckung hochdrücken.'),
  ex('crunches', 'Crunches', 'bauch', 'Isolation', 'Körpergewicht', 3, 12, 20, 'Oberkörper kontrolliert einrollen, Lendenwirbelsäule bleibt am Boden.'),
  ex('beinheben', 'Beinheben', 'bauch', 'Isolation', 'Körpergewicht', 3, 10, 15, 'Im Hang oder liegend die Beine gestreckt anheben, ohne zu schwingen.'),
  ex('kniebeugen', 'Kniebeugen', 'quadrizeps', 'Grundübung', 'Langhantel', 3, 5, 8, 'Stange auf dem oberen Rücken, Hüfte nach hinten unten, Knie folgen den Zehen.'),
  ex('beinpresse', 'Beinpresse', 'quadrizeps', 'Grundübung', 'Maschine', 3, 8, 12, 'Plattform kontrolliert absenken und mit den Füßen wegdrücken, Knie nicht überstrecken.'),
  ex('beinstrecker', 'Beinstrecker', 'quadrizeps', 'Isolation', 'Maschine', 3, 10, 15, 'Unterschenkel gegen den Widerstand strecken und langsam zurückführen.'),
  ex('beinbeuger', 'Beinbeuger', 'beinbeuger', 'Isolation', 'Maschine', 3, 10, 15, 'Unterschenkel gegen den Widerstand Richtung Gesäß beugen.'),
  ex('rdl', 'Rumänisches Kreuzheben', 'beinbeuger', 'Grundübung', 'Langhantel', 3, 6, 10, 'Mit fast gestreckten Beinen die Hüfte nach hinten schieben, Rücken gerade, Stange nah am Körper.'),
  ex('hipthrust', 'Hip Thrust', 'gesaess', 'Grundübung', 'Langhantel', 3, 8, 12, 'Oberer Rücken auf der Bank, Hüfte kräftig nach oben strecken und Gesäß anspannen.'),
  ex('ausfallschritte', 'Ausfallschritte', 'gesaess', 'Grundübung', 'Kurzhanteln', 3, 8, 12, 'Großer Schritt nach vorn, hinteres Knie senken, kraftvoll zurückdrücken.'),
  ex('wadenheben', 'Wadenheben', 'waden', 'Isolation', 'Maschine', 4, 10, 15, 'Auf den Fußballen hochdrücken, oben kurz halten, unten voll dehnen.'),
  ex('handgelenkcurls', 'Handgelenkcurls', 'unterarme', 'Isolation', 'Kurzhanteln', 3, 12, 20, 'Unterarme aufgelegt, nur die Handgelenke beugen und strecken.'),
];

// Namen der alten GymPT-Version -> neue Übungs-IDs (für die Datenübernahme)
export const LEGACY_EXERCISE_IDS = {
  'Bankdrücken': 'bankdruecken', 'Latzug': 'latzug', 'Rudern': 'rudern', 'Schulterdrücken': 'schulterdruecken',
  'Bizepscurls': 'bizepscurls', 'Trizepsdrücken': 'trizepsdruecken', 'Kniebeugen': 'kniebeugen', 'Beinpresse': 'beinpresse',
  'Beinbeuger': 'beinbeuger', 'Beinstrecker': 'beinstrecker', 'Wadenheben': 'wadenheben',
};

const food = (id, name, kcal, p, c, f, fiber, portion = 100) =>
  ({ id, name, per: 100, portion, kcal, p, c, f, fiber, estimated: true, builtin: true });

export const FOODS = [
  food('skyr', 'Skyr natur', 63, 11, 4, 0.2, 0, 150),
  food('magerquark', 'Magerquark', 67, 12, 4, 0.3, 0, 125),
  food('cottage', 'Körniger Frischkäse', 98, 11, 3.4, 4.3, 0, 100),
  food('milch', 'Vollmilch 3,5 %', 64, 3.3, 4.8, 3.6, 0, 200),
  food('ei', 'Ei (Größe M, ca. 58 g)', 143, 12.6, 0.7, 9.5, 0, 58),
  food('haehnchen', 'Hähnchenbrust, gegart', 165, 31, 0, 3.6, 0, 150),
  food('lachs', 'Lachs, gegart', 208, 20, 0, 13, 0, 150),
  food('tofu', 'Tofu natur', 120, 12.5, 1.5, 7, 1, 150),
  food('whey', 'Proteinpulver (Whey)', 400, 80, 8, 6, 0, 30),
  food('haferflocken', 'Haferflocken', 372, 13.5, 58.7, 7, 10, 50),
  food('reis', 'Reis, gekocht', 130, 2.7, 28, 0.3, 0.4, 150),
  food('nudeln', 'Nudeln, gekocht', 155, 5.8, 31, 0.9, 1.8, 200),
  food('kartoffeln', 'Kartoffeln, gekocht', 77, 2, 17, 0.1, 1.8, 200),
  food('vollkornbrot', 'Vollkornbrot', 205, 8, 38, 1.5, 7, 40),
  food('linsen', 'Linsen, gekocht', 116, 9, 20, 0.4, 7.9, 150),
  food('brokkoli', 'Brokkoli, gegart', 38, 2.4, 7, 0.4, 3.3, 150),
  food('tomaten', 'Tomaten', 20, 0.9, 3.9, 0.2, 1.2, 100),
  food('spinat', 'Spinat', 26, 2.9, 3.6, 0.4, 2.2, 80),
  food('beeren', 'Beeren (gemischt)', 40, 0.8, 8, 0.4, 4, 100),
  food('banane', 'Banane', 92, 1.1, 22.8, 0.3, 2.6, 120),
  food('apfel', 'Apfel', 52, 0.3, 14, 0.2, 2.4, 150),
  food('olivenoel', 'Olivenöl', 884, 0, 0, 100, 0, 10),
  food('erdnussbutter', 'Erdnussbutter', 600, 25, 20, 50, 6, 20),
  food('kokosmilch', 'Kokosmilch', 197, 1.8, 2.8, 21, 0, 100),
  food('honig', 'Honig', 304, 0.3, 82, 0, 0.2, 10),
];

// Rezepte: Nährwerte werden IMMER aus den Zutaten berechnet (nutrition.recipeTotals).
// Bei Curry und Toast fehlten in der alten Version die Mengen – sie sind hier als Annahme ergänzt.
export const RECIPES = [
  { id: 'skyr-bowl', title: 'Protein-Skyr-Bowl', category: 'breakfast', portions: 1, builtin: true, image: null,
    ingredients: [{ foodId: 'skyr', grams: 300 }, { foodId: 'haferflocken', grams: 50 }, { foodId: 'beeren', grams: 100 }, { foodId: 'honig', grams: 10 }],
    steps: ['Skyr in eine Schüssel geben.', 'Haferflocken und Beeren darübergeben.', 'Mit Honig beträufeln.'] },
  { id: 'chicken-rice', title: 'Chicken Rice Bowl', category: 'lunch', portions: 1, builtin: true, image: null,
    ingredients: [{ foodId: 'haehnchen', grams: 150 }, { foodId: 'reis', grams: 150 }, { foodId: 'brokkoli', grams: 150 }, { foodId: 'olivenoel', grams: 5 }],
    steps: ['Reis und Brokkoli garen.', 'Hähnchenbrust in Streifen schneiden und im Öl anbraten.', 'Alles in einer Schüssel anrichten.'] },
  { id: 'tofu-curry', title: 'Tofu-Linsen-Curry', category: 'dinner', portions: 1, builtin: true, image: null,
    ingredients: [{ foodId: 'tofu', grams: 150 }, { foodId: 'linsen', grams: 150 }, { foodId: 'tomaten', grams: 100 }, { foodId: 'spinat', grams: 80 }, { foodId: 'kokosmilch', grams: 50 }],
    steps: ['Tofu würfeln und anbraten.', 'Tomaten, Linsen und Kokosmilch zugeben und köcheln lassen.', 'Spinat kurz unterheben, würzen, servieren.'] },
  { id: 'cottage-toast', title: 'Cottage-Cheese-Toast', category: 'snack', portions: 1, builtin: true, image: null,
    ingredients: [{ foodId: 'cottage', grams: 100 }, { foodId: 'vollkornbrot', grams: 80 }, { foodId: 'tomaten', grams: 50 }],
    steps: ['Brot toasten.', 'Mit körnigem Frischkäse bestreichen.', 'Tomatenscheiben darauflegen.'] },
];

export const DEFAULT_PLAN = {
  id: 'plan-ok-uk', name: 'Oberkörper / Unterkörper',
  days: [
    { id: 'tag-ok-a', name: 'Oberkörper A', exercises: ['bankdruecken', 'latzug', 'schulterdruecken', 'rudern', 'bizepscurls', 'trizepsdruecken'] },
    { id: 'tag-uk', name: 'Unterkörper', exercises: ['kniebeugen', 'beinpresse', 'rdl', 'beinstrecker', 'beinbeuger', 'wadenheben'] },
    { id: 'tag-ok-b', name: 'Oberkörper B', exercises: ['schraegbank', 'klimmzuege', 'seitheben', 'facepull', 'hammercurls', 'frenchpress'] },
  ],
};

export const allExercises = data => [...EXERCISES, ...data.exercises];
export const allFoods = data => [...FOODS, ...data.foods];
export const allRecipes = data => [...RECIPES, ...data.recipes];
export const byId = list => Object.fromEntries(list.map(x => [x.id, x]));
