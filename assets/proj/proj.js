{const $=(s,e=document)=>[...e.querySelectorAll(s)];const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;window.calmo=calmo;
// objeto 3D: 36 fotos em grade 6x6, gira com o dedo ou com as setas
$('.gira').forEach(el=>{let k=0,x0=null,a0=0,ang=0;const pinta=()=>{k=((Math.round(ang)%36)+36)%36;el.style.backgroundPosition=`${(k%6)*20}% ${Math.floor(k/6)*20}%`};el.tabIndex=0;el.setAttribute('role','img');el.style.backgroundImage=`url(${el.dataset.src})`;let mexeu=false;
el.addEventListener('pointerdown',e=>{x0=e.clientX;a0=ang;mexeu=true;el.setPointerCapture(e.pointerId)});el.addEventListener('pointermove',e=>{if(x0===null)return;ang=a0+(e.clientX-x0)/9;pinta()});['pointerup','pointercancel'].forEach(n=>el.addEventListener(n,()=>x0=null));
el.addEventListener('keydown',e=>{if(e.key=='ArrowRight'||e.key=='ArrowLeft'){ang+=e.key=='ArrowRight'?1:-1;mexeu=true;pinta();e.preventDefault()}});
if(!calmo&&!el.dataset.parado){let v=false;new IntersectionObserver(r=>v=r[0].isIntersecting).observe(el);let q=0;setInterval(()=>{if(v&&!mexeu){q+=.05;ang=4.2*Math.sin(q);pinta()}},60)}pinta()});
// vídeo só carrega no play
$('.filme').forEach(f=>{const b=f.querySelector('button');b.onclick=()=>{const v=document.createElement('video');v.src=f.dataset.v;v.controls=true;v.playsInline=true;v.autoplay=true;f.replaceChildren(v);v.play().catch(()=>{})}});
}
