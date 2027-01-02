(() => {
  // Adapted from the openPod cover and hinge preview. Every view is a screenshot.
  const visual = document.querySelector('.visual');
  const duo = document.querySelector('#duo-preview');
  const phone = document.querySelector('#phone-preview');
  const ipad = document.querySelector('#ipad-preview');
  let ipadWide = false;
  function showTablet() {
    const img = ipad.querySelector('img');
    const look = document.body.dataset.look || 'light';
    const direction = ipadWide ? 'landscape' : 'portrait';
    img.src = new URL('ipad-'+direction+'-'+look+'.webp', img.src).href;
    ipad.classList.toggle('turned', ipadWide);
    rotate.setAttribute('aria-pressed',String(ipadWide));
    report('iPad', ipadWide);
  }
  ipad.onclick = () => { ipadWide = !ipadWide; showTablet(); };
  const rotate = visual.querySelector('[data-angle=rotate]');
  const choices = visual.querySelectorAll('button[data-model]');
  const looks = visual.querySelectorAll('button[data-look]');
  const status = visual.querySelector('.pose-status');
  const words = status.dataset;
  let model = 'duo';
  let sideways = false;
  function report(name, wide) {
    status.textContent = name + ' · ' + (wide ? words.wide : words.tall);
  }
  function showPhone() {
    const look = document.body.dataset.look || 'light';
    const direction = sideways ? 'landscape' : 'portrait';
    const image = phone.querySelector('img[data-direction="'+direction+'"]');
    image.src = new URL('iphone-'+direction+'-'+look+'.webp', image.src).href;
    phone.classList.toggle('turned',sideways);
    rotate.setAttribute('aria-pressed',String(sideways));
    report('iPhone',sideways);
  }
  function rotatePhone(){
    sideways = !sideways;
    showPhone();
  }
  phone.onclick = rotatePhone;
  const room = visual.querySelector(".showroom");
  new ResizeObserver(()=>phone.style.setProperty("--fit", Math.min(1,room.clientWidth*.97/(room.clientHeight*.957)))).observe(room);
  const refresh = mountDuo(duo);
  visual.querySelector('.models').hidden=false;
  visual.querySelector('.duo-tools').hidden=false;
  for (const button of choices) button.onclick=()=>{
    model = visual.dataset.model = button.dataset.model;
    for(const option of choices) option.setAttribute('aria-pressed',String(option===button));
    for (const preview of [duo,phone,ipad]) preview.hidden = preview.id !== button.getAttribute('aria-controls');
    rotate.setAttribute('aria-controls', button.getAttribute('aria-controls'));
    if (model === 'ipad') showTablet();
    else if (model === 'phone') showPhone();
    else refresh();
  };
  for (const button of looks) button.onclick=()=>{
    const look = document.body.dataset.look = button.dataset.look;
    for (const option of looks) option.setAttribute('aria-pressed',String(option===button));
    if (model === 'ipad') showTablet();
    else if (model === 'phone') showPhone();
    else refresh();
  };

  function mountDuo(product) {
  const action = document.querySelector('.duo-tools .positions');
  const cover = product.querySelector('.shell');
  const inside = document.querySelector('#library .wide');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const keys=[...action.querySelectorAll('button')];
  const part = (parent, name) => {
    const node = document.createElement('span');
    node.className = name;
    parent.append(node);
    return node;
  };
  function display(parent, extra) {
    const node = part(parent,'wide '+extra);
    for(const source of inside.children) {

      const image = source.cloneNode(false);
      image.loading = 'eager';
      image.alt = '';
      node.append(image);
    }
    return node;
  }
  const hinge = part(product,'hinge');
  const base = part(hinge,'wing');
  display(part(base,'pane right'),'');
  const leaf = part(hinge,'leaf');
  display(part(leaf,'pane left'),'');
  // Both panels have their own outside wall, rounded end caps and a hinge pin.
  for(const panel of [base,leaf]){
    const metal=part(panel,'metal');
    metal.setAttribute('aria-hidden','true');
    const rail=part(metal,'sidewall');
    // The camera half carries both side controls. The cover rail is plain.
    if(panel===base){
      part(rail,'side-key');
      part(rail,'lower-key');
    }
    part(metal,'pin');
    for(const side of ['upper','lower']){
      const cap=part(metal,'cap '+side);
      if(panel===base && side==='upper'){
        part(cap,'vol-up');part(cap,'vol-down');
      }
      for(let j=0;j<10;j++){
        const arc=part(metal,'facet '+side);
        const angle=(j+.5)*Math.PI/20;
        arc.style.setProperty('--angle',(side==='upper'?-1:1)*(j+.5)*9+'deg');
        arc.style.setProperty('--light',String(.76+.32*Math.sin(angle*3)));
      }
    }
  }
  cover.classList.add('cover');
  leaf.append(cover);
  display(product,'flat');
  product.classList.add('hinged');
  product.setAttribute('role','button');
  product.tabIndex=0;
  // Only the moving screen receives optical effects. The frame, camera and
  // rails stay outside these layers. The right display has no optical effects.
  function glass(surface){
    const viewport=part(surface,'fold-glass');
    const pixels=part(viewport,'fold-pixels');
    for(const node of Array.from(surface.children)){
      if(node===viewport||node.matches('.frame,.hardware'))continue;
      pixels.append(node);
    }
    // Keep the frame after the screen so it never inherits the image inset.
    surface.prepend(viewport);
    const optics=part(viewport,'fold-optics');
    optics.setAttribute('aria-hidden','true');
    for(const band of ['near','middle','far'])part(optics,band);
    return {viewport};
  }
  const frontGlass=glass(cover.querySelector('.screen'));
  const innerGlass=glass(leaf.querySelector('.left .wide'));
  function paintGlass({viewport},strength){
    viewport.classList.toggle('in-motion',strength>0);
    if(!strength)return;
    viewport.style.setProperty('--softness',(strength*width*.066).toFixed(2)+'px');
    viewport.style.setProperty('--dimming',(.61*strength).toFixed(3));
  }
  const flat=product.querySelector('.flat');
  let amount=0, target=0, turn=0, rotated=false, raf=0, width, height, openWidth, drag=null;
  const clamp=x=>Math.max(0,Math.min(x,1));
  const book=.72;
  let bookRest=0;
  function render(t,r=turn,rest=bookRest) {
    bookRest=clamp(rest);
    amount=clamp(t);turn=clamp(r);
    const state=amount===0?'closed':amount===1?'open':amount===book?'book':'moving';
    product.dataset.posture=state;
    const look = document.body.dataset.look || 'light';
    if(product.dataset.rotated!==String(r>.5) || product.dataset.theme!==look){
      product.dataset.rotated=String(r>.5);
      product.dataset.theme=look;
      for(const img of product.querySelectorAll('.screen img,.wide img:not(.frame)')){
        // The dark layers stay unloaded until the user chooses the dark preview.
        img.dataset.defaultSrc ||= img.dataset.src || img.getAttribute('src');
        const pose=img.closest('.screen')?'landscape':'portrait';
        const mode=img.matches('.night,.inside-dark')?'dark':'light';
        if (mode !== look) continue;
        const original = new URL(img.dataset.defaultSrc, document.baseURI);
        img.src = r>.5 ? new URL(pose+'-'+mode+'.webp',original).href : original.href;
      }
    }
    const a=amount*Math.PI, lift=Math.sin(a);
    const sx=1+(openWidth/(width*2)-1)*amount-.095*lift;
    const sy=1+(openWidth*.713/height-1)*amount-.095*lift;
    // Open the left and right panels around a shared spine.
    const bookBias=amount<=book?amount/book:(1-amount)/(1-book);
    const right=-(1-book)*Math.PI*bookBias;
    const span=Math.cos(right)-Math.max(0,-Math.cos(a));
    const shift=width*(.5-sx*.5*span)+width*.024*sx*lift;
    const pitch=lift*6;
    hinge.style.transform='translateX('+shift+'px) rotateX('+pitch+'deg) scale3d('+sx+','+sy+','+sx+')';
    leaf.style.transform='rotateY('+(-180*amount)+'deg)';
    base.style.transform='rotateY('+(right*180/Math.PI)+'deg)';
    const effect=reduced.matches||amount===0||amount===1?0:lift*lift*(1-bookRest);
    paintGlass(frontGlass,amount<.5?effect:0);
    paintGlass(innerGlass,amount>=.5?effect:0);
    const rad=r*Math.PI/2, c=Math.cos(rad), sn=Math.sin(rad);
    const w=width*(1-amount)+amount*openWidth;
    const h=height*(1-amount)+amount*openWidth*.713;
    const scale=Math.min(1,openWidth/(w*c+h*sn),height/(h*c+w*sn));
    product.style.rotate=(r*90)+'deg';
    product.style.scale=scale;
  }
  function measure() {
    width=product.offsetWidth;
    height=product.offsetHeight;
    if(!width||!height)return;
    const room=product.parentElement.clientWidth;
    openWidth=Math.min(room*.972,height/.713,664);
    const depth=Math.max(10,width*.058);
    for(const metal of hinge.querySelectorAll('.metal')){
      const R=width*.131;
      metal.style.setProperty('--radius',R+'px');
      metal.style.setProperty('--arc',2*R*Math.tan(Math.PI/40)+.7+'px');
    }
    product.style.setProperty('--open-width',openWidth+'px');
    product.style.setProperty('--depth',depth+'px');
    render(amount);
  }
  function describe() {

    const ix=target===0?1:target===book?2:3;
    keys.forEach((key,i)=>key.setAttribute('aria-pressed',String(i===0?rotated:i===ix)));
    product.setAttribute('aria-label',(target===1?product.dataset.fold:product.dataset.unfold)+' iPhone Duo · '+(target?inside:cover).querySelector('img').alt);
    product.setAttribute('aria-expanded',String(target>0));
    if (model === 'duo') {
      const mode = target===0 ? words.cover : words.inner;
      report(mode, target===0 ? rotated : !rotated);
    }
  }
  function move(next, rotate=rotated, revealDuration=0) {
    cancelAnimationFrame(raf);
    target=next;rotated=rotate;
    describe();
    const parked=next===book?1:0, initialRest=bookRest;
    const start=amount, from=turn, to=Number(rotated);
    const duration=revealDuration||Math.max(850*Math.sqrt(Math.abs(target-start)),760*Math.abs(to-from));
    if(reduced.matches||!duration){render(next,to,parked);return}
    const begin=performance.now();
    function tick(now){
      const p=clamp((now-begin)/duration), v=p*p*(3-2*p);
      if(p===1){render(next,to,parked);return}
      render(start+(next-start)*v, from+(to-from)*v, initialRest+(parked-initialRest)*v);
      raf=requestAnimationFrame(tick);
    }
    raf=requestAnimationFrame(tick);
  }
  new ResizeObserver(measure).observe(product.parentElement);
  new ResizeObserver(measure).observe(product);
  describe();
  measure();
  keys[0].onclick=()=> model==='ipad' ? ipad.click() : model==='phone' ? rotatePhone() : move(target,!rotated);
  keys[1].onclick=()=>move(0);
  keys[2].onclick=()=>move(book);
  keys[3].onclick=()=>move(1);
  function toggle(){move(target===1?0:1)}
  product.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' ') {
      event.preventDefault();
      if(!event.repeat)toggle();
    }
  });
  // Pause in place during interaction, then resume after the device settles.
  let idleTimer;
  function pauseBounce() {
    visual.classList.add('interacting');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => visual.classList.remove('interacting'), 1600);
  }
  for (const event of ['pointermove','pointerdown','pointerup','pointercancel','keydown','click'])
    visual.addEventListener(event, pauseBounce, {passive:true});

  // Introduce the inner screen on first scroll. Once the visitor
  // interacts with the viewer, their chosen pose always wins.
  let previous = scrollY;
  const guide = () => {
    const down = scrollY > previous;
    previous = scrollY;
    if (reduced.matches || document.hidden || drag || model !== 'duo') return;
    const rect = room.getBoundingClientRect();
    if (rect.bottom <= 0) return;
    if (down && scrollY > 40 && rect.top + rect.height * .8 < innerHeight && target === 0) {
      pauseBounce();
      move(1, false, 1150);
    } else if (!down && scrollY < 12 && target === 1) {
      pauseBounce();
      move(0, false, 900);
    }
  };
  window.addEventListener('scroll', guide, {passive:true});
  for (const event of ['pointerdown','keydown','click'])
    visual.addEventListener(event, () => window.removeEventListener('scroll',guide), {once:true,capture:true});
  let suppress=false;
  product.addEventListener('click',event=>{
    if(!suppress || event.detail===0)toggle();
    suppress=false;
  });
  product.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0)return;
    suppress=false;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,start:amount,rest:bookRest,active:false};
    product.setPointerCapture(event.pointerId);
  });
  product.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const dx=rotated?drag.y-event.clientY:drag.x-event.clientX;
    if(!drag.active) {
      if(Math.abs(dx)<7 || Math.abs(dx)<Math.abs(rotated?drag.x-event.clientX:drag.y-event.clientY))return;
      cancelAnimationFrame(raf);
      suppress=drag.active=true;
      product.classList.add('dragging');
    }
    drag.value=clamp(drag.start+dx/(width*.72));
    if(!reduced.matches){
      render(drag.value,turn,drag.rest*clamp(1-Math.abs(drag.value-drag.start)/.16));
    }
  });
  function release(event) {
    if(drag?.id!==event.pointerId)return;
    product.classList.remove('dragging');
    if(drag.active) {
      const delta=drag.value-drag.start;
      move(event.type==='pointercancel'?target:Math.abs(delta)>.16?Number(delta>0):[0,book,1].sort((a,b)=>Math.abs(a-amount)-Math.abs(b-amount))[0]);
    }
    drag=null;
  }
  product.addEventListener('pointerup',release);
  product.addEventListener('pointercancel',release);
  reduced.addEventListener('change',()=>move(target));
  return () => {measure();describe()};
  }
})();
