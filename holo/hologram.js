/* ID NAVY — hologram.js
   Humanoid hologram untuk layar utama. WebGL 1 murni, tanpa pustaka luar, tanpa internet.
   Hanya tampilan: tidak menyentuh otak AI, pengenal suara, atau mesin suara.
   Antarmukanya sengaja sama dengan reaktor lama (NK.makeOrb):
     set(state) pulse(level) recolor() setPersona(nama) wake() error() effort(tingkat) setLite(bool)
   Geometri wajah: ICT-FaceKit (c) 2020 USC Institute for Creative Technologies, lisensi MIT (teks lengkap: LISENSI-WAJAH.txt). */
(function (NK) {
'use strict';
var D2R = Math.PI / 180, clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };

/* ------------------------------------------------------------------ shader */
var HEAD = '#ifdef GL_OES_standard_derivatives\n#extension GL_OES_standard_derivatives : enable\n#endif\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nfloat sq(float x){return x*x;}float pw(float x,float y){return pow(max(x,0.),y);}vec3 pw(vec3 x,vec3 y){return pow(max(x,vec3(0.)),y);}\n';
var COMMON = [
'uniform vec3 uCam,uAcc,uAcc2; uniform float uGlow,uTime,uExpo;',
'const vec3 LK=vec3(-.5013,.5651,.6563); const vec3 LR=vec3(.8586,.2995,-.4193); const vec3 LF=vec3(.6101,.0787,.7872); const vec3 LL=vec3(-.8944,.2,-.4);',
'float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
'float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}',
/* studio foto: kotak lampu besar kiri-atas, dua lampu strip belakang berwarna aksen */
'vec3 env(vec3 r,float g){float k=mix(.03,.55,g);vec3 c=mix(vec3(.012,.016,.024),vec3(.07,.10,.15),smoothstep(-.7,1.,r.y));',
' float a=dot(r,LK);vec3 u=normalize(cross(vec3(0,1,0),LK)),v=cross(LK,u);vec2 q=abs(vec2(dot(r,u),dot(r,v)));',
' float b=(1.-smoothstep(.30-k*.5,.30+k,q.x))*(1.-smoothstep(.42-k*.5,.42+k,q.y))*step(0.,a);c+=vec3(1.,.96,.90)*2.6*b*mix(1.,.45,g);',
' float s=exp(-sq((r.x-.80)/(.09+k*.6)))*smoothstep(.55,-.35,r.z)*smoothstep(-.8,.1,r.y);c+=uAcc*2.0*s*mix(1.,.4,g);',
' s=exp(-sq((r.x+.88)/(.07+k*.6)))*smoothstep(.4,-.3,r.z)*smoothstep(-.8,.1,r.y);c+=mix(uAcc,vec3(.8,.9,1.),.5)*1.3*s*mix(1.,.4,g);return c;}',
'float ggx(vec3 n,vec3 v,vec3 l,float a,float f0){vec3 h=normalize(v+l);float nl=max(dot(n,l),0.),nv=max(dot(n,v),.03),nh=max(dot(n,h),0.),lh=max(dot(l,h),0.);a*=a;float a2=a*a,d=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*d*d),k=a*.5;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k));float F=f0+(1.-f0)*pw(1.-lh,5.);return D*G*F*.25*nl;}',
'uniform vec3 uHue; uniform float uBuild,uPx,uFlick,uGain,uRed;',
'vec4 holo(vec3 c,vec3 N,vec3 V,vec3 P,float a){float l=1.-exp(-dot(c,vec3(.34,.50,.16))*uGain);float fr=pw(1.-min(abs(dot(N,V)),1.),2.4);vec3 hue=mix(uHue,vec3(1.,.22,.24),uRed),hi=mix(hue,vec3(1.),.72);',
' vec3 o=hue*(.030+l*.92)+hi*l*l*l*.55+hue*fr*.50;float w=mod(gl_FragCoord.y+uTime*7.*uPx,3.*uPx)/(3.*uPx);o*=.72+.42*smoothstep(.12,.5,w)*smoothstep(1.,.7,w);',
' float b=fract(P.y*.021-uTime*.085);o+=hue*(exp(-sq((b-.5)/.008))*.30+smoothstep(.30,.5,b)*step(b,.5)*.06);o*=uFlick;',
' if(uBuild<39.){float e=uBuild-P.y-(vn(P*1.1)-.5)*4.;if(e<0.)discard;o+=hi*exp(-e*1.9);}float k=clamp(.34+.50*l+fr*.30,0.,.94)*a;return vec4(clamp(o,0.,3.)*a,k);}',
'uniform vec4 uBa[4];float bay(vec3 p){float k=1.;for(int i=0;i<4;i++){float d=length((p-uBa[i].xyz)*vec3(1.,1.,.62));k*=1.-.60*step(.05,uBa[i].w)*(1.-smoothstep(uBa[i].w*.45,uBa[i].w+.01,d));}return k;}',
'vec3 tone(vec3 c){c*=uExpo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pw(clamp(c,0.,1.),vec3(1./2.2));}',
'vec3 bump(vec3 p,vec3 n,float h,float s){\n#ifdef GL_OES_standard_derivatives\nvec3 sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-s*g+n*1e-7);\n#else\nreturn n;\n#endif\n}',
'float px(float w){\n#ifdef GL_OES_standard_derivatives\nreturn max(fwidth(w),1e-4);\n#else\nreturn .03;\n#endif\n}',
/* garis halus: 1 tepat di garis, lebar w (cm), selalu mulus di layar kecil */
'float ln(float d,float w){float a=px(d);return (1.-smoothstep(w-a*.5,w+a,abs(d)))*min(1.,w*2./a);}',
''].join('\n');
var SHELL = [ /* garis rambut di ruang acuan: >0 berarti berambut (cm dari tepi) */
'uniform float uStyle;','float edge(float y){float z=-2.6;z+=.7*smoothstep(-1.,3.6,y);z+=4.9*smoothstep(4.3,5.5,y);z+=1.3*smoothstep(5.8,8.2,y);z+=3.7*smoothstep(8.3,10.9,y);return z;}',
'float shell(vec3 r){float e=edge(r.y),d=(edge(r.y+.05)-e)/.05;float s=(e-r.z)/sqrt(1.+d*d)+mix(.25,.75,uStyle)*smoothstep(5.,9.,r.y);float nape=(r.y+4.6-.05*r.x*r.x)*.9;s=min(s,nape);s=min(s,(r.y-5.0+.12*(r.z-.8)*(r.z-.8))*.8);float sb=min(min(mix(-.10,.95,smoothstep(1.4,5.2,r.y))-abs(r.z-3.2-.1*(r.y-3.)),r.y-1.6),6.4-r.y);return max(s,sb*.9-uStyle*9.);}',
'float disc(vec3 r){return length(vec2(r.z+4.3,r.y-2.6))+50.*step(abs(r.x),4.);}',''].join('\n');
var ROT = [
'invariant gl_Position;',
'uniform mat4 uVP; uniform vec3 uHead; uniform vec3 uSway; const vec3 PIV=vec3(0.,-7.,-1.);',
'uniform float uTm,uGli,uZb;',
'vec4 out_(vec3 p){float q=floor(p.y*.85+floor(uTm*11.)*3.7),h=fract(sin(q*12.9898)*43758.5453);p.x+=uGli*step(.80,h)*(fract(h*57.3)-.5)*7.;vec4 g=uVP*vec4(p,1.);g.z-=uZb*g.w;return g;}',
'vec3 rot(vec3 p,vec3 a){float c=cos(a.z),s=sin(a.z);p.xy=mat2(c,s,-s,c)*p.xy;c=cos(a.x);s=sin(a.x);p.yz=mat2(c,s,-s,c)*p.yz;c=cos(a.y);s=sin(a.y);p.xz=mat2(c,-s,s,c)*p.xz;return p;}',''].join('\n');

var SKIN_VS = 'precision highp float;\n' + ROT + SHELL + [
'attribute vec3 aP,aN,aR; attribute vec2 aU; attribute vec4 aA; uniform float uRB,uMat; uniform vec3 uNeck;',
'varying vec3 vP,vN,vR,vO; varying vec2 vU; varying vec4 vA;',
'void main(){vec3 r=aR*uRB;float w=smoothstep(-11.5,-3.5,r.y);vec3 p=aP;vO=aP;if(uMat<.5){float d=disc(r);p+=aN*.16*(1.-smoothstep(1.35,1.75,d));float k=smoothstep(-8.,-10.2,p.y);vec2 q=vec2(p.x/uNeck.x,(p.z+.25)/(p.z>0.?uNeck.y:uNeck.z));float e=length(q);p.xz=mix(p.xz,(p.xz+vec2(0.,.25))/max(e,1.)-vec2(0.,.25),k);}',
'vec3 a=uHead*w;p=rot(p-PIV,a)+PIV+uSway*w;vN=rot(aN,a);vP=p;vR=r;vU=aU/4096.;vA=aA;gl_Position=out_(p);}'].join('\n');
var SKIN_FS = HEAD + COMMON + SHELL + [
'varying vec3 vP,vN,vR,vO; varying vec2 vU; varying vec4 vA; uniform sampler2D uAlb,uMsk; uniform vec3 uBase,uShA,uShB,uHair; uniform float uMat,uMouth,uCut,uShR,uDetail;',
'vec3 lin(vec3 c){return pw(c,vec3(2.2));}',
'void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);vec4 A=vA;float ao=A.x*A.x*.6+A.x*.4;vec3 col;',
'if(uMat>1.5&&uMat<2.5||uMat>.5&&uMat<1.5){float gg=uMat<1.5?0.:clamp(uMouth-1.,0.,1.);vec3 c=uMat<1.5?vec3(.20,.045,.04):mix(vec3(.42,.12,.11),vec3(.62,.46,.42),gg);float k=.06+.94*(uMat<1.5?min(uMouth,1.):uMouth);col=c*(.10+.9*max(dot(N,LK)*.5+.5,0.))*mix(ao,.5+.5*ao,gg)*k*1.3+ggx(N,V,LK,.45,.04)*ao*uMouth*.8;gl_FragColor=holo(col,N,V,vP,1.);return;}',
'if(uMat>2.5){float k=.05+.95*uMouth;float gg=clamp(uMouth-1.,0.,1.);vec3 c=mix(vec3(.74,.66,.54),vec3(.95,.92,.86),gg);col=c*(.16+1.25*max(dot(N,LK)*.5+.5,0.))*mix(ao*.85+.10,.42+ao*.55,gg)*k+ggx(N,V,LK,.34,.05)*ao*uMouth*1.2;gl_FragColor=holo(col*.9,N,V,vP,1.);return;}',
'if(vP.y<uCut-.13*vP.z)discard;',
'float s=shell(vR),ear=smoothstep(7.75,8.0,abs(vR.x))*step(-2.0,vR.z)*step(vR.y,4.75);float rd=disc(vR);float m=1.-smoothstep(1.52,1.52+min(px(rd),.1),rd);',
'vec3 hem=mix(vec3(.030,.036,.050),vec3(.115,.140,.185),N.y*.5+.5);',
'vec3 cs=vec3(0.),ch=vec3(0.);',
'if(m<.999){', /* ------------- kulit */
' float isF=step(.0005,vU.x+vU.y);vec3 al=mix(uBase,lin(texture2D(uAlb,vec2(vU.x,1.-vU.y)).rgb),isF);vec3 mk=texture2D(uMsk,vec2(vU.x,1.-vU.y)).rgb*isF;float lip=mk.r,hair=mk.g;',
' float hp=0.;if(uDetail>.5){hp=vn(vR*13.)*.55+vn(vR*27.)*.45;hp+=(1.-lip)*.35*vn(vR*vec3(6.,9.,6.));}',
' vec3 n=bump(vP,N,hp,.0135*(1.-hair*.5)*(1.+lip*.4));',
' al*=1.-.10*(1.-hp)*uDetail;',
' float kd=dot(n,LK),ks=dot(N,LK);float vis=A.y;vec3 wr=vec3(.34,.16,.10);',
' vec3 df=clamp((mix(vec3(ks),vec3(kd),vec3(.45,.75,.9))+wr)/(1.+wr),0.,1.);df=df*df*(1.3-.3*df);vec3 vc=pw(vec3(max(vis,.001)),vec3(.80,1.0,1.08));',
' cs=al*vec3(1.,.93,.84)*2.55*df*vc;',
' float fr=max(dot(N,LR)+.18,0.)/1.18;vec3 RL=mix(uAcc,vec3(.85,.92,1.),.72);cs+=al*RL*2.0*fr*pw(max(A.z,.001),.8);',
' fr=max(dot(N,LL)+.12,0.)/1.12;cs+=al*RL*1.0*fr*A.x;',
' cs+=al*vec3(.62,.78,1.)*.34*max(dot(N,LF)*.6+.4,0.)*A.w*A.x;',
' vec3 aoc=pw(vec3(ao),vec3(.70,1.,1.12));cs+=al*hem*aoc*1.5;',
' float th=pw(max(dot(-V,LR)*.5+.5,0.),3.)*smoothstep(6.8,9.,abs(vR.x));cs+=vec3(.85,.16,.08)*th*.35*A.x;',
' float oil=.75+.55*exp(-(vR.x*vR.x/5.+sq(vR.y-6.5)/22.))+lip*.9;float ro=mix(mix(.50,.44,uDetail),.33,lip);',
' float sp=(ggx(n,V,LK,ro,.028)*.75+ggx(n,V,LK,ro*.62,.028)*.30)*vis*2.7+ggx(n,V,LF,.5,.028)*.4*A.w;',
' cs+=sp*oil*(1.-hair*.6)*vec3(1.,.97,.93);cs+=ggx(n,V,LR,.42,.028)*RL*2.8*A.z+ggx(n,V,LL,.45,.028)*RL*1.5*A.x;',
' float fz=pw(1.-max(dot(N,V),0.),4.);cs+=al*fz*.30*mix(vec3(.6,.7,.9),uAcc,.5)*A.x;',
' if(s>-.52){float ns=vn(vR*vec3(5.,5.,5.))-.5,hb=smoothstep(-.15,.75,s+ns*.7);cs=mix(cs,uHair*(.35+1.1*max(kd,0.)*vis)*ao*1.2+cs*.10,hb*.90);}cs*=1.-.75*exp(-sq((rd-1.60)/.10));float js=vR.z-(3.9+.42*(vR.y-2.)+.05*pw(max(-vR.y+1.,0.),1.6));cs*=1.-.30*ln(js,.035)*smoothstep(1.9,.8,vR.y)*smoothstep(-6.4,-4.,vR.y)*step(4.,abs(vR.x))*(1.-ear);', /* celah gelap ke cangkang */
'}',
'if(m>.001){', /* ------------- cangkang */
' float hh=-exp(-sq((rd-1.05)/.09))-exp(-sq((rd-.50)/.07))*.8;vec3 n=bump(vP,N,hh,.10);float dk=1.-smoothstep(1.02,1.07,rd);vec3 al=mix(uShB,uShA,dk);float ro=mix(.26,uShR,dk);',
' float nv=max(dot(n,V),0.),F=.06+.94*pw(1.-nv,5.);ch=al*(2.3*max(dot(n,LK),0.)*A.y+uAcc*1.6*max(dot(n,LR),0.)*A.z+uAcc*.8*max(dot(n,LL),0.)*A.x+hem*1.6*ao)+env(reflect(-V,n),ro)*(F+.10)*mix(.4,1.,A.x);',
' float an=atan(vR.y-2.6,vR.z+4.3);ch+=uAcc2*uGlow*(exp(-sq((rd-1.05)/.05))*2.4+exp(-sq((rd-1.05)/.28))*.12+(1.-smoothstep(.13,.20,rd))*2.2+exp(-sq((rd-.78)/.05))*step(.5,fract(an*1.9099+uTime*.12))*1.1);',
'}',
'col=mix(cs,ch,m)*bay(vP);gl_FragColor=holo(col,N,V,vP,1.);}'].join('\n');

var EYE_VS = 'precision highp float;\n' + ROT + [
'attribute vec3 aP; uniform vec4 uEye; uniform vec2 uGaze; varying vec3 vP,vL,vG,vO;',
'vec3 gz(vec3 p){float c=cos(uGaze.x),s=sin(uGaze.x);p.yz=mat2(c,s,-s,c)*p.yz;c=cos(uGaze.y);s=sin(uGaze.y);p.xz=mat2(c,-s,s,c)*p.xz;return p;}',
'void main(){float k=1.+.045*smoothstep(.905,.97,aP.z);vec3 l=gz(aP);vL=aP;vO=l;vec3 p=uEye.xyz+l*uEye.w*k*.992;p=rot(p-PIV,uHead)+PIV+uSway;vP=p;vG=rot(l,uHead);gl_Position=out_(p);}'].join('\n');
var EYE_FS = HEAD + COMMON + [
'varying vec3 vP,vL,vG,vO; uniform vec3 uIris,uAx,uAy,uAz; uniform float uPupil,uLid,uSide;',
'void main(){vec3 V=normalize(uCam-vP),N=normalize(vG);vec3 Lk=vec3(dot(LK,uAx),dot(LK,uAy),dot(LK,uAz));vec3 v=vec3(dot(V,uAx),dot(V,uAy),dot(V,uAz));',
'vec3 l=normalize(vL);float r=length(l.xy)*step(0.,l.z)+2.*step(l.z,0.);float IR=.372;',
'vec2 q=l.xy-v.xy/max(v.z,.3)*.055*(1.-smoothstep(IR*.6,IR,r));float ri=length(q)/IR,an=atan(q.y,q.x);',
'float fb=vn(vec3(cos(an)*9.,sin(an)*9.,ri*2.2))*.6+vn(vec3(cos(an)*22.,sin(an)*22.,ri*3.+4.))*.4;',
'vec3 ir=uIris*(.35+1.35*fb);ir=mix(ir,uIris*vec3(1.5,1.25,1.0),(1.-smoothstep(.34,.62,ri+fb*.12))*.55);ir*=1.-.78*smoothstep(.76,1.02,ri);',
'ir*=.55+1.5*max(dot(normalize(vec3(-q*1.8,.7)),Lk),0.);',
'ir+=uAcc2*uGlow*.13*exp(-sq((ri-.70)/.05))*(.55+.45*step(.5,fract(an*3.8197+uTime*.05)));',
'float pu=smoothstep(uPupil-.035,uPupil+.035,ri);ir*=pu;',
'vec3 sc=vec3(.56,.51,.48);sc=mix(sc,vec3(.62,.33,.28),smoothstep(.45,.95,abs(vO.x))*.65);float vv=vn(vec3(l.xy*vec2(9.,26.),1.));sc*=1.-.12*smoothstep(.62,.8,vv)*smoothstep(.4,.7,r);',
'float im=1.-smoothstep(IR-.030,IR+.022,r);vec3 al=mix(sc,ir,im);',
/* bayangan kelopak mata */
'float up=vO.y-uLid;float oc=mix(.10,1.,smoothstep(.06,-.34,up));oc*=mix(.30,1.,smoothstep(.98,.55,abs(vO.x+uSide*.03)));oc*=mix(.55,1.,smoothstep(-.42,-.18,vO.y));',
'float d=max(dot(N,LK)*.75+.25,0.);vec3 col=al*(vec3(1.,.95,.88)*1.75*d+vec3(.10,.12,.16)+uAcc*.35*max(dot(N,LR)+.3,0.))*oc;',
'vec3 n=N;if(r<.46){vec3 b=normalize(vec3(l.xy*1.55,sqrt(max(1.-dot(l.xy*1.55,l.xy*1.55),.05))));n=normalize(mix(b,l,smoothstep(.36,.46,r)));n=n.x*uAx+n.y*uAy+n.z*uAz;}',
'vec3 R=reflect(-V,n);float F=.025+.975*pw(1.-max(dot(n,V),0.),5.);',
'col+=vec3(1.)*im*uGlow*(exp(-sq((ri-.74)/.13))*.95+exp(-sq((ri-.50)/.05))*.5)*(.4+.6*oc);float w=smoothstep(.965,.985,dot(R,normalize(vec3(-.36,.52,.78))));vec2 gq=vec2(R.x+.36,R.y-.50);float cross_=smoothstep(.006,.014,abs(gq.x))*smoothstep(.006,.014,abs(gq.y));',
'float spec=smoothstep(.18,.15,abs(gq.x))*smoothstep(.17,.14,abs(gq.y))*step(0.,R.z)*cross_;',
'col+=vec3(1.,.98,.95)*spec*1.5*smoothstep(.02,-.10,up)+env(R,.12)*F*oc*1.6;col+=uAcc*.9*smoothstep(.10,.07,abs(R.x-.62))*smoothstep(.34,.28,abs(R.y))*step(0.,R.z)*.35*oc;',
'gl_FragColor=holo(col,N,V,vP,1.);}'].join('\n');

var LASH_FS = HEAD + COMMON + [
'varying vec3 vP,vN,vR,vO; varying vec2 vU; varying vec4 vA; uniform float uLashK;',
'float hs(float x){return fract(sin(x*91.7)*437.5);}',
'void main(){float t=vU.y,low=step(7.,vU.x),s=vU.x-low*8.;float f=mix(15.,11.,low);float x=s*f+(t*t)*.8*sign(s-3.);float c=floor(x),j=hs(c+low*50.);float u=abs(fract(x)-.5-(j-.5)*.5);',
'float len=(.52+.30*hs(c+7.))*mix(1.,.55,low);float w=.30*(1.-t/len);float a=smoothstep(w+.10,w-.06,u)*step(t,len)*mix(.92,.26,low)*uLashK;a=max(a,smoothstep(.10,.0,t)*mix(.85,.05,low)*uLashK);',
'if(a<.02)discard;vec3 c0=vec3(.012,.008,.007);vec4 z=holo(c0,normalize(vN),vec3(0.,0.,1.),vP,a);gl_FragColor=vec4(z.rgb*.12,a*.85);}'].join('\n');

/* rambut: lapisan tipis bertumpuk (cepak) atau helai tersisir ke cepol */
var HAIR_VS = 'precision highp float;\n' + ROT + SHELL + [
'attribute vec3 aP,aN,aR; attribute vec4 aA; uniform float uRB,uH,uBun; varying vec3 vP,vN,vR,vT; varying vec4 vA; varying float vS,vL;',
'void main(){vec3 r,p,n=aN,t;float s;if(uBun>.5){r=aR;p=aP;s=3.;vL=1.;t=normalize(cross(n,vec3(.25,.2,1.))+n*.02);p+=n*uH*.25;}else{r=aR*uRB;p=aP;s=shell(r);',
' if(uStyle<.5){float top=smoothstep(5.2,10.8,r.y);vL=mix(.16,.85,top)*mix(.35,1.,smoothstep(0.,1.6,s));vec3 c=normalize(vec3(r.x*.10,.55,.55+.3*top));t=normalize(n+(c-n*dot(c,n))*.95*uH);p+=n*vL*uH*(1.-.28*uH)+(c-n*dot(c,n))*vL*uH*uH*.55;}',
' else{vec3 B=vec3(0.,3.2,-9.8);vec3 q=r-B;vec3 ax=vec3(0.,0.,-1.);t=ax-n*dot(ax,n)+vec3(0.,-.0,0.);t=normalize(t+vec3(0.,.001,0.));vL=.62*smoothstep(-.1,2.2,s)+.05;p+=n*(vL*(.82+.18*uH));}}',
' float d=disc(r);if(uBun<.5&&d<2.4)s=min(s,(d-1.62)*1.4);vS=s;vR=r;vec3 a=uHead*(uBun>.5?1.:smoothstep(-11.5,-3.5,r.y));p=rot(p-PIV,a)+PIV+uSway*(uBun>.5?1.:smoothstep(-11.5,-3.5,r.y));vP=p;vN=rot(n,a);vT=rot(t,a);vA=aA;gl_Position=out_(p);}'].join('\n');
var HAIR_FS = HEAD + COMMON + [
'varying vec3 vP,vN,vR,vT; varying vec4 vA; varying float vS,vL; uniform float uH,uStyle,uBun; uniform vec3 uHair;',
'void main(){if(vS<-.12)discard;float a,tone_,sh;vec3 N=normalize(vN),V=normalize(uCam-vP),T=normalize(vT);',
'if(uStyle<.5){vec3 q=(vR-vT*uH*.0)*vec3(13.,13.,13.);float n1=vn(q),n2=vn(q*2.1+7.);float cl=vn(vR*2.3);float h=n1*.62+n2*.38;h=h*.95+cl*.28;float lim=mix(.34,.80,uH*uH*.6+uH*.4)+.42*(1.-smoothstep(-.12,.9,vS+(cl-.5)*.5));a=smoothstep(lim-.12,lim+.12,h);tone_=.55+.9*n2;sh=(n1-.5)*.5;}',
'else{float f,l;if(uBun>.5){f=atan(vR.y-3.2,vR.x)*2.2+length(vR.xy-vec2(0.,3.2))*2.6;l=0.;}else{vec2 q=vR.xy-vec2(0.,3.2);f=atan(q.x,q.y)*7.2;l=vR.z*.16;}float n1=vn(vec3(f*7.,l,1.)),n2=vn(vec3(f*17.,l*1.6,5.)),n3=vn(vec3(f*1.7,l,9.));tone_=.40+.75*n2+.45*n1;sh=(n1-.5)*.55+(n3-.5)*.5;a=mix(1.,smoothstep(uH*.75,uH*.75+.25,n1*.5+n2*.6),step(.01,uH));a*=smoothstep(-.12,.95,vS+(n2-.5)*.34+(n1-.5)*.26);}',
'if(a<.03)discard;float dp=mix(.30,1.,uStyle<.5?uH:.55+.45*uH);T=normalize(T+N*sh*.55);',
'float ao=vA.x*dp;vec3 c=uHair*tone_*(vec3(1.,.95,.88)*2.3*(max(dot(N,LK)*.75+.25,0.))*vA.y+mix(uAcc,vec3(1.),.65)*1.5*max(dot(N,LR)+.05,0.)+vec3(.12,.15,.2)*1.4)*ao;',
'vec3 h=normalize(LK+V);float th=dot(T,h),k1=pw(max(1.-th*th,0.),uStyle<.5?28.:60.);float sw=max(dot(N,LK)+.25,0.)*vA.y;c+=vec3(.92,.93,1.)*k1*.16*sw*ao*tone_;c+=(uHair*7.+.02)*pw(max(1.-sq(dot(T,normalize(h+N*.18))),0.),12.)*.20*sw*ao*tone_;',
'h=normalize(LR+V);th=dot(T,h);c+=mix(uAcc,vec3(1.),.6)*pw(max(1.-th*th,0.),9.)*.13*max(dot(N,LR)+.12,0.)*dp*tone_;h=normalize(LL+V);th=dot(T,h);c+=mix(uAcc,vec3(1.),.6)*pw(max(1.-th*th,0.),9.)*.10*max(dot(N,LL)+.12,0.)*dp*tone_;',
'float fz=pw(1.-max(dot(N,V),0.),3.);a*=1.-.30*fz*uH*uStyle;c*=1.-.45*fz*(1.-uStyle);gl_FragColor=holo(c,N,V,vP,a);}'].join('\n');

var SUIT_VS = 'precision highp float;\n' + [
ROT,'uniform float uBreath; uniform vec2 uBahu; attribute vec3 aP,aN; attribute vec2 aU; attribute vec4 aA; varying vec3 vP,vN; varying vec2 vU; varying vec4 vA;',
'void main(){vec3 p=aP*45.;float w=smoothstep(-13.,-20.,p.y);p.y+=uBreath*.16*w+(p.x<0.?uBahu.x:uBahu.y)*smoothstep(7.,17.,abs(p.x));p.z+=uBreath*.22*w*step(0.,p.z);vP=p;vN=aN;vU=aU;vA=aA;gl_Position=out_(p);}'].join('\n');
var SUIT_FS = HEAD + COMMON + [
'varying vec3 vP,vN; varying vec2 vU; varying vec4 vA; uniform vec3 uSuA,uSuB,uTrim; uniform float uDetail,uFade;',
'void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.&&vU.x<1.6)N=-N;float ax=abs(vP.x),front=step(0.,vP.z);float y=vP.y;vec4 A=vA;',
'float col_=1.-smoothstep(4.95,5.05,vU.x);', /* kerah tegak */
'float yoke=(y+16.6)+.10*ax-.004*ax*ax;float pl=(ax-1.55)*front;float sh=ax-(15.2+.20*(y+18.));',
'float gA=sh*step(6.,vU.x);float gB=(yoke)*step(0.,-gA);float gC=pl*(1.-step(0.,yoke)*0.);',
'float h=-exp(-sq(gA/.24))*1.3-exp(-sq(gB/.20))*step(gA,0.)-exp(-sq(gC/.17))*front*step(gA,0.)-exp(-sq((vU.x-5.)/.16));',
'float plate=step(0.,gA);float wv=0.;if(uDetail>.5){vec2 w=vec2(vP.x+vP.z*.7,y)*9.;wv=sin(w.x)*sin(w.y)*(1.-plate)*(1.-col_*.0);}',
'float cal=1.-smoothstep(5.35,5.5,vU.x)*(1.-smoothstep(7.2,7.6,vU.x));h*=cal;float fw=px(vP.x*9.);wv*=1.-smoothstep(.8,2.2,fw);vec3 n=bump(vP,N,h+wv*.012,.13);',
'vec3 al=mix(uSuA,uSuB,plate);float ro=mix(.62,.30,plate);float ao=A.x;',
'float g=max(max(ln(gA,.07)*step(6.,vU.x),ln(gB,.05)*step(gA,0.)),max(ln(gC,.045)*front*step(gA,0.),ln(vU.x-5.,.07)))*cal;',
'vec3 c=al*(vec3(1.,.95,.88)*2.3*max(dot(n,LK)*.9+.1,0.)*A.y+uAcc*1.8*max(dot(n,LR),0.)*A.z+uAcc*.8*max(dot(n,LL),0.)*ao+mix(vec3(.03,.036,.05),vec3(.11,.14,.19),n.y*.5+.5)*1.6*ao+.22*max(dot(n,LF),0.)*A.w);',
'float F=.04+.96*pw(1.-max(dot(n,V),0.),5.);c+=env(reflect(-V,n),ro)*F*mix(.5,1.3,plate)*ao;c*=1.-.8*g;',
/* tepi kerah logam halus + lencana mata angin menyala di dada */
'float tr=ln(vU.x-1.75,.42)*(1.-step(4.,vU.x));vec3 tm=uTrim*(.5+2.*max(dot(n,LK),0.)*A.y)+env(reflect(-V,n),.25)*uTrim*1.2;c=mix(c,tm*ao,tr);',
'vec2 b=vec2(vP.x-6.4,y+22.2);float rb=length(b);if(vP.z>90.){float an=atan(b.y,b.x);float ring=ln(rb-1.25,.055)+ln(rb-.92,.028);float st=0.;vec2 ab=abs(b);st=smoothstep(.03,-.03,ab.x*3.6+ab.y-.80)+smoothstep(.03,-.03,ab.y*3.6+ab.x-.80);float tk=ln(rb-1.09,.10)*step(.86,abs(cos(an*4.)));c+=uAcc2*uGlow*(ring*1.5+min(st,1.)*1.7+tk*.8+exp(-rb*rb*.55)*.10);}',
'c+=uAcc2*uGlow*(ln(gA-.02,.035)*.9+exp(-sq(gA/.5))*.05)*step(6.,vU.x)*smoothstep(-27.,-19.,y);',
'float a=smoothstep(-uFade,-uFade+8.,y);gl_FragColor=holo(c*bay(vP),N,V,vP,a);}'].join('\n');

/* kedalaman saja: hanya bagian yang menentukan ada-tidaknya permukaan, tanpa pewarnaan */
var DEPTH_FS = HEAD + 'float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}varying vec3 vP;uniform float uBuild,uCutZ;void main(){if(vP.y<uCutZ-.13*vP.z)discard;if(uBuild<39.&&uBuild-vP.y-(vn(vP*1.1)-.5)*4.<0.)discard;gl_FragColor=vec4(0.);}';
/* tangan dan lengan: cahaya yang sama dengan wajah dan jas. vU = (0 kulit / 1 kain, bayangan rongga, jarak dari pergelangan, sudut) */
var ARM_VS = 'precision highp float;\n' + ROT + 'attribute vec3 aP,aN;attribute vec4 aU;varying vec3 vP,vN;varying vec4 vU;void main(){vP=aP;vN=aN;vU=aU;gl_Position=out_(aP);}';
var ARM_A = 'float pudar(){return vU.x<.5?smoothstep(-26.5,-21.,vP.y):smoothstep(-25.5,-17.,vP.y)*clamp(vU.x-1.,0.,1.);}';
var ARM_FS = HEAD + COMMON + ['varying vec3 vP,vN;varying vec4 vU;uniform vec3 uBase;uniform float uDetail;', ARM_A,
'void main(){float a=pudar();if(a<.02)discard;vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float ao=vU.y;vec3 c;vec3 RL=mix(uAcc,vec3(.85,.92,1.),.72);',
'if(vU.x<.5){float hp=vn(vP*5.)*.6+vn(vP*11.)*.4;vec3 n=bump(vP,N,hp,.02*uDetail);vec3 al=uBase*vec3(1.,.93,.84);float kd=dot(n,LK);float df=clamp((kd+.22)/1.22,0.,1.);',
' c=al*2.35*df*df*(1.3-.3*df)*ao+al*RL*2.0*max(dot(N,LR)+.18,0.)*.85*ao+al*RL*1.0*max(dot(N,LL)+.12,0.)*.9*ao+al*vec3(.62,.78,1.)*.40*max(dot(N,LF)*.6+.4,0.)*ao+al*mix(vec3(.03,.036,.05),vec3(.115,.14,.185),N.y*.5+.5)*1.5*ao;',
' c+=ggx(n,V,LK,.46,.03)*ao*1.9+ggx(n,V,LR,.44,.03)*RL*2.2*ao+ggx(n,V,LL,.46,.03)*RL*1.2*ao;c+=al*pw(1.-max(dot(N,V),0.),4.)*.4;c*=mix(.55,1.,smoothstep(-1.5,2.5,vU.z));}',
'else{float s=vU.z,f=0.;if(uDetail>.5){f=vn(vec3(vP.x*.42,vP.y*.42,vP.z*.42)+vec3(0.,s*.38,0.))*.9+vn(vP*.95)*.35;}float cuff=smoothstep(3.3,3.1,s);float h=f*(1.-cuff)*smoothstep(3.2,8.,s)-exp(-sq((s-3.2)/.16))*.7;vec3 n=bump(vP,N,h,.55);',
' float seam=abs(fract(vU.w/3.14159265)-.5)*3.14159*4.6;vec3 al=mix(vec3(.052),vec3(.15),cuff);float ro=mix(.60,.30,cuff);float g=max(ln(s-3.2,.07),ln(seam,.05)*(1.-cuff));',
' c=al*(vec3(1.,.95,.88)*2.3*max(dot(n,LK)*.9+.1,0.)+uAcc*1.8*max(dot(n,LR),0.)+uAcc*.8*max(dot(n,LL),0.)+mix(vec3(.03,.036,.05),vec3(.11,.14,.19),n.y*.5+.5)*1.6+.22*max(dot(n,LF),0.))*ao;float F=.04+.96*pw(1.-max(dot(n,V),0.),5.);c+=env(reflect(-V,n),ro)*F*mix(.5,1.2,cuff)*ao;c*=1.-.75*g;',
' c+=uAcc2*uGlow*(ln(s-1.7,.09)*1.5+exp(-sq((s-1.7)/.42))*.16)*step(.9,ao)*step(0.,s);}',
'vec4 z=holo(c,N,V,vP,a);z.a=max(z.a,.95*a);gl_FragColor=z;}'].join('\n');
var ARMW_FS = HEAD + 'varying vec3 vP,vN;varying vec4 vU;uniform vec3 uCam,uHue;uniform float uBuild,uWire,uRed,uTime;' + ARM_A + 'void main(){float e=uBuild-vP.y;if(e<-2.)discard;vec3 V=normalize(uCam-vP);float side=smoothstep(.95,.40,abs(dot(normalize(vN),V)));float s=smoothstep(.985,1.,sin(vP.y*.32-uTime*1.6));float a=((.10+.22*side)+s*.20)*uWire*pudar();a+=smoothstep(4.,0.,abs(e))*.6;gl_FragColor=vec4(mix(uHue,vec3(1.,.22,.24),uRed)*a,0.);}';
/* rangka kawat, awan titik, jaring saraf, cincin, berkas proyektor, pendar */
var WIRE_FS = HEAD + 'varying vec3 vP,vN,vR,vO;varying vec2 vU;varying vec4 vA;uniform vec3 uCam,uHue;uniform float uBuild,uWire,uRed,uCut,uTime;void main(){if(vP.y<uCut-.13*vP.z)discard;float e=uBuild-vP.y;if(e<-2.)discard;vec3 V=normalize(uCam-vP);float side=smoothstep(.95,.45,abs(dot(normalize(vN),V)));float face=smoothstep(5.5,9.5,vR.z)*smoothstep(-7.,-3.,vR.y)*smoothstep(9.,7.5,vR.y);float s=smoothstep(.985,1.,sin(vP.y*.32-uTime*1.6));float a=(.09+.20*side)*mix(1.,.30,face)+s*.22;a*=uWire;a+=smoothstep(4.,0.,abs(e))*.6;vec3 h=mix(uHue,vec3(1.,.22,.24),uRed);gl_FragColor=vec4(h*a,0.);}';
var PT_VS = 'precision highp float;\n' + ROT + 'attribute vec3 aP,aN,aR;uniform float uRB,uBuild,uSc,uDot,uBase,uFar;varying float vK;float hh(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.545);}void main(){vec3 r=aR*uRB;float s=hh(floor(r*61.));float w=smoothstep(-11.5,-3.5,r.y);vec3 p=rot(aP-PIV,uHead*w)+PIV+uSway*w,n=rot(aN,uHead*w);float e=uBuild-p.y,k=clamp(-e/16.+(s-.5)*.5,0.,1.);k=e>0.?0.:k*k*(3.-2.*k);float an=s*6.283+uTm*(1.+s)*1.6,rr=mix(12.,1.,k)*(.5+s);vec3 q=vec3(cos(an)*rr,mix(p.y-6.,uBase,k),sin(an)*rr);vK=(1.-k)*(e>0.?.55*(1.-.85*smoothstep(4.,8.,r.z)*smoothstep(-8.,-5.,r.y)):1.5);p=mix(p,q,k);float bk=smoothstep(-2.,8.,r.y)*smoothstep(8.5,1.,r.z);float sc=uSc*bk*(.25+.75*s);float t=uTm*(.5+s);p+=(n*(.6+s*5.5)+vec3(sin(t+s*40.),cos(t*.8+s*17.),sin(t*.7+s*9.))*1.3)*sc;p+=n*.25;vK*=.45+sc*1.5+.35*sin(uTm*3.+s*50.);gl_Position=out_(p);gl_PointSize=uDot*(.7+s*.9+sc*.8)*uFar/gl_Position.w;}';
var PT_FS = HEAD + 'varying float vK;uniform vec3 uHue;uniform float uRed;void main(){vec2 q=gl_PointCoord-.5;float a=smoothstep(.5,.08,length(q))*max(vK,0.);vec3 h=mix(uHue,vec3(1.,.22,.24),uRed);gl_FragColor=vec4(mix(h,vec3(1.),.35)*a,0.);}';
var NET_VS = 'precision highp float;\n' + ROT + 'attribute vec4 aP;uniform float uNet,uBuild,uDot,uFar;varying float vK;void main(){vec3 p=rot(aP.xyz-PIV,uHead)+PIV+uSway;float f=fract(aP.w-uTm*(.35+uNet*.9));vK=uNet*(.42+1.0*exp(-f*7.))*step(p.y,uBuild);gl_Position=out_(p);gl_PointSize=uDot*(.7+1.1*exp(-f*7.))*uFar/gl_Position.w;}';
var RING_VS = 'precision highp float;attribute vec2 aP;uniform mat4 uVP;uniform vec3 uTilt,uOff;uniform vec2 uR;varying vec2 vQ;varying float vRad;void main(){float r=mix(uR.x,uR.y,aP.y),c,s;vec3 p=vec3(cos(aP.x)*r,sin(aP.x)*r,0.);c=cos(uTilt.x);s=sin(uTilt.x);p.yz=mat2(c,s,-s,c)*p.yz;c=cos(uTilt.z);s=sin(uTilt.z);p.xy=mat2(c,s,-s,c)*p.xy;c=cos(uTilt.y);s=sin(uTilt.y);p.xz=mat2(c,-s,s,c)*p.xz;vQ=vec2(aP.x,aP.y);vRad=r;gl_Position=uVP*vec4(p+uOff,1.);}';
var RING_FS = HEAD + ['varying vec2 vQ;varying float vRad;uniform vec3 uCol;uniform float uK,uSpin,uAl,uTime,uLv,uN;float h(float x){return fract(sin(x*127.1)*43758.5);}',
'float px(float w){\n#ifdef GL_OES_standard_derivatives\nreturn max(fwidth(w),1e-4);\n#else\nreturn .02;\n#endif\n}',
'void main(){float a=vQ.x/6.2831853+uSpin,t=vQ.y,o=0.,pt=px(t);float ed=smoothstep(0.,pt,t)*smoothstep(0.,pt,1.-t);float f=fract(a);',
'if(uK<.5)o=1.;',
'else if(uK<1.5){float n=f*uN,c=floor(n+.5),d=abs(n-c),L=mod(c,10.)<.5?1.:mod(c,5.)<.5?.62:.34;float g=min(px(vQ.x)*uN/6.28,.5);o=(1.-smoothstep(.07,.07+g,d))*step(1.-L,t);}',
'else if(uK<2.5){float n=f*uN,c=floor(n),z=fract(n),v=h(c+uN);float g=min(px(vQ.x)*uN/6.28,.5);o=smoothstep(0.,g,z-.04)*(1.-smoothstep(.0,g,z-(.30+.62*v)))*(.35+.65*h(c*3.+uN))*step(.18,v);}',
'else if(uK<3.5){float n=f*uN,c=floor(n),z=abs(fract(n)-.5);float m=abs(c/uN-.5)*2.;float H=.05+uLv*(.30+.70*h(c*7.+floor(uTime*11.)))*(.45+.55*sin(m*9.+uTime*2.));o=step(t,H)*(1.-smoothstep(.22,.34,z));}',
'else if(uK<4.5){o=pw(1.-t,2.2)*.55;ed=1.;}',
'else{float s=fract(a);o=pw(s,6.)*1.1+.10;}',
'o*=ed*uAl;gl_FragColor=vec4(uCol*o,0.);}'].join('\n');
var BEAM_VS = 'precision highp float;attribute vec2 aP;uniform mat4 uVP;uniform vec4 uB;varying vec2 vQ;void main(){vQ=aP;float w=mix(uB.z,uB.w,pow(max(aP.y,0.),.75));gl_Position=uVP*vec4(aP.x*w,mix(uB.x,uB.y,aP.y),0.,1.);}';
var BEAM_FS = HEAD + 'varying vec2 vQ;uniform vec3 uCol;uniform float uTime,uAl,uLv;float h(float x){return fract(sin(x*127.1)*43758.5);}float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}void main(){float x=vQ.x,y=vQ.y;float e=1.-abs(x);float s=n(x*9.+uTime*.35)*.55+n(x*23.-uTime*.6+4.)*.45;float a=smoothstep(0.,.55,e)*(.25+.95*s)*pw(1.-y,1.25)*(.62+uLv*.5);a+=smoothstep(.10,0.,e)*.05*(1.-y);a+=exp(-y*16.)*.7*smoothstep(0.,.8,e);gl_FragColor=vec4(uCol*a*uAl,0.);}';
var Q_VS = 'attribute vec2 aP;varying vec2 v;void main(){v=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}';
var DOWN_FS = 'precision mediump float;varying vec2 v;uniform sampler2D uT;uniform vec2 uD;uniform float uTh;void main(){vec3 c=(texture2D(uT,v+uD*vec2(-1.,-1.)).rgb+texture2D(uT,v+uD*vec2(1.,-1.)).rgb+texture2D(uT,v+uD*vec2(-1.,1.)).rgb+texture2D(uT,v+uD).rgb)*.25;gl_FragColor=vec4(max(c-uTh,0.)*(1./(1.-uTh)),1.);}';
var BLUR_FS = 'precision mediump float;varying vec2 v;uniform sampler2D uT;uniform vec2 uD;void main(){vec3 c=texture2D(uT,v).rgb*.227;c+=(texture2D(uT,v+uD*1.385).rgb+texture2D(uT,v-uD*1.385).rgb)*.316;c+=(texture2D(uT,v+uD*3.231).rgb+texture2D(uT,v-uD*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}';
var ADD_FS = 'precision mediump float;varying vec2 v;uniform sampler2D uT,uT2;uniform vec2 uAl;void main(){gl_FragColor=vec4(texture2D(uT,v).rgb*uAl.x+texture2D(uT2,v).rgb*uAl.y,0.);}';

/* ------------------------------------------------------------------ data */
var PERS = {
  jarvis: { shA: [.012, .022, .042], shB: [.20, .22, .25], shR: .17, hair: [.022, .0165, .0135], style: 0, neck: [7.0, 6.3, 6.9], suA: [.010, .017, .034], suB: [.018, .029, .050], trim: [.62, .66, .72], iris: [.075, .034, .015], lash: .55, cut: -11.9, pupil: .36, rest: { smile: .15, browDn: .06 } },
  friday: { shA: [.30, .32, .35], shB: [.50, .52, .55], shR: .20, hair: [.030, .0165, .0105], style: 1, neck: [6.0, 4.9, 6.45], suA: [.21, .225, .255], suB: [.32, .34, .38], trim: [.80, .55, .22], iris: [.060, .034, .017], lash: 1, cut: -12.1, pupil: .40, rest: { smile: .24, browOL: .05, browOR: .05 } }
};
/* bentuk bibir per bunyi bahasa Indonesia */
var VIS = {
  _: {}, a: { jaw: .50, lower: .18, upper: .10 }, i: { jaw: .20, stretch: .42, smile: .28, upper: .22, lower: .26 }, u: { jaw: .20, pucker: .78, funnel: .20 },
  e: { jaw: .34, stretch: .30, smile: .12, upper: .16, lower: .22 }, o: { jaw: .40, funnel: .55, pucker: .30 }, m: { jaw: .0, press: .45, roll: .16 },
  f: { jaw: .08, roll: .10, upper: .28 }, s: { jaw: .07, stretch: .26, lower: .32, upper: .18 }, l: { jaw: .28, upper: .10, lower: .14 }, k: { jaw: .22, lower: .10 }, r: { jaw: .18, funnel: .22, lower: .1 }
};
var CH = { a: 'a', i: 'i', y: 'i', u: 'u', w: 'u', e: 'e', o: 'o', m: 'm', b: 'm', p: 'm', f: 'f', v: 'f', s: 's', z: 's', c: 's', j: 's', t: 'l', d: 'l', n: 'l', l: 'l', r: 'r', k: 'k', g: 'k', h: 'k', q: 'k', x: 's' };
/* teks → deret bibir; dipakai pratinjau, dan nanti bisa dipakai saat mesin suara memberi teksnya */
function visemes(text, cps) {
  var t = 0, out = [], step = 1 / (cps || 13.5), s = String(text || '').toLowerCase(), all = s.replace(/[\s\d.,;:!?'"()-]/g, '').length;
  try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
  if (!all || s.replace(/[^a-z0-9]/g, '').length < all * .5) return null;                  // aksara lain (Arab, Jepang, …): bibir mengikuti keras-pelan suara
  var b = 0;                                                                              // b = waktu yang benar-benar bersuara sampai bentuk mulut ini (jeda tidak dihitung), c = letak hurufnya di teks
  for (var i = 0; i < s.length; i++) {
    var c = s[i], v = CH[c], d;
    if (v) { var vow = 'aiueo'.indexOf(c) >= 0; out.push({ t: t, b: b, c: i, v: v, k: vow ? .85 : .75 }); d = step * (vow ? 1.25 : .75); t += d; b += d; }
    else if (/[0-9]/.test(c)) { out.push({ t: t, b: b, c: i, v: 'a', k: .7 }); t += step * 2; b += step * 2; out.push({ t: t, b: b, c: i, v: 'i', k: .7 }); t += step * 2; b += step * 2; }
    else { out.push({ t: t, b: b, c: i, v: '_', k: 1 }); if (/[.,;:!?]/.test(c)) t += .26; else { t += step * .55; b += step * .2; } }
  }
  out.push({ t: t, b: b, c: s.length, v: '_', k: 1 }); return { list: out, dur: t + .15, b: b, n: s.length };
}

function load(base, ver) {
  var J, B;
  return fetch(base + 'model.json' + ver).then(function (r) { if (!r.ok) throw new Error('model.json'); return r.json(); }).then(function (j) {
    J = j; return fetch(base + j.file + ver).then(function (r) { if (!r.ok) throw new Error(j.file); return j.b64 ? r.text() : r.arrayBuffer(); });
  }).then(function (d) {
    if (J.b64) { var s = atob(d.trim()), u = new Uint8Array(s.length); for (var i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); d = u.buffer; }
    B = d; return { J: J, B: B, base: base };
  });
}
function muatEmosi(base, ver) { var J; return fetch(base + 'emosi-wajah.json' + ver).then(function (r) { if (!r.ok) throw new Error('emosi-wajah.json'); return r.json(); }).then(function (j) { J = j; return fetch(base + j.file + ver); }).then(function (r) { if (!r.ok) throw new Error(J.file); return J.b64 ? r.text() : r.arrayBuffer(); }).then(function (b) { if (J.b64) { var s = atob(b.trim()), u = new Uint8Array(s.length); for (var i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); b = u.buffer; } return { J: J, B: b }; }); }
function img(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('gambar ' + src)); }; i.src = src; }); }

/* ------------------------------------------------------------------ mesin gambar */
function Engine(canvas, gl, M, tex) {
  this.c = canvas; this.gl = gl; this.M = M; this.tex = tex; this.detail = 1; this.lost = false;
  var J = M.J, B = M.B, S = this;
  this.idx = new Uint16Array(B, J.idx[0], J.idx[1]); this.r2p = new Uint16Array(B, J.r2p[0], J.r2p[1]);
  this.np = J.np; this.nr = J.nr; this.mor = {};
  J.mor.forEach(function (m) {
    var d = new Uint16Array(B, m.i[0], m.i[1]), ix = new Uint16Array(d.length), a = 0; for (var i = 0; i < d.length; i++) { a += d[i]; ix[i] = a * 3; if (a * 3 > 65535) { ix = null; break; } }
    if (!ix) { ix = new Uint32Array(d.length); a = 0; for (i = 0; i < d.length; i++) { a += d[i]; ix[i] = a * 3; } }
    var q = m.w ? new Int16Array(B, m.d[0], m.d[1]) : new Int8Array(B, m.d[0], m.d[1]);
    S.mor[m.n] = { i: ix, d: q, s: m.s / (m.w ? 32767 : 127) };
  });
  this.base = {}; Object.keys(J.pers).forEach(function (k) { var q = new Int16Array(B, J.pers[k].pos[0], J.pers[k].pos[1]), f = new Float32Array(q.length), s = J.B / 32767; for (var i = 0; i < q.length; i++) f[i] = q[i] * s; S.base[k] = f; });
  this.cur = new Float32Array(this.np * 3); this.nrm = new Float32Array(this.np * 3);
  this.vbuf = new Float32Array(this.nr * 6); this.lastKey = ''; this.w = {};
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); S.lost = true; if (S.onlost) S.onlost(true); });
  canvas.addEventListener('webglcontextrestored', function () { try { S.build(); S.lost = false; S.lastKey = ''; if (S.onlost) S.onlost(false); } catch (e) { S.dead = true; } });
  this.build();
}
/* bentuk tambahan untuk emosi, lalu pecahan kiri/kanan dari bentuk lama (L = kiri wajahnya sendiri, x positif) supaya senyum miring dan kedipan sebelah mungkin */
Engine.prototype.tambah = function (X) {
  var S = this, B = X.B, J = this.M.J, sk = J.B / 32767, rs = new Int16Array(this.M.B, J.rest[0], J.rest[1]), px = new Float32Array(this.np); for (var i = 0; i < this.nr; i++) px[this.r2p[i]] = rs[i * 3] * sk;
  X.J.mor.forEach(function (m) { var d = new Uint16Array(B, m.i[0], m.i[1]), ix = new Uint32Array(d.length), a = 0; for (var i = 0; i < d.length; i++) { a += d[i]; ix[i] = a * 3; } S.mor[m.n] = { i: ix, d: m.w ? new Int16Array(B, m.d[0], m.d[1]) : new Int8Array(B, m.d[0], m.d[1]), s: m.s / (m.w ? 32767 : 127) }; });
  ['blink', 'squint', 'wide', 'browDn', 'browIn', 'smile', 'stretch', 'press', 'upper', 'lower', 'frown', 'cheek'].forEach(function (n) {
    var m = S.mor[n]; ['L', 'R'].forEach(function (z, k) { var g = k ? -1 : 1, I = [], D = []; for (var i = 0; i < m.i.length; i++) { var x = px[m.i[i] / 3] * g, w = clamp(x / 1.6 + .5, 0, 1); w = w * w * (3 - 2 * w); if (w < .004) continue; I.push(m.i[i]); D.push(m.d[i * 3] * w, m.d[i * 3 + 1] * w, m.d[i * 3 + 2] * w); } S.mor[n + z] = { i: new Uint32Array(I), d: new Float32Array(D), s: m.s }; });
  });
  this.lastKey = '';
};
Engine.prototype.prog = function (vs, fs, at) {
  var gl = this.gl, p = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
  at.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
  var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = { l: gl.getUniformLocation(p, a.name), t: a.type }; }
  return { p: p, u: u };
};
Engine.prototype.build = function () {
  var gl = this.gl, J = this.M.J, B = this.M.B, S = this;
  gl.getExtension('OES_standard_derivatives'); this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  this.pSkin = this.prog(SKIN_VS, SKIN_FS, ['aP', 'aN', 'aR', 'aU', 'aA']); this.pLash = this.prog(SKIN_VS, LASH_FS, ['aP', 'aN', 'aR', 'aU', 'aA']);
  this.pHair = this.prog(HAIR_VS, HAIR_FS, ['aP', 'aN', 'aR', 'aX', 'aA']); this.pEye = this.prog(EYE_VS, EYE_FS, ['aP']); this.pSuit = this.prog(SUIT_VS, SUIT_FS, ['aP', 'aN', 'aU', 'aA']);
  this.zSkin = this.prog(SKIN_VS, DEPTH_FS, ['aP', 'aN', 'aR', 'aU', 'aA']); this.zEye = this.prog(EYE_VS, DEPTH_FS, ['aP']); this.zSuit = this.prog(SUIT_VS, DEPTH_FS, ['aP', 'aN', 'aU', 'aA']); this.nG = 0;
  function vb(d, dyn) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }
  function ib(d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }
  this.bDyn = vb(this.vbuf, 1); this.bRest = vb(pad3(new Int16Array(B, J.rest[0], J.rest[1]))); this.bUv = vb(new Uint16Array(B, J.uv[0], J.uv[1])); this.bIdx = ib(this.idx);
  this.P = {}; var c0, i;
  Object.keys(J.pers).forEach(function (k) {
    var p = J.pers[k], ao = new Uint8Array(B, p.ao[0], p.ao[1]), ex = new Uint8Array(S.nr * 4); for (var i = 0; i < S.nr; i++) for (var c = 0; c < 4; c++) ex[i * 4 + c] = ao[S.r2p[i] * 4 + c];
    S.P[k] = { ao: vb(ex), sp: vb(pad3(new Int16Array(B, p.spos[0], p.spos[1]))), sn: vb(pad3(new Int8Array(B, p.sn[0], p.sn[1]))), su: vb(new Float32Array(B, p.suv[0], p.suv[1])), sa: vb(new Uint8Array(B, p.sao[0], p.sao[1])), si: ib(new Uint16Array(B, p.sidx[0], p.sidx[1])), sn_: p.sidx[1], alb: null, msk: null, eyes: p.eyes, bcol: p.base.map(function (x) { return Math.pow(x, 2.2); }) };
  });
  Object.keys(S.tex).forEach(function (k) { S.setTex(k, S.tex[k]); });
  // segitiga kulit kepala saja (untuk rambut)
  var rs = new Int16Array(B, J.rest[0], J.rest[1]), h_ = [], sc = J.B / 32767, nT = J.grp[0]; for (var t = 0; t < nT; t += 3) { var y = 0, z = 0, x = 0; for (c0 = 0; c0 < 3; c0++) { var v0 = this.idx[t + c0] * 3; x += Math.abs(rs[v0]) * sc / 3; y += rs[v0 + 1] * sc / 3; z += rs[v0 + 2] * sc / 3; } if (y > -5.6 && (z < 4.6 || y > 6.8) && y > z * 1.35 - 4.2 && !(x > 7.9 && z > -1.6 && y < 4.7)) h_.push(this.idx[t], this.idx[t + 1], this.idx[t + 2]); }
  this.iHair = ib(new Uint16Array(h_)); this.nHair = h_.length;
  var bp = [], bi = [], bn = 36, bm = 22; for (var bi_ = 0; bi_ <= bm; bi_++) for (var bj = 0; bj <= bn; bj++) { var th = bi_ / bm * Math.PI, ph = bj / bn * 2 * Math.PI, X = Math.sin(th) * Math.cos(ph), Y = Math.sin(th) * Math.sin(ph), Z = -Math.cos(th); bp.push(X * 3.3, 3.2 + Y * 3.0, -10.3 + Z * 2.3, X / 3.3, Y / 3.0, Z / 2.3); }
  for (bi_ = 0; bi_ < bp.length; bi_ += 6) { var L = Math.hypot(bp[bi_ + 3], bp[bi_ + 4], bp[bi_ + 5]); bp[bi_ + 3] /= L; bp[bi_ + 4] /= L; bp[bi_ + 5] /= L; } for (bi_ = 0; bi_ < bm; bi_++) for (bj = 0; bj < bn; bj++) { var bq = bi_ * (bn + 1) + bj; bi.push(bq, bq + 1, bq + bn + 1, bq + 1, bq + bn + 2, bq + bn + 1); }
  this.bBun = vb(new Float32Array(bp)); this.iBun = ib(new Uint16Array(bi)); this.nBun = bi.length;
  this.pArm = this.prog(ARM_VS, ARM_FS, ['aP', 'aN', 'aU']); this.zArm = this.prog(ARM_VS, DEPTH_FS.replace('varying vec3 vP;', 'varying vec3 vP;varying vec4 vU;' + ARM_A).replace('void main(){', 'void main(){if(pudar()<.02)discard;'), ['aP', 'aN', 'aU']); this.pArmW = this.prog(ARM_VS, ARMW_FS, ['aP', 'aN', 'aU']); if (this.tg) this.siapTangan(this.tg);
  this.pWire = this.prog(SKIN_VS, WIRE_FS, ['aP', 'aN', 'aR', 'aU', 'aA']); this.pPt = this.prog(PT_VS, PT_FS, ['aP', 'aN', 'aR']); this.pNet = this.prog(NET_VS, PT_FS, ['aP']); this.pRing = this.prog(RING_VS, RING_FS, ['aP']); this.pBeam = this.prog(BEAM_VS, BEAM_FS, ['aP']);
  this.pDown = this.prog(Q_VS, DOWN_FS, ['aP']); this.pBlur = this.prog(Q_VS, BLUR_FS, ['aP']); this.pAdd = this.prog(Q_VS, ADD_FS, ['aP']);
  // rusuk segi empat saja (tanpa diagonal) supaya rangkanya rapi
  var X = this.idx, wl = [], pl = [], seen = {}; for (t = 0; t < nT; t += 3) { var a0 = X[t], b0 = X[t + 1], d0 = X[t + 2], two = t + 5 < nT && X[t + 3] === a0 && X[t + 4] === d0, ed = two ? [a0, b0, b0, d0, d0, X[t + 5], X[t + 5], a0] : [a0, b0, b0, d0, d0, a0]; if (two) t += 3; for (var ee = 0; ee < ed.length; ee += 2) { var lo = Math.min(ed[ee], ed[ee + 1]), hiV = Math.max(ed[ee], ed[ee + 1]), key = lo * 65536 + hiV; if (!seen[key]) { seen[key] = 1; wl.push(lo, hiV); } } }
  this.iWire = ib(new Uint16Array(wl)); this.nWire = wl.length; for (t = 0; t < J.ng[0]; t += 2) pl.push(t); this.iPt = ib(new Uint16Array(pl)); this.nPt = pl.length;
  // jaring saraf di dalam tengkorak (acak yang selalu sama)
  var sd = 7, rnd = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, nd = [], nl_ = []; while (nd.length < 150) { var A3 = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1], L3 = dot(A3, A3); if (L3 < 1 && L3 > .12) nd.push([A3[0] * 5.9, 7.7 + A3[1] * 4.7, .4 + A3[2] * 6.6]); }
  nd.forEach(function (p, i) { nd.map(function (q, j) { return [dot([p[0] - q[0], p[1] - q[1], p[2] - q[2]], [p[0] - q[0], p[1] - q[1], p[2] - q[2]]), j]; }).sort(function (x, y) { return x[0] - y[0]; }).slice(1, 4).forEach(function (z) { var f = rnd(); nl_.push(p[0], p[1], p[2], f, nd[z[1]][0], nd[z[1]][1], nd[z[1]][2], f + .12); }); });
  this.bNet = vb(new Float32Array(nl_)); this.nNet = nl_.length / 4;
  var rg = []; for (i = 0; i <= 256; i++) rg.push(i / 256 * Math.PI * 2, 0, i / 256 * Math.PI * 2, 1); this.bRing = vb(new Float32Array(rg)); this.bQuad = vb(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); var bm_ = []; for (i = 0; i < 20; i++) for (var j_ = 0; j_ < 14; j_++) { var x0 = i / 10 - 1, x1 = x0 + .1, y0 = j_ / 14, y1 = y0 + 1 / 14; bm_.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1); } this.bBeam = vb(new Float32Array(bm_)); this.nBeam = bm_.length / 2; this.fb = {};
  // bola mata: rapat di sekitar iris
  var v = [], I = [], n = 40, r = 26; for (i = 0; i <= r; i++) { var a = Math.pow(i / r, 1.35) * 1.9; for (var j = 0; j <= n; j++) { var b = j / n * 2 * Math.PI; v.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)); } }
  for (i = 0; i < r; i++) for (j = 0; j < n; j++) { var q = i * (n + 1) + j; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
  this.bEye = vb(new Float32Array(v)); this.iEye = ib(new Uint16Array(I)); this.nEye = I.length;
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
};
Engine.prototype.siapTangan = function (T) { var gl = this.gl; this.tg = T; this.bArm = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bArm); gl.bufferData(gl.ARRAY_BUFFER, T.V, gl.DYNAMIC_DRAW); this.bArmU = gl.createBuffer(); this.iArm = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iArm); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, T.idx, gl.STATIC_DRAW); this.iArmW = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iArmW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, T.wire, gl.STATIC_DRAW); };
function pad3(a) { var n = a.length / 3, o = new a.constructor(n * 4); for (var i = 0; i < n; i++) { o[i * 4] = a[i * 3]; o[i * 4 + 1] = a[i * 3 + 1]; o[i * 4 + 2] = a[i * 3 + 2]; } return o; }
/* campur ekspresi di CPU: sama hasilnya di semua GPU, tak bergantung batas atribut */
Engine.prototype.setTex = function (k, x) {
  var gl = this.gl, S = this, p = this.P[k]; if (p.alb) return; this.tex[k] = x;
  function T(im) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (S.aniso) gl.texParameterf(gl.TEXTURE_2D, S.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }
  p.alb = T(x.a); p.msk = T(x.m);
};
Engine.prototype.morph = function (per, w) {
  var key = per; for (var k in w) key += '|' + k + Math.round(w[k] * 160); if (key === this.lastKey) return; this.lastKey = key;
  var c = this.cur, i, m, x, d, ix; c.set(this.base[per]);
  for (k in w) { x = w[k]; m = this.mor[k]; if (!m || Math.abs(x) < .004) continue; x *= m.s; d = m.d; ix = m.i; for (i = 0; i < ix.length; i++) { var o = ix[i], q = i * 3; c[o] += d[q] * x; c[o + 1] += d[q + 1] * x; c[o + 2] += d[q + 2] * x; } }
  var n = this.nrm, r = this.r2p, I = this.idx; n.fill(0);
  for (i = 0; i < I.length; i += 3) {
    var a = r[I[i]] * 3, b = r[I[i + 1]] * 3, e = r[I[i + 2]] * 3, ax = c[a], ay = c[a + 1], az = c[a + 2], ux = c[b] - ax, uy = c[b + 1] - ay, uz = c[b + 2] - az, vx = c[e] - ax, vy = c[e + 1] - ay, vz = c[e + 2] - az;
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; n[a] += nx; n[a + 1] += ny; n[a + 2] += nz; n[b] += nx; n[b + 1] += ny; n[b + 2] += nz; n[e] += nx; n[e + 1] += ny; n[e + 2] += nz;
  }
  var V = this.vbuf; for (i = 0; i < this.nr; i++) { var p = r[i] * 3, z = i * 6, l = 1 / (Math.sqrt(n[p] * n[p] + n[p + 1] * n[p + 1] + n[p + 2] * n[p + 2]) || 1); V[z] = c[p]; V[z + 1] = c[p + 1]; V[z + 2] = c[p + 2]; V[z + 3] = n[p] * l; V[z + 4] = n[p + 1] * l; V[z + 5] = n[p + 2] * l; }
  var gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.bDyn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, V);
};
Engine.prototype.use = function (P, u) {
  var gl = this.gl; gl.useProgram(P.p);
  for (var k in u) { var q = P.u[k], v = u[k]; if (!q) continue; switch (q.t) { case gl.FLOAT: gl.uniform1f(q.l, v); break; case gl.SAMPLER_2D: gl.uniform1i(q.l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(q.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(q.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(q.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(q.l, false, v); break; } }
};
Engine.prototype.attr = function (list) {
  var gl = this.gl; for (var i = 0; i < 5; i++) { if (list[i]) { var a = list[i]; gl.bindBuffer(gl.ARRAY_BUFFER, a[0]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[1], a[2], a[3], a[4], a[5]); } else gl.disableVertexAttribArray(i); }
};
Engine.prototype.ring = function (f, o) { this.use(this.pRing, { uTilt: o.t || [0, 0, 0], uOff: o.o || [0, 1.5, 0], uR: [o.r, o.r + o.w], uK: o.k, uSpin: o.s || 0, uAl: o.a * f.rings, uN: o.n || 60, uCol: o.c || f.hue }); this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 514); };
Engine.prototype.rings = function (f, al, front) {
  var gl = this.gl, t = f.t, P2 = Math.PI / 2, red = f.red > .5 ? [1, .25, .27] : f.hueC || f.hue, sec = f.red > .5 ? red : f.hue2, y = f.base, open = f.open;
  this.use(this.pRing, { uVP: f.vp, uTime: t, uLv: f.lvl }); this.attr([[this.bRing, 2, gl.FLOAT, false, 0, 0]]); var S = this, R = function (o) { o.a *= al; o.c = o.c || red; S.ring(f, o); };
  if (!front) { // gelang kompas di belakang kepala + spektrum suara. rk: di kotak kecil gelangnya dirapatkan supaya utuh, tidak terpotong tepi
    var c = [f.head[1] * 9, 3, -9], rk = f.rk || 1, R0 = R; R = function (o) { o.r *= rk; o.w *= rk; R0(o); }; R({ k: 0, r: 15.2, w: .10, a: .75, o: c }); R({ k: 1, r: 15.5, w: 1.25, a: .75, n: 120, s: -f.head[1] / 6.28 * 2, o: c }); R({ k: 2, r: 17.4 + open, w: .55, a: .85, n: 9, s: t * .018, o: c }); R({ k: 2, r: 18.6 + open * 1.5, w: .16, a: .9, n: 5, s: -t * .03, c: sec, o: c }); R({ k: 3, r: 19.4 + open * 2, w: 4.2, a: .75, n: 150, s: t * .01, o: c }); R({ k: 0, r: 19.2 + open * 2, w: .06, a: .5, o: c }); R = R0;
  }
  // orbit miring yang melintas di depan dan belakang kepala
  R({ k: 5, r: 14.4 + open, w: .20, a: 1.1, s: -t * .11, t: [P2 - .30, .2, .16] }); R({ k: 5, r: 15.6 + open * 1.4, w: .13, a: 1.0, s: t * .15, t: [P2 + .22, -.4, -.24], c: sec }); R({ k: 2, r: 13.2, w: .32, a: .55, n: 24, s: t * .03, t: [P2 - .06, 0, 0], o: [0, -11.6, 0] });
  // meja proyektor: diam (permintaan pengguna), digambar sekali saja. 1.6 = pengganti kecerahan dua lapis yang dulu
  if (!front) { al *= 1.6; R({ k: 4, r: .2, w: 10, a: 1, t: [P2, 0, 0], o: [0, y, 0] }); R({ k: 0, r: 5.4, w: .14, a: 1.2, t: [P2, 0, 0], o: [0, y, 0] }); R({ k: 1, r: 6.4, w: 1.5, a: 1, n: 90, s: 0, t: [P2, 0, 0], o: [0, y, 0] }); R({ k: 2, r: 8.9, w: .8, a: 1, n: 11, s: .02, t: [P2, 0, 0], o: [0, y, 0] }); R({ k: 2, r: 11, w: .22, a: 1, n: 7, s: .05, t: [P2, 0, 0], o: [0, y, 0], c: sec }); }
};
Engine.prototype.target = function (n, w, h) { var gl = this.gl, o = this.fb[n]; if (o && o.w === w && o.h === h) return o; if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.z) gl.deleteRenderbuffer(o.z); } var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);[['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + x[0]], gl[x[1]]); }); var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return this.fb[n] = { t: t, f: f, w: w, h: h }; };
Engine.prototype.quad = function (P, u, src, dst) { var gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : gl.drawingBufferWidth, dst ? dst.h : gl.drawingBufferHeight); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); this.use(P, { uT: 0 }); this.use(P, u); this.attr([[this.bQuad, 2, gl.FLOAT, false, 0, 0]]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
/* Pendar dihitung SEBELUM layar digambar, dari gambar seperempat ukuran (tubuh + cincin). Menyalin layar penuh yang sudah dihaluskan tepinya memaksa GPU ponsel
   menulis lalu membaca ulang seluruh penyangga tiap bingkai; itu penyebab utama FPS turun. */
Engine.prototype.bloom = function (paint) {
  var gl = this.gl, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, w = Math.max(2, W >> 2), h = Math.max(2, H >> 2), a = this.target('a', w, h), b = this.target('b', w, h), c = this.target('c', w, h), d = this.target('d', w >> 2 || 1, h >> 2 || 1), e = this.target('e', w >> 2 || 1, h >> 2 || 1);
  if (!a.z) { a.z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, a.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, a.z); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); paint();
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  this.quad(this.pDown, { uD: [.5 / w, .5 / h], uTh: .42 }, a, b); this.quad(this.pBlur, { uD: [1 / w, 0] }, b, c); this.quad(this.pBlur, { uD: [0, 1 / h] }, c, b);
  this.quad(this.pDown, { uD: [1 / w, 1 / h], uTh: 0 }, b, d); for (var i = 0; i < 2; i++) { this.quad(this.pBlur, { uD: [1 / d.w, 0] }, d, e); this.quad(this.pBlur, { uD: [0, 1 / d.h] }, e, d); }
  gl.enable(gl.DEPTH_TEST);
};
Engine.prototype.glowOn = function (k) { var gl = this.gl; gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fb.d.t); this.quad(this.pAdd, { uT2: 1, uAl: [.30 * k, .42 * k] }, this.fb.b, null); gl.enable(gl.DEPTH_TEST); };
Engine.prototype.draw = function (f) {
  if (this.lost || this.gl.isContextLost()) return; var gl = this.gl, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, C = PERS[f.per], G = this.P[f.per], J = this.M.J, S = this;
  this.morph(f.per, f.w); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL);
  var cam = view(f, W / H), hue = f.red > .5 ? [1, .25, .27] : f.hueC || f.hue; f.vp = cam.vp; this.last = { vp: cam.vp, head: f.head, sway: f.sway };
  var T_ = this.tg, tgn = T_ && T_.ada; if (tgn) { T_.bentuk(f.per === 'friday'); gl.bindBuffer(gl.ARRAY_BUFFER, this.bArm); gl.bufferSubData(gl.ARRAY_BUFFER, 0, T_.V); gl.bindBuffer(gl.ARRAY_BUFFER, this.bArmU); gl.bufferData(gl.ARRAY_BUFFER, T_.U, gl.DYNAMIC_DRAW); }
  var U = { uVP: cam.vp, uCam: cam.eye, uAcc: [.55, .75, 1], uAcc2: [1, 1, 1], uGlow: f.glow, uTime: f.t, uTm: f.t % 600, uExpo: 1, uHead: f.head, uSway: f.sway, uDetail: 0, uBreath: f.breath, uFade: f.fade, uHue: f.hue, uBuild: f.build, uPx: f.px, uFlick: f.flick, uGain: 1.0, uRed: f.red, uGli: f.gli, uZb: 0, uBahu: T_ ? T_.bahu : [0, 0], 'uBa[0]': T_ && T_.ada ? T_.ba : NOL16 };
  function back() {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
    S.use(S.pBeam, { uVP: cam.vp, uB: [f.base, f.base + 27, 1.2, 15], uCol: hue, uTime: 4.2, uAl: .62 * f.rings, uLv: .15 }); S.attr([[S.bBeam, 2, gl.FLOAT, false, 0, 0]]); gl.drawArrays(gl.TRIANGLES, 0, S.nBeam);
    S.rings(f, .62, false); gl.enable(gl.DEPTH_TEST);
  }
  var A = [[this.bDyn, 3, gl.FLOAT, false, 24, 0], [this.bDyn, 3, gl.FLOAT, false, 24, 12], [this.bRest, 3, gl.SHORT, true, 8, 0], [this.bUv, 2, gl.UNSIGNED_SHORT, false, 0, 0], [G.ao, 4, gl.UNSIGNED_BYTE, true, 0, 0]], o = 0;
  this.use(this.pSkin, U); this.use(this.pSkin, { uAlb: 0, uMsk: 1, uBase: G.bcol, uHair: [.02, .02, .02], uStyle: C.style, uNeck: C.neck, uShA: C.shA, uShB: C.shB, uShR: C.shR, uMouth: f.mouth, uCut: C.cut, uRB: J.B });
  if (tgn) { this.use(this.pArm, U); this.use(this.pArm, { uBase: G.bcol, uDetail: this.detail ? 1 : 0 }); }
  this.use(this.pEye, U); this.use(this.pSuit, U); this.use(this.pSuit, { uSuA: [.05, .05, .05], uSuB: [.14, .14, .14], uTrim: [.7, .7, .7] });
  /* z: tahap kedalaman. Permukaannya didorong sedikit ke belakang supaya tahap warna selalu lolos: tanpa itu beda pembulatan antarprogram meninggalkan bercak bolong (tampak hitam) di GPU Apple. */
  function body(z) {
    var pU = z ? S.zSuit : S.pSuit, pK = z ? S.zSkin : S.pSkin, pE = z ? S.zEye : S.pEye;
    if (z) { var Z = { uZb: -.0004, uCutZ: -1e6 }; S.use(pU, U); S.use(pU, Z); S.use(pE, U); S.use(pE, Z); S.use(pK, U); S.use(pK, { uZb: -.0004, uCutZ: C.cut, uRB: J.B, uStyle: C.style, uNeck: C.neck }); }
    S.use(pU, {}); S.attr([[G.sp, 3, gl.SHORT, true, 8, 0], [G.sn, 3, gl.BYTE, true, 4, 0], [G.su, 2, gl.FLOAT, false, 0, 0], [G.sa, 4, gl.UNSIGNED_BYTE, true, 0, 0]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.si); gl.drawElements(gl.TRIANGLES, G.sn_, gl.UNSIGNED_SHORT, 0);
    if (tgn) { var pA = z ? S.zArm : S.pArm; if (z) { S.use(pA, U); S.use(pA, { uZb: -.0004, uCutZ: -1e6 }); } S.use(pA, {}); S.attr([[S.bArm, 3, gl.FLOAT, false, 24, 0], [S.bArm, 3, gl.FLOAT, false, 24, 12], [S.bArmU, 4, gl.FLOAT, false, 0, 0]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.iArm); gl.drawElements(gl.TRIANGLES, T_.idx.length, gl.UNSIGNED_SHORT, 0); }
    S.use(pK, {}); if (!z) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.alb); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, G.msk); } S.attr(A); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.bIdx); o = 0; for (var g = 0; g < 4; g++) { S.use(pK, z && g ? { uMat: g, uCutZ: -1e6 } : { uMat: g }); gl.drawElements(gl.TRIANGLES, J.grp[g], gl.UNSIGNED_SHORT, o * 2); o += J.grp[g]; }
    S.use(pE, {}); S.attr([[S.bEye, 3, gl.FLOAT, false, 0, 0]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.iEye);
    for (var e = 0; e < 2; e++) { var gz = [f.gaze[0], f.gaze[1] + (e ? 1 : -1) * f.verge]; S.use(pE, { uEye: G.eyes[e], uGaze: gz, uAx: rot3([1, 0, 0], gz, f.head), uAy: rot3([0, 1, 0], gz, f.head), uAz: rot3([0, 0, 1], gz, f.head), uIris: [.16, .16, .16], uPupil: f.pupil, uLid: f.lid.length ? f.lid[e] : f.lid, uSide: e ? 1 : -1 }); gl.drawElements(gl.TRIANGLES, S.nEye, gl.UNSIGNED_SHORT, 0); }
  }
  var pendar = this.detail && f.bloom > .02;
  if (pendar && (!this.fb.b || this.fb.b.w !== Math.max(2, W >> 2) || this.fb.b.h !== Math.max(2, H >> 2) || this.nG++ % 2 === 0 || tgn && T_.laju > 14)) this.bloom(function () {          // pendar halus dan lambat: cukup diperbarui tiap dua bingkai
    back(); var raster = { uPx: 1e6, uFlick: f.flick * 1.26 }; [S.pSkin, S.pEye, S.pSuit, S.pArm].forEach(function (x) { S.use(x, raster); });                                     // garis pindai lebih rapat dari piksel gambar kecil: pakai rata-ratanya
    gl.disable(gl.BLEND); gl.depthMask(true); body(); raster = { uPx: f.px, uFlick: f.flick }; [S.pSkin, S.pEye, S.pSuit, S.pArm].forEach(function (x) { S.use(x, raster); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); S.rings(f, .75, true);
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); back();
  gl.disable(gl.BLEND); gl.depthMask(true); gl.colorMask(false, false, false, false); body(1); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); body();
  // rambut
  var nl = C.style ? 5 : (this.detail ? (this.phone || this.hemat ? 7 : 11) : 5), y; this.use(this.pHair, U); this.use(this.pHair, { uHair: C.style ? [.10, .10, .10] : [.05, .05, .05], uStyle: C.style, uRB: J.B, uBun: 0 }); this.attr([A[0], A[1], A[2], null, A[4]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iHair); gl.depthMask(true);
  for (y = 0; y < nl; y++) { if (!C.style && !y) continue; this.use(this.pHair, { uH: y / (nl - 1) }); gl.drawElements(gl.TRIANGLES, this.nHair, gl.UNSIGNED_SHORT, 0); gl.depthMask(false); }
  if (C.style) { this.attr([[this.bBun, 3, gl.FLOAT, false, 24, 0], [this.bBun, 3, gl.FLOAT, false, 24, 12], [this.bBun, 3, gl.FLOAT, false, 24, 0]]); gl.vertexAttrib4f(4, .8, .7, .8, .7); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iBun); gl.depthMask(true); this.use(this.pHair, { uBun: 1, uH: 1 }); gl.drawElements(gl.TRIANGLES, this.nBun, gl.UNSIGNED_SHORT, 0); gl.depthMask(false); }
  this.use(this.pLash, U); this.use(this.pLash, { uRB: J.B, uMat: 4, uLashK: C.lash }); this.attr(A); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bIdx); gl.drawElements(gl.TRIANGLES, J.grp[4], gl.UNSIGNED_SHORT, o * 2);
  // cahaya tambahan: kawat, titik, saraf, cincin depan
  gl.blendFunc(gl.ONE, gl.ONE); this.use(this.pWire, U); this.use(this.pWire, { uRB: J.B, uMat: 0, uNeck: C.neck, uStyle: C.style, uCut: C.cut, uWire: f.wire, uZb: .0006 }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iWire); gl.drawElements(gl.LINES, this.nWire, gl.UNSIGNED_SHORT, 0);
  if (tgn) { this.use(this.pArmW, U); this.use(this.pArmW, { uWire: f.wire, uZb: .0005 }); this.attr([[this.bArm, 3, gl.FLOAT, false, 24, 0], [this.bArm, 3, gl.FLOAT, false, 24, 12], [this.bArmU, 4, gl.FLOAT, false, 0, 0]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iArmW); gl.drawElements(gl.LINES, T_.wire.length, gl.UNSIGNED_SHORT, 0); }
  var far = 22 / Math.tan(11 * D2R), dt = f.px * 1.5 * clamp(H / f.px / f.span / 12, .6, 1.8); this.use(this.pPt, U); this.use(this.pPt, { uRB: J.B, uSc: f.scat, uDot: dt, uBase: f.base, uFar: cam.d, uZb: .0008 }); this.attr([A[0], A[1], A[2]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iPt); gl.drawElements(gl.POINTS, this.nPt, gl.UNSIGNED_SHORT, 0);
  gl.disable(gl.DEPTH_TEST); if (f.net > .02) { this.use(this.pNet, U); this.use(this.pNet, { uNet: f.net, uDot: dt, uFar: cam.d, uHue: f.hue2 }); this.attr([[this.bNet, 4, gl.FLOAT, false, 0, 0]]); gl.drawArrays(gl.LINES, 0, this.nNet); gl.drawArrays(gl.POINTS, 0, this.nNet); } gl.enable(gl.DEPTH_TEST);
  this.rings(f, .75, true); if (pendar) this.glowOn(f.bloom); gl.depthMask(true);
};
/* titik 3D di kepala → posisi layar 0..1, untuk garis keterangan */
Engine.prototype.project = function (p) { var L = this.last; if (!L) return null; var q = ry(rx(rz([p[0], p[1] + 7, p[2] + 1], L.head[2]), L.head[0]), L.head[1]); q = [q[0] + L.sway[0], q[1] - 7 + L.sway[1], q[2] - 1]; var m = L.vp, w = m[3] * q[0] + m[7] * q[1] + m[11] * q[2] + m[15]; return [(m[0] * q[0] + m[4] * q[1] + m[8] * q[2] + m[12]) / w * .5 + .5, .5 - (m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13]) / w * .5]; };
function rx(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]]; }
function ry(p, a) { var c = Math.cos(a), s = Math.sin(a); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; }
function rz(p, a) { var c = Math.cos(a), s = Math.sin(a); return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]]; }
function rot3(p, g, h) { p = ry(rx(p, g[0]), g[1]); return ry(rx(rz(p, h[2]), h[0]), h[1]); }
function view(f, asp) {
  var fov = 22 * D2R, half = f.span / 2, tan = Math.tan(fov / 2), d = Math.max(half, f.minW / 2 / asp) / tan, ty = f.cy, e = [Math.sin(f.az) * Math.cos(f.el) * d, ty + Math.sin(f.el) * d, Math.cos(f.az) * Math.cos(f.el) * d];
  var z = nrm([e[0], e[1] - ty, e[2]]), x = nrm([z[2], 0, -z[0]]), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  var n = d - 34, q = d + 34, p = 1 / tan, P = [p / asp, 0, 0, 0, 0, p, 0, 0, 0, 0, (q + n) / (n - q), -1, 0, 0, 2 * q * n / (n - q), 0];
  var V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1], o = new Float32Array(16);
  for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += P[k * 4 + j] * V[i * 4 + k]; o[i * 4 + j] = s; } return { vp: o, eye: e, d: d };
}
var NOL16 = new Float32Array(16);
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; } function nrm(a) { var l = Math.sqrt(dot(a, a)); return [a[0] / l, a[1] / l, a[2] / l]; }

var STATE = {
  idle: { head: [0, 0, 0], w: {}, glow: .75, pupil: 0 },
  listening: { head: [.055, -.05, .075], w: { wide: .22, browOL: .20, browOR: .26, browIn: .12, smile: .10 }, glow: 1.15, pupil: .05 },
  thinking: { head: [-.05, .17, -.045], w: { browDn: .34, squint: .30, press: .16, browOL: .22 }, glow: 1.3, pupil: -.04, gaze: [-.10, .18] },
  speaking: { head: [.015, .02, .0], w: { browIn: .10 }, glow: 1.1, pupil: .02 },
  error: { head: [.10, .0, .05], w: { browIn: .55, frown: .42, squint: .12 }, glow: 1.25, pupil: 0, gaze: [.05, 0] }
};
/* ------------------------------------------------------------------ perilaku */
function create(canvas, opt) {
  opt = opt || {};
  var box = opt.box || canvas.parentElement, hit = opt.hit || box, still = opt.still, base = opt.base || '', ver = opt.ver || '';
  var phone = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '') || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent || ''));
  var P = { per: opt.persona || 'jarvis', st: 'idle', lvl: 0, inp: 0, inAt: -9, peak: .1, errAt: -9, wakeAt: -9, okAt: -9, hue: opt.hue || [.3, .84, 1], hue2: opt.hue2 || [1, .7, .3], w: 0, h: 0, drag: false };
  var E = null, raf = 0, last = 0, t = 0, q = 0, slow = 0, good = 0, tries = 0, avg = 16, chk = null, lock = false, dead = false, gone = false, lite = false, kind = 'muat', say = null, sayT = 0, uId = null, uAt = -9, fr = 0, off = [], ro = null, rdt = .016;
  var W = {}, head = [0, 0, 0], gaze = [0, 0], glow = .7, pup = .36, look = [0, 0], sac = [0, 0], nextSac = 1, nextBlink = 1.8, bl = -1, az = 0, el = .02, azT = 0, elT = .02, span = 0, cy = 0, rk = 1, vowel = 'a', vT = 0, mouthL = 0;
  var build = null, sw = null, scat = 0, net = .1, open = 0, redK = 0, gli = 0, nextG = 3, hue = P.hue.slice(), hue2 = P.hue2.slice(), lv = 0, bloom = 1, red = false;
  /* Mode Sejuk {tingkat, beku}: derau mikrofon yang pelan TIDAK dihitung kegiatan (dulu membuat hologram terus 60 gambar per detik selama mikrofon menyala). Sesudah `beku` detik sepi, gambar berhenti total sampai ada kegiatan lagi. */
  var sejuk = null, ramaiAt = 0;
  function ramai() {
    var n = now_(); if (P.st === 'speaking' || P.st === 'thinking' || P.drag || sw || build < 40 || (P.inp > .06 && n - P.inAt < 1) || n - P.wakeAt < 6 || n - P.errAt < 4 || n - P.okAt < 3) ramaiAt = n;
    return n - ramaiAt < 3;
  }
  var daya = null, top = 60, topAt = 0, topN = 0, act = 0, rs = 0, ck = 0;
  var tampilT = true, diam = false, napas = 0, tutL = 0, tutR = 0, hueC = P.hue.slice(), MUL = { smile: 1, frown: 1, smileL: 1, smileR: 1, frownL: 1, frownR: 1, puff: 1, mouthL: 1, mouthR: 1, shrugLo: 1, shrugUp: 1, jawFwd: 1, jawL: 1, jawR: 1, dimpleL: 1, dimpleR: 1, pressL: 1, pressR: 1, upperL: 1, upperR: 1, lowerL: 1, lowerR: 1, stretchL: 1, stretchR: 1, sneerL: .5, sneerR: .5 };
  var QUAL = [2, 1.5, 1.15, .85, .65];                                            // skala ketajaman, dari penuh ke paling ringan
  var now_ = function () { return performance.now() / 1000; };
  function on(o, e, f, x) { o.addEventListener(e, f, x); off.push(function () { o.removeEventListener(e, f, x); }); }
  try { var mq = matchMedia('(prefers-reduced-motion: reduce)'); red = mq.matches; if (mq.addEventListener) on(mq, 'change', function (e) { red = e.matches; }); } catch (e) {}

  /* Batas bingkai per detik: 60 atau 30, supaya jatuhnya selalu pas dengan layar 60/120 Hz. Angka seperti 40 atau 24 membuat jarak antarbingkai tidak rata dan terasa tersendat.
     60 selama ada kegiatan (bicara, mendengar, disentuh, menyusun diri); 30 saat AI berpikir (GPU dipakai otak bahasa) atau sudah lama diam (hemat baterai, tidak cepat panas). */
  function cap() {
    if (sejuk) return ramai() ? (P.st === 'speaking' && sejuk.tingkat < 2 && !lite ? top : 30) : 15;                                                         // Mode Sejuk: bicara tetap mulus, 30 saat bekerja, 15 saat sepi (semuanya rata di layar 60/120 Hz)
    if (daya && !phone) return P.st === 'thinking' ? daya.pikir : daya.fps;                       // grafis terpadu lemah: langsung laju yang sanggup dan rata, tidak mencoba 60 dulu
    if (lite || P.st === 'thinking') return 30; if (!phone) return top;                    // top: turun ke 30 yang rata bila 60 tidak tercapai (dulu hanya berlaku di HP, sehingga laptop bergrafis lemah tersendat)
    var n = now_(); if (P.st !== 'idle' || P.drag || sw || build < 40 || n - P.inAt < 3 || n - P.wakeAt < 6 || n - P.errAt < 4) act = n;
    return n - act < 10 ? top : 30;
  }

  function size() {
    var w0 = box.offsetWidth, h0 = box.offsetHeight, r = box.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, QUAL[q]);
    var w = Math.max(2, (r.width || w0) * d | 0), h = Math.max(2, (r.height || h0) * d | 0), mx = phone ? 1.7e6 : daya ? daya.mx * Math.min(1, Math.pow(QUAL[q] / QUAL[daya.q], 2)) : 3.0e6;
    if (w * h > mx) { var k = Math.sqrt(mx / w / h); w = w * k | 0; h = h * k | 0; }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    P.w = w0; P.h = h0;
  }

  function frame(dt, now) {
    t += dt;
    var err = now - P.errAt < 2.8, st = err ? 'error' : P.st, S = STATE[st] || STATE.idle, C = PERS[P.per], T = {}, k, i, v;
    for (k in C.rest) T[k] = C.rest[k];
    for (k in S.w) T[k] = (T[k] || 0) + S.w[k];
    var X = opt.emosi && !err ? opt.emosi.langkah(dt, st, P.per) : null;
    if (X) { for (k in C.rest) T[k] *= 1 - X.lepas; for (k in S.w) T[k] -= S.w[k] * X.k * .85; for (k in X.w) T[k] = (T[k] || 0) + X.w[k]; }
    if (now - P.okAt < 1.6 && !err && !X) { T.smile = (T.smile || 0) + .38; T.cheek = .35; T.squint = (T.squint || 0) + .15; }

    // taraf suara: dinormalkan ke puncaknya sendiri, jadi suara pelan maupun keras sama hidupnya
    if (now - P.inAt > .09) P.inp *= Math.pow(.0005, dt);
    P.peak = Math.max(st === 'listening' ? .05 : .08, P.inp, P.peak * Math.pow(.55, dt));
    var u = P.st === 'speaking' && opt.ucapan ? opt.ucapan() : null; if (u) uAt = now;                                 // apa yang TERDENGAR sekarang, dari jam audionya: bibir dan suara memakai satu jam yang sama
    if (u) { if (u.id !== uId) { uId = u.id; say = visemes(u.text); if (say) say.u = 1; } P.lvl += (u.lvl - P.lvl) * (1 - Math.exp(-dt * 34)); }
    else { if (say && say.u) { say = null; uId = null; } P.lvl += (clamp(P.inp / P.peak, 0, 1) * (P.inp > .004 ? 1 : 0) - P.lvl) * (1 - Math.exp(-dt * 20)); }
    var bunyi = st === 'speaking' && (!opt.ucapan || now - uAt < .35 || P.inp > .01);                                  // status "berbicara" sudah dimulai sejak suaranya disiapkan; mulut dan kepala baru bergerak saat terdengar

    var lips = {};
    if (say) {
      var L = say.list, kr = say.u ? 0 : .30; i = say.i || 0;
      if (u) { var by = u.huruf != null, tj = by ? u.huruf : u.f * say.b, ky = by ? 'c' : 'b'; if (L[i][ky] > tj) i = 0; while (i < L.length - 1 && L[i + 1][ky] <= tj) i++; }
      else { sayT += rdt; while (i < L.length - 1 && L[i + 1].t <= sayT) i++; }
      say.i = i;
      if (st === 'speaking') { v = VIS[L[i].v] || {}; var km = kr ? clamp(kr + P.lvl * .9, 0, 1) : u && u.lvl > .06 ? clamp(.38 + u.lvl * .72, 0, 1) : clamp(P.lvl * 1.1, 0, 1); for (k in v) lips[k] = v[k] * L[i].k * km; }
      if (!u && sayT > say.dur) say = null;
    } else if (st === 'speaking' && P.lvl > .03) {
      vT -= dt; if (vT < 0) { vT = .07 + Math.random() * .10; vowel = 'aieouamsle'[Math.random() * 10 | 0]; }
      v = VIS[vowel]; for (k in v) lips[k] = v[k] * P.lvl * .9;
    }

    // kedip dan gerak kecil mata
    nextBlink -= dt; if (nextBlink < 0 && bl < 0) { bl = 0; nextBlink = ((st === 'listening' ? 3.4 : 2.4) + Math.random() * 3.6) / (X ? X.kedip : 1); }
    var bv = 0; if (bl >= 0) { bl += dt; var lb = X ? X.lambat : 1, b1 = bl / lb; bv = b1 < .075 ? b1 / .075 : b1 < .11 ? 1 : Math.max(0, 1 - (b1 - .11) / .15); if (b1 > .27) bl = -1; }
    nextSac -= dt; if (nextSac < 0) { nextSac = .5 + Math.random() * 1.9; var a = (st === 'thinking' ? .09 : .022) * (X ? X.gelisah : 1); if (X) nextSac /= Math.max(.4, X.gelisah); sac = [(Math.random() - .5) * a, (Math.random() - .5) * a * 1.6]; }
    var g = X ? [(S.gaze || look)[0] * (1 - X.k) + X.mata[0] + look[0] * .5 * X.k, (S.gaze || look)[1] * (1 - X.k) + X.mata[1] + look[1] * .5 * X.k] : S.gaze || look, ty = clamp(g[1] + sac[1], -.42, .42), tx = clamp(g[0] + sac[0], -.28, .28), ks = 1 - Math.exp(-dt * 26);
    gaze[0] += (tx - gaze[0]) * ks; gaze[1] += (ty - gaze[1]) * ks; T.lookDn = Math.max(0, gaze[0]) * 2.2; T.lookUp = Math.max(0, -gaze[0]) * 2.6;

    var kk = 1 - Math.exp(-dt * 6.5), kl = 1 - Math.exp(-dt * 21), names = E.mor;
    for (k in names) { var lp = LIP[k], tg = (T[k] || 0) * (st !== 'speaking' ? 1 : k === 'jaw' ? .12 : lp || MUL[k] ? .55 : 1) + (lips[k] || 0); W[k] = (W[k] || 0) + (tg - (W[k] || 0)) * (lp ? (st === 'speaking' ? kl : X ? 1 - Math.exp(-dt * X.cepat * 1.2) : kl) : X ? 1 - Math.exp(-dt * X.cepat) : kk); }
    var out = {}; for (k in W) out[k] = W[k]; var tL = X ? X.tutup[0] : 0, tR = X ? X.tutup[1] : 0; if (X) { tutL += (tL - tutL) * (1 - Math.exp(-dt * 16)); tutR += (tR - tutR) * (1 - Math.exp(-dt * 16)); } else { tutL *= .8; tutR *= .8; }
    out.blink = clamp(bv + (T.squint || 0) * .10, 0, 1); var beda = Math.abs(tutL - tutR) > .02; if (!beda) out.blink = Math.max(out.blink, tutL); else if (E.mor.blinkL) { out.blinkL = Math.max(out.blink, tutL); out.blinkR = Math.max(out.blink, tutR); out.blink = 0; }
    if (bv > 0) { out.lookDn *= 1 - bv; out.lookUp *= 1 - bv; out.wide *= 1 - bv; out.squint *= 1 - bv; }

    var mo = red ? .15 : 1, hd = [S.head[0] + look[0] * .22 + (Math.sin(t * .53) * .014 + Math.sin(t * .31 + 1) * .011) * mo, S.head[1] + look[1] * .42 + (Math.sin(t * .37) * .024 + Math.sin(t * .83) * .008) * mo, S.head[2] + Math.sin(t * .29 + 2) * .012 * mo];
    if (X) for (i = 0; i < 3; i++) hd[i] += X.kepala[i] - S.head[i] * X.k;
    if (bunyi) { hd[0] += (Math.sin(t * 2.3) * .018 + (W.jaw || 0) * .035) * mo; hd[1] += Math.sin(t * 1.27) * .03 * mo; hd[2] += Math.sin(t * .9) * .018 * mo; }
    if (err) hd[1] += Math.sin((now - P.errAt) * 7.5) * .075 * Math.exp(-(now - P.errAt) * 1.5) * mo;
    if (now - P.okAt < .9) hd[0] += Math.sin((now - P.okAt) / .9 * Math.PI) * .09 * mo;
    if (now - P.wakeAt < .7) hd[0] -= Math.sin((now - P.wakeAt) / .7 * Math.PI) * .05 * mo;
    var kh = 1 - Math.exp(-dt * (X ? X.gesit : 4.2)); for (i = 0; i < 3; i++) head[i] += (hd[i] - head[i]) * kh;
    glow += ((X ? S.glow + (X.sinar - S.glow) * X.k : S.glow) + P.lvl * .7 + (now - P.wakeAt < .7 ? .8 : 0) - glow) * kk; pup += (C.pupil + (X ? X.pupil : S.pupil) + Math.sin(t * .7) * .008 - pup) * kk * .5;
    if (!P.drag) { azT *= Math.pow(.55, dt); elT += (.02 - elT) * (1 - Math.pow(.55, dt)); }
    az += (azT - az) * (1 - Math.exp(-dt * 9)); el += (elT - el) * (1 - Math.exp(-dt * 9));

    // kamera mengikuti kotaknya
    var F = opt.frame(P.w, P.h), kf = 1 - Math.exp(-rdt * 9); if (!span) { span = F.span; cy = F.cy; rk = F.rk || 1; } rk += ((F.rk || 1) - rk) * kf;
    span += (F.span - span) * kf; cy += (F.cy - cy) * kf;
    mouthL = clamp((W.jaw || 0) * 2.2 + (W.lower || 0) * .4 + (W.upper || 0) * .3, 0, 1); if (X) mouthL += Math.max(0, 1.95 - mouthL) * X.k * clamp((W.upper || 0) * 2.4, 0, 1);

    // menyusun diri dari bawah; bubar lalu terbentuk lagi saat persona berganti
    if (build === null) build = F.base;
    if (sw) { build -= rdt * 95; if (build < F.base) { P.per = sw; sw = null; build = F.base; } }
    else if (build < 40) build += rdt * (red ? 400 : 36);
    if (build > 22) build = 40;
    scat += ((st === 'thinking' ? 1 : 0) - scat) * (1 - Math.exp(-dt * 2.2)); net += ((st === 'thinking' ? 1 : st === 'speaking' ? .42 : .12) - net) * kk * .6;
    open += ((st === 'listening' ? -.9 : st === 'thinking' ? 1.4 : st === 'speaking' ? P.lvl * 1.2 : 0) + (X ? X.buka : 0) - open) * kk; redK += ((err ? 1 : X ? X.merah : 0) - redK) * kk; lv += (Math.max(P.lvl, X ? X.tenaga : 0) - lv) * (1 - Math.exp(-dt * 14));
    bloom += ((lite || (phone && st === 'thinking') ? 0 : 1) - bloom) * kk;
    nextG -= dt; if (nextG < 0) { gli = .7; nextG = 5 + Math.random() * 9; } gli *= Math.pow(.004, dt);
    var gg = red ? 0 : (err ? .5 * Math.exp(-(now - P.errAt) * 1.1) + gli : gli) + (sw ? .8 : 0);
    for (i = 0; i < 3; i++) { hue[i] += ((X ? P.hue[i] + (X.warna[i] - P.hue[i]) * X.tubuh : P.hue[i]) - hue[i]) * kk; hueC[i] += ((X ? P.hue[i] + (X.warna[i] - P.hue[i]) * X.campur : P.hue[i]) - hueC[i]) * kk; hue2[i] += (P.hue2[i] - hue2[i]) * kk; }

    if (E.tg) { var sy = [Math.sin(t * .41) * .06 * mo + (X ? X.geser[0] : 0), Math.sin(t * .9) * .22 * mo + (X ? X.geser[1] : 0), X ? X.geser[2] : 0]; E.tg.langkah(Math.min(dt, .05), X && tampilT && !sw ? opt.emosi.kini.id : null, X ? opt.emosi.waktu : 0, X ? X.k : 0, { a: head, s: sy }, st === 'speaking' ? P.lvl : 0, P.per === 'friday'); }
    if (diam) return; var ld = function (b) { return .27 + (out.wide || 0) * .12 + (out.lookUp || 0) * .15 - (out.lookDn || 0) * .22 - b * .9; };
    E.draw({ per: P.per, w: out, t: t, glow: glow, head: head, sway: [Math.sin(t * .41) * .06 * mo + (X ? X.geser[0] : 0), Math.sin(t * .9) * .22 * mo + (X ? X.geser[1] : 0), X ? X.geser[2] : 0], breath: (napas += dt * 1.25 * (X ? X.napas : 1), Math.sin(napas) * (X ? X.dalam : 1) * mo), fade: F.fade || 30, mouth: mouthL, gaze: [gaze[0], gaze[1]], verge: .035, pupil: pup,
      lid: [ld(Math.max(out.blink, out['blink' + (E.P[P.per].eyes[0][0] > 0 ? 'L' : 'R')] || 0)), ld(Math.max(out.blink, out['blink' + (E.P[P.per].eyes[1][0] > 0 ? 'L' : 'R')] || 0))], az: az, el: el, span: span, cy: cy, rk: rk, minW: 1, hueC: hueC, hue: hue, hue2: hue2, red: redK, build: build, base: F.base, scat: scat, net: net, open: open, lvl: lv, gli: gg,
      flick: red ? 1 : .97 + .03 * Math.sin(t * 47) * Math.sin(t * 13), px: canvas.width / Math.max(1, P.w), wire: 1, rings: clamp((build - F.base) / 6 + .35, 0, 1), bloom: bloom });
    if (opt.onframe) opt.onframe(E, { head: head, lvl: lv, build: build, span: span, cy: cy });
  }

  function loop(ms) {
    raf = 0; if (dead || document.hidden || !E) return;
    if (sejuk && !E.lost && !E.dead && !rs && !ramai() && now_() - ramaiAt > sejuk.beku) { last = 0; return; }        // diam total: gambar terakhir tetap tampil
    raf = requestAnimationFrame(loop); if (E.lost) return; if (E.dead) return fail('konteks grafis hilang');
    var now = ms / 1000, d = last ? now - last : .016, gap = 1 / cap(); if (last && d < gap - .006) return; last = now; if (rs) { rs = 0; size(); }        // ganti ketajaman tepat sebelum menggambar: tidak ada bingkai kosong yang berkedip
    rdt = Math.min(d, .4); try { frame(Math.min(d, .06), now_()); } catch (e) { return fail(e && e.message); }
    tune(d, gap);
  }
  /* Mutu otomatis. Hanya menilai saat perangkat tenang: lambat karena AI sedang bekerja bukan berarti perangkatnya lemah. */
  function tune(d, gap) {
    if (++fr < 25 || d > .5) return;
    if (gap > .05) { slow = good = 0; chk = null; avg = gap * 1000; ck = gap; return; }                 // Mode Sejuk, sepi: 15 gambar per detik itu disengaja, bukan tanda perangkat lambat
    if (P.st === 'thinking') { slow = good = 0; chk = null; avg = gap * 1000; ck = gap; return; }
    if (gap !== ck) { ck = gap; avg = gap * 1000; slow = good = 0; if (chk) { q = chk.q; E.detail = q >= 3 ? 0 : 1; rs = 1; chk = null; } return; }                       // batasnya baru berganti: mulai menilai dari awal
    avg += (Math.min(d * 1000, 200) - avg) * .06; var cepat = gap < .02, want = cepat ? 21 : Math.max(phone ? 40 : 27, gap * 1250);
    if (cepat && chk === null && avg > want) {                                                                                                   // 60 tidak tercapai: coba sekali lebih ringan; bila tetap tidak, 30 yang RATA lebih enak dilihat daripada 60 yang naik turun
      good = 0; if (++slow < 40) return; slow = 0; if (q < 2 && !lock && P.st !== 'speaking') { chk = { a: avg, q: q, n: 50, cepat: 1 }; q++; rs = 1; } else { top = 30; topAt = t; topN++; } return;
    }
    if (chk) { if (--chk.n > 0) return; if (chk.cepat ? avg > 19.5 : avg > chk.a * .88 && avg < 45) { q = chk.q; lock = !chk.cepat; E.detail = q >= 3 ? 0 : 1; rs = 1; if (chk.cepat) { top = 30; topAt = t; topN++; } } chk = null; slow = 0; return; }   // tidak membantu (mis. mode daya rendah, layar 30 Hz): kembalikan
    if (top === 30 && topN < 3 && t - topAt > 90 && avg < gap * 1080) top = 60;                                                                   // mungkin tadi hanya sedang sibuk: coba lagi sesudah 90 detik, paling banyak dua kali
    if ((avg > want && q < 3 && !lock) || avg > 62) {
      good = 0; if (++slow < 45) return; slow = 0;
      if (q < QUAL.length - 1) { chk = { a: avg, q: q, n: 60 }; q++; E.detail = q >= 3 ? 0 : 1; rs = 1; }
      else if (avg > 95 && t > 20 && !opt.force) fail('perangkat terlalu lambat');
    } else { slow = 0; if (q > (lite ? 3 : daya && !phone ? daya.q : 0) && avg < gap * 1150 && tries < 2 && ++good > 400) { good = 0; tries++; q--; E.detail = q >= 3 ? 0 : 1; rs = 1; } }     // sudah lancar lagi: naikkan
  }
  /* gambar cadangan tetap "berbicara": dua gambar bergantian */
  function tick2() {
    if (!dead || gone) return; var m = 0, now = now_();
    if (P.st === 'speaking') { if (now - P.inAt > .09) P.inp *= .5; P.peak = Math.max(.08, P.inp, P.peak * .97); m = clamp(P.inp / P.peak, 0, 1) * (.5 + .5 * Math.abs(Math.sin(now * 9))); }
    if (opt.mouth) opt.mouth(m); setTimeout(tick2, 70);
  }
  /* iOS kadang membuang permintaan gambar saat aplikasi ditidurkan: mulai ulang dari nol begitu tampil lagi */
  function again() { if (document.hidden) return; if (raf) { cancelAnimationFrame(raf); raf = 0; } kick(); }
  function kick() { if (!raf && !dead && E) { last = 0; raf = requestAnimationFrame(loop); } }
  function segar() { ramaiAt = now_(); kick(); }
  function show(three) { canvas.style.opacity = three ? 1 : 0; if (still) still.style.opacity = three ? 0 : 1; }
  function fail(m) { if (dead) return; dead = true; if (raf) cancelAnimationFrame(raf); raf = 0; kind = 'gambar'; show(false); if (opt.onkind) opt.onkind(kind, m); tick2(); }

  function tex(k) { return Promise.all([img(base + k + '_a.webp' + ver), img(base + k + '_m.webp' + ver)]).then(function (r) { return { a: r[0], m: r[1] }; }); }
  function start() {
    var a = { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: 'default', failIfMajorPerformanceCaveat: !opt.force }, gl = null;
    try { gl = canvas.getContext('webgl', a) || canvas.getContext('experimental-webgl', a); } catch (e) {}
    if (!gl) return fail('WebGL tidak tersedia');
    Promise.all([load(base, ver), tex(P.per), opt.emosi ? muatEmosi(opt.emosiBase || base, ver).catch(function () { return null; }) : null, opt.emosi && NK.tangan && opt.tangan !== false ? NK.tangan.muat(opt.emosiBase || base, ver).catch(function () { return null; }) : null]).then(function (r) {
      if (gone) return; var tx = {}; tx[P.per] = r[1]; E = new Engine(canvas, gl, r[0], tx); api.engine = E; if (r[2]) E.tambah(r[2]); if (r[3]) E.siapTangan(r[3]); E.phone = phone; kind = '3D'; E.detail = lite ? 0 : 1; if (lite) q = 3; else if (daya && !phone) { q = Math.max(q, daya.q); E.hemat = true; }
      E.onlost = function (x) { show(!x); if (!x) kick(); };
      size(); frame(.016, now_()); show(true); if (opt.onkind) opt.onkind(kind); kick(); if (want) { var w = want; want = null; swap(w); }
    }).catch(function (e) { if (!gone) { fail((e && e.message) || String(e)); if (opt.onmissing) opt.onmissing(); } });
  }
  var want = null;
  function swap(p) { if (!E) { want = p; return; } tex(p).then(function (x) { if (gone || dead || want && want !== p) return; E.setTex(p, x); if (p !== P.per || sw) { sw = p; build = Math.min(build, 17); } kick(); }).catch(function () {}); }

  function resized() { size(); if (E && !dead && !E.lost) { try { frame(.001, now_()); } catch (e) {} } }
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(resized); ro.observe(box); } else on(window, 'resize', resized);
  on(document, 'visibilitychange', again); on(window, 'pageshow', again); on(window, 'focus', again);

  // geser untuk memutar kepala; ketukan biasa tetap sampai ke aplikasi
  var dn = null;
  on(document, 'pointerdown', function () { if (sejuk) segar(); }, { passive: true });
  on(hit, 'pointerdown', function (e) { dn = [e.clientX, e.clientY, azT, elT, 0]; });
  on(window, 'pointermove', function (e) {
    if (dn) { var dx = e.clientX - dn[0], dy = e.clientY - dn[1]; if (Math.abs(dx) > 10) { dn[4] = 1; P.drag = true; } if (dn[4]) { azT = clamp(dn[2] - dx * .008, -1.25, 1.25); elT = clamp(dn[3] + dy * .004, -.22, .35); } }
    else if (e.pointerType === 'mouse') { var r = hit.getBoundingClientRect(); look = [clamp((e.clientY - r.top - r.height * .36) / innerHeight * .55, -.2, .24), clamp((e.clientX - r.left - r.width / 2) / innerWidth * .8, -.36, .36)]; }
  }, { passive: true });
  function up() { if (dn && dn[4]) api.dragged = performance.now(); dn = null; P.drag = false; }
  on(window, 'pointerup', up); on(window, 'pointercancel', up); on(document, 'mouseleave', function () { look = [0, 0]; });

  var api = {
    engine: null, dragged: 0,
    set: function (s) { if ((P.st === 'speaking' || P.st === 'thinking') && (s === 'idle' || s === 'listening')) { P.okAt = now_(); say = null; } P.st = s; segar(); },
    pulse: function (a) { P.inp = Math.max(now_() - P.inAt < .05 ? P.inp : P.inp * .55, a || .5); P.inAt = now_(); if (sejuk && !raf && P.inp > .06) segar(); },
    setSejuk: function (v) { if (JSON.stringify(v || null) === JSON.stringify(sejuk)) return; sejuk = v || null; chk = null; slow = good = 0; segar(); },
    get diam() { return !raf && !dead && !!E; },
    setPersona: function (p, h1, h2) { if (!PERS[p]) return; P.hue = h1; P.hue2 = h2; if (dead) { P.per = p; return; } if (p !== (sw || want || P.per)) { if (E) { want = null; swap(p); } else want = p; } },
    wake: function () { P.wakeAt = now_(); segar(); }, error: function () { P.errAt = now_(); segar(); }, effort: function () {},
    /* teks yang sedang diucapkan + lamanya: bibir mengikuti kata */
    say: function (txt, ms) { if (say && say.u) return; say = visemes(txt); if (!say) return; if (ms > 200) { var f = ms / 1000 / say.dur; say.list.forEach(function (x) { x.t *= f; }); say.dur *= f; } sayT = 0; },
    /* batas untuk grafis terpadu yang lemah: {mx: titik gambar paling banyak, q: tingkat ketajaman awal, fps, pikir: laju saat otak AI bekerja}. HP punya batasnya sendiri. */
    setDaya: function (d) { if (phone || JSON.stringify(d) === JSON.stringify(daya)) return; daya = d; if (E) { E.hemat = !!d; q = Math.max(lite ? 3 : d ? d.q : 0, d ? q : 0); chk = null; slow = good = 0; E.detail = q >= 3 ? 0 : 1; rs = 1; kick(); } },
    get daya() { return daya; },
    setLite: function (v) { v = !!v; if (v === lite) return; lite = v; if (E) { q = v ? 3 : daya && !phone ? daya.q : 0; chk = null; lock = false; slow = 0; avg = 1000 / cap(); E.detail = v ? 0 : 1; rs = 1; kick(); } },
    destroy: function () { gone = dead = true; if (raf) cancelAnimationFrame(raf); raf = 0; off.forEach(function (f) { f(); }); if (ro) ro.disconnect(); try { var x = E && E.gl.getExtension('WEBGL_lose_context'); if (E) E.onlost = null; if (x) x.loseContext(); } catch (e) {} E = api.engine = null; },
    maju: function (d) { diam = true; for (var i = 0; i < d * 60; i++) { rdt = 1 / 60; nextBlink = 9; bl = -1; frame(1 / 60, now_()); } diam = false; rdt = 1 / 60; for (i = 0; i < 2; i++) { nextG = 9; gli = 0; frame(.001, now_()); } },
    rekam: function (dt, s) { diam = !!s; rdt = dt; nextG = 9; gli = 0; frame(dt, now_()); diam = false; }, henti: function () { if (raf) cancelAnimationFrame(raf); raf = 0; dead = true; },
    set tangan(v) { tampilT = !!v; kick(); }, get tangan() { return tampilT; }, get mulut() { return mouthL; }, get bentuk() { return say ? say.list[say.i || 0].v : ''; },
    again: again, get frames() { return fr; },
    get state() { return P.st; }, get persona() { return P.per; }, get kind() { return kind; }, get lite() { return lite; }, get quality() { return q; }, get batas() { return cap(); }, get fps() { return Math.round(1000 / avg); }
  };
  show(false); start(); return api;
}
var LIP = { jaw: 1, close: 1, funnel: 1, pucker: 1, stretch: 1, press: 1, upper: 1, lower: 1, roll: 1 };
NK.humanoid = { create: create, visemes: visemes };
})(globalThis.NK = globalThis.NK || {});
