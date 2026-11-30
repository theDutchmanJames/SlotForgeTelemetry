// Examples are descriptions, never values. An empty field shows one short "Example" line;
// once something is entered the example is no longer needed and folds away (still read by screen readers).
export const InputHelp=(()=>{
  const entries: {field:HTMLInputElement,help:HTMLSpanElement,status:HTMLElement|null,example:HTMLElement|null}[]=[];
  function refresh(){
    for(const {field,help,status,example} of entries){
      const ids=new Set((field.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));
      ids.add(help.id);field.setAttribute('aria-describedby',[...ids].join(' '));
      if(status){const filled=!!field.value.trim();help.classList.toggle('input-help-filled',filled);status.textContent=filled?'Entered.':'Not entered.';}
      if(field.id==='manual-text'){
        const ms=(document.getElementById('manual-unit') as HTMLSelectElement).value==='milliseconds';
        const numbered=(document.getElementById('manual-format') as HTMLSelectElement).value==='numbered';
        (document.getElementById('manual-format-help') as HTMLElement).textContent=(ms?'Enter whole milliseconds: 10235 means 10.235 seconds. ':'Seconds accept decimal dots or commas, or minutes:seconds. ')+(numbered?'Use lap number, then a tab or semicolon, then time. An optional Lap;Time header is accepted. Preserve missing laps with gaps in lap numbers. ':'Enter one time per line. ')+ 'Up to 10,000 laps per session. Changing format or units changes how your input is read; it does not convert existing values.'; // built at start by manual-laps-ui.js, with #manual-text
        example!/* #manual-text has data-input-example (manual-laps-ui.ts) */.textContent=(ms?['10235','10187','62345']:['10.235','10.187','1:02.345']).map((v,i)=>(numbered?(i+1)+';':'')+v).join('\n');
      }
    }
  }
  function init(){
    for(const field of (document.querySelectorAll('[data-input-example],[data-input-help]') as NodeListOf<HTMLInputElement>)){
      const help=document.createElement('span');help.className='input-help';help.id='input-help-'+(field.name||field.id);
      let status: HTMLElement|null=null,example: HTMLElement|null=null;
      if(field.hasAttribute('data-input-example')){
        status=document.createElement('small');status.className='input-data-status';help.append(status);
        const title=document.createElement('small');title.textContent='Example, not used:';help.append(title);
        example=document.createElement('code');example.textContent=(field.dataset.inputExample as string);help.append(example); // checked just above
      }else help.textContent=(field.dataset.inputHelp as string); // the selector: no data-input-example, so data-input-help
      field.after(help);entries.push({field,help,status,example});
    }
    document.addEventListener('input',refresh);document.addEventListener('change',refresh);refresh();
  }
  return {init,refresh};
})();
