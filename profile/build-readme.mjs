import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cfg=JSON.parse(await readFile(path.join(root,'profile/config.json'),'utf8'));
const picture=(id,alt,width='100%')=>`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${id}-dark.svg"><img width="${width}" src="profile/cards/${id}-light.svg" alt="${alt}"></picture>`;
const projectCells=cfg.projects.map((p,i)=>`<td width="50%" align="center">${p.repository?`<a href="${p.repository}">`:''}${picture(`project-${i+1}`,`${p.name} — ${p.description}${p.repository?'':' · repository link pending verification'}`)}${p.repository?'</a>':''}</td>`);
const lastProject=projectCells[4].replace('<td width="50%" align="center">','').replace('</td>','').replace('<img width="100%"','<img width="50%"');
const projects=`<table><tr>${projectCells[0]}${projectCells[1]}</tr><tr>${projectCells[2]}${projectCells[3]}</tr><tr><td colspan="2" align="center">${lastProject}</td></tr></table>`;
const socials=[['GitHub',cfg.profile.github],['Portfolio',cfg.profile.portfolio],['Instagram',cfg.profile.social.instagram],['LinkedIn',cfg.profile.social.linkedin],['Email',cfg.profile.email?`mailto:${cfg.profile.email}`:'']];
const socialCells=socials.map(([label,url],i)=>`<td align="center">${url?`<a href="${url}">${picture(`social-${i+1}`,label,'100%')}</a>`:picture(`social-${i+1}`,`${label} — configure in profile/config.json`,'100%')}</td>`).join('');
const readme=`<p align="center">${picture('header','Nishan · Kathmandu field notes for a full-stack developer')}</p>

${picture('about','Field journal: product building, AI exploration, shipping, and the start of the journey')}

${picture('stack',`Toolkit index: ${cfg.technologies.join(', ')}`)}

<table><tr><td width="50%">${picture('stats','GitHub signal report. Statistics are explicitly labeled when sample data is in use.')}</td><td width="50%">${picture('languages','Code terrain: language proportions by repository bytes. Sample data is labeled.')}</td></tr></table>

${picture('contributions','Year in squares contribution map with GitHub streak and total data')}

${picture('projects-heading','Product atlas: selected product studies')}

${projects}

<table><tr>${socialCells}</tr></table>

${picture('footer','Field note: ship small, learn fast. Git push origin main — Everything up-to-date')}
`;
await writeFile(path.join(root,'README.md'),readme);
