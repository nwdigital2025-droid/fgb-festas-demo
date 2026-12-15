(function(){
'use strict';
var MENU=window.DV_MENU, INFO=window.DV_INFO;
var $=function(s,r){return (r||document).querySelector(s)};
var brl=function(n){if(n==null)return 'Consulte';return 'R$ '+n.toFixed(2).replace('.',',')};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var byId={};MENU.forEach(function(m){byId[m.id]=m});
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var cart=store.get('nw_cart_'+INFO.slug,{});            // {id:{q,obs}}
var form=store.get('nw_form_'+INFO.slug,{nome:'',data:'',end:''});
var view=null;                                // 'cart' | 'detail' | null
Object.keys(cart).forEach(function(k){if(!byId[k]||!(cart[k].q>0))delete cart[k]});

function label(m){return m.name+(m.por?' ('+m.por+')':'')}
function photo(m){return m.foto}
function isDrink(m){return m.cat==='Bebidas'}
function famKey(m){return m.fam||('i'+m.id)}
var FAM={};MENU.forEach(function(m){var k=famKey(m);(FAM[k]=FAM[k]||[]).push(m)});
function famOf(m){return FAM[famKey(m)]}
function famQty(m){return famOf(m).reduce(function(a,v){return a+(cart[v.id]?cart[v.id].q:0)},0)}
var SEL={}; // tamanho escolhido no card, por família
function selOf(m){var vs=famOf(m),i=SEL[famKey(m)]||0;return vs[i]||vs[0]}
function sizesTxt(m){return famOf(m).map(function(v){return v.por}).filter(Boolean).join(' · ')}

/* ---------- topo / rodapé ---------- */
$('#topstrip').textContent=INFO.horario||'';if(!INFO.horario)$('#topstrip').hidden=true;
$('#heroInfo').innerHTML=[INFO.horario,INFO.endereco].filter(Boolean).map(esc).join('<br>');
$('#footInfo').innerHTML=
  (INFO.horario?'<dt>Horário</dt><dd>'+esc(INFO.horario)+'</dd>':'')+
  (INFO.endereco?'<dt>Endereço</dt><dd>'+esc(INFO.endereco)+'</dd>':'')+
  (INFO.wa?'<dt>WhatsApp</dt><dd><a href="https://wa.me/'+INFO.wa+'" target="_blank" rel="noopener">+'+esc(INFO.wa)+'</a></dd>':'')+
  (INFO.instagram?'<dt>Instagram</dt><dd><a href="https://www.instagram.com/'+esc(INFO.instagram)+'/" target="_blank" rel="noopener">@'+esc(INFO.instagram)+'</a></dd>':'');

/* ---------- controles ---------- */

function addCtl(m){
  var q=cart[m.id]?cart[m.id].q:0;
  return q?'<div class="stepper"><button type="button" data-dec="'+m.id+'" aria-label="Tirar um '+esc(label(m))+'">−</button><span aria-live="polite">'+q+'</span><button type="button" data-inc="'+m.id+'" aria-label="Mais um '+esc(label(m))+'">+</button></div>'
          :'<button type="button" class="add" data-inc="'+m.id+'" aria-label="Adicionar '+esc(label(m))+'">Adicionar</button>';
}

/* ---------- cardápio (carrosséis) ---------- */
function slug(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
var CATS=[];MENU.forEach(function(m){var c=CATS.filter(function(x){return x.name===m.cat})[0];if(!c){c={name:m.cat,items:[]};CATS.push(c)}
  if(!c.items.some(function(x){return famKey(x)===famKey(m)}))c.items.push(m)});
function grpTitle(c,g){return g.por||c.name}
function grpId(c){return 'g-'+slug(c.name)}
var CHEV={l:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg>',
          r:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg>'};
function cardHtml(m0,i,n){
  var m=selOf(m0),vs=famOf(m0),multi=vs.length>1,q=famQty(m0);
  var sizes=multi?'<div class="cv-sizes" role="group" aria-label="Tamanho de '+esc(m.name)+'">'+vs.map(function(v,k){return '<button type="button" class="sz" data-sz="'+famKey(m0)+'" data-k="'+k+'" aria-pressed="'+(v.id===m.id)+'">'+esc(v.por)+'</button>'}).join('')+'</div>'
    :(m.por?'<p class="cv-por">'+esc(m.por)+'</p>':'');
  var ctl=q?'<div class="stepper"><span aria-live="polite">'+q+' no orçamento</span><button type="button" data-open="'+m.id+'" aria-label="Ver '+esc(m.name)+'">+</button></div>'
          :'<button type="button" class="add" data-open="'+m.id+'" aria-label="Ver '+esc(label(m))+'">Adicionar</button>';
  return '<div class="cv-card" id="it-'+m0.id+'" data-fam="'+famKey(m0)+'" role="group" aria-roledescription="item" aria-label="'+(i+1)+' de '+n+'">'+
    '<button type="button" class="cv-ph" data-open="'+m.id+'" aria-label="Ver detalhes de '+esc(label(m))+(m.model?' (com 3D)':'')+'"><img src="'+photo(m)+'" alt="" loading="lazy" decoding="async">'+(m.model?'<span class="b3d" aria-hidden="true">3D</span>':'')+'</button>'+
    '<div class="cv-body"><h4 class="cv-name"><button type="button" data-open="'+m.id+'">'+esc(m.name)+'</button></h4>'+
    sizes+
    (m.desc?'<p class="cv-desc" data-open="'+m.id+'">'+esc(m.desc)+'</p>':'')+
    '<div class="buy"><span class="price">'+brl(m.price)+'</span><div data-ctl="'+m0.id+'">'+ctl+'</div></div></div></div>';
}
function groupHtml(c,light){
  var id=grpId(c),n=c.items.length,t=c.name;
  return '<section class="grp'+(n===1?' one':'')+(light?' band-light':' band-dark')+'" id="'+id+'" aria-labelledby="'+id+'-t">'+
    '<div class="grp-head"><h3 id="'+id+'-t">'+esc(t)+'</h3>'+
    '<div class="cv-nav"><span class="cv-count" aria-live="polite"><b>01</b> / '+(n<10?'0':'')+n+'</span>'+
    '<button type="button" class="cv-arr" data-dir="-1" aria-label="Anterior, '+esc(t)+'" aria-disabled="true">'+CHEV.l+'</button>'+
    '<button type="button" class="cv-arr" data-dir="1" aria-label="Próximo, '+esc(t)+'">'+CHEV.r+'</button></div></div>'+
    '<div class="cv" tabindex="0" role="region" aria-roledescription="carrossel" aria-label="'+esc(t)+'. Deslize para o lado ou use as setas">'+
      c.items.map(function(m,i){return cardHtml(m,i,n)}).join('')+'</div>'+
    '<div class="cv-prog" aria-hidden="true"><i></i></div></section>';
}
function featHtml(m){
  return '<section class="feat" aria-labelledby="featT"><div class="feat-in"><p class="feat-k" id="featT">Brinquedo mais alugado</p>'+
    '<article class="feat-card" id="it-f'+m.id+'">'+
    '<button type="button" class="feat-ph" data-open="'+m.id+'" aria-label="Ver detalhes de '+esc(label(m))+'"><img src="'+photo(m)+'" alt="" decoding="async" loading="lazy" width="1000" height="755">'+(m.model?'<span class="b3d" aria-hidden="true">3D</span>':'')+'</button>'+
    '<div class="feat-body"><h2><button type="button" data-open="'+m.id+'">'+esc(m.name)+'</button></h2>'+(m.por?'<div class="por">'+esc(m.por)+'</div>':'')+
    (m.desc?'<p class="desc">'+esc(m.desc)+'</p>':'')+
    '<div class="buy"><span class="price">'+brl(m.price)+'</span><div data-ctl="'+m.id+'">'+addCtl(m)+'</div></div></div></article></div></section>';
}
var CHIPS=[];
function renderMenu(){
  var f=byId[INFO.destaque];
  $('#feat').innerHTML=f?featHtml(f):'';
  var band=0;
  $('#menu').innerHTML=CATS.map(function(c){return groupHtml(c,band++%2===0)}).join('');
  var chips=CATS.map(function(c){return {href:'#'+grpId(c),t:c.name,id:grpId(c)}});
  CHIPS=chips;
  $('#chips').innerHTML=chips.map(function(c,i){return '<a class="chip'+(i===0?' on':'')+'" href="'+c.href+'"'+(i===0?' aria-current="true"':'')+'>'+esc(c.t)+'</a>'}).join('');
  document.querySelectorAll('.cv').forEach(initCar);
}
function refreshCtls(){
  var ae=document.activeElement,box=ae&&ae.closest?ae.closest('[data-ctl]'):null,key=box?box.getAttribute('data-ctl'):null,wasDec=ae&&ae.hasAttribute&&ae.hasAttribute('data-dec');
  document.querySelectorAll('[data-ctl]').forEach(function(el){var m=byId[el.getAttribute('data-ctl')];if(!m)return;var card=el.closest('.cv-card');if(card){var tmp=document.createElement('div');tmp.innerHTML=cardHtml(m,0,1);el.closest('.cv-card').replaceWith(tmp.firstChild)}else el.innerHTML=addCtl(m)});
  if(key){var nb=box.isConnected?box:document.querySelector('[data-ctl="'+key+'"]');
    var tgt=nb&&(nb.querySelector(wasDec?'[data-dec]':'[data-inc]')||nb.querySelector('[data-inc]'));if(tgt)tgt.focus({preventScroll:true})}
}

/* ---------- carrossel ---------- */
var REDUCED=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function pad2(n){return (n<10?'0':'')+n}
function initCar(car){
  var grp=car.closest('.grp'),cards=car.children,n=cards.length,cnt=grp.querySelector('.cv-count'),
      prev=grp.querySelector('[data-dir="-1"]'),next=grp.querySelector('[data-dir="1"]'),
      prog=grp.querySelector('.cv-prog'),thumb=prog.firstElementChild,raf=0,st=1,tail=0;
  function measure(){
    st=n>1?cards[1].offsetLeft-cards[0].offsetLeft:car.clientWidth;
    var fits=car.scrollWidth<=car.clientWidth+2;
    grp.classList.toggle('fits',fits||n<2);
    var w=Math.max(12,Math.min(100,car.clientWidth/car.scrollWidth*100));
    thumb.style.width=w+'%';
    upd();
  }
  function upd(){
    raf=0;
    var max=car.scrollWidth-car.clientWidth,sl=car.scrollLeft;
    var idx=sl>=max-2?n-1:Math.round(sl/st);if(idx<0)idx=0;if(idx>n-1)idx=n-1;
    var t=pad2(idx+1);if(cnt.firstChild.textContent!==t)cnt.firstChild.textContent=t;
    prev.setAttribute('aria-disabled',sl<=2?'true':'false');
    next.setAttribute('aria-disabled',sl>=max-2?'true':'false');
    var pw=prog.clientWidth,tw=thumb.offsetWidth;
    thumb.style.transform='translate3d('+(max>0?sl/max*(pw-tw):0)+'px,0,0)';
  }
  function go(dir){
    var per=Math.max(1,Math.floor((car.clientWidth-16)/st))*st;
    car.scrollBy({left:dir*per,behavior:REDUCED?'auto':'smooth'});
  }
  car.addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(upd)},{passive:true});
  car.addEventListener('keydown',function(e){
    if(e.target!==car&&e.target.closest('textarea,input'))return;
    if(e.key==='ArrowRight'){e.preventDefault();go(1)}
    else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}
    else if(e.key==='Home'){e.preventDefault();car.scrollTo({left:0,behavior:REDUCED?'auto':'smooth'})}
    else if(e.key==='End'){e.preventDefault();car.scrollTo({left:car.scrollWidth,behavior:REDUCED?'auto':'smooth'})}
  });
  car._go=go;car._measure=measure;
  measure();
}
var rz;window.addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){document.querySelectorAll('.cv').forEach(function(c){c._measure&&c._measure()})},150)});
window.addEventListener('load',function(){document.querySelectorAll('.cv').forEach(function(c){c._measure&&c._measure()})});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){document.querySelectorAll('.cv').forEach(function(c){c._measure&&c._measure()})});

/* ---------- carrinho ---------- */
function count(){return Object.keys(cart).reduce(function(a,k){return a+cart[k].q},0)}
function total(){return Object.keys(cart).reduce(function(a,k){return a+cart[k].q*(byId[k].price||0)},0)}
function semPreco(){return Object.keys(cart).some(function(k){return byId[k].price==null})}
function totTxt(){return semPreco()?(total()?brl(total())+' + a consultar':'A consultar'):brl(total())}
function linha(q,m){return m.price==null?'Consulte':brl(q*m.price)}
function save(){store.set('nw_cart_'+INFO.slug,cart)}
function saveForm(){store.set('nw_form_'+INFO.slug,form)}
function updBar(){
  var n=count();$('#cartCount').textContent=n;
  var b=$('#cartbar');b.classList.toggle('on',n>0&&!$('#ov').classList.contains('on'));
  $('#cbTxt').textContent='Ver orçamento · '+n+(n===1?' item':' itens');$('#cbTot').textContent=totTxt();
}
var tt;function toast(t){var e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){e.classList.remove('on')},1500)}
function inc(id){cart[id]=cart[id]||{q:0,obs:''};cart[id].q++;save();refreshCtls();updBar();if(cart[id].q===1&&!$('#ov').classList.contains('on'))toast('Adicionado: '+label(byId[id]))}
function dec(id){if(!cart[id])return;cart[id].q--;if(cart[id].q<=0)delete cart[id];save();refreshCtls();updBar()}

/* ---------- mensagem do WhatsApp ---------- */
function waText(){
  var ks=Object.keys(cart);
  var t='Olá, FGB! Quero um orçamento para minha festa.\n\n*Brinquedos (valores por 4 horas):*\n';
  ks.forEach(function(k){var c=cart[k],m=byId[k];
    t+=c.q+'x '+label(m)+' — '+linha(c.q,m)+(c.q>1&&m.price!=null?' ('+brl(m.price)+' cada)':'')+'\n';
    if(c.obs&&String(c.obs).trim())t+='   Obs: '+String(c.obs).trim().replace(/\s*\n\s*/g,' ')+'\n';
  });
  t+='\n*Subtotal: '+totTxt()+'*\nFrete e desconto de combo: a confirmar.\n\n';
  var nome=(form.nome||'').trim(),data=(form.data||'').trim(),end=(form.end||'').trim();
  t+='*Nome:* '+nome+'\n';
  t+='*Data da festa:* '+(data?data.split('-').reverse().join('/'):'')+'\n';
  t+='*Endereço/bairro:* '+end+'\n';
  return t;
}
function waLink(){return 'https://wa.me/'+INFO.wa+'?text='+encodeURIComponent(waText())}
function updWa(){var a=$('#sendWa');if(a)a.href=waLink();var p=$('#waPre');if(p)p.textContent=waText()}

/* ---------- folhas ---------- */
var lastFocus=null;
function openSheet(html,v,lbl){view=v;lastFocus=document.activeElement;var s=$('#sheet');s.innerHTML=html;s.className='sheet'+(v==='detail'?' is-det':'');s.setAttribute('aria-label',lbl||'Janela');s.setAttribute('tabindex','-1');
  $('#ov').classList.add('on');s.scrollTop=0;document.body.style.overflow='hidden';$('#toast').classList.remove('on');updBar();s.focus({preventScroll:true})}
function closeSheet(){view=null;det=null;$('#ov').classList.remove('on');document.body.style.overflow='';updBar();
  if(lastFocus&&lastFocus.isConnected&&lastFocus.focus)try{lastFocus.focus({preventScroll:true})}catch(e){}lastFocus=null}
function cartHtml(){
  var ks=Object.keys(cart);
  var h='<div class="sh-top"><h2>Seu orçamento</h2><button class="x" type="button" data-close aria-label="Fechar">✕</button></div>';
  if(!ks.length)return h+'<div class="empty">Seu orçamento está vazio.<br>Adicione brinquedos do catálogo.</div><button class="sec-btn" type="button" data-close>Ver catálogo</button>';
  h+=ks.map(function(k){var c=cart[k],m=byId[k];
    return '<div class="line"><div class="r1"><span class="nm">'+esc(m.name)+(m.por?'<small>'+esc(m.por)+' · '+brl(m.price)+' cada</small>':'<small>'+brl(m.price)+' cada</small>')+'</span><span class="lp">'+linha(c.q,m)+'</span></div><div class="qty"><div class="stepper"><button type="button" data-cdec="'+k+'" aria-label="Tirar um">−</button><span>'+c.q+'</span><button type="button" data-cinc="'+k+'" aria-label="Mais um">+</button></div></div><textarea rows="1" data-obs="'+k+'" placeholder="Observação (ex.: horário, local)">'+esc(c.obs||'')+'</textarea></div>'}).join('');
  h+='<div class="tot"><span>Subtotal</span><span>'+totTxt()+'</span></div>';
  h+='<p class="fine">Valores por 4 horas. Frete e desconto de combo são confirmados pela FGB no WhatsApp.</p>';
  h+='<div class="form"><h3>Dados da festa</h3>'+
     '<label for="fNome">Nome</label><input type="text" id="fNome" autocomplete="name" value="'+esc(form.nome||'')+'" placeholder="Seu nome">'+
     '<label for="fData">Data da festa</label><input type="date" id="fData" value="'+esc(form.data||'')+'">'+
     '<label for="fEnd">Endereço ou bairro</label><input type="text" id="fEnd" autocomplete="street-address" value="'+esc(form.end||'')+'" placeholder="Ex.: Vila Andrade"></div>';
  h+=!INFO.wa?'<p class="fine">Demonstração: o envio pelo WhatsApp é ligado na versão final.</p>':'<a class="send" id="sendWa" href="'+waLink()+'" target="_blank" rel="noopener">Enviar orçamento pelo WhatsApp</a>';
  if(INFO.wa)h+='<p class="fine">Este site não envia o orçamento sozinho: o WhatsApp de '+esc(INFO.nome)+' abre com a mensagem pronta e você toca em enviar. O que não estiver preenchido fica em branco na mensagem, para você completar lá.</p>';
  h+='<details class="prev"><summary>Ver a mensagem que será enviada</summary><pre class="wa-pre" id="waPre">'+esc(waText())+'</pre></details>';
  return h;
}
function openCart(){openSheet(cartHtml(),'cart','Seu orçamento')}
function rerenderCart(){var st=$('#sheet').scrollTop;$('#sheet').innerHTML=cartHtml();$('#sheet').scrollTop=st;updBar()}
var det=null;
function detCta(){
  var m=byId[det.id],inCart=!!cart[det.id];
  return (inCart?'Atualizar · ':'Adicionar · ')+linha(det.q,m);
}
function detailHtml(m){
  var d=isDrink(m),inCart=!!cart[m.id];
  return '<div class="det"><div class="det-bar"><button class="x det-x" type="button" data-close aria-label="Fechar">✕</button></div>'+
    '<div class="det-media" id="detMedia"><img class="det-img'+(d?' contain':'')+'" src="'+photo(m)+'" alt="'+esc(label(m))+'" width="'+(d?800:1000)+'" height="'+(d?1000:800)+'">'+
    (m.model?'<button type="button" class="det-3d" data-3d="'+m.id+'" aria-pressed="false">Ver em 3D</button>':'')+'</div>'+
    '<div class="det-in"><h2>'+esc(m.name)+'</h2>'+(famOf(m).length>1?'<div class="det-sizes" role="group" aria-label="Tamanho"><span class="det-l">Tamanho</span><div class="szs">'+famOf(m).map(function(v){return '<button type="button" class="sz" data-vsize="'+v.id+'" aria-pressed="'+(v.id===m.id)+'">'+esc(v.por)+'</button>'}).join('')+'</div></div>':(m.por?'<div class="por">'+esc(m.por)+'</div>':''))+

    (m.desc?'<p class="desc">'+esc(m.desc)+'</p>':'')+
    (m.ilustrativo?'<p class="fine">3D ilustrativo: na versão final é o prato da casa.</p>':'')+
    '<div class="det-price"><span class="price">'+brl(m.price)+'</span>'+'</div>'+
    '<label class="det-l" for="dObs">Observação</label>'+
    '<textarea id="dObs" rows="2" placeholder="Observação (ex.: horário, local)">'+esc(det.obs||'')+'</textarea>'+
    (inCart?'<button class="det-rm" type="button" data-det-rm>Remover do orçamento</button>':'')+'</div>'+
    '<div class="det-foot"><div class="stepper" role="group" aria-label="Quantidade"><button type="button" data-dq="-1" aria-label="Diminuir quantidade">−</button><span id="dQ" aria-live="polite">'+det.q+'</span><button type="button" data-dq="1" aria-label="Aumentar quantidade">+</button></div>'+
    '<button class="det-cta" type="button" data-det-add id="dCta">'+detCta()+'</button></div></div>';
}
function syncDet(){var c=cart[det.id];det.q=c?c.q:1;det.obs=c?(c.obs||''):''}
function redrawDet(keep3d){var st=$('#sheet').scrollTop;$('#sheet').innerHTML=detailHtml(byId[det.id]);$('#sheet').scrollTop=st;if(keep3d){var b=$('#sheet [data-3d]');if(b)toggle3d(b)}}
function openDetail(id){var m=byId[id];det={id:id};syncDet();openSheet(detailHtml(m),'detail',label(m))}

/* ---------- 3D (carrega só quando o cliente toca em "Ver em 3D") ---------- */
var MVP=null;
function loadMV(){
  if(MVP)return MVP;
  MVP=new Promise(function(ok,fail){
    window.ModelViewerElement={dracoDecoderLocation:new URL('vendor/draco/',location.href).href};
    var s=document.createElement('script');s.type='module';s.src='vendor/model-viewer.min.js?v=93ab2ec0';
    s.onerror=function(){MVP=null;fail()};
    s.onload=function(){customElements.whenDefined('model-viewer').then(ok)};
    document.head.appendChild(s);
  });
  return MVP;
}
function toggle3d(btn){
  var m=byId[btn.getAttribute('data-3d')],box=$('#detMedia'),cur=box.querySelector('model-viewer'),img=box.querySelector('img');
  if(cur){cur.remove();var l=box.querySelector('.mv-load');if(l)l.remove();img.hidden=false;btn.textContent='Ver em 3D';btn.setAttribute('aria-pressed','false');return}
  btn.textContent='Carregando 3D…';btn.disabled=true;
  loadMV().then(function(){
    if(!box.isConnected)return;
    var mv=document.createElement('model-viewer');
    mv.className='det-mv';mv.setAttribute('alt',label(m)+' em 3D');
    mv.setAttribute('src',m.model);if(m.scale)mv.setAttribute('scale',m.scale+' '+m.scale+' '+m.scale);if(m.usdz)mv.setAttribute('ios-src',m.usdz);
    ['camera-controls','auto-rotate','ar'].forEach(function(k){mv.setAttribute(k,'')});
    mv.setAttribute('touch-action','pan-y');mv.setAttribute('auto-rotate-delay','60000');mv.setAttribute('rotation-per-second','16deg');
    mv.setAttribute('camera-orbit','25deg 68deg '+(m.enquadre||'80%'));mv.setAttribute('min-camera-orbit','auto auto 50%');mv.setAttribute('max-camera-orbit','auto auto 140%');mv.setAttribute('environment-image','neutral');mv.setAttribute('tone-mapping','neutral');
    mv.setAttribute('exposure','1.05');mv.setAttribute('shadow-intensity','1');mv.setAttribute('field-of-view','30deg');mv.setAttribute('interaction-prompt','none');
    mv.setAttribute('ar-modes','webxr scene-viewer quick-look');mv.setAttribute('ar-scale','fixed');mv.setAttribute('ar-placement','floor');
    mv.innerHTML='<div slot="progress-bar"></div><button type="button" slot="ar-button" class="ar-btn">Ver no seu espaço (AR)</button>';
    var ld=document.createElement('div');ld.className='mv-load';ld.textContent='Carregando modelo…';
    mv.addEventListener('load',function(){ld.remove();mv.setAttribute('data-ready','')});
    mv.addEventListener('error',function(){ld.textContent='Não foi possível abrir o 3D agora.'});
    img.hidden=true;box.insertBefore(mv,img);box.appendChild(ld);
    btn.disabled=false;btn.textContent='Ver foto';btn.setAttribute('aria-pressed','true');
  }).catch(function(){btn.disabled=false;btn.textContent='Ver em 3D';toast('3D indisponível agora. Tente de novo.')});
}

/* ---------- eventos ---------- */
document.addEventListener('click',function(e){
  var t=e.target.closest('button,a,[data-open]');if(!t)return;
  if(t.hasAttribute('data-3d')){toggle3d(t);return}
  if(t.hasAttribute('data-sz')){SEL[t.getAttribute('data-sz')]=+t.getAttribute('data-k');var cd=t.closest('.cv-card'),car=cd.parentNode,sl=car.scrollLeft;var tp=document.createElement('div');tp.innerHTML=cardHtml(byId[cd.id.slice(3)],0,1);cd.replaceWith(tp.firstChild);car.scrollLeft=sl;var nb=car.querySelector('[data-sz="'+t.getAttribute('data-sz')+'"][data-k="'+t.getAttribute('data-k')+'"]');if(nb)nb.focus({preventScroll:true});return}
  if(t.hasAttribute('data-vsize')&&det){var was3d=!!$('#detMedia model-viewer');det.id=t.getAttribute('data-vsize');syncDet();redrawDet(was3d);return}
  if(t.hasAttribute('data-inc')){inc(t.getAttribute('data-inc'));if(view==='cart')rerenderCart();return}
  if(t.hasAttribute('data-dec')){dec(t.getAttribute('data-dec'));return}
  if(t.hasAttribute('data-cinc')){inc(t.getAttribute('data-cinc'));rerenderCart();return}
  if(t.hasAttribute('data-cdec')){dec(t.getAttribute('data-cdec'));rerenderCart();return}
  if(t.hasAttribute('data-close')){closeSheet();return}
  if(t.hasAttribute('data-modo')){form.modo=t.getAttribute('data-modo');saveForm();
    document.querySelectorAll('[data-modo]').forEach(function(b){b.classList.toggle('on',b===t)});
    $('#boxMesa').classList.toggle('hide',form.modo!=='mesa');$('#boxEnd').classList.toggle('hide',form.modo!=='entrega');updWa();return}
  if(t.hasAttribute('data-dir')){if(t.getAttribute('aria-disabled')==='true')return;var car=t.closest('.grp').querySelector('.cv');car._go(+t.getAttribute('data-dir'));return}
  if(t.hasAttribute('data-dq')&&det){det.q=Math.max(1,Math.min(99,det.q+ +t.getAttribute('data-dq')));$('#dQ').textContent=det.q;$('#dCta').textContent=detCta();return}
  if(t.hasAttribute('data-det-add')&&det){var id=det.id,o=(det.obs||'').trim(),was=!!cart[id];cart[id]={q:det.q,obs:o};save();closeSheet();refreshCtls();updBar();toast((was?'Orçamento atualizado: ':'Adicionado: ')+label(byId[id]));return}
  if(t.hasAttribute('data-det-rm')&&det){delete cart[det.id];save();closeSheet();refreshCtls();updBar();return}
  if(t.hasAttribute('data-open')&&!e.target.closest('a')){openDetail(t.getAttribute('data-open'));return}
  if(t.id==='cartTop'||t.id==='cartbar'){openCart();return}
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&view)closeSheet();
  if(e.key==='Tab'&&view){
    var f=[].slice.call($('#sheet').querySelectorAll('button,a[href],input,textarea,summary')).filter(function(x){return !x.disabled&&x.offsetParent!==null});
    if(!f.length)return;var a=f[0],z=f[f.length-1];
    if(e.shiftKey&&(document.activeElement===a||document.activeElement===$('#sheet'))){e.preventDefault();z.focus()}
    else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
  }
});
document.addEventListener('input',function(e){
  var t=e.target;
  if(t.id==='dObs'&&det){det.obs=t.value;return}
  if(t.hasAttribute&&t.hasAttribute('data-obs')){var c=cart[t.getAttribute('data-obs')];if(c){c.obs=t.value;save();updWa()}}
  if(t.id==='fNome'){form.nome=t.value;saveForm();updWa()}
  if(t.id==='fData'){form.data=t.value;saveForm();updWa()}
  if(t.id==='fEnd'){form.end=t.value;saveForm();updWa()}
});
$('#ov').addEventListener('click',function(e){if(e.target===this)closeSheet()});

/* destaque do chip (aba ativa) */
var spy=0,curChip=-1;
function onScroll(){
  spy=0;var y=window.scrollY+150,cur=0;
  CHIPS.forEach(function(c,i){var el=document.getElementById(c.id);if(el&&el.getBoundingClientRect().top+window.scrollY<=y)cur=i});
  if(cur===curChip)return;curChip=cur;
  var els=document.querySelectorAll('.chip');
  els.forEach(function(c,i){c.classList.toggle('on',i===cur);if(i===cur)c.setAttribute('aria-current','true');else c.removeAttribute('aria-current')});
  var on=els[cur];if(on)try{$('#chips').scrollTo({left:on.offsetLeft-30,behavior:'auto'})}catch(_){}
}
window.addEventListener('scroll',function(){if(!spy)spy=requestAnimationFrame(onScroll)},{passive:true});

/* ---------- init ---------- */
renderMenu();updBar();

/* ---------- splash ---------- */
function endSplash(){var s=$('#splash');if(!s||s.classList.contains('out'))return;s.classList.add('out');setTimeout(function(){s.remove()},700)}
$('#skip').addEventListener('click',endSplash);
$('#splash').addEventListener('click',endSplash);
if(/[?&]pular=1/.test(location.search))$('#splash').remove();else if(!/[?&]hold=1/.test(location.search))setTimeout(endSplash,3900);
})();
