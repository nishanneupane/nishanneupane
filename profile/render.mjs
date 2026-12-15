import { mkdir, readFile, writeFile, copyFile, readdir, unlink } from 'node:fs/promises';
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
for (const old of await readdir(out)) if (/\.(svg|png)$/i.test(old)) await unlink(path.join(out, old));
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
let activeTheme=cfg.visual.light;
function iconSvg(title) {
  const key = title.toLowerCase().replace(/[^a-z0-9]/g, '');
  const item = Object.values(icons).find(i => i.title.toLowerCase().replace(/[^a-z0-9]/g, '') === key);
  return item ? `<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="${item.path}"/></svg>` : '';
}
function anim(extra = '') {
 return `<style>@keyframes appear{0%,8%{opacity:.22}30%,78%{opacity:1}90%,100%{opacity:.22}}@keyframes sweep{0%,12%{transform:translateX(-1400px);opacity:0}24%{opacity:.12}52%,100%{transform:translateX(1400px);opacity:0}}@keyframes drop{0%,8%{transform:translateY(-12px);opacity:.2}24%,78%{transform:translateY(0);opacity:1}100%{opacity:.2;transform:translateY(-3px)}}.pixel{animation:appear 12s ease-in-out infinite}.drop{animation:drop 12s ease-in-out infinite}.sweep{animation:sweep 12s ease-in-out infinite}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;opacity:1!important;transform:none!important}}${extra}</style>`;
}
async function svg(name, mode, width, height, inner, chars) {
  const t = cfg.visual[mode]; const fd = await fontData(chars);
  const css = fd ? `@font-face{font-family:Terminal;src:url(data:font/woff2;base64,${fd}) format('woff2')}` : '';
  const body = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${anim(css)}<clipPath id="round"><rect width="${width}" height="${height}" rx="18"/></clipPath></defs><rect width="${width}" height="${height}" rx="18" fill="${t.card}" stroke="${t.border}" stroke-width="2"/><g clip-path="url(#round)">${inner}</g></svg>`;
  const file = path.join(out, `${name}-${mode}.svg`); await writeFile(file, body);
  const png = new Resvg(body, { fitTo: { mode: 'width', value: Math.min(width, 960) } }).render().asPng();
  await sharp(png).png().toFile(path.join(out, `${name}-${mode}.png`));
}
function text(x,y,value,size=16,color='text',weight=400,extra='') { return `<text x="${x}" y="${y}" fill="${activeTheme[color]||color}" font-family="Terminal,Consolas,monospace" font-size="${size}" font-weight="${weight}" ${extra}>${esc(value)}</text>`; }
function vars(t) { return `<style>:root{--text:${t.text};--muted:${t.muted};--border:${t.border};--card:${t.card};--bg:${t.background};--accent:${t.grid[4]}}</style>`; }
const charsBase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -_./:()[]><=>→•#%+|@';
function contour(cx,cy,rx,ry,color,opacity=.38){let s='';for(let i=0;i<7;i++){const x=cx+i*13,y=cy-i*8;s+=`<ellipse cx="${x}" cy="${y}" rx="${rx-i*24}" ry="${ry-i*19}" fill="none" stroke="${color}" stroke-width="1" opacity="${opacity-i*.035}"/>`;}return s;}
function rule(x1,y1,x2,y2,color,width=1,dash=''){return `<path d="M${x1} ${y1}H${x2}V${y2}" fill="none" stroke="${color}" stroke-width="${width}" ${dash?`stroke-dasharray="${dash}"`:''}/>`;}

for (const mode of ['light','dark']) {
 const t=cfg.visual[mode], sq=t.grid, p=cfg.profile; activeTheme=t;
 let a=`${vars(t)}<rect width="1280" height="420" fill="${t.background}"/><path d="M0 320C190 270 250 390 420 335S730 265 890 328s240 40 390-35v127H0Z" fill="${sq[0]}"/>`;
 a+=contour(1080,210,340,230,sq[2],.22)+contour(1100,180,225,155,sq[3],.20);
 for(let y=32;y<412;y+=24)for(let x=700;x<1270;x+=24){const on=((x*13+y*7)%23)<5;a+=`<rect class="pixel" style="animation-delay:${((x+y)%31)/10}s" x="${x}" y="${y}" width="${on?7:3}" height="${on?7:3}" rx="1" fill="${sq[on?((x+y)%4)+1:0]}"/>`;}
 a+='<rect x="55" y="50" width="1170" height="320" rx="4" fill="none" stroke="'+t.border+'" stroke-width="1"/><path d="M55 93H1225M378 50V370" stroke="'+t.border+'" stroke-width="1"/>';
 a+=text(78,78,'FIELD NOTES  /  SOFTWARE & SYSTEMS',12,'muted',700,'letter-spacing="2"')+text(1000,78,'27.7172 N  ·  85.3240 E',12,'muted',500,'text-anchor="end"');
 a+=`<rect x="82" y="117" width="260" height="220" fill="${sq[0]}" stroke="${t.border}"/>`;
 // Avatar center crop into a recognizable 40x40 emerald palette grid.
 const {data: pixels,info}=await sharp(source).resize(40,40,{fit:'cover',position:'attention'}).removeAlpha().raw().toBuffer({resolveWithObject:true}).catch(async()=>({data:Buffer.alloc(40*40*3,100),info:{channels:3}}));
 const palette=['#07110B','#10251A','#17452B','#237A45','#45C477','#75B88A','#B8D8C2'];
 for(let y=0;y<40;y++)for(let x=0;x<40;x++){const i=(y*40+x)*info.channels,l=(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722);const k=Math.max(0,Math.min(6,Math.floor(l/37)));a+=`<rect x="${90+x*5.8}" y="${84+y*6.1}" width="5.0" height="5.3" rx="1.2" fill="${palette[k]}"/>`;}
 a+=`<rect class="sweep" x="355" y="65" width="120" height="300" fill="${sq[4]}" opacity=".1" transform="skewX(-20)"/>${text(420,143,'DEVELOPER / KATHMANDU',12,'muted',600,'letter-spacing="2"')}`;
 const glyph={N:['10001','11001','10101','10011','10001','10001','10001'],i:['111','010','010','010','010','010','111'],s:['1111','1000','1000','1110','0001','0001','1110'],h:['10001','10001','10001','11111','10001','10001','10001'],a:['01110','10001','00001','01111','10001','10011','01101'],n:['10001','11001','10101','10101','10011','10001','10001']};
 let x=420;for(const ch of 'Nishan'){for(let y=0;y<7;y++)for(let c=0;c<glyph[ch][y].length;c++)if(glyph[ch][y][c]==='1')a+=`<rect class="pixel" style="animation-delay:${x/90+y/20}s" x="${x+c*12}" y="${174+y*14}" width="9" height="10" rx="1" fill="${sq[4]}"/>`;x+=86;}
 a+=text(420,304,p.role,17,'text',500)+text(420,335,p.location+'  /  NEPAL',13,'muted',600,'letter-spacing="1"')+text(1170,349,'PLATE  001',10,'muted',600,'text-anchor="end" letter-spacing="2"');
 await svg('header',mode,1280,420,a,charsBase+p.name+p.role+p.location);

 let about=`${vars(t)}<rect width="1280" height="330" fill="${t.card}"/>${text(28,42,'01  /  FIELD JOURNAL',12,'muted',700,'letter-spacing="2"')}${text(1240,42,'RECENT WORK  →  ORIGIN',11,'muted',500,'text-anchor="end"')}<path d="M55 66V306" stroke="${sq[2]}" stroke-width="2"/>`;
 cfg.about.forEach((c,i)=>{let y=91+i*59;about+=`<circle class="pixel" style="animation-delay:${i*.55}s" cx="55" cy="${y-3}" r="5" fill="${sq[4]}"/><path d="M55 ${y-3}H92" stroke="${sq[2]}" stroke-width="1"/>${text(108,y-5,String(i+1).padStart(2,'0'),12,'muted',700)}${text(156,y-5,c.message,17,'text',500)}${text(1168,y-5,c.date.toUpperCase(),11,'muted',600,'text-anchor="end" letter-spacing="1"')}${i===0?text(1214,y-5,'HEAD',9,'text',700,'text-anchor="end"'):''}`;});
 await svg('about',mode,1280,330,about,charsBase+cfg.about.map(c=>c.message).join(' '));

 let tech=`${vars(t)}${text(28,34,'02  /  TOOLKIT INDEX',12,'muted',700,'letter-spacing="2"')}${text(1240,34,'LANGUAGES  ·  FRAMEWORKS  ·  INFRASTRUCTURE',10,'muted',500,'text-anchor="end" letter-spacing="1"')}`;
 cfg.technologies.forEach((name,i)=>{const x=28+(i%8)*153,y=48+Math.floor(i/8)*112, ic=iconSvg(name),n=String(i+1).padStart(2,'0');tech+=`<path d="M${x} ${y+82}V${y+8}H${x+137}V${y+82}" fill="none" stroke="${t.border}" stroke-width="1" class="pixel" style="animation-delay:${i*.12}s"/>${text(x+5,y+22,n,9,'muted',500)}`;if(ic){const m=ic.match(/d="([^"]+)"/);if(m)tech+=`<g transform="translate(${x+57} ${y+20}) scale(.9)" fill="${sq[4]}"><path d="${m[1]}"/></g>`;}else tech+=`<rect x="${x+58}" y="${y+21}" width="21" height="21" rx="3" fill="${sq[3]}"/>`;tech+=text(x+68,y+68,name,12,'text',600,'text-anchor="middle"');});
 await svg('stack',mode,1280,300,tech,charsBase+cfg.technologies.join(' '));

 const metrics=[['Commits',stats.commits],['Pull requests',stats.pullRequests],['Issues',stats.issues],['Stars',stats.stars],['Public repos',stats.publicRepositories]];
 let st=`${vars(t)}${text(26,35,'03  /  SIGNAL REPORT',12,'muted',700,'letter-spacing="2"')}${text(604,35,stats.mode==='live'?'OBSERVED  /  LIVE':'FIELD TEST  /  SAMPLE DATA',9,'muted',700,'text-anchor="end" letter-spacing="1"')}${text(26,55,'GitHub activity  ·  '+(stats.year||new Date().getFullYear()),11,'muted',400)}`;
 metrics.forEach(([label,val],i)=>{const x=22+i*119,h=val==null?20:Math.max(18,30+Math.log10(Number(val)+1)*42);st+=`<rect class="drop" style="animation-delay:${i*.25}s" x="${x+18}" y="${286-h}" width="48" height="${h}" rx="5" fill="${sq[3]}"/>`;for(let j=0;j<Math.min(7,Math.ceil(h/16));j++)st+=`<rect class="drop" style="animation-delay:${i*.25+j*.06}s" x="${x+19}" y="${279-h+j*16}" width="46" height="2" fill="${sq[1]}"/>`;st+=text(x+42,284,val==null?'—':String(val),15,'text',700,'text-anchor="middle"')+text(x+42,318,label,10,'muted',400,'text-anchor="middle"');});
 await svg('stats',mode,630,360,st,charsBase+metrics.map(m=>m[0]).join(' '));

 const lang=stats.languages||[];const total=lang.reduce((s,l)=>s+l.bytes,0);let li=`${vars(t)}${text(24,35,'04  /  CODE TERRAIN',12,'muted',700,'letter-spacing="2"')}${text(606,35,stats.mode==='live'?'MEASURED':'SAMPLE DATA',9,'muted',700,'text-anchor="end" letter-spacing="1"')}${text(24,55,'Repository language bytes',11,'muted',400)}`;
 for(let i=0;i<100;i++){let x=25+(i%10)*22,y=64+Math.floor(i/10)*22,idx=0;if(total){let p=(i+.5)/100*total,cum=0;for(let j=0;j<lang.length;j++){cum+=lang[j].bytes;if(p<=cum){idx=(j%4)+1;break;}}}li+=`<rect x="${x}" y="${y}" width="16" height="16" rx="3" fill="${sq[idx]}"/>`;}
 lang.slice(0,5).forEach((l,i)=>{const y=95+i*47,pct=total?(l.bytes/total*100).toFixed(1):'—';li+=`<rect x="286" y="${y-12}" width="9" height="9" rx="2" fill="${sq[(i%4)+1]}"/>${text(308,y,l.name,14,'text',500)}${text(588,y,pct+(total?'%':''),13,'muted',500,'text-anchor="end"')}`;});
 if(!lang.length)li+=text(286,117,'No language byte data fetched yet.',13,'muted');
 await svg('languages',mode,630,360,li,charsBase+lang.map(l=>l.name).join(' '));

 const days=stats.contributions||[];let streak=`${vars(t)}<rect width="1280" height="360" fill="${t.card}"/>${contour(1170,150,340,220,sq[2],.12)}${text(24,36,'05  /  YEAR IN SQUARES',12,'muted',700,'letter-spacing="2"')}${text(1240,36,stats.mode==='live'?'OBSERVED CONTRIBUTIONS':'SAMPLE DATA  /  NO ACTIVITY INVENTED',10,'muted',700,'text-anchor="end" letter-spacing="1"')}${text(24,56,String(stats.year||new Date().getFullYear()),12,'muted',500)}`;
 const startX=78,startY=82,step=16;for(let i=0;i<Math.min(371,days.length);i++){const d=days[i],x=startX+Math.floor(i/7)*step,y=startY+(i%7)*step;let idx=d.count?Math.min(4,1+Math.floor(Math.log2(d.count+1))):0;streak+=`<rect class="pixel" style="animation-delay:${(i%52)*.012}s" x="${x}" y="${y}" width="11" height="11" rx="1" fill="${sq[idx]}"/>`;}
 if(days.length){for(let m=0;m<12;m++){const x=startX+m*64;streak+=text(x,startY-12,['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][m],8,'muted',500,'letter-spacing="1"');}streak+=`<path d="M${startX} 204 C240 226 320 194 430 211S650 221 760 204 980 191 1130 213" fill="none" stroke="${sq[3]}" stroke-width="1" stroke-dasharray="2 5" opacity=".7"/>`;}
 const values=[['Total contributions',stats.totalContributions],['Current streak',stats.currentStreak],['Longest streak',stats.longestStreak]];
 values.forEach(([label,val],i)=>{let x=80+i*260;streak+=text(x,243,label.toUpperCase(),11,'muted',600)+text(x,273,val==null?'—':String(val),25,'text',700);});
 streak+=text(80,312,'Longest streak dates',11,'muted',600)+text(80,337,stats.longestStreakDates?`${stats.longestStreakDates.start} → ${stats.longestStreakDates.end}`:'—',14,'text',500)+text(900,337,'JAN',10,'muted')+text(1200,337,'DEC',10,'muted');
 await svg('contributions',mode,1280,360,streak,charsBase);

 for(const [i,project] of cfg.projects.entries()){
  let pr=`${vars(t)}<rect width="630" height="220" fill="${t.card}"/><path d="M0 0H630M0 219H630" stroke="${t.border}"/>${text(26,35,'STUDY  /  '+String(i+1).padStart(2,'0'),10,'muted',700,'letter-spacing="2"')}${text(26,76,project.name,25,'text',700)}`;
  const words=project.description.split(/\s+/);let line='',lines=[];for(const word of words){if((line+' '+word).trim().length>68){lines.push(line);line=word;}else line=(line+' '+word).trim();}if(line)lines.push(line);lines.slice(0,2).forEach((part,j)=>pr+=text(26,103+j*18,part,12,'muted'));
  for(let n=0;n<5;n++)for(let r=0;r<4;r++){const on=((n*7+r*11+i*3)%9)<3;pr+=`<rect x="${484+n*22}" y="${57+r*22}" width="14" height="14" rx="1" fill="${sq[on?(i%3)+2:0]}"/>`;}
  if(project.language)pr+=`<circle cx="31" cy="148" r="4" fill="${sq[3]}"/>${text(45,152,project.language,11,'text',600)}`;
  else pr+=text(26,151,'Repository metadata pending verification',9,'muted',500,'letter-spacing=".5"');
  (project.tags||[]).slice(0,3).forEach((tag,j)=>{let x=26+j*125;pr+=`<path d="M${x} 166H${x+110}" stroke="${t.border}"/>${text(x,184,tag.toUpperCase(),9,'muted',600,'letter-spacing="1"')}`;});
  pr+=text(26,207,project.repository?'OPEN PROJECT  ↗':'PROJECT LINK PENDING',9,'muted',600,'letter-spacing="1"');
  await svg(`project-${i+1}`,mode,630,220,pr,charsBase+project.name+project.description+(project.language||'')+(project.tags||[]).join(' '));
 }
 let heading=`${vars(t)}${text(24,43,'06  /  PRODUCT ATLAS',12,'muted',700,'letter-spacing="2"')}${text(1250,43,'FIVE STUDIES IN MAKING USEFUL THINGS',10,'muted',500,'text-anchor="end" letter-spacing="1"')}`;
 await svg('projects-heading',mode,1280,72,heading,charsBase);
 for(const [index,key,label,link] of [['1','github','GitHub',p.github],['2','portfolio','Portfolio',p.portfolio],['3','instagram','Instagram',p.social.instagram],['4','linkedin','LinkedIn',p.social.linkedin],['5','email','Email',p.email?`mailto:${p.email}`:'']]){
  const isKnown=Boolean(link);const ico=iconSvg(label);
  let soc=`${vars(t)}<rect x="17" y="19" width="28" height="28" rx="7" fill="${sq[1]}"/>`;
  if(ico){const m=ico.match(/d="([^"]+)"/);if(m)soc+=`<path transform="translate(22 24) scale(.75)" d="${m[1]}" fill="${sq[4]}"/>`;}
  soc+=text(58,38,label,14,'text',600)+text(58,58,isKnown?'configured':'add in config.json',10,'muted');
  await svg(`social-${index}`,mode,250,78,soc,charsBase+label+'configuredaddinconfig.json');
 }
 let foot=`${vars(t)}<rect width="1280" height="90" fill="${t.card}"/>${text(32,39,'FIELD NOTE  /  SHIP SMALL · LEARN FAST',10,'muted',700,'letter-spacing="2"')}${text(1248,39,'git push origin main  →  Everything up-to-date',12,'text',500,'text-anchor="end"')}`;
 for(let i=0;i<42;i++)foot+=`<rect class="pixel" style="animation-delay:${i*.05}s" x="32" y="61" width="${7+i*27}" height="3" rx="1" fill="${sq[4]}"/>`;
 await svg('footer',mode,1280,90,foot,charsBase);
}
console.log('Rendered light and dark SVG/PNG cards.');
