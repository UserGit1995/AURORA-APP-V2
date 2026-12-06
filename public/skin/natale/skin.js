(function(){
var XB=((document.currentScript&&document.currentScript.src)||'/skin/natale/skin.js').replace(/skin\.js.*$/,'');

function R(s){return function(){return (s=s*16807%2147483647)/2147483647}}
var uid=0;
/* ---------- ghirlanda folta con pigne, bacche, palline oro e lucine ---------- */
function garland(W){var H=46,r=R(11),p='',id='g'+(uid++);
p+='<defs><radialGradient id="'+id+'b"><stop offset="0" stop-color="#fff6d0"/><stop offset=".5" stop-color="#d8b25a"/><stop offset="1" stop-color="#7a5a1c"/></radialGradient><radialGradient id="'+id+'l"><stop offset="0" stop-color="#fff2c4"/><stop offset=".35" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient><linearGradient id="'+id+'c" x1="0" x2="1"><stop offset="0" stop-color="#6b4424"/><stop offset="1" stop-color="#3d2412"/></linearGradient></defs>';
var shades=['#0f3221','#164530','#1b5236','#246b45','#2f7d52','#3d9463'];
for(var layer=0;layer<6;layer++){for(var x=-12;x<W+12;x+=4){var y=14+Math.sin(x/140)*5+Math.sin(x/37)*1.5;var n=2;for(var j=0;j<n;j++){var a=(r()*1.6-.8)+(r()<.5?-Math.PI/2:Math.PI/2)*0.0+Math.PI/2*(r()<.5?1:-1)*0.55,l=6+r()*10-layer*.6;var dx=Math.cos(a)*l,dy=Math.sin(a)*l*.9;p+='<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'l'+dx.toFixed(1)+' '+dy.toFixed(1)+'" stroke="'+shades[layer]+'" stroke-width="'+(layer<2?2.2:1.6)+'" stroke-linecap="round"/>'}}}
for(var x2=60;x2<W;x2+=150){var y2=16+Math.sin(x2/140)*5;
 p+='<g transform="translate('+x2+' '+(y2+6)+') rotate('+(r()*40-20).toFixed(0)+')"><ellipse rx="5.5" ry="9" fill="url(#'+id+'c)"/>';for(var k=-6;k<=6;k+=3)p+='<path d="M-5 '+k+'q5 3 10 0" stroke="#8a5a2e" stroke-width="1.1" fill="none"/>';p+='</g>';
 p+='<g transform="translate('+(x2+40)+' '+(y2+8)+')"><circle cx="0" cy="0" r="3" fill="#c62b3a"/><circle cx="4.5" cy="2" r="3" fill="#a8222f"/><circle cx="1.5" cy="5" r="3" fill="#d83a48"/><circle cx="-.8" cy="-1" r="1" fill="#fff" opacity=".6"/></g>';
 p+='<g transform="translate('+(x2+90)+' '+(y2+18)+')"><path d="M0 -14v7" stroke="#d8b25a" stroke-width="1"/><circle r="7" fill="url(#'+id+'b)"/><ellipse cx="-2.3" cy="-2.6" rx="2.2" ry="1.4" fill="#fff" opacity=".7"/></g>'}
for(var x3=20;x3<W;x3+=46){var y3=16+Math.sin(x3/140)*5+(r()*8-4);p+='<g class="lt"><circle cx="'+x3+'" cy="'+y3.toFixed(1)+'" r="9" fill="url(#'+id+'l)"/><circle cx="'+x3+'" cy="'+y3.toFixed(1)+'" r="2.2" fill="#fff7dc"/></g>'}
return '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none">'+p+'</svg>'}
/* ---------- cappello di neve ---------- */
function cap(W,seed){var r=R(seed||5),H=22,d='M0 0H'+W+'V6';var x=W;while(x>0){var w=18+r()*34,h=6+r()*10;d+='Q'+(x-w/2).toFixed(1)+' '+(6+h).toFixed(1)+' '+Math.max(0,x-w).toFixed(1)+' '+(4+r()*3).toFixed(1);x-=w}d+='V0Z';
return '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"><defs><linearGradient id="sc'+(++uid)+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9e8f6"/></linearGradient></defs><path d="'+d+'" fill="url(#sc'+uid+')" style="filter:drop-shadow(0 2px 2px rgba(0,20,50,.35))"/></svg>'}
/* ---------- fiocco 3D ---------- */
function bow(){var i=++uid;return '<svg class="xm-bow" viewBox="0 0 160 120"><defs><linearGradient id="bw'+i+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8505d"/><stop offset=".55" stop-color="#b8283a"/><stop offset="1" stop-color="#7a1420"/></linearGradient><linearGradient id="bk'+i+'" x1="0" x2="1"><stop offset="0" stop-color="#7a1420"/><stop offset=".5" stop-color="#d23b49"/><stop offset="1" stop-color="#7a1420"/></linearGradient></defs>'+
'<path d="M80 52 L58 112 L68 104 L74 116 Z" fill="url(#bk'+i+')"/><path d="M80 52 L104 110 L94 103 L88 116 Z" fill="url(#bk'+i+')"/>'+
'<path d="M80 50 C60 20 14 8 12 34 C10 58 52 62 80 52Z" fill="url(#bw'+i+')"/><path d="M80 50 C100 20 146 8 148 34 C150 58 108 62 80 52Z" fill="url(#bw'+i+')"/>'+
'<path d="M74 48 C58 30 30 24 26 36 C40 34 58 40 74 48Z" fill="#5e0f18" opacity=".55"/><path d="M86 48 C102 30 130 24 134 36 C120 34 102 40 86 48Z" fill="#5e0f18" opacity=".55"/>'+
'<path d="M24 26 C34 18 52 22 62 30" stroke="#ffb3ba" stroke-width="2.5" fill="none" opacity=".7" stroke-linecap="round"/><path d="M136 26 C126 18 108 22 98 30" stroke="#ffb3ba" stroke-width="2.5" fill="none" opacity=".7" stroke-linecap="round"/>'+
'<path d="M14 36 C30 44 50 46 72 46" stroke="#f6e3a6" stroke-width="1.5" fill="none" opacity=".8"/><path d="M146 36 C130 44 110 46 88 46" stroke="#f6e3a6" stroke-width="1.5" fill="none" opacity=".8"/>'+
'<rect x="68" y="38" width="24" height="24" rx="8" fill="url(#bk'+i+')"/><rect x="72" y="42" width="8" height="6" rx="3" fill="#ffb3ba" opacity=".5"/></svg>'}
/* ---------- sigillo oro rotante ---------- */
function seal(){var i=++uid;return '<svg class="xm-seal" viewBox="0 0 100 100"><defs><radialGradient id="sl'+i+'" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3c2"/><stop offset=".5" stop-color="#d8b25a"/><stop offset="1" stop-color="#8a6420"/></radialGradient><path id="cp'+i+'" d="M50 50 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0"/></defs><g class="xm-ring"><circle cx="50" cy="50" r="48" fill="url(#sl'+i+')"/><circle cx="50" cy="50" r="43" fill="none" stroke="#7a5a1c" stroke-width="1" stroke-dasharray="2 3"/><circle cx="50" cy="50" r="26" fill="#123a2a" stroke="#f6e3a6" stroke-width="1.2"/><text font-family="Sora,sans-serif" font-size="9.5" font-weight="700" letter-spacing="2.2" fill="#3a2a06"><textPath href="#cp'+i+'">BUON NATALE · AURORA · 2026 ·</textPath></text></g><filter id="sg'+i+'" x="0" y="0" width="1" height="1"><feColorMatrix color-interpolation-filters="sRGB" type="matrix" values="0 0 0 0 .91 0 0 0 0 .74 0 0 0 0 .36 0 0 0 1 0"/></filter><image href="'+XB+'../../nuova/emblem.svg" x="37" y="28" width="26" height="44" preserveAspectRatio="xMidYMid meet" filter="url(#sg'+i+')"/></svg>'}
/* ---------- agrifoglio ---------- */
var holly='<svg class="xm-holly" viewBox="0 0 30 24"><path d="M14 13 C10 6 4 7 1 4 C3 9 1 12 4 14 C7 13 9 15 14 13Z" fill="#2f7d52"/><path d="M14 13 C10 6 4 7 1 4" stroke="#1b5236" stroke-width=".8" fill="none"/><path d="M16 13 C20 6 26 7 29 4 C27 9 29 12 26 14 C23 13 21 15 16 13Z" fill="#246b45"/><circle cx="13" cy="15" r="3.2" fill="#c62b3a"/><circle cx="17.5" cy="15.5" r="3.2" fill="#a8222f"/><circle cx="15" cy="19" r="3.2" fill="#d83a48"/><circle cx="12" cy="14" r="1" fill="#fff" opacity=".6"/></svg>';
/* ---------- pallina di vetro ---------- */
function glass(c1,c2,len,stripe){var i=++uid,h=len+34;return '<svg class="xm-ball" viewBox="0 0 26 '+h+'" width="22" height="'+(h*22/26)+'"><defs><radialGradient id="gl'+i+'" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="'+c1+'"/><stop offset="1" stop-color="'+c2+'"/></radialGradient></defs><path d="M13 0v'+len+'" stroke="#d8b25a" stroke-width=".8"/><rect x="9.5" y="'+(len-1)+'" width="7" height="5" rx="1.2" fill="#d8b25a"/><circle cx="13" cy="'+(len+17)+'" r="12" fill="url(#gl'+i+')"/>'+(stripe?'<path d="M1.5 '+(len+15)+'q11.5 5 23 0M2 '+(len+20)+'q11 5 22 0" stroke="#f6e3a6" stroke-width="1.4" fill="none" opacity=".85"/>':'')+'<ellipse cx="8.5" cy="'+(len+11)+'" rx="3" ry="1.8" fill="#fff" opacity=".65"/></svg>'}
/* ---------- paesaggio innevato ---------- */
function land(W){var r=R(3),p='<defs><linearGradient id="ld1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f2fb"/><stop offset="1" stop-color="#b9cde3"/></linearGradient></defs>';
p+='<path d="M0 70 Q'+W*.2+' 40 '+W*.45+' 66 T'+W+' 58 V120 H0Z" fill="#c9dbee" opacity=".55"/>';
for(var x=10;x<W;x+=26+r()*40){var h=34+r()*44,b=96-r()*16;p+='<path d="M'+x+' '+(b-h)+'l'+(h*.32)+' '+(h*.55)+'h-'+(h*.12)+'l'+(h*.2)+' '+(h*.45)+'h-'+(h*.8)+'l'+(h*.2)+' -'+(h*.45)+'h-'+(h*.12)+'z" fill="#14402b" opacity="'+(0.6+r()*.4).toFixed(2)+'"/><path d="M'+x+' '+(b-h)+'l'+(h*.12)+' '+(h*.2)+'h-'+(h*.24)+'z" fill="#fff" opacity=".8"/>'}
p+='<path d="M0 96 Q'+W*.3+' 80 '+W*.55+' 96 T'+W+' 92 V120 H0Z" fill="url(#ld1)"/>';
return '<svg viewBox="0 0 '+W+' 120" preserveAspectRatio="none">'+p+'</svg>'}
var orn='<svg class="orn" viewBox="0 0 180 18"><path d="M0 9H70M110 9H180" stroke="#d8b25a" stroke-width="1"/><path d="M90 1 l3 6 6 2-6 2-3 6-3-6-6-2 6-2z" fill="#f6e3a6"/><circle cx="76" cy="9" r="2" fill="#d8b25a"/><circle cx="104" cy="9" r="2" fill="#d8b25a"/></svg>';

/* ---------- paesaggio artico (sfondo fisso) ---------- */
function arctic(){var W=1600,H=1000,r=R(29),p='<defs>'+
'<linearGradient id="ask" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030b18"/><stop offset=".45" stop-color="#0a2240"/><stop offset=".7" stop-color="#14426b"/><stop offset="1" stop-color="#1d5a86"/></linearGradient>'+
'<linearGradient id="ice1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaf7ff"/><stop offset=".5" stop-color="#b8e0f6"/><stop offset="1" stop-color="#6fb0dc"/></linearGradient>'+
'<linearGradient id="ice2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d9bcb"/><stop offset="1" stop-color="#244f7c"/></linearGradient>'+
'<linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb2d8"/><stop offset="1" stop-color="#2c5d8a"/></linearGradient>'+
'<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a5b8a"/><stop offset="1" stop-color="#0b2846"/></linearGradient>'+
'<linearGradient id="flo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6f3fc"/><stop offset=".6" stop-color="#bcd9ee"/><stop offset="1" stop-color="#8fb9da"/></linearGradient>'+
'<linearGradient id="shard" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bfeaff" stop-opacity=".75"/><stop offset=".5" stop-color="#6cc6f2" stop-opacity=".45"/><stop offset="1" stop-color="#1f6fa8" stop-opacity=".6"/></linearGradient>'+
'<radialGradient id="warm"><stop offset="0" stop-color="#ffd88a" stop-opacity=".9"/><stop offset=".4" stop-color="#ffb84d" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient><radialGradient id="moon"><stop offset="0" stop-color="#fffbe8"/><stop offset=".25" stop-color="#e8f4ff" stop-opacity=".9"/><stop offset="1" stop-color="#9fd4ff" stop-opacity="0"/></radialGradient></defs>';
p+='<rect width="'+W+'" height="'+H+'" fill="url(#ask)"/>';
for(var i=0;i<220;i++){var x=r()*W,y=r()*H*.55,o=(.3+r()*.7).toFixed(2),rr=(r()*1.3+.3).toFixed(2);p+='<circle cx="'+x.toFixed(0)+'" cy="'+y.toFixed(0)+'" r="'+rr+'" fill="#fff" opacity="'+o+'"/>'}
p+='<circle cx="1060" cy="170" r="190" fill="url(#moon)" opacity=".6"/><circle cx="1060" cy="170" r="62" fill="#f7fbff" opacity=".95"/><circle cx="1042" cy="156" r="9" fill="#dfe9f3"/><circle cx="1080" cy="188" r="6" fill="#dfe9f3"/>';
/* catena lontana */
function ridge(base,amp,step,fillA,fillB,op,seed){var rr2=R(seed),pts=[[0,base]],x=0;while(x<W){x+=step*(.6+rr2()*.8);pts.push([x,base-amp*(.35+rr2()*.65)]);x+=step*(.4+rr2()*.6);pts.push([x,base-amp*rr2()*.25])}
 var d='M0 '+H+' L'+pts.map(function(q){return q[0].toFixed(0)+' '+q[1].toFixed(0)}).join(' L')+' L'+W+' '+H+'Z',out='<path d="'+d+'" fill="'+fillB+'" opacity="'+op+'"/>';
 for(var k=1;k<pts.length-1;k+=2){var a=pts[k-1],b=pts[k],c=pts[k+1];out+='<path d="M'+b[0].toFixed(0)+' '+b[1].toFixed(0)+' L'+c[0].toFixed(0)+' '+c[1].toFixed(0)+' L'+((b[0]+c[0])/2).toFixed(0)+' '+(base+20)+'Z" fill="'+fillA+'" opacity="'+op+'"/>';
  out+='<path d="M'+b[0].toFixed(0)+' '+b[1].toFixed(0)+' l'+((a[0]-b[0])*.25).toFixed(0)+' '+((base-b[1])*.22).toFixed(0)+' l'+((c[0]-b[0])*.18).toFixed(0)+' '+((base-b[1])*.1).toFixed(0)+'Z" fill="#ffffff" opacity="'+(op*.8).toFixed(2)+'"/>'}
 return out}
p+=ridge(640,230,70,'#9cc6e6','url(#far)',.55,3);
p+=ridge(700,300,95,'url(#ice1)','url(#ice2)',.92,8);
/* mare ghiacciato */
p+='<rect y="690" width="'+W+'" height="'+(H-690)+'" fill="url(#sea)"/>';
for(var j=0;j<14;j++){var y2=700+j*14+r()*6;p+='<path d="M'+(r()*W).toFixed(0)+' '+y2.toFixed(0)+'h'+(80+r()*260).toFixed(0)+'" stroke="#9fd4ff" stroke-width="1.2" opacity="'+(0.12+r()*.18).toFixed(2)+'"/>'}
/* iceberg */
function berg(cx,base,w,h){var d='M'+(cx-w/2)+' '+base+' L'+(cx-w*.3)+' '+(base-h*.55)+' L'+(cx-w*.08)+' '+(base-h)+' L'+(cx+w*.12)+' '+(base-h*.7)+' L'+(cx+w*.3)+' '+(base-h*.78)+' L'+(cx+w/2)+' '+base+'Z';
 return '<path d="'+d+'" fill="url(#ice1)"/><path d="M'+(cx-w*.08)+' '+(base-h)+' L'+(cx+w*.12)+' '+(base-h*.7)+' L'+(cx+w*.3)+' '+(base-h*.78)+' L'+(cx+w/2)+' '+base+' L'+(cx+w*.05)+' '+base+'Z" fill="url(#ice2)" opacity=".85"/>'+
 '<path d="'+d+'" fill="url(#ice1)" opacity=".18" transform="translate(0 '+(2*base)+') scale(1 -1)"/>'}
p+=berg(260,745,240,120)+berg(820,735,150,70)+berg(1380,750,280,140);
/* banchisa in primo piano */
p+='<path d="M0 820 Q260 780 520 812 T1040 800 T1600 812 V1000 H0Z" fill="url(#flo)"/>';
p+='<path d="M0 880 Q360 850 760 878 T1600 870 V1000 H0Z" fill="#d8eaf7" opacity=".9"/>';
for(var k=0;k<9;k++){var x3=r()*W;p+='<path d="M'+x3.toFixed(0)+' '+(830+r()*60).toFixed(0)+' q60 -14 120 0" stroke="#7fa9cc" stroke-width="2" fill="none" opacity=".35"/>'}
/* cristalli di ghiaccio ai lati */
function shard(x,base,w,h,tilt){return '<g transform="rotate('+tilt+' '+x+' '+base+')"><path d="M'+(x-w/2)+' '+base+' L'+(x-w*.3)+' '+(base-h*.85)+' L'+x+' '+(base-h)+' L'+(x+w*.3)+' '+(base-h*.85)+' L'+(x+w/2)+' '+base+'Z" fill="url(#shard)"/><path d="M'+x+' '+(base-h)+' L'+(x+w*.3)+' '+(base-h*.85)+' L'+(x+w/2)+' '+base+' L'+x+' '+base+'Z" fill="#0f4f86" opacity=".35"/><path d="M'+(x-w*.12)+' '+(base-h*.8)+' L'+(x-w*.05)+' '+(base-h*.15)+'" stroke="#fff" stroke-width="2" opacity=".6"/></g>'}
p+=shard(40,1000,90,330,-6)+shard(120,1000,60,220,8)+shard(1590,1000,70,250,10);
/* foresta di abeti innevati */
function fir(x,b,h,dark){var w=h*.42,c=dark?'#0d3322':'#174a32',c2=dark?'#0a2a1b':'#123d29',o='';
 for(var t=0;t<3;t++){var y=b-h*(t*.3),ww=w*(1-t*.22),hh=h*.48;o+='<path d="M'+(x-ww/2).toFixed(1)+' '+y.toFixed(1)+' L'+x.toFixed(1)+' '+(y-hh).toFixed(1)+' L'+(x+ww/2).toFixed(1)+' '+y.toFixed(1)+'Z" fill="'+c+'"/><path d="M'+x.toFixed(1)+' '+(y-hh).toFixed(1)+' L'+(x+ww/2).toFixed(1)+' '+y.toFixed(1)+' L'+x.toFixed(1)+' '+y.toFixed(1)+'Z" fill="'+c2+'"/>'+
 '<path d="M'+(x-ww*.32).toFixed(1)+' '+(y-hh*.36).toFixed(1)+' L'+x.toFixed(1)+' '+(y-hh).toFixed(1)+' L'+(x+ww*.26).toFixed(1)+' '+(y-hh*.4).toFixed(1)+' Q'+x.toFixed(1)+' '+(y-hh*.3).toFixed(1)+' '+(x-ww*.32).toFixed(1)+' '+(y-hh*.36).toFixed(1)+'Z" fill="#eef6fc"/>'}
 return o}
for(var f=0;f<26;f++){var fx=r()*560,fh=40+r()*60;p+=fir(fx,815+r()*14,fh,r()<.5)}
for(var f2=0;f2<18;f2++){var fx2=1000+r()*600,fh2=36+r()*54;p+=fir(fx2,812+r()*12,fh2,r()<.5)}
/* villaggio con finestre accese */
function house(x,b,w,h){var o='<rect x="'+x+'" y="'+(b-h)+'" width="'+w+'" height="'+h+'" fill="#3b2a22"/><rect x="'+x+'" y="'+(b-h)+'" width="'+w*.45+'" height="'+h+'" fill="#4a362b"/>'+
 '<path d="M'+(x-6)+' '+(b-h)+' L'+(x+w/2)+' '+(b-h-h*.7)+' L'+(x+w+6)+' '+(b-h)+'Z" fill="#e9f3fb"/><path d="M'+(x+w/2)+' '+(b-h-h*.7)+' L'+(x+w+6)+' '+(b-h)+' L'+(x+w/2)+' '+(b-h)+'Z" fill="#b9d3e8"/>';
 for(var q=0;q<2;q++){var wx=x+w*.18+q*w*.42,wy=b-h*.68;o+='<circle cx="'+(wx+5)+'" cy="'+(wy+5)+'" r="14" fill="url(#warm)"/><rect x="'+wx+'" y="'+wy+'" width="10" height="11" rx="1.5" fill="#ffd27a"/>'}
 return o}
p+='<ellipse cx="640" cy="805" rx="220" ry="40" fill="url(#warm)" opacity=".5"/>';
p+=house(520,812,46,30)+house(578,806,38,26)+house(628,814,54,34)+house(694,808,40,26)+house(744,813,48,30);
/* grande albero di Natale illuminato */
function bigtree(x,b,h){var o='<ellipse cx="'+x+'" cy="'+(b-h*.45)+'" rx="'+(h*.55)+'" ry="'+(h*.6)+'" fill="url(#warm)" opacity=".55"/>';
 for(var t=0;t<4;t++){var y=b-h*.12-t*h*.21,ww=h*(.62-t*.13),hh=h*.34;o+='<path d="M'+(x-ww/2)+' '+y+' Q'+x+' '+(y-hh*.15)+' '+(x+ww/2)+' '+y+' L'+x+' '+(y-hh)+'Z" fill="#1d5c3a"/><path d="M'+x+' '+(y-hh)+' L'+(x+ww/2)+' '+y+' Q'+(x+ww/4)+' '+(y-hh*.08)+' '+x+' '+(y-hh*.05)+'Z" fill="#123f28"/>'+
 '<path d="M'+(x-ww*.42)+' '+(y-hh*.1)+' Q'+x+' '+(y+hh*.05)+' '+(x+ww*.42)+' '+(y-hh*.18)+'" stroke="#f1d595" stroke-width="2" fill="none" opacity=".8"/>'}
 o+='<rect x="'+(x-9)+'" y="'+(b-h*.12)+'" width="18" height="'+(h*.1)+'" fill="#4a2e1a"/>';
 var rr3=R(77);for(var k=0;k<42;k++){var ty=b-h*.16-rr3()*h*.78,lim=(b-h*.12-ty)/(h*.88)*h*.3+4,tx=x+(rr3()*2-1)*lim;var col=['#ffd27a','#fff2c4','#ffd27a','#ff6b6b'][k%4];o+='<circle cx="'+tx.toFixed(1)+'" cy="'+ty.toFixed(1)+'" r="7" fill="url(#warm)" opacity=".8"/><circle cx="'+tx.toFixed(1)+'" cy="'+ty.toFixed(1)+'" r="2.2" fill="'+col+'"/>'}
 for(var k2=0;k2<14;k2++){var by=b-h*.2-rr3()*h*.62,lim2=(b-h*.12-by)/(h*.88)*h*.28,bx=x+(rr3()*2-1)*lim2;o+='<circle cx="'+bx.toFixed(1)+'" cy="'+by.toFixed(1)+'" r="5" fill="'+(k2%2?'#c62b3a':'#d8b25a')+'"/>'}
 var sy=b-h*.97;o+='<circle cx="'+x+'" cy="'+sy+'" r="26" fill="url(#warm)"/><path d="M'+x+' '+(sy-14)+' l4 9 10 1-7.5 6.5 2.3 9.5L'+x+' '+(sy+10)+'l-8.8 5.5 2.3-9.5-7.5-6.5 10-1z" fill="#ffe08a"/>';
 var gx=[-58,-22,20,52],gc=[['#c62b3a','#d8b25a'],['#1d5c3a','#f1d595'],['#2c6fb3','#fff'],['#d8b25a','#c62b3a']];
 for(var g=0;g<4;g++){var gw=26+g%2*8,gh=20+g%3*6,gx0=x+gx[g]-gw/2,gy=b-gh+4;o+='<rect x="'+gx0+'" y="'+gy+'" width="'+gw+'" height="'+gh+'" rx="2" fill="'+gc[g][0]+'"/><rect x="'+(gx0+gw/2-2.5)+'" y="'+gy+'" width="5" height="'+gh+'" fill="'+gc[g][1]+'"/><rect x="'+gx0+'" y="'+(gy+gh*.35)+'" width="'+gw+'" height="4" fill="'+gc[g][1]+'"/>'}
 return o}
p+=bigtree(1440,905,420);
/* slitta con renne davanti alla luna */
function deer(x,y,s){return '<g transform="translate('+x+' '+y+') scale('+s+')" fill="#0b1f36"><path d="M0 0 c6-4 18-4 26-1 l6-6 3 1-3 7 c2 2 2 5 0 6 l-2 10-3 0 1-9-6 1-1 9-3 0 0-9c-6 0-12-1-16-2l-4 10-3 0 3-11c-3-1-3-4 0-6z"/><path d="M33 -6 l-2 -8 m2 8 l4 -7 m-6 -1 l-3 -4 m7 5 l3 -5" stroke="#0b1f36" stroke-width="1.6" fill="none"/></g>'}
var sl='<g opacity=".95">';sl+=deer(1150,150,1.1)+deer(1100,158,1.1)+deer(1050,166,1.1)+deer(1000,174,1.1);
sl+='<path d="M1000 186 C1040 182 1120 166 1180 154" stroke="#0b1f36" stroke-width="1.2" fill="none" opacity=".8"/>';
sl+='<g transform="translate(930 168)" fill="#0b1f36"><path d="M0 22 h50 c8 0 14-6 16-14 l2-10 h-8 l-2 8 c-1 4-4 6-8 6 h-44z"/><path d="M-6 30 h62 c6 0 8-4 8-8" stroke="#0b1f36" stroke-width="2.5" fill="none"/><circle cx="20" cy="2" r="8"/><path d="M12 -2 l8 -12 8 12z"/><rect x="34" y="-4" width="18" height="14" rx="3"/></g></g>';
p+=sl;

return '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="'+(innerWidth<700?'xMaxYMax':'xMidYMax')+' slice">'+p+'</svg>'}

function wreath(){var i=++uid,p='<svg class="xm-wreath" viewBox="0 0 200 200"><defs><radialGradient id="wg'+i+'"><stop offset="0" stop-color="#ffd88a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd88a" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="100" r="98" fill="url(#wg'+i+')"/>',r=R(91),sh=['#0f3221','#164530','#1d5c3a','#2f7d52','#3d9463'];
 for(var l=0;l<5;l++)for(var a=0;a<360;a+=4){var t=a*Math.PI/180,rad=62+(r()*14-7),x=100+Math.cos(t)*rad,y=100+Math.sin(t)*rad,an=t+Math.PI/2+(r()-.5)*1.4,len=9+r()*9;p+='<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'l'+(Math.cos(an)*len).toFixed(1)+' '+(Math.sin(an)*len).toFixed(1)+'" stroke="'+sh[l]+'" stroke-width="2.3" stroke-linecap="round"/>'}
 for(var b=0;b<16;b++){var t2=b/16*6.283+.2,x2=100+Math.cos(t2)*62,y2=100+Math.sin(t2)*62;p+=b%3==0?'<circle cx="'+x2.toFixed(1)+'" cy="'+y2.toFixed(1)+'" r="6" fill="#d8b25a"/><circle cx="'+(x2-2).toFixed(1)+'" cy="'+(y2-2).toFixed(1)+'" r="1.8" fill="#fff" opacity=".7"/>':'<circle cx="'+x2.toFixed(1)+'" cy="'+y2.toFixed(1)+'" r="3.4" fill="#c62b3a"/><circle cx="'+(x2+4).toFixed(1)+'" cy="'+(y2+2).toFixed(1)+'" r="3.4" fill="#a8222f"/>'}
 for(var k=0;k<22;k++){var t3=k/22*6.283,x3=100+Math.cos(t3)*(56+(k%2)*14),y3=100+Math.sin(t3)*(56+(k%2)*14);p+='<circle cx="'+x3.toFixed(1)+'" cy="'+y3.toFixed(1)+'" r="5" fill="#ffd27a" opacity=".35"/><circle cx="'+x3.toFixed(1)+'" cy="'+y3.toFixed(1)+'" r="1.6" fill="#fff6d8"/>'}
 p+='<g transform="translate(100 168)"><path d="M0 0c-16-14-30-4-17 3M0 0c16-14 30-4 17 3" fill="none" stroke="#b8283a" stroke-width="7" stroke-linecap="round"/><path d="M0 2l-9 24M0 2l9 22" stroke="#b8283a" stroke-width="6"/><circle r="6" fill="#8a1824"/></g></svg>';return p}
function gifts(){return '<svg class="xm-gifts" viewBox="0 0 190 110"><defs><linearGradient id="gf1" x1="0" x2="1"><stop offset="0" stop-color="#c62b3a"/><stop offset="1" stop-color="#8a1824"/></linearGradient><linearGradient id="gf2" x1="0" x2="1"><stop offset="0" stop-color="#2f7d52"/><stop offset="1" stop-color="#174a32"/></linearGradient><linearGradient id="gf3" x1="0" x2="1"><stop offset="0" stop-color="#f1d595"/><stop offset="1" stop-color="#c49a45"/></linearGradient></defs>'+
 '<ellipse cx="95" cy="104" rx="90" ry="6" fill="#000" opacity=".3"/>'+
 '<rect x="8" y="44" width="70" height="60" rx="3" fill="url(#gf1)"/><rect x="8" y="44" width="70" height="12" fill="#a51f2c"/><rect x="38" y="44" width="10" height="60" fill="#f1d595"/><path d="M43 44c-12-18-28-8-15-1M43 44c12-18 28-8 15-1" fill="none" stroke="#f1d595" stroke-width="5" stroke-linecap="round"/>'+
 '<rect x="82" y="58" width="56" height="46" rx="3" fill="url(#gf2)"/><rect x="82" y="58" width="56" height="10" fill="#1d5c3a"/><rect x="106" y="58" width="8" height="46" fill="#f6e3a6"/><path d="M110 58c-9-13-21-6-11-1M110 58c9-13 21-6 11-1" fill="none" stroke="#f6e3a6" stroke-width="4" stroke-linecap="round"/>'+
 '<rect x="142" y="72" width="40" height="32" rx="3" fill="url(#gf3)"/><rect x="159" y="72" width="6" height="32" fill="#b8283a"/><rect x="142" y="84" width="40" height="5" fill="#b8283a"/></svg>'}
function sprig(){var p='<svg class="xm-sprig" viewBox="0 0 150 70">',r=R(13),sh=['#164530','#1d5c3a','#2f7d52'];for(var l=0;l<3;l++)for(var x=0;x<130;x+=4){var y=60-x*.32;for(var j=0;j<2;j++){var an=-1.2+(j?2.2:0)+(r()-.5)*.6,len=8+r()*6;p+='<path d="M'+x+' '+y.toFixed(1)+'l'+(Math.cos(an)*len).toFixed(1)+' '+(Math.sin(an)*len).toFixed(1)+'" stroke="'+sh[l]+'" stroke-width="2" stroke-linecap="round"/>'}}
 p+='<circle cx="58" cy="44" r="5" fill="#c62b3a"/><circle cx="65" cy="47" r="5" fill="#a8222f"/><circle cx="61" cy="52" r="5" fill="#d83a48"/><circle cx="104" cy="28" r="6" fill="#d8b25a"/></svg>';return p}

var hollyIc='<svg class="xm-icd holly" viewBox="0 0 30 24"><path d="M14 13 C10 6 4 7 1 4 C3 9 1 12 4 14 C7 13 9 15 14 13Z" fill="#2f7d52"/><path d="M16 13 C20 6 26 7 29 4 C27 9 29 12 26 14 C23 13 21 15 16 13Z" fill="#246b45"/><circle cx="13" cy="15" r="3.4" fill="#d83a48"/><circle cx="17.5" cy="15.5" r="3.4" fill="#b8283a"/><circle cx="15" cy="19.5" r="3.4" fill="#e04b58"/><circle cx="12" cy="14" r="1" fill="#fff" opacity=".7"/></svg>';
var bowIc='<svg class="xm-icd bow" viewBox="0 0 36 24"><path d="M18 10C12 2 3 2 3 8c0 5 8 6 15 2z" fill="#d23b49"/><path d="M18 10c6-8 15-8 15-2 0 5-8 6-15 2z" fill="#b8283a"/><path d="M18 11l-5 12 3-2 2 3zM18 11l5 12-3-2-2 3z" fill="#9e1f2f"/><circle cx="18" cy="10" r="3.2" fill="#e9c46a"/></svg>';
function decoIcon(btn,bow){if(!btn||btn.querySelector('.xm-icd'))return;btn.classList.add('xm-icw');if(bow)btn.insertAdjacentHTML('beforeend',bowIc);btn.insertAdjacentHTML('beforeend',hollyIc)}
/* ---------- conto alla rovescia ---------- */
function countHTML(){var now=new Date(),xm=new Date(now.getFullYear(),11,25);if(now>new Date(now.getFullYear(),11,26))xm=new Date(now.getFullYear()+1,11,25);var ms=Math.max(0,xm-now);
var d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60,s=Math.floor(ms/1e3)%60;
if(!ms)return '<div><b>Buon</b><small>Natale!</small></div>';
return [[d,d==1?'giorno':'giorni'],[h,'ore'],[m,'minuti'],[s,'secondi']].map(function(x){return '<div><b>'+String(x[0]).padStart(2,'0')+'</b><small>'+x[1]+'</small></div>'}).join('')}
/* fiocco sempre centrato sul nastro: se il fiocco non entra nel box, si sposta il nastro (mai il fiocco da solo) */
function tie(box,rb,svg){if(!box.isConnected)return;rb.style.left='';rb.style.right='';var bw=svg.getBoundingClientRect().width;if(!bw){requestAnimationFrame(function(){tie(box,rb,svg)});return}
 var W=box.clientWidth,rw=rb.offsetWidth,c=rb.offsetLeft+rw/2,mx=W-bw/2-6,mn=bw/2+6;if(c>mx||c<mn){c=Math.max(mn,Math.min(mx,c));rb.style.right='auto';rb.style.left=(c-rw/2)+'px'}
 svg.style.left=(c-bw/2)+'px';if(box.classList.contains('n-hero'))placeVan()}
/* barra in basso: segna il pulsante che sta sotto l'indicatore rosso */
function tabSync(tb){var ind=tb.querySelector('.ind');if(!ind)return;var go=function(){var r=ind.getBoundingClientRect(),cx=r.left+r.width/2;tb.querySelectorAll('button').forEach(function(b,i){b.classList.add('xm-t'+(i%3));var q=b.getBoundingClientRect();b.classList.toggle('xm-on',ind.style.opacity!=='0'&&cx>q.left&&cx<q.right)})};go();if(!tb.__xmS){tb.__xmS=1;ind.addEventListener('transitionend',go);tb.addEventListener('click',function(){setTimeout(go,60);setTimeout(go,600)});addEventListener('resize',go)}}
/* posiziona il Doblò accanto al pulsante "Come funziona", fino al nastro */
function placeVan(){var im=document.querySelector('.xm-doblo');if(!im)return;var sl=im.parentElement,cta=sl.querySelector('.cta'),hero=sl.closest('.n-hero'),rb=hero&&hero.querySelector('.xm-ribbon');if(!cta)return;
 var W=sl.clientWidth,H=sl.clientHeight,cr=cta.offsetLeft+cta.offsetWidth,rl=rb?rb.offsetLeft:W-40,cb=H-(cta.offsetTop+cta.offsetHeight),L,w;
 if(W<640){L=cr+4;w=rl-L+24}else{w=Math.min(500,rl-cr-60);L=rl-24-w}
 im.style.left=L+'px';im.style.width=Math.max(120,w)+'px';im.style.bottom=Math.max(4,cb-10)+'px'}
function addCap(el,seed){if(!el||el.querySelector(':scope>.xm-cap'))return;var c=document.createElement('div');c.className='xm-cap';var cs=getComputedStyle(el);c.style.borderTopLeftRadius=cs.borderTopLeftRadius;c.style.borderTopRightRadius=cs.borderTopRightRadius;if(cs.position==='static')el.style.position='relative';c.innerHTML=cap(Math.max(120,el.clientWidth||300),seed);el.appendChild(c)}
function decorate(){
 if(document.body&&!document.querySelector('.xm-arctic')){var ar=document.createElement('div');ar.className='xm-arctic';ar.setAttribute('aria-hidden','true');ar.innerHTML=arctic();document.body.insertBefore(ar,document.body.firstChild)}
 var main=document.querySelector('.n-main');
 if(main&&!document.querySelector('.xm-boreal')){var b=document.createElement('div');b.className='xm-boreal';b.innerHTML='<i class="a"></i><i class="b"></i><i class="c"></i>';main.parentNode.insertBefore(b,main)}
 var hd=document.querySelector('.n-hdr');if(hd&&!hd.querySelector('.xm-garland')){var g=document.createElement('div');g.className='xm-garland';g.innerHTML=garland(Math.max(800,hd.clientWidth));hd.appendChild(g)}
 var hero=document.querySelector('.n-hero');
 if(hero&&!document.querySelector('.xm-count')){var c=document.createElement('div');c.className='xm-count';c.innerHTML='<span class="lf">'+seal()+'<span class="t">Speciale Natale</span></span><div class="bx" id="xm-cd">'+countHTML()+'</div><span class="r"><b>Prezzi da ingrosso per le feste</b>validi fino al 6 gennaio</span>';hero.parentNode.insertBefore(c,hero);setInterval(function(){var e=document.getElementById('xm-cd');if(e)e.innerHTML=countHTML()},1000)}
 if(hero&&!hero.querySelector('.xm-ribbon')){var rb=document.createElement('div');rb.className='xm-ribbon';hero.appendChild(rb);var bw=document.createElement('div');bw.innerHTML=bow();var bsvg=bw.firstChild;hero.appendChild(bsvg);var place=function(){tie(hero,rb,bsvg)};place();setTimeout(place,300);addEventListener('resize',place);addCap(hero,7)}
 var offer=document.querySelector('.n-offer');if(offer&&!offer.querySelector('.xm-ribbon')){var r2=document.createElement('div');r2.className='xm-ribbon';offer.appendChild(r2);var b2=document.createElement('div');b2.innerHTML=bow();var s2=b2.firstChild;offer.appendChild(s2);var place2=function(){tie(offer,r2,s2)};place2();setTimeout(place2,300);addEventListener('resize',place2);addCap(offer,9)}
 var nb=document.querySelector('.n-light>.n-brands');if(nb&&!nb.parentNode.classList.contains('xm-bpanel')){var sh=nb.previousElementSibling,wrap=document.createElement('div');wrap.className='xm-bpanel';nb.parentNode.insertBefore(wrap,sh&&sh.classList.contains('n-sh')?sh:nb);if(sh&&sh.classList.contains('n-sh'))wrap.appendChild(sh);wrap.appendChild(nb);addCap(wrap,61)}
 document.querySelectorAll('.n-brands>*,.n-bgrid>*').forEach(function(b,i){if(!b.querySelector('.xm-ball')){b.style.position=b.style.position||'relative';b.insertAdjacentHTML('beforeend',glass(['#f0d58a','#e2505d','#3d9463'][i%3],['#8a6420','#6e0f18','#103522'][i%3],[8,14,10][i%3],i%2?0:1));var g=b.querySelector('.xm-ball');g.style.cssText='position:absolute;top:0;right:8px;width:14px;z-index:3;pointer-events:none'}});
 /* catalogo: tag sui contenitori fissi (i bottoni cambiano classe da soli) */
 document.querySelectorAll('button').forEach(function(b){var t=(b.textContent||'').trim(),pa=b.parentElement;if(!pa)return;
  if(/^Tutte le Categorie/.test(t))pa.classList.add('xm-cv-row');
  else if(t==='Presidio Medico'&&pa.parentElement&&!pa.parentElement.classList.contains('xm-cv-box')){pa.parentElement.classList.add('xm-cv-box');addCap(pa.parentElement,63)}
  else if(/^(Selezione Multipla|Modalità Selezione Attiva)/.test(t))pa.classList.add('xm-cv-top')});
 document.querySelectorAll('span').forEach(function(sp){var t=(sp.textContent||'').trim();if((t==='Sottocategorie:'||t==='Tipologie:'||/^Tipologi/.test(t))&&sp.children.length===0){var bar=sp.closest('div');if(bar&&!bar.classList.contains('xm-cv-bar'))bar.classList.add('xm-cv-bar')}});
 var cb=document.querySelector('.n-consenso-box');if(cb&&!cb.classList.contains('xm-cbx')){cb.classList.add('xm-cbx');cb.style.position='relative';cb.insertAdjacentHTML('afterbegin','<div class="xm-cgar">'+garland(460)+'</div>');var ch=cb.querySelector('h2');if(ch)ch.insertAdjacentHTML('afterbegin',holly)}
 var lg=document.querySelector('.n-login');if(lg){var ov=lg.previousElementSibling;if(ov&&!ov.classList.contains('xm-lgbg')){ov.classList.add('xm-lgbg');var src=document.querySelector('.xm-arctic');ov.insertAdjacentHTML('beforeend','<div class="xm-lgscene">'+(src?src.innerHTML:arctic())+'</div><div class="xm-lgaur"><i class="a"></i><i class="b"></i></div><div class="xm-lgvig"></div>')}}
 if(lg&&!lg.classList.contains('xm-lg')){lg.classList.add('xm-lg');var bwl=document.createElement('div');bwl.innerHTML=bow();var bsl=bwl.firstChild;bsl.classList.add('xm-lgbow');lg.appendChild(bsl);addCap(lg,33);var hd2=lg.children[1];if(hd2){hd2.classList.add('xm-lgh');hd2.insertAdjacentHTML('afterbegin','<div class="xm-lgar">'+garland(460)+'</div><span class="xm-lballs">'+glass('#f0d58a','#8a6420',14,1)+glass('#e2505d','#6e0f18',26,0)+glass('#3d9463','#103522',8,1)+'</span>');var lo=hd2.querySelector('.n-login-logo');if(lo){var hl=document.querySelector('.n-hlogo,.n-hdr img');lo.insertAdjacentHTML('afterend','<img class="xm-llogo" alt="Aurora" src="'+(hl?hl.src:lo.src)+'"><span class="xm-ltit">Buone Feste</span>')}}}
 document.querySelectorAll('.n-sec .n-sh h2').forEach(function(h){if(/Ho\.Re\.Ca|Prodotti in evidenza/.test(h.textContent)){if(/evidenza/.test(h.textContent))h.closest('.n-sec').classList.add('xm-feat');var sc=h.closest('.n-sec');if(sc){sc.classList.add('xm-horeca');addCap(sc,57)}}});
 var tk=document.querySelector('.n-cuts.truck');if(tk&&!document.querySelector('.xm-doblo')){var sl=tk.parentElement;sl.insertAdjacentHTML('beforeend','<img class="xm-doblo" src="'+XB+'doblo-natale.webp" alt="">');var im=sl.querySelector('.xm-doblo');im.addEventListener('load',placeVan);placeVan();if(!window.__xmVan){window.__xmVan=1;addEventListener('resize',placeVan)}}
 document.querySelectorAll('.n-dlv').forEach(function(d){if(d.classList.contains('xm-dlvd'))return;d.classList.add('xm-dlvd');addCap(d,91);d.insertAdjacentHTML('beforeend','<span class="xm-dlvb">'+glass('#f0d58a','#8a6420',8,1)+glass('#e2505d','#6e0f18',20,0)+'</span>'+holly.replace('xm-holly','xm-holly xm-dlvh'))});
 decoIcon(document.querySelector('.n-ibtn[aria-label="Apri il menu"]'),false);
 var dr=document.querySelector('.n-drawer');if(dr&&!dr.querySelector('.xm-dgar')){dr.insertAdjacentHTML('afterbegin','<div class="xm-dgar">'+garland(420)+'</div><div class="xm-dballs">'+glass('#f0d58a','#8a6420',18,1)+glass('#e2505d','#6e0f18',34,0)+glass('#3d9463','#103522',10,1)+'</div>');dr.insertAdjacentHTML('beforeend','<div class="xm-dland">'+land(420)+'</div>');var dh=dr.querySelector('.n-dh');if(dh)dh.insertAdjacentHTML('beforeend','<span class="xm-dtit">Buone Feste</span>')}
 decoIcon(document.querySelector('.n-ibtn[aria-label="Notifiche"]'),false);decoIcon(document.querySelector('.n-cartbtn-m'),true);
 document.querySelectorAll('.n-tab button,.n-tab a').forEach(function(b){if(/Carrello/.test(b.textContent))decoIcon(b,true)});
 document.querySelectorAll('h3').forEach(function(h){if(h.textContent.trim()==='Notifiche Aurora B2B'){var hd=h.parentElement&&h.parentElement.parentElement,pn=hd&&hd.parentElement;if(pn&&!pn.classList.contains('xm-ntf')){pn.classList.add('xm-ntf');hd.classList.add('xm-ntfh')}}});
 document.querySelectorAll('.n-pbar,.n-pers-hero .bar').forEach(function(b){if(!b.querySelector('.xm-pgar')){b.style.position='relative';b.insertAdjacentHTML('beforeend','<div class="xm-pgar">'+garland(460)+'</div>')}});
 document.querySelectorAll('.n-xbody .x-box,.n-legal .x-legal,.n-inst .x-card').forEach(function(x){if(!x.classList.contains('xm-xb')){x.classList.add('xm-xb');addCap(x,81)}});
 var tb0=document.querySelector('.n-tab');if(tb0)tabSync(tb0);
 var tb=document.querySelector('.n-tab');if(tb&&!tb.querySelector('.xm-tgar')){var cols=['#ffd36b','#e2505d','#7fd3ff','#8fe3a8'],L='';for(var k=0;k<22;k++){var x=2+k*(96/21);L+='<i style="left:'+x+'%;top:'+(5+Math.sin(k*1.3)*2.5)+'px;--c:'+cols[k%4]+';animation-delay:'+(-(k%5)*0.6)+'s"></i>'}
  tb.insertAdjacentHTML('afterbegin','<div class="xm-tgar"><svg viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 4 Q4.5 9 9 4 T18 4 T27 4 T36 4 T45 4 T54 4 T63 4 T72 4 T81 4 T90 4 T100 4" fill="none" stroke="#1f4a30" stroke-width=".6" vector-effect="non-scaling-stroke"/></svg>'+L+'</div>');
  var dec={Home:'<svg viewBox="0 0 24 14"><path d="M12 6C9 2 5 3 2 1c1 3 0 5 2 6 3 0 5 1 8-1z" fill="#2f8a5a"/><path d="M12 6c3-4 7-3 10-5-1 3 0 5-2 6-3 0-5 1-8-1z" fill="#246b45"/><circle cx="11" cy="8" r="2.4" fill="#d83a48"/><circle cx="14" cy="8.6" r="2.2" fill="#c42a36"/></svg>',
   Catalogo:'<svg viewBox="0 0 20 20"><path d="M10 1l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 14.5 4.6 17.5l1.2-6L1.3 7.3l6.1-.7z" fill="#f6d77a" stroke="#b8862c" stroke-width=".8"/></svg>',
   Offerte:'<svg viewBox="0 0 20 24"><path d="M10 0v5" stroke="#d8b25a" stroke-width="1.2"/><rect x="7.5" y="4" width="5" height="3" rx="1" fill="#c99a3c"/><circle cx="10" cy="14" r="8" fill="#c42a36"/><path d="M3 13c4 2 10 2 14 0" stroke="#f6d77a" stroke-width="1.4" fill="none"/><circle cx="7" cy="11" r="2" fill="#fff" opacity=".5"/></svg>',
   Chat:'<svg viewBox="0 0 20 20" stroke="#dff3ff" stroke-width="1.6" stroke-linecap="round"><path d="M10 1v18M2.2 5.5l15.6 9M2.2 14.5l15.6-9"/><path d="M8 2.5l2 2 2-2M8 17.5l2-2 2 2" fill="none"/></svg>'};
  tb.querySelectorAll('button').forEach(function(b,i){b.classList.add('xm-t'+(i%3));var t=(b.textContent||'').trim();Object.keys(dec).forEach(function(k){if(t.indexOf(k)===0&&!b.querySelector('.xm-tdec'))b.insertAdjacentHTML('beforeend','<span class="xm-tdec xm-td-'+k.toLowerCase()+'">'+dec[k]+'</span>')})})}

 document.querySelectorAll('.n-vh h1,.n-cartpg .vh h1').forEach(function(h){if(!h.querySelector('.xm-holly'))h.insertAdjacentHTML('afterbegin',holly)});
 document.querySelectorAll('.n-card').forEach(function(c,i){addCap(c,70+i%9)});
 document.querySelectorAll('.n-chatpg').forEach(function(c){addCap(c,81)});
 document.querySelectorAll('.n-cartpg .vh').forEach(function(c){addCap(c,82)});
 document.querySelectorAll('.n-page .rounded-2xl.border,.n-page .rounded-3xl.border').forEach(function(c,i){if(c.offsetWidth>240)addCap(c,90+i%7)});
 var s1=document.querySelector('.n-slides .n-slide');if(s1&&!s1.classList.contains('xm-s1')){s1.classList.add('xm-s1');s1.insertAdjacentHTML('afterbegin',wreath());var h1=s1.querySelector('h1');if(h1)h1.insertAdjacentHTML('beforebegin','<span class="xm-kick">Buon Natale</span>');var cu=s1.querySelector('.n-cuts');if(cu)cu.insertAdjacentHTML('afterend',gifts());s1.insertAdjacentHTML('beforeend',sprig())}
 document.querySelectorAll('.n-act').forEach(function(a,i){addCap(a,20+i)});
 document.querySelectorAll('.n-sv').forEach(function(a,i){addCap(a,30+i)});
 document.querySelectorAll('.n-sh h2').forEach(function(h){if(!h.querySelector('.xm-holly'))h.insertAdjacentHTML('afterbegin',holly)});
 var cols=[['#f0d58a','#8a6420',1],['#3d9463','#103522',0],['#e2505d','#6e0f18',1],['#9fd9ff','#1d5fa0',0]];
 document.querySelectorAll('.n-cat').forEach(function(c,i){if(c.querySelector('.xm-ball'))return;var k=cols[i%4];c.insertAdjacentHTML('beforeend',glass(k[0],k[1],14+(i*13)%30,k[2]));var bl=c.querySelector('.xm-ball');bl.style.right=(14+(i*7)%26)+'px';bl.style.animationDelay=(i*.4)+'s';addCap(c,40+i)});
 var serv=document.querySelector('.n-serv');if(serv&&!document.querySelector('.xm-wish')){var w=document.createElement('section');w.className='xm-wish';w.innerHTML='<h3>Buone Feste</h3>'+orn+'<p>dal team Aurora, grazie a tutte le attività che ci scelgono ogni giorno.</p><small>Consegne a Roma dal lunedì al venerdì · WhatsApp 345 600 0865</small><div class="land"></div>';serv.parentNode.insertBefore(w,serv.nextSibling);w.querySelector('.land').innerHTML=land(Math.max(360,w.clientWidth))}
}

/* ---------- splash screen (una volta per sessione) ---------- */
(function(){var ni=document.getElementById('n-intro');if(ni)ni.remove();var seen=false;try{seen=sessionStorage.getItem('xm-splash')==='1';sessionStorage.setItem('xm-splash','1')}catch(e){}
 if(seen)return;var s=document.createElement('div');s.id='xm-splash';s.setAttribute('role','presentation');
 var lg=(document.querySelector('.n-hdr img')||{}).src||'/nuova/logo.svg';
 s.innerHTML='<div class="bor"></div><div class="gar">'+garland(Math.max(800,innerWidth))+'</div><div class="in"><img class="lg" alt="Aurora" src="'+lg+'"><h2>Buon Natale</h2><p>Forniture per casa e attività · Roma</p><div class="bar"><i></i></div></div>'+seal().replace('xm-seal','seal')+'<div class="land">'+land(Math.max(360,innerWidth))+'</div>';
 document.body.appendChild(s);
 var close=function(){s.classList.add('out');setTimeout(function(){s.remove()},800)};
 s.addEventListener('click',close);setTimeout(close,5500);
})();
new MutationObserver(decorate).observe(document.documentElement,{childList:true,subtree:true});
/* scintille oro al tocco dei pulsanti */
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('button,a');if(!t||matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(var i=0;i<10;i++){var s=document.createElement('span');s.className='xm-sp';s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';document.body.appendChild(s);var a=Math.random()*6.28,d=24+Math.random()*30;s.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:'translate('+(Math.cos(a)*d-3)+'px,'+(Math.sin(a)*d-3)+'px) scale(.2)',opacity:0}],{duration:650+Math.random()*300,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=(function(x){return function(){x.remove()}})(s)}},true);
/* neve */
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){var cv=document.createElement('canvas');cv.id='xm-snow';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);var g=cv.getContext('2d'),fl=[];
 function rs(){cv.width=innerWidth;cv.height=innerHeight;fl=[];for(var i=0;i<Math.round(innerWidth/20);i++)fl.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:.6+Math.random()*2,v:.2+Math.random()*.55,p:Math.random()*6,o:.35+Math.random()*.5})}
 rs();addEventListener('resize',rs);(function t(ts){g.clearRect(0,0,cv.width,cv.height);for(var i=0;i<fl.length;i++){var f=fl[i];f.y+=f.v;f.x+=Math.sin(ts/1700+f.p)*.3;if(f.y>cv.height){f.y=-4;f.x=Math.random()*cv.width}g.fillStyle='rgba(255,255,255,'+f.o+')';g.beginPath();g.arc(f.x,f.y,f.r,0,7);g.fill()}requestAnimationFrame(t)})(0)}
})();
