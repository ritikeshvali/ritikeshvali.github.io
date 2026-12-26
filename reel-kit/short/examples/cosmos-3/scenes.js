/* Cosmos 3: the approved reference reel. Three jobs merge into one model; the robot arm carries a cup through every scene. */
/* robot world, 200x150 */
const KP=[[0,92,52],[.3,150,103],[.42,150,103],[.68,122,48],[.9,160,43],[1,160,43]];
function pose(p){p=cl(p);let i=0;while(i<KP.length-2&&p>KP[i+1][0])i++;const a=KP[i],b=KP[i+1],k=io((p-a[0])/(b[0]-a[0]));return[lp(a[1],b[1],k),lp(a[2],b[2],k)]}
function robot(p,o={}){const c=o.c||C.vi,[gx,gy]=pose(p),hx=gx,hy=gy-12,sx=38,sy=112,L=72;
  R(0,130,200,6,3,'#46527a');R(140,64,52,5,2,'#46527a');ctx.fillStyle='#46527a';ctx.fillRect(188,64,4,66);
  const held=p>.36,[cx,cy]=held?[gx,gy+8]:[150,111];if(!o.nocup){R(cx-9,cy,18,19,3,C.am);ctx.strokeStyle=C.am;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(cx+10,cy+9,5,-1.4,1.4);ctx.stroke()}
  const dx=hx-sx,dy=hy-sy,d=Math.min(2*L-.5,Math.hypot(dx,dy)),b=Math.atan2(dy,dx),a=Math.acos(d/(2*L)),ex=sx+L*Math.cos(b-a),ey=sy+L*Math.sin(b-a);
  R(sx-20,116,40,15,4,'#6b7799');ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=c;ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.stroke();ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(hx,hy);ctx.stroke();
  [[sx,sy,9],[ex,ey,8],[hx,hy,6]].forEach(([x,y,r])=>{ctx.fillStyle='#e9edf5';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r*.45,0,7);ctx.fill()});
  const g=p>.31?10.5:15;ctx.strokeStyle='#e9edf5';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(hx-g,gy+13);ctx.lineTo(hx-g,gy);ctx.lineTo(hx+g,gy);ctx.lineTo(hx+g,gy+13);ctx.moveTo(hx,hy);ctx.lineTo(hx,gy);ctx.stroke()}
function world(x,y,s,p,o){X(x,y,s,()=>{ctx.translate(-100,-75);robot(p,o)})}
function eye(c){ctx.strokeStyle=c;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-22,0);ctx.quadraticCurveTo(0,-22,22,0);ctx.quadraticCurveTo(0,22,-22,0);ctx.stroke();ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,7,0,7);ctx.fill()}
function clock(c){ctx.strokeStyle=c;ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-20,-14);ctx.lineTo(-4,0);ctx.lineTo(-20,14);ctx.moveTo(2,-14);ctx.lineTo(18,0);ctx.lineTo(2,14);ctx.stroke()}
function hand(c){ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-18,14);ctx.quadraticCurveTo(-8,-18,14,-10);ctx.stroke();ctx.beginPath();ctx.moveTo(22,-8);ctx.lineTo(8,-20);ctx.lineTo(8,1);ctx.fill()}
/* 2 movement is data */
function data(x,u){head('Movement is just more data',u);
  const Ls=[['words',C.mu,at('data','words')],['video',C.cy,at('data','video')],['sound',C.co,at('data','sound')],['movement',C.am,at('data','movement')]];
  Ls.forEach(([n,c,tt],i)=>{const y=228+i*84,on=x>tt-.1,mv=i===3;T(n,48,y+7,{a:'left',s:22,c:on?(mv?C.am:C.ink):C.mu});
    for(let q=0;q<5;q++){const f=((q/5)+(x*.33))%1,xx=lp(172,352,f),z=on?1:.35;A(z*Math.min(1,f*8)*Math.min(1,(1-f)*6),()=>X(xx,y,1,()=>{R(-15,-15,30,30,6,ca(c,on?.9:.4));ctx.strokeStyle=ctx.fillStyle=C.dk;ctx.lineWidth=2.6;ctx.lineCap='round';
      if(i===0)T('Aa',0,6,{s:16,c:C.dk});if(i===1){ctx.beginPath();ctx.moveTo(-5,-7);ctx.lineTo(7,0);ctx.lineTo(-5,7);ctx.fill()}if(i===2){ctx.beginPath();[-7,-2.5,2.5,7].forEach((d,j)=>{const h=[4,8,6,3][j];ctx.moveTo(d,-h);ctx.lineTo(d,h)});ctx.stroke()}if(mv)X(0,0,.42,()=>{hand(C.dk)})}))}
    if(mv&&on)A(.8*(1-sg(x,tt,.8)),()=>R(40,y-32,330,64,12,null,C.am,3))});
  const p=1+.03*Math.sin(x*9);X(432,354,p,()=>{R(-60,-150,120,300,18,C.vi);T('Cosmos',0,-6,{s:28,f:D,w:700,c:C.dk});T('3',0,32,{s:36,f:D,w:700,c:C.dk})});
  A(eo((x-at('data','like'))/.3),()=>T('all in one stream',250,566,{s:28,c:C.hl}))}
/* 3 modes */
function film(x,y,wd,p,al=1,q){A(al,()=>X(x,y,1,()=>{const h=wd*.82;R(-wd/2,-h/2,wd,h,12,'#0c1120',C.cy,3);ctx.save();ctx.beginPath();ctx.roundRect(-wd/2,-h/2,wd,h,12);ctx.clip();if(q)T('?',0,20,{s:60,c:C.ln});else X(0,2,wd/222,()=>{ctx.translate(-100,-78);robot(p)});ctx.restore();T('video',0,h/2+30,{s:23,c:C.cy})}))}
function path(x,y,wd,k,al=1,q){A(al,()=>X(x,y,1,()=>{const h=wd*.82;R(-wd/2,-h/2,wd,h,12,'#0c1120',C.am,3);if(q)T('?',0,20,{s:60,c:C.ln});else X(0,2,wd/222,()=>{ctx.translate(-100,-78);A(.3,()=>robot(k,{c:C.mu}));ctx.lineCap='round';ctx.lineWidth=7;ctx.strokeStyle=ca(C.am,.3);const d=(m)=>{ctx.beginPath();for(let i=0;i<=40*m;i++){const[a,b]=pose(i/40);i?ctx.lineTo(a,b+10):ctx.moveTo(a,b+10)}ctx.stroke()};d(1);ctx.strokeStyle=C.am;d(k);for(let i=0;i<=8;i++){const pp=i/8;if(pp<=k+.01){const[a,b]=pose(pp);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(a,b+10,5,0,7);ctx.fill()}}});T('move',0,h/2+30,{s:23,c:C.am})}))}
function mid(x,y,act){const p=1+.05*Math.sin(act*Math.PI);X(x,y,p,()=>{R(-39,-32,78,64,12,C.vi);T('Cosmos',0,-3,{s:18,c:C.dk,f:D,w:700});T('3',0,20,{s:22,c:C.dk,f:D,w:700})});}
function arr(x1,x2,y,k){if(k<=0)return;const e=lp(x1,x2,k);ctx.strokeStyle=ctx.fillStyle=C.ink;ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(e-6,y);ctx.stroke();ctx.beginPath();ctx.moveTo(e+3,y);ctx.lineTo(e-10,y-8);ctx.lineTo(e-10,y+8);ctx.fill()}
const LX=122,RX=418,MY=370,FW=164;
const gv=n=>at('modes','give',n);
function modes(x){const m=x<gv(1)-.1?0:x<gv(2)-.1?1:2,g=[gv(0),gv(1),gv(2)][m],p=[at('modes','predicts'),at('modes','works'),at('modes','plans')][m],end=[gv(1),gv(2),at('result','with')][m],u=x-g,out=x-p;
  const k=cl(out/Math.max(.7,end-p-.25)),i=eo((u+.1)/.3),ac=cl((x-p+.35)/.5);
  A(i,()=>{T(['Move in, video out','Video in, move out','Task in, both out'][m],CX,170,{s:40});
   if(m<2){(m?film:path)(LX,MY,FW,m?cl(u/1.1):cl((u)/.8));mid(CX,MY-12,ac);arr(LX+FW/2+6,CX-44,MY-12,eo((u-.25)/.3));arr(CX+44,RX-FW/2-6,MY-12,eo((out+.15)/.25));(m?path:film)(RX,MY,FW,k,1,out<0);
     A(sg(out,0,.3),()=>T(m?'what move caused this?':'what happens if I do this?',CX,560,{s:27,c:C.hl}))}
   else{X(CX,232,1,()=>{R(-168,-28,336,56,14,ca(C.hl,.16),C.hl,3);T('“put the cup on the shelf”',0,8,{s:25})});X(CX,304,1,()=>mid(0,0,ac));film(CX-92,446,164,k,1,out<0);path(CX+92,446,164,k,1,out<0);}
  })}
const JOBS=[['see',eye,C.cy],['predict',clock,C.co],['move',hand,C.am]];
/* three job tiles slide together (k 0..1) and become one model */
function merge(y,k,lit,sub){JOBS.forEach(([n,f,c],i)=>{const on=lit?lit(i):1,ox=lp(238+(i-1)*126,238,k);A(1-sg(k,.6,.4),()=>X(ox,y,on?1+.13*Math.sin(cl(on)*Math.PI):1,()=>{R(-56,-46,112,92,14,on?ca(c,.25):C.p,on?c:C.ln,3);X(0,-14,1,()=>f(on?c:C.mu));T(n,0,32,{s:22,c:on?C.ink:C.mu})}))});
  A(sg(k,.55,.45),()=>X(238,y,lp(.7,1,bk(k)),()=>{R(-170,-46,340,92,16,C.vi);T('Cosmos 3',0,sub?0:14,{s:sub?38:42,f:D,w:700,c:C.dk});if(sub)T(sub,0,30,{s:20,c:C.dk})}))}
const SCENES={
hook(x,u,p){const t=at('hook','this'),tt=['see','predict','move'].map(q=>at('hook',q));
  A(1-.9*cl(p),()=>world(238,408,1.22,x<t?.5*(1-Math.cos(x*1.15)):cl((x-t)/2.4)));
  merge(558,io((x-t+.1)/.6),i=>x>tt[i]-.08?Math.max(.001,(x-tt[i]+.08)/.4):0,'one model')},
data,modes,
result(x,u){head('Robot tasks finished, in simulation',u,C.ink,158,28);const t0=at('result','with'),t1=at('result','40%')-.35;world(238,300,.98,cl((x-t0)/Math.max(.5,t1-t0+.75)));
  bars(x,[['Cosmos 3',39.7,C.vi,t1,'40%','after robot training'],['Best rival (π0.5)',28.1,C.co,at('result','best')-.05,'28%']],{y:426,step:82,w:254})},
catch(x,u){head('Not ready for your kitchen',u,C.co);squares(x,120,48,at('catch','so'),at('catch','still'));note('60% of attempts still fail',x,at('catch','more')-.1,C.co)},
end(x,u){const n=at('end','now');A(eo(u/.25),()=>T('What took 3 models',CX,172,{s:40}));A(eo((x-n+.05)/.25),()=>mark('now takes 1',CX,229));world(238,378,1.22,cl((u-.2)/2.3));merge(532,io((x-n+.25)/.6))}
};
