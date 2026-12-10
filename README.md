G
GymPT
TRAIN SMART · LIVE STRONG
BETA
DEIN ÜBERBLICK
Schön, dass du da bist.
Trainings-Sätze
0
Insgesamt erfasst
Körpergewicht
77 kg
Letzter Eintrag
Protein heute
0 g
Von 125 g
Kalorien heute
0
Von 2.300 kcal
Deine Trainingswoche
OK / UK
Montag · Oberkörper
Brust, Rücken, Schultern, Arme
01
Mittwoch · Unterkörper
Beine und Rumpf
02
Freitag · Oberkörper
Oberkörper-Variante
03
Training erfassen →
⌂
Home
🏋
Training
◉
Ernährung
♨
Rezepte
↗
Fortschritt



const CACHE='gympt-shell-v1';
const FILES=['./','./index.html','./manifest.webmanifest','./icons/gympt-192.svg','./icons/gympt-512.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return res}).catch(()=>caches.match('./index.html'))))});
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="#b7f36b"/><path d="M22 40h8v20h-8zM34 32h9v36h-9zM57 32h9v36h-9zM70 40h8v20h-8zM43 46h14v8H43z" fill="#15200f"/><text x="50" y="88" text-anchor="middle" font-family="Arial" font-size="12" font-weight="bold" fill="#15200f">GymPT</text></svg># GymPT