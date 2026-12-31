(() => {
  const selector = document.querySelector('#locale');
  selector.onchange = () => location.assign(selector.value);
  const section = document.querySelector('#languages');
  if (!section) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const links = Array.from(section.querySelectorAll('a[hreflang]'));
  const label = section.querySelector('.refrain');
  const control = section.querySelector('button');
  let active = links.findIndex(a => a.hasAttribute('aria-current'));
  let timer, visible = false, paused = reduce.matches;
  function show(i) {
    links[active].classList.remove('lit');
    active = i;
    const link = links[i];
    link.classList.add('lit');
    label.lang = link.lang;
    label.textContent = link.dataset.phrase;
    if (!reduce.matches) label.animate([{opacity:.15,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:123});
  }
  function update() {
    clearInterval(timer);
    control.setAttribute('aria-label', paused ? control.dataset.play : control.dataset.pause);
    control.dataset.paused = String(paused);
    if (!paused && visible && !document.hidden && !section.querySelector('.tongues :is(:focus,:hover)')) {
      timer = setInterval(() => show((active+1)%links.length),577);
    }
  }
  links.forEach((link,i) => {
    for (const event of ['pointerenter','focus']) link.addEventListener(event,()=>{clearInterval(timer);show(i)});
    for (const event of ['pointerleave','blur']) link.addEventListener(event,()=>requestAnimationFrame(update));
  });
  control.hidden = false;
  control.onclick = () => {paused = !paused;update()};
  document.addEventListener('visibilitychange',update);
  reduce.addEventListener('change',()=>{paused=reduce.matches;update()});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(section);
  show(active);
  update();
})();
