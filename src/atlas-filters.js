(() => {
 'use strict';
 const bound=new WeakSet();
 const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 function init(){
  const form=document.querySelector('[data-atlas-filter]');
  if(!form||bound.has(form))return;
  bound.add(form);
  const scope=form.closest('.geometry-atlas'),en=document.documentElement.lang==='en';
  const {model,discipline,family}=form.elements;
  const output=form.querySelector('output');
  const cards=Array.from(scope.querySelectorAll('[data-model-family]'),el=>({
   el,subject:el.dataset.discipline,tags:el.dataset.modelFamily.split(' '),
   text:plain(el.id.replace(/-/g,' ')+' '+Array.from(el.querySelectorAll('.mesh-caption strong,h3,.atlas-card-copy>p,:scope>p,.mesh-equation p'),x=>x.textContent).join(' '))
  }));
  const sections=Array.from(scope.querySelectorAll('.mesh-group,.atlas-family,.mesh-collection'));
  const ancillary=scope.querySelectorAll('.atlas-index,.mesh-opening>div,.carbon-comparison,.atlas-intro,.atlas-intro + .actions');
  function filter(){
   const q=plain(model.value),words=q.split(/\s+/);
   const active=!!(q||discipline.value||family.value);
   let count=0;
   for(const {el,subject,tags,text} of cards){
    el.hidden=!!((discipline.value&&discipline.value!==subject)||(family.value&&!tags.includes(family.value))||!words.every(w=>text.includes(w)));
    if(!el.hidden)count++;
   }
   for(const section of sections)section.hidden=!section.querySelector('[data-model-family]:not([hidden])');
   for(const el of ancillary)el.hidden=active;
   scope.querySelector('.mesh-opening').hidden=active&&scope.querySelector('#maglia-basalto').hidden;
   scope.classList.toggle('atlas-filtered',active);
   output.textContent=count?(en?count+' of '+cards.length+' models':count+' modelli su '+cards.length):
    (en?'No matching model. Clear the filters or change your search.':'Nessun modello trovato. Azzera i filtri o cambia la ricerca.');
  }
  form.addEventListener('input',filter);
  form.addEventListener('change',filter);
  form.addEventListener('reset',()=>queueMicrotask(filter));
  form.addEventListener('submit',ev=>{ev.preventDefault();filter();});
  form.hidden=false;
  filter();
 }
 function reveal(){
  const el=document.getElementById(location.hash.slice(1));
  if(!el?.closest('.geometry-atlas')||!el.closest('[hidden]'))return;
  el.closest('.geometry-atlas').querySelector('[data-atlas-filter]').reset();
  queueMicrotask(()=>el.scrollIntoView({block:'start'}));
 }
 init();
 window.addEventListener('hashchange',reveal);
 window.addEventListener('mdc:content-change',init);
})();
