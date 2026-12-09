/* r127 Diaa 2026-12-08: "remove the dark mode at all of the website and its icon".
   No theme switch any more and no system dark mode: every page opens light. A page that is designed black
   (html[data-auto-theme="dark"], the SKINAYA case) keeps its own look. Old stored choices are cleared. */
(function(){
  var d=document.documentElement;
  d.dataset.theme=d.getAttribute('data-auto-theme')||'light';
  try{localStorage.removeItem('sar-theme');localStorage.removeItem('sar-accent');
    for(var i=sessionStorage.length-1;i>=0;i--){var k=sessionStorage.key(i);if(k&&k.indexOf('sar-theme')===0)sessionStorage.removeItem(k)}}catch(e){}
  var rm=function(){var b=document.querySelector('.hdr .th-t');if(b)b.remove()};
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',rm):rm();
})();
/* r144 QA 2026-12-09: on the inner pages the main links disappeared once the nav row was hidden (tablet and phone),
   with no Menu button. Pages without their own Menu get one here, built from the page's own nav links,
   shown only while that nav row is hidden. Full-screen Lab Black menu, Esc and Close shut it, focus stays inside. */
(function(){
  var CSS='.sar-mb{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:44px;min-height:44px;padding:0 16px;border:0;border-radius:999px;font:inherit;font-family:var(--mono,ui-monospace,monospace);font-size:12px;letter-spacing:.06em;cursor:pointer;background:#2A2929;color:#EDEDEC}'
   +'header.hdr.has-mb .cta{margin-left:auto}'
   +'@media (max-width:560px){header.hdr.has-mb .cta{display:none!important}}'
   +'.sar-mnav{position:fixed;inset:0;z-index:90;background:#131313;color:#EDEDEC;padding:96px 24px 40px;display:flex;flex-direction:column;gap:4px;overflow:auto}'
   +'.sar-mnav[hidden]{display:none}'
   +'.sar-mnav a{display:flex;align-items:center;min-height:56px;color:#EDEDEC;text-decoration:none;font-size:clamp(30px,8vw,52px);font-weight:600;letter-spacing:-.035em;line-height:1.1}'
   +'.sar-mnav a.sar-mcta{margin-top:24px;align-self:flex-start;min-height:48px;padding:0 22px;border-radius:999px;background:#EDEDEC;color:#131313;font-size:17px;letter-spacing:0}'
   +'.sar-x{position:absolute;top:16px;right:24px;min-width:44px;min-height:44px;border-radius:999px;border:0;background:#2A2929;color:#EDEDEC;font-family:var(--mono,ui-monospace,monospace);font-size:12px;letter-spacing:.06em;padding:0 16px;cursor:pointer}'
   +'.sar-mnav a:focus-visible,.sar-x:focus-visible,.sar-mb:focus-visible{outline:2px solid #EDEDEC;outline-offset:4px}';
  var init=function(){
    var h=document.querySelector('header.hdr');if(!h||h.querySelector('.menu-b'))return;
    var nav=h.querySelector('nav');if(!nav||!nav.querySelector('a'))return;
    var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    var b=document.createElement('button');b.type='button';b.className='menu-b sar-mb';b.textContent='Menu';
    b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','sar-mnav');
    var m=document.createElement('div');m.id='sar-mnav';m.className='sar-mnav';m.hidden=true;
    m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label','Menu');
    var x=document.createElement('button');x.type='button';x.className='sar-x';x.textContent='Close';m.appendChild(x);
    nav.querySelectorAll('a').forEach(function(a){var c=a.cloneNode(true);c.removeAttribute('class');m.appendChild(c);});
    var cta=h.querySelector('.cta');if(cta){var c2=document.createElement('a');c2.href=cta.getAttribute('href');c2.className='sar-mcta';c2.textContent=cta.textContent.trim();m.appendChild(c2);}
    h.appendChild(b);document.body.appendChild(m);
    var open=function(o){m.hidden=!o;b.setAttribute('aria-expanded',String(o));document.documentElement.style.overflow=o?'hidden':'';(o?x:b).focus();};
    b.addEventListener('click',function(){open(true);});x.addEventListener('click',function(){open(false);});
    m.addEventListener('click',function(e){if(e.target.closest('a'))open(false);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!m.hidden)open(false);});
    m.addEventListener('keydown',function(e){if(e.key!=='Tab')return;var f=m.querySelectorAll('a,button'),a=f[0],z=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}});
    var sync=function(){var off=getComputedStyle(nav).display==='none';b.style.display=off?'inline-flex':'none';h.classList.toggle('has-mb',off);if(!off&&!m.hidden)open(false);};
    sync();addEventListener('resize',sync);
  };
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();
