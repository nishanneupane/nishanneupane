import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cfg=JSON.parse(await readFile(path.join(root,'profile/config.json'),'utf8'));
const projectRows=cfg.projects.map((p,i)=>`<a href="${p.repository||cfg.profile.github}" target="_blank"><picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/project-${i+1}-dark.svg"><img width="49%" src="profile/cards/project-${i+1}-light.svg" alt="${p.name}: ${p.description}${p.repository?'':' — repository link unavailable'}"></picture></a>`).join('\n');
const socials=[['GitHub',cfg.profile.github],['Portfolio',cfg.profile.portfolio],['Instagram',cfg.profile.social.instagram],['LinkedIn',cfg.profile.social.linkedin],['Email',cfg.profile.email?`mailto:${cfg.profile.email}`:'']];
const socialRows=socials.map(([label,url],i)=>url?`<a href="${url}"><picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/social-${i+1}-dark.svg"><img width="19%" src="profile/cards/social-${i+1}-light.svg" alt="${label}"></picture></a>`:`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/social-${i+1}-dark.svg"><img width="19%" src="profile/cards/social-${i+1}-light.svg" alt="${label} — configure in profile/config.json"></picture>`).join('\n');
const pair=(a,b,altA,altB)=>`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${a}-dark.svg"><img align="left" width="49%" src="profile/cards/${a}-light.svg" alt="${altA}"></picture><picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${b}-dark.svg"><img align="right" width="49%" src="profile/cards/${b}-light.svg" alt="${altB}"></picture><br clear="all">`;
const readme=`<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/header-dark.svg"><img width="100%" src="profile/cards/header-light.svg" alt="Nishan — full-stack developer in Kathmandu, Nepal"></picture></p>

<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/about-dark.svg"><img width="100%" src="profile/cards/about-light.svg" alt="Terminal-style git log of Nishan's development journey"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/stack-dark.svg"><img width="100%" src="profile/cards/stack-light.svg" alt="Technology stack: ${cfg.technologies.join(', ')}"></picture>

${pair('stats','languages','GitHub statistics; sample data is labeled until fetched','Language byte share; sample data is labeled until fetched')}

<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/contributions-dark.svg"><img width="100%" src="profile/cards/contributions-light.svg" alt="Full-year contribution calendar with total contributions and streaks"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/projects-heading-dark.svg"><img width="100%" src="profile/cards/projects-heading-light.svg" alt="Selected projects"></picture>

${projectRows}

<br clear="all">

<p align="center">${socialRows}</p>

<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/footer-dark.svg"><img width="100%" src="profile/cards/footer-light.svg" alt="Terminal footer: git push origin main — Everything up-to-date"></picture>
`;
await writeFile(path.join(root,'README.md'),readme);
