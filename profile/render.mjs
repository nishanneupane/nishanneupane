import { mkdir, readFile, writeFile, copyFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';
import { Resvg } from '@resvg/resvg-js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(await readFile(path.join(root, 'profile/config.json'), 'utf8'));
const dataPath = path.join(root, 'profile/data/github.json');
const stats = JSON.parse(await readFile(dataPath, 'utf8').catch(() => '{"mode":"sample","contributions":[],"languages":[]}'));
const out = path.join(root, 'profile/cards');
await mkdir(out, { recursive: true });
await mkdir(path.join(root, 'profile/assets'), { recursive: true });
const source = path.join(root, 'images/avatar.jpeg');
try { await copyFile(source, path.join(root, 'profile/assets/avatar.jpg')); } catch { }
const fontPath = 'C:/Windows/Fonts/consola.ttf';
const font = await readFile(fontPath).catch(() => null);
const subsetCache = new Map();
async function fontData(str) {
  if (!font) return '';
  const chars = [...new Set(str)].join('');
  if (!subsetCache.has(chars)) subsetCache.set(chars, await subsetFont(font, chars, { targetFormat: 'woff2' }));
  return Buffer.from(subsetCache.get(chars)).toString('base64');
}
const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
function iconSvg(title) {
  const key = title.toLowerCase().replace(/[^a-z0-9]/g, '');
  const item = Object.values(icons).find(i => i.title.toLowerCase().replace(/[^a-z0-9]/g, '') === key);
  return item ? `<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="${item.path}"/></svg>` : '';
}
function anim(extra = '') {
 return `<style>@keyframes appear{0%,4%{opacity:1;transform:translateY(0)}6%,78%{opacity:1;transform:translateY(0)}80%,99%{opacity:0;transform:translateY(5px)}100%{opacity:1;transform:translateY(0)}}@keyframes sweep{0%,8%{transform:translateX(-1400px);opacity:0}18%{opacity:.12}46%,100%{transform:translateX(1400px);opacity:0}}@keyframes drop{0%,6%{transform:translateY(-16px);opacity:0}16%,78%{transform:translateY(0);opacity:1}80%,99%{opacity:0}100%{opacity:1;transform:translateY(0)}}.pixel{animation:appear 12s ease-in-out infinite}.drop{animation:drop 12s ease-in-out infinite}.sweep{animation:sweep 12s ease-in-out infinite}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;opacity:1!important;transform:none!important}}${extra}</style>`;
}
async function svg(name, mode, width, height, inner, chars) {
  const t = cfg.visual[mode]; const fd = await fontData(chars);
  const css = fd ? `@font-face{font-family:Terminal;src:url(data:font/woff2;base64,${fd}) format('woff2')}` : '';
  const body = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${anim(css)}<clipPath id="round"><rect width="${width}" height="${height}" rx="18"/></clipPath></defs><rect width="${width}" height="${height}" rx="18" fill="${t.card}" stroke="${t.border}" stroke-width="2"/><g clip-path="url(#round)">${inner}</g></svg>`;
  const file = path.join(out, `${name}-${mode}.svg`); await writeFile(file, body);
  const png = new Resvg(body, { fitTo: { mode: 'width', value: Math.min(width, 960) } }).render().asPng();
  await sharp(png).png().toFile(path.join(out, `${name}-${mode}.png`));
}
function text(x,y,value,size=16,color='text',weight=400,extra='') { return `<text x="${x}" y="${y}" fill="var(--${color})" font-family="Terminal,Consolas,monospace" font-size="${size}" font-weight="${weight}" ${extra}>${esc(value)}</text>`; }
function vars(t) { return `<style>:root{--text:${t.text};--muted:${t.muted};--border:${t.border};--card:${t.card};--bg:${t.background};--accent:${t.grid[4]}}</style>`; }
const charsBase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -_./:()[]><=>→•#%+|@';

for (const mode of ['light','dark']) {
 const t=cfg.visual[mode], sq=t.grid, p=cfg.profile;
 let a=`${vars(t)}<rect width="1280" height="420" fill="${t.background}"/><g opacity=".38">`;
 for(let y=25;y<410;y+=22)for(let x=720;x<1270;x+=22){const on=((x*13+y*7)%17)<5;a+=`<rect class="pixel" style="animation-delay:${((x+y)%27)/10}s" x="${x}" y="${y}" width="12" height="12" rx="3" fill="${sq[on?((x+y)%4)+1:0]}"/>`;}
 a+='</g><rect x="70" y="64" width="274" height="292" rx="20" fill="none" stroke="'+t.border+'" stroke-width="2"/><rect x="86" y="80" width="242" height="260" rx="12" fill="'+sq[0]+'"/>';
 // Avatar center crop into a recognizable 40x40 emerald palette grid.
 const {data: pixels,info}=await sharp(source).resize(40,40,{fit:'cover',position:'attention'}).removeAlpha().raw().toBuffer({resolveWithObject:true}).catch(async()=>({data:Buffer.alloc(40*40*3,100),info:{channels:3}}));
 const palette=['#07110B','#10251A','#17452B','#237A45','#45C477','#75B88A','#B8D8C2'];
 for(let y=0;y<40;y++)for(let x=0;x<40;x++){const i=(y*40+x)*info.channels,l=(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722);const k=Math.max(0,Math.min(6,Math.floor(l/37)));a+=`<rect x="${90+x*5.8}" y="${84+y*6.1}" width="5.0" height="5.3" rx="1.2" fill="${palette[k]}"/>`;}
 a+=`<rect class="sweep" x="355" y="65" width="120" height="300" fill="${sq[4]}" opacity=".1" transform="skewX(-20)"/>${text(396,112,'~/nishan  ·  profile',17,'muted')}`;
 const glyph={N:['10001','11001','10101','10011','10001','10001','10001'],i:['111','010','010','010','010','010','111'],s:['1111','1000','1000','1110','0001','0001','1110'],h:['10001','10001','10001','11111','10001','10001','10001'],a:['01110','10001','00001','01111','10001','10011','01101'],n:['10001','11001','10101','10101','10011','10001','10001']};
 let x=400;for(const ch of 'Nishan'){for(let y=0;y<7;y++)for(let c=0;c<glyph[ch][y].length;c++)if(glyph[ch][y][c]==='1')a+=`<rect class="pixel" style="animation-delay:${x/90+y/20}s" x="${x+c*12}" y="${160+y*14}" width="9" height="10" rx="2" fill="${sq[4]}"/>`;x+=86;}
 a+=text(401,302,p.role,19,'text',500)+text(401,335,p.location,17,'muted')+text(1130,386,'EST. 2024',12,'muted');
 await svg('header',mode,1280,420,a,charsBase+p.name+p.role+p.location);

 let about=`${vars(t)}${text(28,42,'$ git log --graph --oneline --decorate',17,'muted',600)}<path d="M44 72V290" stroke="${sq[3]}" stroke-width="3" stroke-dasharray="6 5"/>`;
 cfg.about.forEach((c,i)=>{let y=98+i*56;about+=`<circle class="pixel" style="animation-delay:${i*.65}s" cx="44" cy="${y-6}" r="6" fill="${sq[4]}"/>${text(68,y,'● '+(i===0?'(HEAD -> main) ':'' )+c.message,18,'text',500)}${text(68,y+22,c.date,13,'muted')}`;});
 await svg('about',mode,1280,330,about,charsBase+cfg.about.map(c=>c.message).join(' '));

 let tech=`${vars(t)}${text(28,38,'$ stack --grid 8x2',16,'muted',600)}`;
 cfg.technologies.forEach((name,i)=>{const x=28+(i%8)*153,y=60+Math.floor(i/8)*112, ic=iconSvg(name);tech+=`<rect class="pixel" style="animation-delay:${i*.16}s" x="${x}" y="${y}" width="137" height="94" rx="10" fill="${t.background}" stroke="${t.border}"/>`;if(ic){const m=ic.match(/d="([^"]+)"/);if(m)tech+=`<g transform="translate(${x+54} ${y+12}) scale(1)" fill="${sq[4]}"><path d="${m[1]}"/></g>`;}else tech+=`<rect x="${x+57}" y="${y+14}" width="23" height="23" rx="4" fill="${sq[3]}"/>`;tech+=text(x+68,y+69,name,13,'text',600,'text-anchor="middle"');});
 await svg('stack',mode,1280,300,tech,charsBase+cfg.technologies.join(' '));

 const metrics=[['Commits',stats.commits],['Pull requests',stats.pullRequests],['Issues',stats.issues],['Stars',stats.stars],['Public repos',stats.publicRepositories]];
 let st=`${vars(t)}${text(26,37,'$ gh stats --year '+(stats.year||new Date().getFullYear()),15,'muted',600)}${text(476,37,stats.mode==='live'?'LIVE DATA':'SAMPLE DATA',11,'muted',700,'text-anchor="end"')}`;
 metrics.forEach(([label,val],i)=>{const x=22+i*119,h=val==null?20:Math.max(18,30+Math.log10(Number(val)+1)*42);st+=`<rect class="drop" style="animation-delay:${i*.25}s" x="${x+18}" y="${286-h}" width="48" height="${h}" rx="5" fill="${sq[3]}"/>`;for(let j=0;j<Math.min(7,Math.ceil(h/16));j++)st+=`<rect class="drop" style="animation-delay:${i*.25+j*.06}s" x="${x+19}" y="${279-h+j*16}" width="46" height="2" fill="${sq[1]}"/>`;st+=text(x+42,284,val==null?'—':String(val),15,'text',700,'text-anchor="middle"')+text(x+42,318,label,10,'muted',400,'text-anchor="middle"');});
 await svg('stats',mode,630,360,st,charsBase+metrics.map(m=>m[0]).join(' '));

 const lang=stats.languages||[];const total=lang.reduce((s,l)=>s+l.bytes,0);let li=`${vars(t)}${text(24,38,'$ languages --by-bytes',15,'muted',600)}${text(602,38,stats.mode==='live'?'LIVE DATA':'SAMPLE DATA',10,'muted',700,'text-anchor="end"')}`;
 for(let i=0;i<100;i++){let x=25+(i%10)*22,y=64+Math.floor(i/10)*22,idx=0;if(total){let p=(i+.5)/100*total,cum=0;for(let j=0;j<lang.length;j++){cum+=lang[j].bytes;if(p<=cum){idx=(j%4)+1;break;}}}li+=`<rect x="${x}" y="${y}" width="16" height="16" rx="3" fill="${sq[idx]}"/>`;}
 lang.slice(0,5).forEach((l,i)=>{const y=95+i*47,pct=total?(l.bytes/total*100).toFixed(1):'—';li+=`<rect x="286" y="${y-12}" width="9" height="9" rx="2" fill="${sq[(i%4)+1]}"/>${text(308,y,l.name,14,'text',500)}${text(588,y,pct+(total?'%':''),13,'muted',500,'text-anchor="end"')}`;});
 if(!lang.length)li+=text(286,117,'No language byte data fetched yet.',13,'muted');
 await svg('languages',mode,630,360,li,charsBase+lang.map(l=>l.name).join(' '));

 const days=stats.contributions||[];let streak=`${vars(t)}${text(24,38,'$ contributions --calendar '+(stats.year||new Date().getFullYear()),16,'muted',600)}${text(1240,38,stats.mode==='live'?'LIVE DATA':'SAMPLE DATA',11,'muted',700,'text-anchor="end"')}`;
 const startX=78,startY=78,step=16;for(let i=0;i<Math.min(371,days.length);i++){const d=days[i],x=startX+Math.floor(i/7)*step,y=startY+(i%7)*step;let idx=d.count?Math.min(4,1+Math.floor(Math.log2(d.count+1))):0;streak+=`<rect class="pixel" style="animation-delay:${(i%52)*.012}s" x="${x}" y="${y}" width="11" height="11" rx="2" fill="${sq[idx]}"/>`;}
 const values=[['Total contributions',stats.totalContributions],['Current streak',stats.currentStreak],['Longest streak',stats.longestStreak]];
 values.forEach(([label,val],i)=>{let x=80+i*260;streak+=text(x,243,label.toUpperCase(),11,'muted',600)+text(x,273,val==null?'—':String(val),25,'text',700);});
 streak+=text(80,312,'Longest streak dates',11,'muted',600)+text(80,337,stats.longestStreakDates?`${stats.longestStreakDates.start} → ${stats.longestStreakDates.end}`:'—',14,'text',500)+text(900,337,'JAN',10,'muted')+text(1200,337,'DEC',10,'muted');
 await svg('contributions',mode,1280,360,streak,charsBase);

 for(const [i,project] of cfg.projects.entries()){
  let pr=`${vars(t)}${text(24,40,'// '+project.name,21,'text',700)}${text(24,75,project.description,13,'muted')}`;
  if(project.language)pr+=`<circle cx="31" cy="111" r="5" fill="${sq[3]}"/>${text(45,116,project.language,13,'text',600)}`;
  else pr+=text(24,116,'Repository details unverified',12,'muted');
  (project.tags||[]).slice(0,3).forEach((tag,j)=>{let x=24+j*125;pr+=`<rect x="${x}" y="137" width="112" height="24" rx="6" fill="${t.background}" stroke="${t.border}"/>${text(x+56,154,tag,11,'muted',500,'text-anchor="middle"')}`;});
  pr+=text(24,194,project.repository?'↗ Open repository':'Repository link unavailable',12,'muted');
  await svg(`project-${i+1}`,mode,630,220,pr,charsBase+project.name+project.description+(project.language||'')+(project.tags||[]).join(' '));
 }
 let heading=`${vars(t)}${text(24,43,'$ ls ./projects',18,'muted',600)}${text(1250,43,'5 repos · product work',12,'muted',400,'text-anchor="end"')}`;
 await svg('projects-heading',mode,1280,72,heading,charsBase);
 for(const [i,s] of [['github','GitHub',p.github],['portfolio','Portfolio',p.portfolio],['instagram','Instagram',p.social.instagram],['linkedin','LinkedIn',p.social.linkedin],['email','Email',p.email?`mailto:${p.email}`:'']]){
  const link=s==='email'?p.email:s[2];const isKnown=Boolean(link);const label=s[1];const ico=iconSvg(label);
  let soc=`${vars(t)}<rect x="17" y="19" width="28" height="28" rx="7" fill="${sq[1]}"/>`;
  if(ico){const m=ico.match(/d="([^"]+)"/);if(m)soc+=`<path transform="translate(22 24) scale(.75)" d="${m[1]}" fill="${sq[4]}"/>`;}
  soc+=text(58,38,label,14,'text',600)+text(58,58,isKnown?'configured':'add in config.json',10,'muted');
  await svg(`social-${i+1}`,mode,250,78,soc,charsBase+label+'configuredaddinconfig.json');
 }
 let foot=`${vars(t)}${text(32,44,'$ git push origin main',17,'muted',600)}${text(1248,44,'Everything up-to-date',15,'text',500,'text-anchor="end"')}`;
 for(let i=0;i<36;i++)foot+=`<rect class="pixel" style="animation-delay:${i*.08}s" x="32" y="62" width="${10+i*25}" height="4" rx="2" fill="${sq[4]}"/>`;
 await svg('footer',mode,1280,90,foot,charsBase);
}
console.log('Rendered light and dark SVG/PNG cards.');
