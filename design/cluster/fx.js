// 계기판 효과 레이어 (still.js와 preview_fx.html이 같이 사용)
function FX(){
 const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',svg=$('cl');
 document.querySelector('#cl text[font-size="22"]')?.remove(); // MAP 표시 제거
 const defs=document.createElementNS(NS,'defs'); svg.insertBefore(defs,svg.firstChild);
 const ST=[[0,'#CAF0FF',1],[.08,'#B5E8FF',.97],[.18,'#7FD3FF',.92],[.3,'#33BBFF',.85],[.4,'#1F95FF',.75],[.5,'#0E73FF',.6],[.6,'#004FFF',.45],[.72,'#004FFF',.28],[.85,'#004FFF',.12],[.95,'#004FFF',.03],[1,'#004FFF',0]]
   .map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
 $('panel_right_bg').querySelector('path').id='pr_shape';
 defs.innerHTML=`<radialGradient id="gP" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(1262 581) rotate(-60) scale(340 290)">${ST}</radialGradient>
   <clipPath id="cpPR"><use href="#pr_shape"/></clipPath>`;
 const g=document.createElementNS(NS,'g'); g.id='fx_panel_glow'; g.setAttribute('clip-path','url(#cpPR)'); g.style.mixBlendMode='screen';
 g.innerHTML='<rect width="1920" height="720" fill="url(#gP)"/>';
 $('panel_right_bg').after(g);
 $('panel_main_bg').querySelector('polygon').id='pm_shape'; $('panel_left_bg').querySelector('path').id='pl_shape';
 const cp=document.createElementNS(NS,'clipPath'); cp.id='cpPanels'; cp.innerHTML='<use href="#pm_shape"/><use href="#pl_shape"/><use href="#pr_shape"/>'; defs.appendChild(cp);
 const pat=document.createElementNS(NS,'g'); pat.id='fx_pattern'; pat.setAttribute('clip-path','url(#cpPanels)');
 pat.innerHTML="<path d=\"M-50,-265.0 H1970 M-50,0.0 H1970 M-50,265.0 H1970 M-50,530.1 H1970 M-50,795.1 H1970 M-50,1060.1 H1970 M-50,1325.2 H1970 M-7800.0,-265.0 L-8584.8,1335.0 M-7800.0,-265.0 L-7015.2,1335.0 M-7540.0,-265.0 L-8324.8,1335.0 M-7540.0,-265.0 L-6755.2,1335.0 M-7280.0,-265.0 L-8064.8,1335.0 M-7280.0,-265.0 L-6495.2,1335.0 M-7020.0,-265.0 L-7804.8,1335.0 M-7020.0,-265.0 L-6235.2,1335.0 M-6760.0,-265.0 L-7544.8,1335.0 M-6760.0,-265.0 L-5975.2,1335.0 M-6500.0,-265.0 L-7284.8,1335.0 M-6500.0,-265.0 L-5715.2,1335.0 M-6240.0,-265.0 L-7024.8,1335.0 M-6240.0,-265.0 L-5455.2,1335.0 M-5980.0,-265.0 L-6764.8,1335.0 M-5980.0,-265.0 L-5195.2,1335.0 M-5720.0,-265.0 L-6504.8,1335.0 M-5720.0,-265.0 L-4935.2,1335.0 M-5460.0,-265.0 L-6244.8,1335.0 M-5460.0,-265.0 L-4675.2,1335.0 M-5200.0,-265.0 L-5984.8,1335.0 M-5200.0,-265.0 L-4415.2,1335.0 M-4940.0,-265.0 L-5724.8,1335.0 M-4940.0,-265.0 L-4155.2,1335.0 M-4680.0,-265.0 L-5464.8,1335.0 M-4680.0,-265.0 L-3895.2,1335.0 M-4420.0,-265.0 L-5204.8,1335.0 M-4420.0,-265.0 L-3635.2,1335.0 M-4160.0,-265.0 L-4944.8,1335.0 M-4160.0,-265.0 L-3375.2,1335.0 M-3900.0,-265.0 L-4684.8,1335.0 M-3900.0,-265.0 L-3115.2,1335.0 M-3640.0,-265.0 L-4424.8,1335.0 M-3640.0,-265.0 L-2855.2,1335.0 M-3380.0,-265.0 L-4164.8,1335.0 M-3380.0,-265.0 L-2595.2,1335.0 M-3120.0,-265.0 L-3904.8,1335.0 M-3120.0,-265.0 L-2335.2,1335.0 M-2860.0,-265.0 L-3644.8,1335.0 M-2860.0,-265.0 L-2075.2,1335.0 M-2600.0,-265.0 L-3384.8,1335.0 M-2600.0,-265.0 L-1815.2,1335.0 M-2340.0,-265.0 L-3124.8,1335.0 M-2340.0,-265.0 L-1555.2,1335.0 M-2080.0,-265.0 L-2864.8,1335.0 M-2080.0,-265.0 L-1295.2,1335.0 M-1820.0,-265.0 L-2604.8,1335.0 M-1820.0,-265.0 L-1035.2,1335.0 M-1560.0,-265.0 L-2344.8,1335.0 M-1560.0,-265.0 L-775.2,1335.0 M-1300.0,-265.0 L-2084.8,1335.0 M-1300.0,-265.0 L-515.2,1335.0 M-1040.0,-265.0 L-1824.8,1335.0 M-1040.0,-265.0 L-255.2,1335.0 M-780.0,-265.0 L-1564.8,1335.0 M-780.0,-265.0 L4.8,1335.0 M-520.0,-265.0 L-1304.8,1335.0 M-520.0,-265.0 L264.8,1335.0 M-260.0,-265.0 L-1044.8,1335.0 M-260.0,-265.0 L524.8,1335.0 M0.0,-265.0 L-784.8,1335.0 M0.0,-265.0 L784.8,1335.0 M260.0,-265.0 L-524.8,1335.0 M260.0,-265.0 L1044.8,1335.0 M520.0,-265.0 L-264.8,1335.0 M520.0,-265.0 L1304.8,1335.0 M780.0,-265.0 L-4.8,1335.0 M780.0,-265.0 L1564.8,1335.0 M1040.0,-265.0 L255.2,1335.0 M1040.0,-265.0 L1824.8,1335.0 M1300.0,-265.0 L515.2,1335.0 M1300.0,-265.0 L2084.8,1335.0 M1560.0,-265.0 L775.2,1335.0 M1560.0,-265.0 L2344.8,1335.0 M1820.0,-265.0 L1035.2,1335.0 M1820.0,-265.0 L2604.8,1335.0 M2080.0,-265.0 L1295.2,1335.0 M2080.0,-265.0 L2864.8,1335.0 M2340.0,-265.0 L1555.2,1335.0 M2340.0,-265.0 L3124.8,1335.0 M2600.0,-265.0 L1815.2,1335.0 M2600.0,-265.0 L3384.8,1335.0 M2860.0,-265.0 L2075.2,1335.0 M2860.0,-265.0 L3644.8,1335.0 M3120.0,-265.0 L2335.2,1335.0 M3120.0,-265.0 L3904.8,1335.0 M3380.0,-265.0 L2595.2,1335.0 M3380.0,-265.0 L4164.8,1335.0 M3640.0,-265.0 L2855.2,1335.0 M3640.0,-265.0 L4424.8,1335.0 M3900.0,-265.0 L3115.2,1335.0 M3900.0,-265.0 L4684.8,1335.0 M4160.0,-265.0 L3375.2,1335.0 M4160.0,-265.0 L4944.8,1335.0 M4420.0,-265.0 L3635.2,1335.0 M4420.0,-265.0 L5204.8,1335.0 M4680.0,-265.0 L3895.2,1335.0 M4680.0,-265.0 L5464.8,1335.0 M4940.0,-265.0 L4155.2,1335.0 M4940.0,-265.0 L5724.8,1335.0 M5200.0,-265.0 L4415.2,1335.0 M5200.0,-265.0 L5984.8,1335.0 M5460.0,-265.0 L4675.2,1335.0 M5460.0,-265.0 L6244.8,1335.0 M5720.0,-265.0 L4935.2,1335.0 M5720.0,-265.0 L6504.8,1335.0 M5980.0,-265.0 L5195.2,1335.0 M5980.0,-265.0 L6764.8,1335.0 M6240.0,-265.0 L5455.2,1335.0 M6240.0,-265.0 L7024.8,1335.0 M6500.0,-265.0 L5715.2,1335.0 M6500.0,-265.0 L7284.8,1335.0 M6760.0,-265.0 L5975.2,1335.0 M6760.0,-265.0 L7544.8,1335.0 M7020.0,-265.0 L6235.2,1335.0 M7020.0,-265.0 L7804.8,1335.0 M7280.0,-265.0 L6495.2,1335.0 M7280.0,-265.0 L8064.8,1335.0 M7540.0,-265.0 L6755.2,1335.0 M7540.0,-265.0 L8324.8,1335.0 M7800.0,-265.0 L7015.2,1335.0 M7800.0,-265.0 L8584.8,1335.0 M8060.0,-265.0 L7275.2,1335.0 M8060.0,-265.0 L8844.8,1335.0 M8320.0,-265.0 L7535.2,1335.0 M8320.0,-265.0 L9104.8,1335.0 M8580.0,-265.0 L7795.2,1335.0 M8580.0,-265.0 L9364.8,1335.0 M8840.0,-265.0 L8055.2,1335.0 M8840.0,-265.0 L9624.8,1335.0 M9100.0,-265.0 L8315.2,1335.0 M9100.0,-265.0 L9884.8,1335.0 M9360.0,-265.0 L8575.2,1335.0 M9360.0,-265.0 L10144.8,1335.0 M9620.0,-265.0 L8835.2,1335.0 M9620.0,-265.0 L10404.8,1335.0 M9880.0,-265.0 L9095.2,1335.0 M9880.0,-265.0 L10664.8,1335.0 M10140.0,-265.0 L9355.2,1335.0 M10140.0,-265.0 L10924.8,1335.0 M10400.0,-265.0 L9615.2,1335.0 M10400.0,-265.0 L11184.8,1335.0 \" stroke=\"#7FA0FF\" stroke-opacity=\".18\" stroke-width=\"1.2\" fill=\"none\"/>";
 g.before(pat);
 // 패널 입체감: 면 음영 + 위쪽 테두리 하이라이트 + 아래쪽 안쪽 그림자
 defs.insertAdjacentHTML('beforeend',`
  <radialGradient id="shTop" gradientUnits="userSpaceOnUse" cx="960" cy="360" r="1050"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
  <radialGradient id="rimG" gradientUnits="userSpaceOnUse" cx="960" cy="360" r="1000"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".3" stop-color="#FFFFFF" stop-opacity=".75"/><stop offset=".6" stop-color="#FFFFFF" stop-opacity=".3"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".04"/></radialGradient>
  <radialGradient id="rimP" gradientUnits="userSpaceOnUse" cx="960" cy="360" r="1000"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="0.3" stop-color="#FFFFFF" stop-opacity="0.75"/><stop offset="0.42" stop-color="#BABBBF" stop-opacity="0.82"/><stop offset="0.52" stop-color="#80838A" stop-opacity="0.89"/><stop offset="0.62" stop-color="#464A55" stop-opacity="0.95"/><stop offset="0.7" stop-color="#181D2B" stop-opacity="1.00"/><stop offset="1" stop-color="#181D2B" stop-opacity="1.00"/></radialGradient><radialGradient id="rimR" gradientUnits="userSpaceOnUse" cx="960" cy="360" r="1000"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="0.3" stop-color="#FFFFFF" stop-opacity="0.75"/><stop offset="0.42" stop-color="#E2B7B7" stop-opacity="0.82"/><stop offset="0.52" stop-color="#CA7C7C" stop-opacity="0.89"/><stop offset="0.62" stop-color="#B14040" stop-opacity="0.95"/><stop offset="0.7" stop-color="#9E1010" stop-opacity="1.00"/><stop offset="1" stop-color="#9E1010" stop-opacity="1.00"/></radialGradient><radialGradient id="rimB" gradientUnits="userSpaceOnUse" cx="960" cy="360" r="1000"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="0.3" stop-color="#FFFFFF" stop-opacity="0.75"/><stop offset="0.42" stop-color="#B2C7F4" stop-opacity="0.82"/><stop offset="0.52" stop-color="#7398EA" stop-opacity="0.89"/><stop offset="0.62" stop-color="#3369E1" stop-opacity="0.95"/><stop offset="0.7" stop-color="#0043D9" stop-opacity="1.00"/><stop offset="1" stop-color="#0043D9" stop-opacity="1.00"/></radialGradient><filter id="inBlur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>`);
 const shade=document.createElementNS(NS,'g'), rim=document.createElementNS(NS,'g');
 ['pm_shape','pl_shape','pr_shape'].forEach(id=>{
   const src=$(id), cpId='cp_'+id;
   const c=document.createElementNS(NS,'clipPath'); c.id=cpId; c.innerHTML=`<use href="#${id}"/>`; defs.appendChild(c);
   const g1=document.createElementNS(NS,'g'); g1.setAttribute('clip-path',`url(#${cpId})`);
   const f=src.cloneNode(); f.removeAttribute('id'); f.setAttribute('fill','url(#shTop)'); g1.appendChild(f);           // 면 음영
   const sh=src.cloneNode(); sh.removeAttribute('id'); sh.setAttribute('fill','none'); sh.setAttribute('stroke','#000');
   sh.setAttribute('stroke-opacity','.7'); sh.setAttribute("stroke-width","8"); sh.setAttribute('filter','url(#inBlur)');
   sh.setAttribute("transform","translate(0 -2)"); g1.appendChild(sh);                                                   // 안쪽 그림자(아래쪽이 더 짙게)
   shade.appendChild(g1);
   const g2=document.createElementNS(NS,'g'); g2.setAttribute('clip-path',`url(#${cpId})`);
   const rl=src.cloneNode(); rl.removeAttribute('id'); rl.setAttribute('fill','none'); rl.setAttribute('stroke','url(#rimP)'); rl.setAttribute('stroke-width','3.2');
   g2.appendChild(rl); rim.appendChild(g2);                                                                              // 위쪽 테두리 빛(안쪽 1.6px)
 });
 // 하이라이트: 거리 대신 '가장자리가 중앙을 향하는 정도'로 밝기 결정 (거리로 사라지지 않게)
 const LX=960, LY=360, STEP=3, FLOOR=.35;
 const litRim=(src,clipId,w)=>{
   const out=document.createElementNS(NS,'g'); out.setAttribute('clip-path',`url(#${clipId})`);
   const geo=src.cloneNode(); geo.removeAttribute('id'); geo.removeAttribute('clip-path'); geo.setAttribute('fill','#000'); geo.style.visibility='hidden'; svg.appendChild(geo);
   const L=geo.getTotalLength(); let d='';
   const segs=[];
   for(let t=0;t<L;t+=STEP){
     const p=geo.getPointAtLength(t), q=geo.getPointAtLength(Math.min(L,t+STEP));
     const tx=q.x-p.x, ty=q.y-p.y, tl=Math.hypot(tx,ty)||1; let nx=ty/tl, ny=-tx/tl;
     const mx=(p.x+q.x)/2, my=(p.y+q.y)/2, pt=svg.createSVGPoint(); pt.x=mx+nx*2; pt.y=my+ny*2;
     if(geo.isPointInFill(pt)){nx=-nx;ny=-ny;}               // 바깥 방향 법선
     const lx=LX-mx, ly=LY-my, ll=Math.hypot(lx,ly)||1;
     const f=Math.max(0,(nx*lx+ny*ly)/ll);                    // 중앙을 향하는 정도
     segs.push(`<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}" stroke="#fff" stroke-opacity="${(FLOOR+(0.95-FLOOR)*f).toFixed(2)}" stroke-width="${w}" stroke-linecap="round"/>`);
   }
   geo.remove(); out.innerHTML=segs.join(''); return out;
 };
 rim.innerHTML='';
 ['pm_shape','pl_shape','pr_shape'].forEach(id=>rim.appendChild(litRim($(id),'cp_'+id,3.2)));
 defs.insertAdjacentHTML('beforeend','<clipPath id="mNoMapRim"><path clip-rule="evenodd" d="M-50,-50 H1970 V770 H-50 Z M714.0,144.0 h492.5 v441.8 h-492.5 Z"/></clipPath>');
 // (v4) map cell removed: panel_main's edges get the normal glass rim and shade
 pat.after(shade); g.after(rim);
 // ===== (v5) 지도 창: panel_main 안 직사각형(506x304, AA 지도 원본 비율), 왼쪽 위·오른쪽 아래 모서리를 패널 사선(K)과 같은 기울기로 깎음 =====
 // 창은 패널 유리 위에 떠 있음: 창 둘레 그림자(광원 반대쪽) + 패널과 같은 방식의 테두리 하이라이트. 창 안은 지도(앱에서는 구멍).
 { const W=window.MAPWIN||{x:550,y:214,w:506,h:304,c:15}, K=0.4905, x0=W.x, y0=W.y, x1=W.x+W.w, y1=W.y+W.h, c=W.c;
   const pts=[[x0+c,y0],[x1,y0],[x1,y1-c/K],[x1-c,y1],[x0,y1],[x0,y0+c/K]].map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ');
   const d='M'+pts.replace(/ /g,' L')+' Z';
   defs.insertAdjacentHTML('beforeend',`<clipPath id="cpWinOut"><path clip-rule="evenodd" d="M-50,-50 H1970 V770 H-50 Z ${d}"/></clipPath><clipPath id="cpWin"><path id="win_shape" d="${d}"/></clipPath>`);
   const lx=960-(x0+x1)/2, ly=360-(y0+y1)/2, ll=Math.hypot(lx,ly), off=8;   // 그림자: 광원(화면 중앙) 반대쪽으로
   const wg=document.createElementNS(NS,'g'); wg.id='map_window';
   wg.innerHTML=`<g clip-path="url(#cp_pm_shape)"><g clip-path="url(#cpWinOut)"><g filter="url(#castSh)" opacity=".85" transform="translate(${(-lx/ll*off).toFixed(1)} ${(-ly/ll*off+2).toFixed(1)})"><path d="${d}"/></g></g></g>
     <path id="map_window_fill" d="${d}" fill="#070A12"/>`;
   rim.after(wg);
   const wr=litRim($('win_shape'),'cpWin',3.2); wr.id='map_window_rim'; wg.appendChild(wr); }
 // 지도 칸 가장자리는 하이라이트·안쪽 그림자 제외 (유리 위 실크인쇄 누끼 개념)
 defs.insertAdjacentHTML('beforeend',`<filter id="mf1"><feGaussianBlur stdDeviation="1.2"/></filter><filter id="mf2"><feGaussianBlur stdDeviation="4"/></filter>
  <clipPath id="mNoMapEdge"><path clip-rule="evenodd" d="M-50,-50 H1970 V770 H-50 Z M717.6,146.9 h485.8 v435.9 h-485.8 Z"/></clipPath>
  <clipPath id="mNoMapEdgeW"><path clip-rule="evenodd" d="M-50,-50 H1970 V770 H-50 Z M712.0,141.0 h497.0 v447.0 h-497.0 Z"/></clipPath>`);


 // 선 글로우: 명도 그라데이션(아래가 가장 밝고 위로 갈수록 원래 색 쪽) + 같은 색 번짐
 defs.insertAdjacentHTML('beforeend',`
  <linearGradient id="lgB" gradientUnits="userSpaceOnUse" x1="886" y1="630" x2="413" y2="100"><stop offset="0" stop-color="#D6E3FF"/><stop offset=".08" stop-color="#D6E3FF"/><stop offset=".14" stop-color="#29ADFF"/><stop offset="1" stop-color="#0A74FF"/></linearGradient><linearGradient id="lgBt" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3372FF"/></linearGradient>
  <linearGradient id="lgR" gradientUnits="userSpaceOnUse" x1="1116" y1="630" x2="1760" y2="100"><stop offset="0" stop-color="#FFD6D6"/><stop offset=".08" stop-color="#FFD6D6"/><stop offset=".14" stop-color="#FF0F0F"/><stop offset="1" stop-color="#B42236"/></linearGradient>
  <filter id="lnGlow" x="-5%" y="-60%" width="110%" height="220%"><feGaussianBlur stdDeviation="4.5"/></filter>`);
 const glowLine=(src,color)=>{const c=src.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('*').forEach(e=>{e.removeAttribute('id');e.setAttribute('fill',color);}); c.setAttribute('filter','url(#lnGlow)'); c.style.mixBlendMode='screen'; c.setAttribute('opacity','.95'); return c;};
 const bl=$('bottom_lines'), pf=$('plate_frame');
 bl.before(glowLine(bl,'#1F66FF')); pf.parentNode.insertBefore(glowLine(pf,'#E01E1E'),pf.parentNode.firstChild);
 bl.querySelectorAll('polygon,path').forEach(e=>e.setAttribute('fill','url(#lgB)'));
 pf.querySelectorAll('path').forEach(e=>e.setAttribute('fill','url(#lgR)'));
 // 프레임용 원색(+5% 명도): 띠 프레임, M 컬러 조각
 const FRC={'#C11414':'#B42236','#004FFF':'#0A74FF','#00C9FF':'#1ACEFF'};
 $('band_frame').querySelectorAll('path,polygon').forEach(e=>{const f=(e.getAttribute('fill')||'').toUpperCase(); if(FRC[f])e.setAttribute('fill',FRC[f]);});
 // M 컬러만 쨍한 명도
 const MCC={'#C11414':'#FF0F0F','#004FFF':'#2986FF','#00C9FF':'#1FCEFF'};
 $('panel_m_color').querySelectorAll('polygon').forEach(e=>{const f=(e.getAttribute('fill')||'').toUpperCase(); if(MCC[f])e.setAttribute('fill',MCC[f]);});
 // 게이지 몸체 입체감 (패널과 같은 방식)
 const body=(shapeEl,afterFill,afterFrame,key)=>{
   const sh=shapeEl.cloneNode(); sh.removeAttribute('clip-path'); sh.id='body_'+key; sh.setAttribute('fill','none');
   const holder=document.createElementNS(NS,'g'); holder.style.display='none'; holder.appendChild(sh); defs.appendChild(holder);
   const c=document.createElementNS(NS,'clipPath'); c.id='cpb_'+key; c.innerHTML=`<use href="#body_${key}"/>`; defs.appendChild(c);
   const g1=document.createElementNS(NS,'g'); g1.setAttribute('clip-path',`url(#cpb_${key})`);
   const f=sh.cloneNode(); f.removeAttribute('id'); f.setAttribute('fill','url(#shTop)'); g1.appendChild(f); g1.setAttribute('opacity','.3'); // 프레임 명도 올림: 면 음영 30%만
   const is=sh.cloneNode(); is.removeAttribute('id'); is.setAttribute('stroke','#000'); is.setAttribute('stroke-opacity','.55'); is.setAttribute('stroke-width','8'); is.setAttribute('filter','url(#inBlur)'); is.setAttribute('transform','translate(0 -2)');
   afterFill.after(g1);
   const g2=document.createElementNS(NS,'g'); g2.setAttribute('clip-path',`url(#cpb_${key})`);
   g2.removeAttribute('clip-path'); g2.appendChild(litRim(sh,'cpb_'+key,3.2));
   g2.setAttribute('opacity','.45'); afterFrame.after(g2);
 };
 body($('plate_frame').querySelector('path'),$('plate_frame'),$('plate_frame'),'plate');
 body($('band_frame').querySelector('path'),$('band_frame'),$('band_frame'),'band');
 body($('bottom_lines').querySelector('path'),$('bottom_lines'),$('bottom_lines'),'bl1');
 body($('bottom_lines').querySelector('polygon'),$('bottom_lines'),$('bottom_lines'),'bl2');
 // 투명 유리판: 판 왼쪽에 덧댄 판, 가장 아래 레이어
 const K2=0.4905, xL=y=>1222+K2*(620-y);
 const gp=`M${xL(624.8)},624.8 L${xL(105)},105 L1650,105 L${1650-K2*519.8},624.8 Z`;
 defs.insertAdjacentHTML('beforeend',`<path id="glass_shape" d="${gp}"/>
   <clipPath id="cpGlass"><use href="#glass_shape"/></clipPath>
   <linearGradient id="glFace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF5A5A" stop-opacity=".16"/><stop offset="1" stop-color="#B01818" stop-opacity=".08"/></linearGradient><filter id="castSh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="7" result="s"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="c"/><feComponentTransfer in="c" result="c2"><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge><feMergeNode in="s"/><feMergeNode in="c2"/></feMerge></filter><filter id="lblSh" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="3" dy="4" stdDeviation="2" flood-color="#000" flood-opacity=".85"/></filter>
   <radialGradient id="rimGl" gradientUnits="userSpaceOnUse" cx="960" cy="360" r="1000"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity=".6"/><stop offset=".7" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></radialGradient>`);
 const glass=document.createElementNS(NS,'g'); glass.id='glass_plate';
 glass.innerHTML=`<path d="${gp}" fill="url(#glFace)"/><g clip-path="url(#cpGlass)"><path d="M1140,80 V660 M1170,80 V660 M1200,80 V660 M1230,80 V660 M1260,80 V660 M1290,80 V660 M1320,80 V660 M1350,80 V660 M1380,80 V660 M1410,80 V660 M1440,80 V660 M1470,80 V660 M1500,80 V660 M1530,80 V660 M1560,80 V660 M1590,80 V660 M1620,80 V660 M1650,80 V660 M1680,80 V660 M1150,-306.0 L1700,11.5 M1150,329.1 L1700,11.5 M1150,-271.4 L1700,46.2 M1150,363.7 L1700,46.2 M1150,-236.7 L1700,80.8 M1150,398.4 L1700,80.8 M1150,-202.1 L1700,115.5 M1150,433.0 L1700,115.5 M1150,-167.4 L1700,150.1 M1150,467.7 L1700,150.1 M1150,-132.8 L1700,184.8 M1150,502.3 L1700,184.8 M1150,-98.1 L1700,219.4 M1150,536.9 L1700,219.4 M1150,-63.5 L1700,254.0 M1150,571.6 L1700,254.0 M1150,-28.9 L1700,288.7 M1150,606.2 L1700,288.7 M1150,5.8 L1700,323.3 M1150,640.9 L1700,323.3 M1150,40.4 L1700,358.0 M1150,675.5 L1700,358.0 M1150,75.1 L1700,392.6 M1150,710.1 L1700,392.6 M1150,109.7 L1700,427.2 M1150,744.8 L1700,427.2 M1150,144.3 L1700,461.9 M1150,779.4 L1700,461.9 M1150,179.0 L1700,496.5 M1150,814.1 L1700,496.5 M1150,213.6 L1700,531.2 M1150,848.7 L1700,531.2 M1150,248.3 L1700,565.8 M1150,883.3 L1700,565.8 M1150,282.9 L1700,600.4 M1150,918.0 L1700,600.4 M1150,317.5 L1700,635.1 M1150,952.6 L1700,635.1 M1150,352.2 L1700,669.7 M1150,987.3 L1700,669.7 M1150,386.8 L1700,704.4 M1150,1021.9 L1700,704.4 M1150,421.5 L1700,739.0 M1150,1056.6 L1700,739.0 M1150,456.1 L1700,773.6 M1150,1091.2 L1700,773.6 M1150,490.7 L1700,808.3 M1150,1125.8 L1700,808.3 M1150,525.4 L1700,842.9 M1150,1160.5 L1700,842.9 M1150,560.0 L1700,877.6 M1150,1195.1 L1700,877.6 M1150,594.7 L1700,912.2 M1150,1229.8 L1700,912.2 M1150,629.3 L1700,946.9 M1150,1264.4 L1700,946.9 M1150,664.0 L1700,981.5 M1150,1299.0 L1700,981.5 M1150,698.6 L1700,1016.1 M1150,1333.7 L1700,1016.1 M1150,733.2 L1700,1050.8 M1150,1368.3 L1700,1050.8 M1150,767.9 L1700,1085.4 M1150,1403.0 L1700,1085.4 M1150,802.5 L1700,1120.1 M1150,1437.6 L1700,1120.1 M1150,837.2 L1700,1154.7 M1150,1472.2 L1700,1154.7 M1150,871.8 L1700,1189.3 M1150,1506.9 L1700,1189.3 M1150,906.4 L1700,1224.0 M1150,1541.5 L1700,1224.0 M1150,941.1 L1700,1258.6 M1150,1576.2 L1700,1258.6 M1150,975.7 L1700,1293.3 M1150,1610.8 L1700,1293.3 M1150,1010.4 L1700,1327.9 M1150,1645.4 L1700,1327.9 M1150,1045.0 L1700,1362.5 M1150,1680.1 L1700,1362.5 M1150,1079.6 L1700,1397.2 M1150,1714.7 L1700,1397.2 M1150,1114.3 L1700,1431.8 M1150,1749.4 L1700,1431.8 M1150,1148.9 L1700,1466.5 M1150,1784.0 L1700,1466.5 M1150,1183.6 L1700,1501.1 M1150,1818.7 L1700,1501.1 M1150,1218.2 L1700,1535.8 M1150,1853.3 L1700,1535.8 M1150,1252.9 L1700,1570.4 M1150,1887.9 L1700,1570.4 M1150,1287.5 L1700,1605.0 M1150,1922.6 L1700,1605.0 M1150,1322.1 L1700,1639.7 M1150,1957.2 L1700,1639.7 M1150,1356.8 L1700,1674.3 M1150,1991.9 L1700,1674.3 M1150,1391.4 L1700,1709.0 M1150,2026.5 L1700,1709.0 M1150,1426.1 L1700,1743.6 M1150,2061.1 L1700,1743.6 M1150,1460.7 L1700,1778.2 M1150,2095.8 L1700,1778.2 M1150,1495.3 L1700,1812.9 M1150,2130.4 L1700,1812.9 M1150,1530.0 L1700,1847.5 M1150,2165.1 L1700,1847.5 M1150,1564.6 L1700,1882.2 M1150,2199.7 L1700,1882.2 M1150,1599.3 L1700,1916.8 M1150,2234.3 L1700,1916.8 M1150,1633.9 L1700,1951.4 M1150,2269.0 L1700,1951.4 M1150,1668.5 L1700,1986.1 M1150,2303.6 L1700,1986.1 M1150,1703.2 L1700,2020.7 M1150,2338.3 L1700,2020.7 M1150,1737.8 L1700,2055.4 M1150,2372.9 L1700,2055.4 M1150,1772.5 L1700,2090.0 M1150,2407.6 L1700,2090.0 M1150,1807.1 L1700,2124.6 M1150,2442.2 L1700,2124.6 M1150,1841.7 L1700,2159.3 M1150,2476.8 L1700,2159.3 M1150,1876.4 L1700,2193.9 M1150,2511.5 L1700,2193.9 M1150,1911.0 L1700,2228.6 M1150,2546.1 L1700,2228.6 M1150,1945.7 L1700,2263.2 M1150,2580.8 L1700,2263.2 M1150,1980.3 L1700,2297.9 M1150,2615.4 L1700,2297.9 M1150,2015.0 L1700,2332.5 M1150,2650.0 L1700,2332.5 M1150,2049.6 L1700,2367.1 M1150,2684.7 L1700,2367.1 M1150,2084.2 L1700,2401.8 M1150,2719.3 L1700,2401.8 M1150,2118.9 L1700,2436.4 M1150,2754.0 L1700,2436.4 M1150,2153.5 L1700,2471.1 M1150,2788.6 L1700,2471.1 M1150,2188.2 L1700,2505.7 M1150,2823.2 L1700,2505.7 M1150,2222.8 L1700,2540.3 M1150,2857.9 L1700,2540.3 M1150,2257.4 L1700,2575.0 M1150,2892.5 L1700,2575.0 M1150,2292.1 L1700,2609.6 M1150,2927.2 L1700,2609.6 M1150,2326.7 L1700,2644.3 M1150,2961.8 L1700,2644.3 " stroke="#FF8A8A" stroke-opacity=".2" stroke-width="1" fill="none"/></g><g clip-path="url(#cpGlass)"><path d="${gp}" fill="none" stroke="url(#rimGl)" stroke-width="3"/></g>`;
 glass.insertAdjacentHTML('beforeend',`<g clip-path="url(#cpGlass)">
   <g filter="url(#castSh)" opacity=".85" transform="translate(9 7)"><use href="#pr_shape"/></g>
   <g filter="url(#castSh)" opacity=".85" transform="translate(-5 6)"><use href="#plate_bg"/><use href="#plate_frame"/></g></g>`);
 $('10_base').before(glass);
 // 보조 게이지 픽토그램: 각 게이지 하단 (자체 제작 선 아이콘, 라벨색 #E6E6E6)
 const icCool=(x,y)=>`<g transform="translate(${x} ${y})" fill="none" stroke="#E6E6E6" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
   <path d="M0,-12 V2"/><circle cx="0" cy="5.5" r="3.6" fill="#E6E6E6" stroke-width="1.5"/><path d="M0,-11 h5"/>
   <path d="M-11,13 q2.75,-3 5.5,0 t5.5,0 t5.5,0 t5.5,0"/></g>`;
 // 주유기 + 주유구 방향 삼각형(오른쪽)
 const icFuel=(x,y)=>`<g transform="translate(${x} ${y})" fill="none" stroke="#E6E6E6" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
   <rect x="-9" y="-11" width="11" height="22" rx="1.5"/><rect x="-6" y="-7.5" width="5" height="4" fill="#E6E6E6" stroke="none"/><path d="M-11,11 h15"/>
   <path d="M2,-3 h2.5 q2.5,0 2.5,2.5 v7 q0,2 2,2 q2,0 2,-2 v-10 l-3,-3"/>
   <path d="M15,-4 l5,4 l-5,4 z" fill="#E6E6E6" stroke-width="1.2"/></g>`;
 $('fuel_labels').insertAdjacentHTML('afterend',`<g id="sub_icons">${icCool(1730,620)}${icFuel(1817,620)}</g>`);
 // 띠 배경: 유리판과 같은 작은 삼각 패턴(30px, 세로선 + ±30°), 블루
 const triPat=(x0,x1,y0,y1,P=30)=>{const d=[],t=Math.tan(Math.PI/6),H=(x1-x0)*t,st=P/Math.cos(Math.PI/6);
   for(let x=Math.ceil(x0/P)*P;x<=x1;x+=P)d.push(`M${x},${y0} V${y1}`);
   for(let y=y0-H;y<=y1+H;y+=st){d.push(`M${x0},${y.toFixed(1)} L${x1},${(y-H).toFixed(1)}`);d.push(`M${x0},${y.toFixed(1)} L${x1},${(y+H).toFixed(1)}`);}
   return d.join(' ');};
 { const bb=$('band_bg').querySelector('polygon,path'); bb.id='band_bg_shape';
   defs.insertAdjacentHTML('beforeend','<clipPath id="cpBandBg"><use href="#band_bg_shape"/></clipPath><clipPath id="cpBandAll"><use href="#band_bg_shape"/><use href="#body_band"/></clipPath>');
   $('band_bg').insertAdjacentHTML('afterend',`<g clip-path="url(#cpBandBg)"><path id="band_pat" d="${triPat(1480,1820,120,600)}" stroke="#8AB0FF" stroke-opacity=".2" stroke-width="1" fill="none"/></g>`);
   // 띠는 판 아래층: 판이 띠 위로 드리우는 그림자 (광원 반대 = 오른쪽)
   $('band_move').insertAdjacentHTML('beforeend',`<g clip-path="url(#cpBandAll)"><g filter="url(#castSh)" opacity=".85" transform="translate(11 4)"><use href="#plate_bg"/><use href="#plate_frame"/></g></g>`); }
 $('plate_labels').setAttribute('filter','url(#lblSh)');
 // 판 바늘: 양 끝이 사라지는 그라데이션 + 강한 글로우 (그룹으로 묶어 바늘과 함께 이동)
 defs.insertAdjacentHTML('beforeend',`
  <linearGradient id="ndW" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".22" stop-color="#fff"/><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="ndR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF3B3B" stop-opacity="0"/><stop offset=".3" stop-color="#FF3B3B"/><stop offset=".7" stop-color="#FF3B3B"/><stop offset="1" stop-color="#FF3B3B" stop-opacity="0"/></linearGradient>
  <linearGradient id="ndP" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFD0D0" stop-opacity="0"/><stop offset=".25" stop-color="#FFD0D0"/><stop offset=".75" stop-color="#FFD0D0"/><stop offset="1" stop-color="#FFD0D0" stop-opacity="0"/></linearGradient>
  <filter id="ndG1" x="-30%" y="-800%" width="160%" height="1700%"><feGaussianBlur stdDeviation="13"/></filter>
  <filter id="ndG2" x="-20%" y="-400%" width="140%" height="900%"><feGaussianBlur stdDeviation="3.5"/></filter>`);
 const np=$('needle_plate'), ng=document.createElementNS(NS,'g');
 np.parentNode.insertBefore(ng,np); ng.setAttribute('transform',np.getAttribute('transform')||''); np.removeAttribute('transform');
 np.id='needle_plate_core'; ng.id='needle_plate';
 const mk=(fill,filt,op,sx)=>{const c=np.cloneNode(); c.removeAttribute('id'); c.setAttribute('fill',fill); if(filt)c.setAttribute('filter',filt); c.setAttribute('opacity',op); if(sx)c.setAttribute('transform',`translate(1438 609.6) scale(${sx} 1.6) translate(-1438 -609.6)`); return c;};
 ng.appendChild(mk('url(#ndR)','url(#ndG1)','1',1.15)); ng.appendChild(mk('url(#ndR)','url(#ndG1)','.8',1.15));
 ng.appendChild(mk('url(#ndP)','url(#ndG2)','1',1.05));
 ng.appendChild(mk('url(#ndR)','url(#ndG1)','1',1.15)); ng.appendChild(mk('url(#ndP)','url(#ndG2)','1',1.05)); ng.appendChild(mk('url(#ndW)','url(#ndG2)','.9',1.0));
 np.setAttribute('fill','url(#ndW)'); ng.appendChild(np);
 ng.style.mixBlendMode='screen';
 // 띠 바늘: 같은 방식, 글로우는 약하게 (블루)
 defs.insertAdjacentHTML('beforeend',`
  <linearGradient id="nbB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3B7BFF" stop-opacity="0"/><stop offset=".3" stop-color="#3B7BFF"/><stop offset=".7" stop-color="#3B7BFF"/><stop offset="1" stop-color="#3B7BFF" stop-opacity="0"/></linearGradient>
  <linearGradient id="nbP" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D0E0FF" stop-opacity="0"/><stop offset=".25" stop-color="#D0E0FF"/><stop offset=".75" stop-color="#D0E0FF"/><stop offset="1" stop-color="#D0E0FF" stop-opacity="0"/></linearGradient>`);
 const nb=$('needle_band'), nbg=document.createElementNS(NS,'g');
 nb.parentNode.insertBefore(nbg,nb); nbg.setAttribute('transform',nb.getAttribute('transform')||''); nb.removeAttribute('transform');
 nb.id='needle_band_core'; nbg.id='needle_band';
 const mkb=(fill,filt,op,sx)=>{const c=nb.cloneNode(); c.removeAttribute('id'); c.setAttribute('fill',fill); if(filt)c.setAttribute('filter',filt); c.setAttribute('opacity',op); c.setAttribute('transform',`translate(1564 569.7) scale(${sx} 1.6) translate(-1564 -569.7)`); return c;};
 nbg.appendChild(mkb('url(#nbB)','url(#ndG1)','1',1.15)); nbg.appendChild(mkb('url(#nbB)','url(#ndG1)','.6',1.15)); nbg.appendChild(mkb('url(#nbP)','url(#ndG2)','.8',1.05));
 nb.setAttribute('fill','url(#ndW)'); nbg.appendChild(nb); nbg.style.mixBlendMode='screen';
 // fill: 0 쪽 진한 색 → 가운데 반투명(약 60%) → 바늘 바로 아래 밝은 핫스팟. 그라데이션 끝이 바늘을 따라감
 defs.insertAdjacentHTML('beforeend',`
  <linearGradient id="fPl" gradientUnits="userSpaceOnUse" x1="0" y1="609.8" x2="0" y2="400"><stop offset="0" stop-color="#860D0D" stop-opacity=".95"/><stop offset=".5" stop-color="#9A1010" stop-opacity=".62"/><stop offset=".88" stop-color="#F24A4A" stop-opacity=".9"/><stop offset="1" stop-color="#FFC6C6" stop-opacity=".95"/></linearGradient>
  <linearGradient id="fBd" gradientUnits="userSpaceOnUse" x1="0" y1="569.8" x2="0" y2="400"><stop offset="0" stop-color="#0037B3" stop-opacity=".95"/><stop offset=".5" stop-color="#0040CC" stop-opacity=".62"/><stop offset=".88" stop-color="#5C93FF" stop-opacity=".9"/><stop offset="1" stop-color="#D0DEFF" stop-opacity=".95"/></linearGradient>`);
 $('plate_fill').querySelector('path').setAttribute('fill','url(#fPl)');
 $('band_fill').querySelector('path').setAttribute('fill','url(#fBd)');
 const clipY=el=>{const id=(el.getAttribute('clip-path')||'').match(/#([^)]+)/); return id?+document.querySelector('#'+id[1]+' rect').getAttribute('y'):null;};
 // 왼쪽 모드별 영역(red) fill: 효과 없음, 시작점 라이트 그레이 → fill 끝 화이트. 방향은 fill 방식에서 자동(연비=위→아래, 나머지=아래→위)
 ['avg_fill','bonus_fill','hp_fill','tq_fill'].forEach(id=>{const f=$(id); if(!f)return; const b=f.getBBox(), gid='rf_'+id;
   defs.insertAdjacentHTML('beforeend',`<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="${b.y+b.height}" x2="0" y2="${b.y}"><stop offset="0" stop-color="#A8A8A8"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>`);
   f.querySelectorAll('path,polygon,rect').forEach(e=>{if(!e.closest('clipPath'))e.setAttribute('fill',`url(#${gid})`);});
   const cr=()=>{const m=(f.getAttribute('clip-path')||'').match(/#([^)]+)/); return m?document.querySelector('#'+m[1]+' rect'):null;};
   (function u(){const r=cr(), g=$(gid); if(r){const ry=+r.getAttribute('y'), rh=+r.getAttribute('height');
     if(ry<b.y-1){g.setAttribute('y1',b.y); g.setAttribute('y2',Math.min(ry+rh,b.y+b.height));} else {g.setAttribute('y1',b.y+b.height); g.setAttribute('y2',Math.max(ry,b.y));}}
     requestAnimationFrame(u);})();});
 // 보조 게이지 fill: 아래 라이트 그레이 → fill 끝 화이트 (다른 효과 없음)
 defs.insertAdjacentHTML('beforeend',['oil','fuel'].map(k=>`<linearGradient id="sf_${k}" gradientUnits="userSpaceOnUse" x1="0" y1="600" x2="0" y2="450"><stop offset="0" stop-color="#A8A8A8"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>`).join(''));
 ['oil','fuel'].forEach(k=>{const f=$(k+'_fill'); f.querySelectorAll('path,polygon,rect').forEach(e=>{if(!e.closest('clipPath'))e.setAttribute('fill',`url(#sf_${k})`);});
   (function u(){const y=clipY(f); if(y!=null)$('sf_'+k).setAttribute('y2',Math.max(y,450)); requestAnimationFrame(u);})();});
 // 눈금: fill이 지나간 아래쪽은 검정, 아직 안 지난 위쪽은 원래 색
 defs.insertAdjacentHTML('beforeend',`<linearGradient id="tkP" gradientUnits="userSpaceOnUse" x1="0" y1="720" x2="0" y2="0"><stop id="tkP1" offset="0" stop-color="#000"/><stop id="tkP2" offset="0" stop-color="#C11414"/></linearGradient>
   <linearGradient id="tkB" gradientUnits="userSpaceOnUse" x1="0" y1="720" x2="0" y2="0"><stop id="tkB1" offset="0" stop-color="#000"/><stop id="tkB2" offset="0" stop-color="#004FFF"/></linearGradient>`);
 $('plate_ticks').querySelectorAll('polygon').forEach(e=>e.setAttribute('fill','url(#tkP)'));
 // 라벨 글로우: 바늘(=fill 끝)에 가까운 숫자만. 색은 그대로, 바늘 위치 ±R 세로 마스크로 글로우만 들어옴
 const LBR=48; // 반응 범위(px)
 defs.insertAdjacentHTML('beforeend','<filter id="lbG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>'
  +['P','B'].map(k=>`<linearGradient id="lbM${k}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${2*LBR}"><stop offset="0" stop-color="#000"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="mLb${k}" maskUnits="userSpaceOnUse" x="${k==='P'?1150:1500}" y="60" width="${k==='P'?520:420}" height="600"><rect width="1920" height="720" fill="url(#lbM${k})"/></mask>`).join(''));
 const lbGlow=(id,col,k)=>{const gg=document.createElementNS(NS,'g'); gg.id='lbg_'+k; gg.setAttribute('mask',`url(#mLb${k})`); gg.style.mixBlendMode='screen';
   const blur=document.createElementNS(NS,'g'); blur.setAttribute('filter','url(#lbG)');
   const c=$(id).cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[data-lssh]').forEach(n=>n.remove()); c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
   c.querySelectorAll('*').forEach(n=>{if(n.getAttribute('fill')&&n.getAttribute('fill')!=='none')n.setAttribute('fill',col);}); c.setAttribute('fill',col);
   blur.appendChild(c); gg.appendChild(blur); gg.appendChild(blur.cloneNode(true)); $(id).after(gg);};
 // 판 숫자 확대 + 라벨 글로우: 모든 숫자 세트(판=속도/RPM, 띠=RPM/속도/연비)에 똑같이. 세트가 보일 때만(세트 투명도·이동을 그대로 따라감)
 const LSK=1.2, LSR=60, LBS=[], LGL=[]; let lsN=0;
 defs.insertAdjacentHTML('beforeend','<filter id="lsSh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>');
 const prepSet=(set,kind,scale)=>{ const texts=[...set.querySelectorAll('text')]; let units=[];
   if(texts.length) units=texts.map(t=>[t]);
   else { const cl=[]; [...set.querySelectorAll('path,polygon')].forEach(n=>{const b=n.getBBox(), cy=b.y+b.height/2; let c=cl.find(c=>Math.abs(c.cy-cy)<12); if(!c){c={cy,n:[]};cl.push(c);} c.n.push(n);}); units=cl.map(c=>c.n); }
   units.forEach(ns=>{ const g=document.createElementNS(NS,'g'); g.dataset.ls=lsN++; ns[0].before(g); ns.forEach(n=>g.appendChild(n));
     if(!scale)return; const b=g.getBBox(); if(!b.width)return; const u={g,kind,cx:b.x+b.width/2,cy:b.y+b.height/2};
     u.sh=g.cloneNode(true); u.sh.querySelectorAll('*').forEach(n=>{if(n.getAttribute('fill'))n.setAttribute('fill','#000');}); if(u.sh.matches('text'))u.sh.setAttribute('fill','#000');
     u.sh.querySelectorAll('text').forEach(n=>n.setAttribute('fill','#000')); u.sh.setAttribute('filter','url(#lsSh)'); u.sh.removeAttribute('data-ls'); u.sh.dataset.lssh=1; g.before(u.sh); LBS.push(u);});
   if(scale) set.setAttribute('filter','url(#lblSh)'); };
 const glowSet=(set,kind,col)=>{ const gg=document.createElementNS(NS,'g'); gg.classList.add('lbg'+kind); gg.setAttribute('mask',`url(#mLb${kind})`); gg.style.mixBlendMode='screen';
   const blur=document.createElementNS(NS,'g'); blur.setAttribute('filter','url(#lbG)');
   const c=set.cloneNode(true); c.removeAttribute('id'); c.removeAttribute('style'); c.removeAttribute('filter'); c.querySelectorAll('[data-lssh]').forEach(n=>n.remove()); c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
   c.querySelectorAll('*').forEach(n=>{if(n.getAttribute('fill')&&n.getAttribute('fill')!=='none')n.setAttribute('fill',col);}); c.setAttribute('fill',col);
   blur.appendChild(c); gg.appendChild(blur); gg.appendChild(blur.cloneNode(true)); set.after(gg); LGL.push({set,gg}); };
 // 판 숫자(모든 세트): panel_right 오른쪽 사선과 판 왼쪽 사선 사이 가운데로 — 확대·글로우 준비 전에
 { const xPc=y=>1378+0.4905*(609.8-y), xR=y=>1290.9+0.4905*(583-y);
   Object.values(G.LS.plate).forEach(set=>{ const texts=[...set.querySelectorAll('text')];
     if(texts.length){ texts.forEach(t=>{const b=t.getBBox(), cy=b.y+b.height/2, cx=(xR(cy)+xPc(cy))/2; t.setAttribute('text-anchor','middle'); t.setAttribute('x',cx.toFixed(1));}); return; }
     const groups=[]; [...set.querySelectorAll('path,polygon')].forEach(e=>{const b=e.getBBox(), cy=b.y+b.height/2; let q=groups.find(q=>Math.abs(q.cy-cy)<9); if(!q){q={cy,x0:1e9,x1:-1e9,els:[]};groups.push(q);} q.x0=Math.min(q.x0,b.x); q.x1=Math.max(q.x1,b.x+b.width); q.els.push(e);});
     groups.forEach(q=>{const dx=(xR(q.cy)+xPc(q.cy))/2-(q.x0+q.x1)/2; q.els.forEach(e=>e.setAttribute('transform',`translate(${dx.toFixed(2)} 0)`));}); }); }
 Object.values(G.LS.plate).forEach(set=>{prepSet(set,'P',true); glowSet(set,'P','#FF6A6A');});
 Object.values(G.LS.band).forEach(set=>{prepSet(set,'B',false); glowSet(set,'B','#5C93FF');});
 // 매 프레임: 바늘 위치로 확대·그림자 거리, 글로우는 세트의 투명도·이동을 따라감 (앱에서는 uniform)
 window.lsAt=(ny)=>LBS.forEach(u=>{const w=Math.max(0,1-Math.abs(u.cy-ny)/LSR), sc=1+(LSK-1)*w, T=`translate(${u.cx} ${u.cy}) scale(${sc.toFixed(3)}) translate(${-u.cx} ${-u.cy})`;
   document.querySelectorAll(`[data-ls="${u.g.dataset.ls}"]`).forEach(e=>e.setAttribute('transform',T)); const dx=u.cx-960, dy=u.cy-360, L=Math.hypot(dx,dy), off=1.5+14*(sc-1);
   u.sh.setAttribute('transform',`translate(${(dx/L*off).toFixed(2)} ${(dy/L*off).toFixed(2)}) `+T); u.sh.setAttribute('opacity',(.7-.25*w).toFixed(2));});
 (function lgl(){LGL.forEach(({set,gg})=>{gg.style.opacity=set.style.opacity===''?1:set.style.opacity; gg.setAttribute('transform',set.getAttribute('transform')||'');}); requestAnimationFrame(lgl);})();
 const lbAt=(k,y)=>{const g=$('lbM'+k); g.setAttribute('y1',y-LBR); g.setAttribute('y2',y+LBR);};
 const setTk=(a,b,y)=>{const o=((720-y)/720).toFixed(4); $(a).setAttribute('offset',o); $(b).setAttribute('offset',o);};
 (function upd(){const a=clipY($('plate_fill')), b=clipY($('band_fill')); if(a!=null){$('fPl').setAttribute('y2',Math.min(a,607)); setTk('tkP1','tkP2',a); lbAt('P',a); window.lsAt&&lsAt(a); const hg=$('hhG'); if(hg){hg.setAttribute('y1',a-55); hg.setAttribute('y2',a+55);}} if(b!=null){$('fBd').setAttribute('y2',Math.min(b,567)); lbAt('B',b);} requestAnimationFrame(upd);})();
 // 판 배경: 판 사선과 평행한 사선 해칭
 $('plate_bg').querySelector('path').id='plate_bg_shape';
defs.insertAdjacentHTML('beforeend','<linearGradient id="hhG" gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="420"><stop offset="0" stop-color="#000"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="mHatchHi" maskUnits="userSpaceOnUse" x="1360" y="95" width="420" height="530"><rect width="1920" height="720" fill="url(#hhG)"/></mask>');
 // 판 해칭 (사용자 그림 기준): 판을 따라 3구간 — 아래 '/'45° → 가운데 '\\'45° → 위 '/'45° (서로 90°)
 // 구간 경계는 '\\'45° 직선(= '/' 줄과 직각)이라 '/' 줄이 경계에서 깔끔하게 끊김. 경계 틈 3px, 줄 간격 9px
 const HBK=[[1641,190],[1508,460]], HBGAP=1.5, HBS=9; // 경계선이 판 중심을 지나는 점(위·아래 경계)
 const hbN=[Math.SQRT1_2,-Math.SQRT1_2], hbT=[Math.SQRT1_2,Math.SQRT1_2]; // 경계 법선(위쪽 구간 방향)·경계 방향
 const hbBp=(k,off,t)=>[HBK[k][0]+hbN[0]*off+hbT[0]*t, HBK[k][1]+hbN[1]*off+hbT[1]*t];
 const hbPoly=pts=>pts.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ');
 const HBZ=[ // [clip 다각형, 줄 각도]
  [hbPoly([hbBp(0,HBGAP,-900),hbBp(0,HBGAP,900),hbBp(0,1500,900),hbBp(0,1500,-900)]),-45],
  [hbPoly([hbBp(0,-HBGAP,-900),hbBp(0,-HBGAP,900),hbBp(1,HBGAP,900),hbBp(1,HBGAP,-900)]),45],
  [hbPoly([hbBp(1,-HBGAP,-900),hbBp(1,-HBGAP,900),hbBp(1,-1500,900),hbBp(1,-1500,-900)]),-45]];
 let hbDefs='';
 HBZ.forEach(([pts],i)=>{hbDefs+=`<clipPath id="hbz${i}"><polygon points="${pts}"/></clipPath>`;});
 [['s','#000',.5,1.4],['r','#FF6A6A',.24,1.2],['h','#FFD6D6',.85,1.2]].forEach(([k,c,o,w])=>{[-45,45].forEach(a=>{
  hbDefs+=`<pattern id="hbp${k}${a<0?'n':'p'}" patternUnits="userSpaceOnUse" width="40" height="${HBS}" patternTransform="translate(1565 357) rotate(${a})"><path d="M-1,${HBS/2} H41" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}"/></pattern>`;});});
 defs.insertAdjacentHTML('beforeend',hbDefs);
 // 홈 음영: 줄 법선 중 광원(왼쪽) 쪽 그림자, 반대쪽 하이라이트
 const hbOff=(ang,sg)=>{const r=ang*Math.PI/180; let nx=-Math.sin(r),ny=Math.cos(r); if(nx>0){nx=-nx;ny=-ny;} return `${(sg*0.8*nx).toFixed(2)} ${(sg*0.8*ny).toFixed(2)}`;};
 const hbLayer=(k,sg)=>HBZ.map(([,a],i)=>`<g clip-path="url(#hbz${i})"><rect transform="translate(${hbOff(a,sg)})" width="1920" height="720" fill="url(#hbp${k}${a<0?'n':'p'})"/></g>`).join('');
 defs.insertAdjacentHTML('beforeend','<clipPath id="cpPbg"><use href="#plate_bg_shape"/><use href="#body_plate"/></clipPath>');
$('plate_bg').insertAdjacentHTML('afterend','<g clip-path="url(#cpPbg)">'+hbLayer('s',1)+hbLayer('r',-1)+'<g mask="url(#mHatchHi)">'+hbLayer('h',-1)+'</g></g>');
 // M 컬러: 글로우는 조각별, 하이라이트는 하나로 이어서
 const mc=$('panel_m_color'), mg=document.createElementNS(NS,'g'); mg.setAttribute('filter','url(#lnGlow)'); mg.style.mixBlendMode='screen';
 mc.querySelectorAll('polygon').forEach(p=>{const c=p.cloneNode(); mg.appendChild(c);}); mc.before(mg);
 const mu='1256.36,99.96 1410.31,99.96 1407.85,104.96 1253.91,104.96';
 defs.insertAdjacentHTML('beforeend',`<clipPath id="cpMC"><polygon points="${mu}"/></clipPath>`);
 mc.insertAdjacentHTML('afterend',`<g clip-path="url(#cpMC)" opacity=".6"><polygon points="${mu}" fill="url(#shTop)"/><polygon points="${mu}" fill="none" stroke="url(#rimGl)" stroke-width="2.4"/></g>`);
 const xP=y=>1378+K2*(609.8-y);





 const base=$('10_base');
 const r=document.createElementNS(NS,'g'); r.id='fx_refl';
 const lp=$('bottom_lines').querySelector('path').getAttribute('d');
 const rp='M1118.6,624.8 H1492 C1500,624.8 1506,620.5 1509,614.5 L1511.5,614.5 C1508,624 1501,629.8 1492.5,629.8 H1116.2 Z';
 const AX=629.8, GAP=7, M=`translate(0 ${2*AX+GAP}) scale(1 -1)`;
 let fl='', parts='';
 const top=AX+GAP, H=50, SD=[1.6,3,5,8], n=SD.length;
 // 전체 밝기: 위 75% → 아래 0
 fl+=`<linearGradient id="rOp" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${top+H}"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
 for(let i=0;i<n;i++){
   const st=[]; for(let j=0;j<n;j++){const w=Math.max(0,1-Math.abs(j-i)); st.push(`<stop offset="${j/(n-1)}" stop-color="#fff" stop-opacity="${w}"/>`);}
   fl+=`<filter id="fb${i}" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="${SD[i]}"/></filter>
        <linearGradient id="lw${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${top+H}">${st.join('')}</linearGradient>
        <mask id="mw${i}" maskUnits="userSpaceOnUse" x="0" y="${top-10}" width="1920" height="${H+40}"><rect x="0" y="${top-10}" width="1920" height="${H+40}" fill="url(#lw${i})"/></mask>`;
   parts+=`<g mask="url(#mw${i})"><g filter="url(#fb${i})"><path d="${lp}" transform="${M}" fill="url(#lgB)"/><g transform="${M}"><use href="#plate_bg"/><use href="#plate_fill"/><use href="#plate_frame"/></g></g></g>`;
 }
 fl+=`<mask id="rAll" maskUnits="userSpaceOnUse" x="0" y="${top}" width="1920" height="${H}"><rect x="0" y="${top}" width="1920" height="${H}" fill="url(#rOp)"/></mask>`;
 r.setAttribute('mask','url(#rAll)');
 const d2=document.createElementNS(NS,'defs'); d2.innerHTML=fl; svg.insertBefore(d2,svg.firstChild);
 r.innerHTML=parts;
 base.appendChild(r);
 // ===== 왼쪽 모드별 영역 바늘: 띠 바늘 느낌(양끝 페이드 + 약한 글로우) =====
 defs.insertAdjacentHTML('beforeend',`
  <linearGradient id="lnW"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".22" stop-color="#fff"/><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="lnP"><stop offset="0" stop-color="#D0E0FF" stop-opacity="0"/><stop offset=".25" stop-color="#D0E0FF"/><stop offset=".75" stop-color="#D0E0FF"/><stop offset="1" stop-color="#D0E0FF" stop-opacity="0"/></linearGradient>
  <filter id="lnG" x="-20%" y="-500%" width="140%" height="1100%"><feGaussianBlur stdDeviation="3"/></filter>`);
 ['avg_ref_neddle','bonus_needle','hp_neddle','tq_neddle'].forEach(id=>{const g=$(id); if(!g)return;
   g.querySelectorAll('polygon,path').forEach(p=>{const b=p.getBBox(), cx=b.x+b.width/2, cy=b.y+b.height/2;
     const gl=p.cloneNode(); gl.removeAttribute('id'); gl.setAttribute('fill','url(#lnP)'); gl.setAttribute('filter','url(#lnG)'); gl.setAttribute('opacity','.55');
     gl.setAttribute('transform',`translate(${cx} ${cy}) scale(1.05 1.8) translate(${-cx} ${-cy})`); gl.style.mixBlendMode='screen';
     p.before(gl); p.setAttribute('fill','url(#lnW)');});});
 // ===== 스포츠+ RPM 인디케이터: 위 2칸 레드, 그 아래 1칸 주황, 나머지 노랑 =====
 { const top=340.874, bot=579.786, T=[364,388,412], f=y=>((bot-y)/(bot-top)).toFixed(4);
   const seg=(id,r,o,yl)=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${bot}" x2="0" y2="${top}">
     <stop offset="0" stop-color="${yl}"/><stop offset="${f(T[2])}" stop-color="${yl}"/><stop offset="${f(T[2])}" stop-color="${o}"/><stop offset="${f(T[1])}" stop-color="${o}"/><stop offset="${f(T[1])}" stop-color="${r}"/><stop offset="1" stop-color="${r}"/></linearGradient>`;
   defs.insertAdjacentHTML('beforeend',seg('indF','#FF1A1A','#FF7A00','#FFD400')+seg('indB','#5A1414','#5E3510','#5A4C10'));
   $('ind_fill').querySelectorAll('polygon').forEach(p=>p.setAttribute('fill','url(#indF)'));
   $('ind_bg').querySelectorAll('polygon').forEach(p=>p.setAttribute('fill','url(#indB)')); }
 // 유리 뒤에서 비쳐 보이게: 빛이 유리에 번짐(넓은 블러) + 본체는 살짝 흐리게 + 유리 표면 반사
 { defs.insertAdjacentHTML('beforeend',`<filter id="indSoft" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation=".9"/></filter>
     <filter id="indBloom" x="-120%" y="-20%" width="340%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
     <filter id="indHalo" x="-60%" y="-10%" width="220%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>
     <linearGradient id="indGl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity=".05"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient>`);
   const f=$('ind_fill'), bg=$('ind_bg');
   bg.setAttribute('opacity','.55'); bg.setAttribute('filter','url(#indSoft)');
   const bloom=f.cloneNode(true); bloom.removeAttribute('id'); bloom.setAttribute('filter','url(#indBloom)'); bloom.setAttribute('opacity','1'); bloom.style.mixBlendMode='screen';
   const halo=f.cloneNode(true); halo.removeAttribute('id'); halo.setAttribute('filter','url(#indHalo)'); halo.setAttribute('opacity','.9'); halo.style.mixBlendMode='screen';
   f.setAttribute('filter','url(#indSoft)'); f.setAttribute('opacity','.8'); $('ind_ticks').setAttribute('filter','url(#indSoft)'); $('ind_ticks').setAttribute('opacity','.85');
   f.after(halo); halo.after(bloom);
   const shape=bg.querySelector('polygon').getAttribute('points');
   $('ind_ticks').insertAdjacentHTML('afterend',`<polygon points="${shape}" fill="url(#indGl)"/><polygon points="${shape}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="1"/>`); }
 // ===== 모드 색: 띠(컴포트=블루, 에코=시안, 스포츠=레드). 컴포트는 지금 확정값, 나머지는 같은 규칙으로 =====
 const BCOL={
  blue:{bg:'#262D44',frame:'#0A74FF',lab:'#B6C7FF',fill:['#0037B3','#0040CC','#5C93FF','#D0DEFF'],pat:'#8AB0FF',glow:'#5C93FF',nd:['#3B7BFF','#D0E0FF']},
  cyan:{bg:'#123B4A',frame:'#1ACEFF',lab:'#BDF1FF',fill:['#007FA3','#0094BF','#5CDBFF','#D0F5FF'],pat:'#8AE4FF',glow:'#5CDBFF',nd:['#2BC4FF','#D0F5FF']},
  red :{bg:'#590E0E',frame:'#C8100E',lab:'#FCC3C3',fill:['#860D0D','#9A1010','#F24A4A','#FFC6C6'],pat:'#FF8A8A',glow:'#FF6A6A',nd:['#FF3B3B','#FFD6D6']}};
 const setStops=(id,cols)=>{const st=$(id)?.querySelectorAll('stop'); if(st)cols.forEach((c,i)=>st[i]&&st[i].setAttribute('stop-color',c));};
 window.applyColors=function(m){const c=BCOL[BANDCOL[m]];
   $('band_bg').querySelector('polygon').setAttribute('fill',c.bg);
   $('band_frame').querySelectorAll('path,polygon').forEach(e=>e.setAttribute('fill',c.frame));
   $('band_ticks').querySelectorAll('path,polygon').forEach(e=>e.setAttribute('fill',c.frame));
   ['rpm','spd','eco'].forEach(k=>{const g=G.LS.band[k]; g.querySelectorAll('text').forEach(t=>t.setAttribute('fill',c.lab)); if(k==='rpm')g.querySelectorAll('path,polygon').forEach(p=>p.setAttribute('fill',c.lab));});
   $('band_red_zone').style.display=(ROLES[m][1]==='rpm')?'':'none';
   setStops('fBd',c.fill); $('band_pat')?.setAttribute('stroke',c.pat);
   document.querySelectorAll('.lbgB *').forEach(n=>{if(n.getAttribute('fill')&&n.getAttribute('fill')!=='none')n.setAttribute('fill',c.glow);});
   setStops('nbB',[c.nd[0],c.nd[0],c.nd[0],c.nd[0]]); setStops('nbP',[c.nd[1],c.nd[1],c.nd[1],c.nd[1]]);};
 // 라벨 글로우·확대는 원래 숫자 세트(판=속도, 띠=RPM)에만 있으므로 그 세트가 보일 때만
 applyColors(MODE); setRoleLabels(MODE,true);

 // ===== 에코: 기어 숨기고 그 자리에 평균 연비 (Ø + 숫자 Black 같은 높이 + km/L 작게), 전환은 페이드 =====
 { const gt=G.gearT, ea=document.createElementNS(NS,'g'); ea.id='eco_avg'; ea.style.opacity=0;
   const t=gt.cloneNode(false); t.removeAttribute('id'); t.textContent='';
   const ff=gt.getAttribute('font-family'), fs=+gt.getAttribute('font-size');
   // 숫자는 기어와 같은 크기 그대로, 단위는 속도의 km/h처럼 숫자 아래 오른쪽 끝에 맞춰 작게 (가로로 붙이면 패널 밖으로 넘어감)
   t.innerHTML=`<tspan id="eco_avg_v">12.5</tspan>`; t.setAttribute('font-size',(fs*.8).toFixed(2)); // 숫자 80%: 여백
   const un=document.createElementNS(NS,'text'); un.setAttribute('font-family',ff.replace('Black','ExtraBold')); un.setAttribute('font-size',(fs*.24).toFixed(1)); un.setAttribute('fill',gt.getAttribute('fill')); un.setAttribute('text-anchor','end'); un.id='eco_avg_u'; un.textContent='Ø km/L';
   ea.appendChild(un);
   ea.appendChild(t); $('gear').after(ea);
   let ga=1; window._ecoAvgText=v=>{$('eco_avg_v').textContent=v;};
   (function u(){const want=(MODE==='eco')?1:0; ga+=((1-want)-ga)*0.12; const a=1-ga;
     $('gear').style.opacity=ga.toFixed(3); ea.style.opacity=a.toFixed(3);
     if(window._ecoAvgOverride==null)$('eco_avg_v').textContent=V.avg.toFixed(1); const m=(gt.getAttribute('transform')||'').match(/([\d.]+)[ ,]+([\d.]+)\)\s*$/); const r=t.getBBox(); if(m){$('eco_avg_u').setAttribute('x',(+m[1]+r.x+r.width).toFixed(1)); $('eco_avg_u').setAttribute('y',(+m[2]+fs*.36).toFixed(1));} requestAnimationFrame(u);})(); }

 // ===== 띠 전환: 판 아래로 들어갈 때 판 배경 왼쪽 선을 넘어가는 부분은 잘라냄(어차피 가려지는 폭) =====
 { const xl=y=>1392.4+0.4905*(609.8-y), m=4;
   defs.insertAdjacentHTML('beforeend',`<clipPath id="cpBandTrim"><polygon points="${xl(760)+m},760 ${xl(-40)+m},-40 1960,-40 1960,760"/></clipPath>`);
   const bm=$('band_move'), w=document.createElementNS(NS,'g'); w.setAttribute('clip-path','url(#cpBandTrim)'); bm.before(w); w.appendChild(bm); }

 // ===== panel_right 방사 빛: 모드별 색 (컴포트=확정 블루, 에코=시안 계열, 스포츠=레드 계열), 전환 시 부드럽게 바뀜 =====
 { const OFF=[0,.08,.18,.3,.4,.5,.6,.72,.85,.95,1], A=[1,.97,.92,.85,.75,.6,.45,.28,.12,.03,0];
   const PR={comfort:['#CAF0FF','#B5E8FF','#7FD3FF','#33BBFF','#1F95FF','#0E73FF','#004FFF','#004FFF','#004FFF','#004FFF','#004FFF'],
     eco:['#D6FCFF','#C2F8FF','#8DEEFF','#45DDFF','#22CDF2','#10BAE0','#00A6CC','#00A6CC','#00A6CC','#00A6CC','#00A6CC'],
     sport:['#FFE2DA','#FFD0C6','#FFA593','#FF6250','#F53D33','#DC2626','#B42236','#B42236','#B42236','#B42236','#B42236']};
   PR.sportp=PR.sport;
   const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)), cur=PR.comfort.map(hx), st=[...$('gP').querySelectorAll('stop')];
   (function u(){const tgt=PR[MODE].map(hx); cur.forEach((c,i)=>{for(let k=0;k<3;k++)c[k]+=(tgt[i][k]-c[k])*0.08; st[i].setAttribute('stop-color',`rgb(${c.map(v=>Math.round(v)).join(',')})`);}); requestAnimationFrame(u);})(); }

 // ===== 스포츠+: 패널 전체 레드톤 (배경·격자 선), 전환 시 부드럽게 =====
 { const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)), rgb=c=>`rgb(${c.map(v=>Math.round(v)).join(',')})`;
   const PB={n:{bg:'#262D44',ln:'#7FA0FF'}, r:{bg:'#3A1C22',ln:'#FF8A8A'}};
   const bgs=[...['panel_main_bg','panel_left_bg','panel_right_bg'].flatMap(id=>[...$(id).querySelectorAll('path,polygon')])], ln=$('fx_pattern').querySelector('path');
   const cb=hx(PB.n.bg), cl=hx(PB.n.ln);
   (function u(){const t=PB[MODE==='sportp'?'r':'n'], tb=hx(t.bg), tl=hx(t.ln);
     for(let k=0;k<3;k++){cb[k]+=(tb[k]-cb[k])*.08; cl[k]+=(tl[k]-cl[k])*.08;}
     bgs.forEach(e=>e.setAttribute('fill',rgb(cb))); ln.setAttribute('stroke',rgb(cl)); requestAnimationFrame(u);})(); }

 // 스포츠+ RPM 인디케이터 눈금(칸 구분선) 숨김
 $('ind_ticks').style.display='none';

 // ===== ACC 차간거리: 순정처럼 단계를 바꾸면 앞차가 내 차(핸들) 쪽으로 다가오거나 멀어짐 =====
 // 막대는 아래(핸들 쪽)부터 d개만 보이고, 앞차는 맨 위 막대 바로 위에 원근 크기로. 위치·크기·막대 페이드 모두 부드럽게
 { const bars=[1,2,3,4].map(i=>$('acc_dist_'+i)), bb=bars.map(b=>b.getBBox()), car=$('acc_car'), cb=car.getBBox(), carBase=car.getAttribute('transform')||''; // (v4) layout move kept in front
   const cx=cb.x+cb.width/2, cy0=cb.y+cb.height, gap=bb[0].y-cy0; // 앞차 아래끝과 막대 사이 간격 유지
   const op=bars.map(()=>1); let cy=cy0, sc=1;
   const _acc=window.accUpdate; window.accUpdate=function(){_acc(); const d=+$('a_dist').value, on=$('a_on').checked;
     bars.forEach((b,i)=>b.querySelectorAll('path,polygon,rect').forEach(p=>p.setAttribute('fill',on?'#00F92F':'#4a505c')));};
   (function u(){const d=+$('a_dist').value, top=4-d; // 보이는 맨 위 막대 인덱스(0=가장 멀리)
     const ty=bb[top].y-gap, ts=1+0.45*(bb[top].width/bb[0].width-1);
     cy+=(ty-cy)*.14; sc+=(ts-sc)*.14;
     car.setAttribute('transform',`${carBase} translate(${cx} ${cy.toFixed(2)}) scale(${sc.toFixed(3)}) translate(${-cx} ${-cy0})`);
     bars.forEach((b,i)=>{op[i]+=((i>=top?1:0)-op[i])*.18; b.style.opacity=op[i].toFixed(3);});
     requestAnimationFrame(u);})(); accUpdate(); }

 // ===== 판 레드존: 스포츠·스포츠+에서 판이 RPM일 때, 띠 레드존과 같은 규칙(주황 6.5–7.0k, 레드 7.0–8.0k)을 판 왼쪽 검은 띠 안에 =====
 { const xl=y=>1625.66-0.4905*(y-104.96), yR=k=>609.8-k*63.1, G0=3, W=4.4; // 판 프레임 왼쪽 선 안쪽 검은 띠 안, 프레임에서 3px
   const seg=(k0,k1,col)=>{const y0=yR(k0), y1=yR(k1); return `<polygon fill="${col}" points="${(xl(y0)+G0).toFixed(2)},${y0.toFixed(2)} ${(xl(y0)+G0+W).toFixed(2)},${y0.toFixed(2)} ${(xl(y1)+G0+W).toFixed(2)},${y1.toFixed(2)} ${(xl(y1)+G0).toFixed(2)},${y1.toFixed(2)}"/>`;};
   $('plate_frame').insertAdjacentHTML('afterend',`<g id="plate_red_zone" style="display:none">${seg(6.5,7.0,'#FC9500')}${seg(7.0,7.94,'#FF0000')}</g>`);
   const _ac=window.applyColors; window.applyColors=function(m){_ac(m); $('plate_red_zone').style.display=(ROLES[m][0]==='rpm')?'':'none';}; applyColors(MODE); }

 // ===== (v4) ACC 시인성: 표시 뒤 짙은 남색 헤일로 (패널 빛은 그대로) =====
 defs.insertAdjacentHTML('beforeend','<filter id="accHalo" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.5" result="d"/><feGaussianBlur in="d" stdDeviation="5" result="b"/><feFlood flood-color="#0A1022" flood-opacity=".85"/><feComposite in2="b" operator="in" result="h"/><feMerge><feMergeNode in="h"/><feMergeNode in="SourceGraphic"/></feMerge></filter>');
 $('80_acc').setAttribute('filter','url(#accHalo)');
}
