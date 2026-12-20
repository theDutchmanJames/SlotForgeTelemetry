// Help & Guides, as in SlotForge Anvil and Frame: a start page, guides grouped by Telemetry's places, search, and an
// article for every page and every Bench row; and the Help drawer at the right, with the article for where you are.
// "? Help F1" beside a page's name opens the drawer. The articles are in guides/, one file per place; the look is
// help-guides.css. The formulas stay in Settings → Calculations explained (help.ts); articles lead there.
import * as CalculatorModel from './calculator-model.ts';
import { state } from './app.ts';
import { GarageUI } from './garage-view.ts';
import { calculationHelp } from './help.ts';
import { library } from './library.ts';
import { navigate, pageOf } from './pages.ts';
import { RaceUI } from './race-ui.ts';
import { START } from './guides/start.ts';
import type { HelpArticle } from './guides/start.ts';
import { BENCH } from './guides/bench.ts';
import { TRACK, FEEDBACK } from './guides/track.ts';
import { LOGBOOK } from './guides/logbook.ts';
import { GARAGE } from './guides/garage.ts';
import { SETTINGS } from './guides/settings.ts';

/** A place's guides: its title in the list, and the line on its tile. */
interface HelpGroup{id:string;title:string;words:string;topics:HelpArticle[];}
type Guide=HelpArticle&{group:HelpGroup};
export const HELP_GROUPS: HelpGroup[]=[
  {id:'start',title:'Getting started',words:'Your first setup, the menu, saving',topics:START},
  {id:'bench',title:'Bench',words:'Gears, motor, tyres, weight and more',topics:BENCH},
  {id:'track',title:'Track',words:"Today's runs, and the next one",topics:TRACK},
  {id:'logbook',title:'Logbook',words:'Every run, and saved setups in depth',topics:LOGBOOK},
  {id:'feedback',title:'Driver Feedback',words:'From a problem to what to try',topics:FEEDBACK},
  {id:'garage',title:'Garage',words:'Your cars, setups and tracks',topics:GARAGE},
  {id:'settings',title:'Settings',words:'Looks, units, races, backups',topics:SETTINGS}
];
// The start page's steps: title, line, and the article each one opens. stepsDone() says which are done.
const FIRST_STEPS: [title: string,line: string,id: string][]=[
  ['Add your car','Manage cars on the Bench, or Add car in the Garage.','cars-tracks'],
  ['Enter gears and tyres','Bench: pinion, driven gear and rear tyre size.','gearing'],
  ['Save the setup','Save setup, at the top of the Bench.','saving'],
  ['Drive your first run','Track: pick car, track and lane, and type the laps.','track'],
  ['Change one thing, drive again','The new column says what the change did.','laps']
];

const esc=(s: unknown)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'} as Record<string,string>)[c]);
const plain=(s: string)=>s.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&[a-z#0-9]+;/g,' ').replace(/\s+/g,' ').trim();
const normal=(s: string)=>plain(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const ALL: Guide[]=HELP_GROUPS.flatMap(group=>group.topics.map(t=>({...t,group}))),byId=new Map(ALL.map(t=>[t.id,t]));
const INDEX=ALL.map(t=>({t,title:normal(t.title),key:normal([t.title,t.note,t.words,t.body,t.group.title].join(' '))}));

/** The article for a page, and for a Bench row when one is given (its folder's data-folder). */
export function guideFor(hash: string,row=''): string{
  const [page,sub,topic]=pageOf(hash||'#bench');
  if(page==='telemetry'||page===''||page===undefined)return ALL.find(t=>row&&t.row===row)?.id||'bench';
  // The most exact page first: "settings/paddock" before "settings"; a page without its own article has its place's.
  const here=ALL.map(t=>{const [p,s,o]=t.route&&!t.row?pageOf('#'+t.route):[];return {t,fits:p===page&&(!s||s===sub)&&(!o||o===topic),depth:s?2:1};}).filter(x=>x.fits).sort((a,b)=>b.depth-a.depth)[0];
  return here?.t.id||(page==='settings'?'appearance':'finding-way');
}
export function searchGuides(q: string): HelpArticle[]{
  const n=normal(q),terms=n.split(' ').filter(Boolean);if(!terms.length)return [];
  return INDEX.filter(x=>terms.every(w=>x.key.includes(w))).map(x=>({t:x.t,score:x.title===n?3:x.title.includes(n)?2:terms.some(w=>x.title.includes(w))?1:0})).sort((a,b)=>b.score-a.score||a.t.title.localeCompare(b.t.title)).map(x=>x.t);
}

export const HelpGuides=(()=>{
  const view={topic:'home',query:'',open:new Set<string>(),recent:[] as string[],here:''},side={topic:'',query:''};
  let box: HTMLDialogElement|null=null,drawer: HTMLElement|null=null,lastRow='';
  const seen=(id: string)=>{if(byId.has(id))view.recent=[id,...view.recent.filter(x=>x!==id)].slice(0,6);};
  const field=(root: HTMLElement)=>root.querySelector('input[type=search]') as HTMLInputElement;// both roots are built with one
  const chips=(ids: string[])=>`<div class="help-related">${ids.map(id=>`<button class="help-chip" type="button" data-help="${id}">${esc(byId.get(id)?.title)} →</button>`).join('')}</div>`;

  function stepsDone(){
    const s=state.setup,runs=RaceUI.runs().length,example=CalculatorModel.EXAMPLE as Record<string,string>;
    // Telemetry starts with the example on the Bench: only your own gears and tyres count.
    const own=['pinion','gear','rearDiameter','rimDiameter'].some(k=>(s[k]||'')!==(example[k]||''));
    return [GarageUI.cars().length>0,own&&!!(s.pinion&&s.gear&&(s.rearDiameter||s.rimDiameter)),library.length>0,runs>0,runs>1];
  }
  function marked(text: string,q: string){
    const terms=normal(q).split(' ').filter(w=>w.length>1).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));if(!terms.length)return esc(text);
    return text.split(new RegExp(`(${terms.join('|')})`,'gi')).map((part,i)=>i%2?`<mark>${esc(part)}</mark>`:esc(part)).join('');
  }
  function snippet(t: HelpArticle,q: string){
    const text=plain(t.note+' '+t.body),low=text.toLowerCase(),at=normal(q).split(' ').filter(Boolean).map(w=>low.indexOf(w)).find(n=>n>=0)??0,from=Math.max(0,at-50);
    return (from?'…':'')+text.slice(from,from+150)+(from+150<text.length?'…':'');
  }
  function rail(){
    const current=view.query?'':view.topic;
    return `<button type="button" class="help-topic help-start" data-help="home"${current==='home'?' aria-current="page"':''}>Help home</button>`+HELP_GROUPS.map(g=>`<details class="help-group" data-help-group="${g.id}"${g.topics.some(t=>t.id===current)||view.open.has(g.id)?' open':''}><summary>${esc(g.title)}<em>${g.topics.length}</em></summary>${g.topics.map(t=>`<button type="button" class="help-topic" data-help="${t.id}"${t.id===current?' aria-current="page"':''}>${esc(t.title)}${t.id===view.here?'<span class="help-herek">this page</span>':''}</button>`).join('')}</details>`).join('');
  }
  function home(){
    const flags=stepsDone(),done=flags.filter(Boolean).length,next=flags.indexOf(false);
    return `<div class="help-home"><section class="help-startcard"><span class="help-k">Start here · ${done} of ${flags.length} done</span><h3 tabindex="-1">Your first setup, step by step</h3>
      <progress class="help-progress" aria-label="Your first setup" max="${flags.length}" value="${done}"></progress>
      <ol class="help-steps">${FIRST_STEPS.map(([title,line,id],i)=>`<li class="${flags[i]?'done':i===next?'next':''}"><button type="button" data-help="${id}"><i>${flags[i]?'✓ Done':i===next?'Next':`Step ${i+1}`}</i><b>${esc(title)}</b><small>${esc(line)}</small></button></li>`).join('')}</ol>
      <button type="button" class="btn ghost sm" data-help="first-setup">Read the whole guide →</button></section>
      ${view.recent.length?`<div><span class="help-k">You read lately</span>${chips(view.recent)}</div>`:''}
      <div><span class="help-k">Browse by place · ${ALL.length} guides</span><div class="help-tiles">${HELP_GROUPS.map(g=>`<button type="button" class="help-tile" data-help="${g.topics[0].id}"><b>${esc(g.title)}</b><em>${g.topics.length}</em><small>${esc(g.words)}</small></button>`).join('')}</div></div></div>`;
  }
  // An article, in the Help window (full) or in the drawer.
  function article(t: Guide,full: boolean){
    const i=ALL.indexOf(t),step=(x: Guide|undefined,dir: string)=>x?`<button type="button" class="help-step ${dir}" data-help="${x.id}"><small>${dir==='prev'?'← Before':'Next →'}</small>${esc(x.title)}</button>`:'<span></span>';
    const actions=(full&&t.route?`<button class="btn sm" type="button" data-help-go="${t.route}">Open this page ↗</button>`:'')+(t.calc?`<button class="btn ghost sm" type="button" data-help-go="settings/calculations/${t.calc}">See the calculation ↗</button>`:'');
    return `<article class="help-article"><div class="help-crumb">${full?'<button type="button" data-help="home">Help</button>':'Help'} / ${esc(t.group.title)}</div><h3 tabindex="-1">${esc(t.title)}</h3>
      ${t.id===view.here?`<span class="help-here">About this ${t.row?'row':'page'}</span>`:''}
      <div class="help-plain"><b>In plain words</b><p>${esc(t.note)}</p></div><div class="help-body">${t.body}</div>
      ${actions?`<div class="help-actions">${actions}</div>`:''}
      ${t.related?.length?`<span class="help-k">Related guides</span>${chips(t.related)}`:''}
      <nav class="help-nextprev" aria-label="More guides">${step(ALL[i-1],'prev')}${step(ALL[i+1],'next')}</nav></article>`;
  }
  function hits(q: string){
    const list=searchGuides(q);
    return `<div class="help-crumb">Help / Search</div><h3 tabindex="-1">Find an answer</h3><p class="muted" role="status">${list.length} ${list.length===1?'guide':'guides'} matching “${esc(q)}”</p>`+(list.map(t=>`<button type="button" class="help-hit" data-help="${t.id}"><strong>${marked(t.title,q)}</strong><small>${esc(byId.get(t.id)?.group.title)}</small><span>${marked(snippet(t,q),q)}</span></button>`).join('')||'<p class="muted">Try other words, or browse the list.</p>');
  }
  const paint=(el: HTMLElement,html: string,focus: boolean)=>{el.innerHTML=html;el.scrollTop=0;if(focus)el.querySelector('h3')?.focus({preventScroll:true});};
  function leave(route: string){box?.close();navigate(route);if(isOpen())follow();}

  // ---------- The Help window ----------
  function draw(focus=false){
    if(!box)return;(box.querySelector('.help-rail') as HTMLElement).innerHTML=rail();const t=byId.get(view.topic);
    paint(box.querySelector('.help-reader') as HTMLElement,view.query.trim()?hits(view.query):t?article(t,true):home(),focus);
  }
  function show(id: string){view.query='';field(box as HTMLElement).value='';view.topic=byId.has(id)?id:'home';seen(view.topic);draw(true);}
  function build(){
    const el=box=document.createElement('dialog');el.className='help-dialog';el.setAttribute('aria-label','Help and Guides');
    el.innerHTML=`<section class="help-hub"><header class="help-header"><div class="help-heading"><span class="help-k">SlotForge Telemetry</span><h2>Help &amp; Guides</h2><p>From your setup to a quicker lap.</p></div><label class="help-search"><span class="help-k">Find an answer</span><input type="search" maxlength="200" placeholder="Search Help, such as pinion or lap times"></label><button type="button" class="btn ghost icon help-close" aria-label="Close Help">✕</button></header><div class="help-shell"><nav class="help-rail" aria-label="Help guides"></nav><div class="help-reader"></div></div></section>`;
    el.addEventListener('click',e=>{
      const at=e.target as HTMLElement;if(at===el||at.closest('.help-close'))return el.close();
      const b=at.closest<HTMLElement>('[data-help],[data-help-go]');if(!b)return;
      if(b.dataset.helpGo)leave(b.dataset.helpGo);else show(b.dataset.help as string);// the selector guarantees one of the two
    });
    el.addEventListener('toggle',e=>{const g=e.target as HTMLDetailsElement,id=g.dataset?.helpGroup;if(id){if(g.open)view.open.add(id);else view.open.delete(id);}},true);
    field(el).addEventListener('input',e=>{view.query=(e.target as HTMLInputElement).value;draw();});
    document.body.append(el);
  }
  function open(id='home'){
    const here=isOpen()?side.topic:'';closeDrawer();if(!box)build();view.here=guideFor(location.hash,row());const el=box as HTMLDialogElement;// just built
    if(!el.open)el.showModal();show(id||here);
  }

  // ---------- The drawer ----------
  const isOpen=()=>!!drawer&&!drawer.hidden;
  function drawDrawer(focus=false){const t=byId.get(side.topic);paint((drawer as HTMLElement).querySelector('.help-dbody') as HTMLElement,side.query.trim()?hits(side.query):article(t||ALL[0],false),focus);}
  function buildDrawer(){
    const el=drawer=document.createElement('aside');el.className='help-drawer';el.id='help-drawer';el.setAttribute('aria-label','Help for this page');el.hidden=true;
    el.innerHTML=`<header class="help-dhead"><label class="help-dsearch"><span class="help-k">Search Help</span><input type="search" maxlength="200" placeholder="Search Help"></label><button type="button" class="help-key" data-help-close title="Close (Esc)" aria-label="Close Help">Esc</button></header><div class="help-dbody"></div><footer class="help-dfoot"><span><kbd>F1</kbd> opens and closes</span><button type="button" class="btn ghost sm" data-help-all>Open in Help ↗</button></footer>`;
    el.addEventListener('click',e=>{
      const at=e.target as HTMLElement;
      if(at.closest('[data-help-close]')){closeDrawer(true);return;}
      if(at.closest('[data-help-all]')){open(side.topic);return;}
      const b=at.closest<HTMLElement>('[data-help],[data-help-go]');if(!b)return;
      if(b.dataset.helpGo)leave(b.dataset.helpGo);else{side.topic=b.dataset.help as string;side.query='';field(el).value='';seen(side.topic);drawDrawer(true);}
    });
    field(el).addEventListener('input',e=>{side.query=(e.target as HTMLInputElement).value;drawDrawer();});
    document.body.append(el);
  }
  // The drawer sits under the top bar, and reaches the top once that has scrolled away.
  const place=()=>{if(isOpen())(drawer as HTMLElement).style.setProperty('--help-top',Math.max(0,Math.round(document.querySelector('.app-header')?.getBoundingClientRect().bottom||0))+'px');};
  function fill(id: string,focus: boolean){view.here=side.topic=id;side.query='';field(drawer as HTMLElement).value='';seen(id);drawDrawer(focus);}
  function openDrawer(id=guideFor(location.hash,row())){
    if(!drawer)buildDrawer();(drawer as HTMLElement).hidden=false;document.body.classList.add('help-drawer-open');fill(id,true);place();pressed();
  }
  function closeDrawer(back=false){
    if(!isOpen())return;const inside=(drawer as HTMLElement).contains(document.activeElement);(drawer as HTMLElement).hidden=true;document.body.classList.remove('help-drawer-open');pressed();
    if(back&&inside)[...document.querySelectorAll<HTMLElement>('.help-pill')].find(p=>p.offsetParent!==null)?.focus({preventScroll:true});
  }
  const pressed=()=>{for(const p of document.querySelectorAll('.help-pill'))p.setAttribute('aria-expanded',String(isOpen()));};
  /** The Bench row you are typing in, or were typing in before you went to the drawer. */
  function row(){
    const at=document.activeElement as HTMLElement|null;
    if(at&&!at.closest('.help-drawer,.help-dialog,.help-pill'))lastRow=at.closest('.wb-pair')?.querySelector<HTMLElement>('[data-folder]')?.dataset.folder||'';
    return lastRow;
  }
  // While the drawer is open it follows you to another page or Bench row, unless you are searching in it.
  function follow(){if(!isOpen()||side.query.trim())return;const id=guideFor(location.hash,row());if(id!==view.here)fill(id,false);place();}

  function pill(){
    const b=document.createElement('button');b.type='button';b.className='help-pill';b.title='Help for this page (F1)';b.setAttribute('aria-expanded','false');
    b.innerHTML='<span class="q" aria-hidden="true">?</span>Help<kbd aria-hidden="true">F1</kbd>';b.onclick=()=>{if(isOpen())closeDrawer();else{lastRow='';openDrawer(guideFor(location.hash));}};return b;
  }
  function init(){
    // "? Help F1" beside the name of every page. On the Bench the setup's own name is the heading; Settings names its open page.
    for(const h of document.querySelectorAll<HTMLElement>('[data-page]:not([data-page=settings]) .page-head h1,[data-page=settings] .ss-head h2')){const wrap=document.createElement('div');wrap.className='help-titled';h.replaceWith(wrap);wrap.append(h,pill());}
    document.querySelector('.setup-car-row')?.append(pill());
    const all=document.createElement('button');all.type='button';all.id='help-open';all.className='help-open';all.title='Help & Guides';all.setAttribute('aria-label','Help and Guides');all.textContent='?';all.onclick=()=>open(isOpen()?side.topic:'home');
    document.querySelector('.settings-cog')?.before(all);
    document.addEventListener('keydown',e=>{
      if(e.key==='F1'){e.preventDefault();if(document.querySelector('dialog[open]'))return;if(isOpen())closeDrawer(true);else openDrawer();}
      else if(e.key==='Escape'&&isOpen()&&!e.defaultPrevented&&!document.querySelector('dialog[open]'))closeDrawer(true);
    });
    document.addEventListener('focusin',()=>{if(isOpen())follow();});
    window.addEventListener('hashchange',()=>{lastRow='';follow();});
    window.addEventListener('scroll',place,{passive:true});window.addEventListener('resize',place);
    // A wrong link to a calculation would open the first one; say so at once.
    for(const t of ALL)if(t.calc&&!Object.hasOwn(calculationHelp,t.calc))console.error('Help: no calculation '+t.calc);
  }
  return {init,open,openDrawer,closeDrawer,follow,get drawerOpen(){return isOpen();}};
})();
