/* PROJECT OHANA · portal cinematográfico de arranque */
  box-sizing:border-box;padding:clamp(18px,4vw,54px);overflow:hidden;
  color:#f8efd8;text-align:left;
  background:radial-gradient(ellipse at 72% 48%,#1c4861 0%,#102b43 30%,#081727 62%,#020711 100%);
  isolation:isolate;
#startup-screen .startup-sky{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:-2;}
#startup-screen .startup-nebula{position:absolute;inset:0;pointer-events:none;z-index:-1;overflow:hidden;}
#startup-screen .startup-nebula::before,#startup-screen .startup-nebula::after{
  content:"";position:absolute;border-radius:50%;filter:blur(70px);opacity:.4;
  animation:ohana-nebula-drift 20s ease-in-out infinite alternate;
}
#startup-screen .startup-nebula::before{width:min(80vw,900px);height:min(80vw,900px);right:-14%;top:-25%;background:radial-gradient(circle,rgba(79,240,200,.24),rgba(104,179,255,.09) 46%,transparent 72%);}
#startup-screen .startup-nebula::after{width:min(65vw,700px);height:min(65vw,700px);left:-16%;bottom:-35%;animation-delay:-9s;background:radial-gradient(circle,rgba(255,190,92,.18),rgba(243,181,249,.08) 48%,transparent 72%);}
/* Un plano de portada, no una tarjeta de «cargando»: marca a la izquierda, portal vivo a la derecha. */
  position:relative;width:min(1240px,100%);min-height:min(740px,calc(100dvh - 48px));
  display:grid;grid-template-columns:minmax(0,1.02fr) minmax(360px,.98fr);
  align-items:center;gap:clamp(28px,5vw,84px);isolation:isolate;
}
#startup-screen .startup-copy{position:relative;z-index:2;display:grid;justify-items:start;gap:clamp(16px,2.5vh,26px);width:100%;max-width:620px;}
#startup-screen .startup-kicker{margin:0;display:flex;align-items:center;gap:12px;max-width:100%;color:#a8f3eb;}
#startup-screen .startup-kicker b{font:800 10px/1.4 Outfit,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;}
#startup-screen .startup-kicker span{display:block;width:34px;height:1px;background:linear-gradient(90deg,transparent,#9de8e2);}
#startup-screen .startup-kicker span:last-child{background:linear-gradient(90deg,#9de8e2,transparent);}
#startup-screen .startup-brand{position:relative;display:flex;align-items:center;gap:.015em;margin:-.03em 0;font:800 clamp(92px,13vw,176px)/.82 Fredoka,system-ui,sans-serif;letter-spacing:-.055em;filter:drop-shadow(0 8px 0 rgba(5,16,27,.8)) drop-shadow(0 18px 50px rgba(255,214,122,.16));}
#startup-screen .startup-brand::before{content:"";position:absolute;inset:-18% -12%;z-index:-1;border-radius:50%;background:radial-gradient(ellipse,rgba(255,227,155,.16),rgba(126,231,255,.06) 48%,transparent 72%);}
#startup-screen .startup-brand span{display:inline-block;color:#ffe8ad;background:linear-gradient(180deg,#fffef5 0%,#ffe8ad 48%,#e9a44d 100%);-webkit-background-clip:text;background-clip:text;animation:ohana-letter-float 4.4s ease-in-out infinite;}
@supports ((-webkit-background-clip:text) or (background-clip:text)){
  #startup-screen .startup-brand span{color:transparent;}
}
#startup-screen .startup-brand span:nth-child(2){animation-delay:-.18s;}
#startup-screen .startup-brand span:nth-child(3){animation-delay:-.36s;}
#startup-screen .startup-brand span:nth-child(4){animation-delay:-.54s;}
#startup-screen .startup-brand span:nth-child(5){animation-delay:-.72s;}
#startup-screen .startup-tagline{max-width:28ch;margin:0;color:#e3eeec;font:500 clamp(17px,2.1vw,24px)/1.38 Outfit,system-ui,sans-serif;letter-spacing:.015em;}
#startup-screen .startup-status-box{position:relative;display:grid;justify-items:start;gap:10px;width:min(100%,440px);margin-top:clamp(8px,1.2vh,16px);padding:16px 20px 17px;border:1px solid rgba(157,232,226,.25);border-left:3px solid #ffcf78;border-radius:4px 16px 16px 4px;background:linear-gradient(110deg,rgba(7,22,36,.88),rgba(7,22,36,.48));box-shadow:0 18px 52px rgba(0,0,0,.22);}
#startup-screen .startup-status-box::after{content:"";position:absolute;top:12px;right:14px;width:7px;height:7px;border-radius:50%;background:#6ee7d0;box-shadow:0 0 16px 4px rgba(110,231,208,.34);animation:ohana-live-glow 2.5s ease-in-out infinite;}
#startup-screen .startup-badge{color:#a8f3eb;font:800 9px/1.3 Outfit,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;}
#startup-screen [role=status]{max-width:34ch;min-height:1.5em;margin:0;color:#fff6df;font:500 clamp(14px,1.65vw,17px)/1.45 Outfit,system-ui,sans-serif;}
#startup-screen [role=status].is-swapping{animation:ohana-text-reveal .42s cubic-bezier(.22,1,.36,1) both;}
/* Las doce voces forman un anillo alrededor de Hoku; no simulan un porcentaje. */
#startup-screen .startup-constellation{position:relative;justify-self:center;width:min(44vw,560px);aspect-ratio:1;min-width:330px;display:grid;place-items:center;isolation:isolate;}
#startup-screen .startup-constellation::before{content:"";position:absolute;inset:10%;z-index:-2;border-radius:50%;background:radial-gradient(circle,rgba(91,233,226,.17),rgba(69,151,202,.08) 34%,transparent 68%);filter:blur(8px);}
#startup-screen .startup-orbit{position:absolute;border-radius:50%;pointer-events:none;}
#startup-screen .startup-orbit-outer{inset:5%;border:1px solid rgba(157,232,226,.24);box-shadow:0 0 32px rgba(91,233,226,.08),inset 0 0 28px rgba(91,233,226,.04);animation:ohana-orbit-cw 68s linear infinite;}
#startup-screen .startup-orbit-inner{inset:17%;border:1px solid rgba(255,227,155,.27);transform:rotate(-22deg) scaleY(.84);box-shadow:0 0 26px rgba(255,227,155,.08);animation:ohana-orbit-ccw 46s linear infinite;}
#startup-screen .startup-core{position:relative;width:35%;height:35%;display:grid;place-items:center;border:1px solid rgba(255,231,166,.72);border-radius:50%;background:radial-gradient(circle at 43% 38%,#fff6cf 0%,#ffe18d 8%,#f5a94f 20%,#a85563 39%,#183e5b 67%,rgba(8,20,38,.1) 76%);box-shadow:0 0 18px rgba(255,218,133,.66),0 0 72px rgba(97,232,222,.3),0 0 150px rgba(89,139,221,.22),inset 0 0 30px rgba(255,246,207,.28);animation:ohana-core-breathe 4.6s ease-in-out infinite;}
#startup-screen .startup-core::before,#startup-screen .startup-core::after{content:"";position:absolute;inset:-14%;border:1px solid rgba(255,231,166,.5);border-radius:50%;transform:rotate(-24deg) scaleY(.42);}
#startup-screen .startup-core::after{inset:-27%;border-color:rgba(126,231,255,.36);transform:rotate(32deg) scaleY(.32);}
#startup-screen .startup-core span{color:#fff8d9;font:400 clamp(28px,5vw,58px)/1 Georgia,serif;text-shadow:0 0 24px #ffe7a6;}
#startup-screen .startup-family{position:absolute;inset:0;}
#startup-screen .startup-family i{position:absolute;left:var(--x);top:var(--y);display:block;width:clamp(11px,1.5vw,17px);height:clamp(11px,1.5vw,17px);border:1px solid rgba(255,255,255,.74);border-radius:50%;background:var(--voice);box-shadow:0 0 9px 2px var(--voice),0 0 24px rgba(126,231,255,.35);transform:translate(-50%,-50%);animation:ohana-orb-pulse 3.2s ease-in-out infinite;}
#startup-screen .startup-family i::after{content:"";position:absolute;inset:-6px;border:1px solid var(--voice);border-radius:50%;opacity:.48;animation:ohana-orb-ring 3.2s ease-out infinite;}
#startup-screen .startup-family i:nth-child(2){animation-delay:-.27s}.startup-family i:nth-child(2)::after{animation-delay:-.27s}
#startup-screen .startup-family i:nth-child(3){animation-delay:-.54s}.startup-family i:nth-child(3)::after{animation-delay:-.54s}
#startup-screen .startup-family i:nth-child(4){animation-delay:-.81s}.startup-family i:nth-child(4)::after{animation-delay:-.81s}
#startup-screen .startup-family i:nth-child(5){animation-delay:-1.08s}.startup-family i:nth-child(5)::after{animation-delay:-1.08s}
#startup-screen .startup-family i:nth-child(6){animation-delay:-1.35s}.startup-family i:nth-child(6)::after{animation-delay:-1.35s}
#startup-screen .startup-family i:nth-child(7){animation-delay:-1.62s}.startup-family i:nth-child(7)::after{animation-delay:-1.62s}
#startup-screen .startup-family i:nth-child(8){animation-delay:-1.89s}.startup-family i:nth-child(8)::after{animation-delay:-1.89s}
#startup-screen .startup-family i:nth-child(9){animation-delay:-2.16s}.startup-family i:nth-child(9)::after{animation-delay:-2.16s}
#startup-screen .startup-family i:nth-child(10){animation-delay:-2.43s}.startup-family i:nth-child(10)::after{animation-delay:-2.43s}
#startup-screen .startup-family i:nth-child(11){animation-delay:-2.70s}.startup-family i:nth-child(11)::after{animation-delay:-2.70s}
#startup-screen .startup-family i:nth-child(12){animation-delay:-2.97s}.startup-family i:nth-child(12)::after{animation-delay:-2.97s}
#startup-screen .startup-horizon{position:absolute;left:5%;right:5%;bottom:9%;height:1px;background:linear-gradient(90deg,transparent,rgba(126,231,255,.35) 24%,rgba(255,229,169,.84) 50%,rgba(126,231,255,.35) 76%,transparent);box-shadow:0 0 18px rgba(126,231,255,.34);}
#startup-screen button{margin-top:4px;min-height:48px;padding:12px 22px;border:1px solid rgba(255,233,174,.8);border-radius:12px;background:linear-gradient(135deg,#fff3cd,#f0c979);color:#122933;font:800 13px/1 Outfit,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;box-shadow:0 12px 32px rgba(240,201,121,.24);transition:transform .18s ease,filter .18s ease;}
#startup-screen button:hover{transform:translateY(-2px);filter:brightness(1.08);}
#startup-screen noscript{max-width:36ch;color:#ffe4a9;font:600 14px/1.5 Outfit,system-ui,sans-serif;}
#startup-screen[data-state=slow] .startup-status-box{border-color:rgba(255,217,114,.48);border-left-color:#ffd972;}
#startup-screen[data-state=slow] .startup-badge{color:#ffe296;}
#startup-screen[data-state=slow] .startup-status-box::after{background:#ffd972;box-shadow:0 0 14px 4px rgba(255,217,114,.32);}
#startup-screen[data-state=error] .startup-status-box{border-color:rgba(255,154,142,.54);border-left-color:#ff9a8e;}
#startup-screen[data-state=error] .startup-badge{color:#ffc2ba;}
#startup-screen[data-state=error] .startup-status-box::after{background:#ff9a8e;box-shadow:0 0 14px 4px rgba(255,154,142,.3);animation:none;}
#startup-screen[data-state=error] .startup-orbit{border-color:rgba(255,154,142,.24);animation:none;}
@keyframes ohana-nebula-drift{0%{transform:translate3d(0,0,0) scale(1);}100%{transform:translate3d(-4%,3%,0) scale(1.08);}}
@keyframes ohana-orbit-ccw{to{transform:rotate(-360deg) scaleY(.84);}}
@keyframes ohana-letter-float{0%,100%{transform:translateY(0);}50%{transform:translateY(-5px);}}
@keyframes ohana-core-breathe{0%,100%{transform:scale(.97);filter:brightness(.92);}50%{transform:scale(1.04);filter:brightness(1.12);}}
@keyframes ohana-orb-pulse{0%,100%{opacity:.62;scale:.86;}35%{opacity:1;scale:1.2;}}
@keyframes ohana-orb-ring{0%,62%,100%{opacity:.12;transform:scale(.78);}30%{opacity:.72;transform:scale(1.42);}}
@keyframes ohana-live-glow{0%,100%{opacity:.55;scale:.82;}50%{opacity:1;scale:1.15;}}
@media(max-width:760px){
  #startup-screen{padding:clamp(14px,4vw,28px);}
  #startup-screen .startup-content{width:min(580px,100%);min-height:auto;grid-template-columns:1fr;gap:clamp(8px,2vh,20px);}
  #startup-screen .startup-constellation{grid-row:1;width:min(66vw,340px);min-width:0;}
  #startup-screen .startup-copy{grid-row:2;justify-items:center;text-align:center;gap:clamp(11px,2vh,17px);}
  #startup-screen .startup-kicker{justify-content:center;gap:8px;}
  #startup-screen .startup-kicker b{font-size:8px;letter-spacing:.13em;}
  #startup-screen .startup-kicker span{width:20px;}
  #startup-screen .startup-brand{font-size:clamp(64px,17vw,92px);}
  #startup-screen .startup-tagline{font-size:clamp(14px,4vw,18px);}
  #startup-screen .startup-status-box{width:min(100%,390px);justify-items:center;padding:12px 15px;border-left:1px solid rgba(157,232,226,.25);border-top:2px solid #ffcf78;}
  #startup-screen .startup-status-box::after{top:9px;right:10px;width:6px;height:6px;}
  #startup-screen [role=status]{font-size:14px;}
  #startup-screen button{min-height:44px;}
}
@media(max-width:380px){
  #startup-screen .startup-content{gap:3px;}
  #startup-screen .startup-constellation{width:min(57vw,238px);}
  #startup-screen .startup-brand{font-size:62px;}
  #startup-screen .startup-copy{gap:10px;}
  #startup-screen .startup-status-box{padding:10px 12px;}
}
@media(max-height:620px) and (min-width:761px){
  #startup-screen .startup-content{min-height:0;grid-template-columns:minmax(0,1.08fr) minmax(260px,.92fr);gap:24px;}
  #startup-screen .startup-copy{gap:12px;}
  #startup-screen .startup-brand{font-size:clamp(74px,14vh,120px);}
  #startup-screen .startup-constellation{width:min(42vh,360px);min-width:250px;}
  #startup-screen .startup-status-box{padding:10px 14px;margin-top:2px;}
}
@media(max-height:500px) and (max-width:760px){
  #startup-screen{padding:10px 18px;}
  #startup-screen .startup-content{min-height:calc(100dvh - 20px);grid-template-columns:minmax(0,1fr) minmax(180px,.78fr);gap:8px;}
  #startup-screen .startup-constellation{grid-row:auto;grid-column:2;width:min(38vw,270px);}
  #startup-screen .startup-copy{grid-row:auto;grid-column:1;gap:8px;}
  #startup-screen .startup-brand{font-size:clamp(52px,12vh,72px);}
  #startup-screen .startup-tagline{font-size:clamp(12px,3vh,15px);}
  #startup-screen .startup-status-box{margin-top:0;padding:8px 11px;gap:5px;}
  #startup-screen [role=status]{font-size:12px;}
  #startup-screen .startup-nebula::before,#startup-screen .startup-nebula::after,
  #startup-screen .startup-brand span,#startup-screen .startup-orbit,
  #startup-screen .startup-core,#startup-screen .startup-family i,
  #startup-screen .startup-family i::after,#startup-screen .startup-status-box::after,
  #startup-screen [role=status]{animation:none!important;transition:none!important;}
  #startup-screen .startup-core{transform:none;filter:none;}
  #startup-screen .startup-family i{opacity:.88;scale:1;}
  #startup-screen .startup-family i::after{opacity:.34;transform:none;}
