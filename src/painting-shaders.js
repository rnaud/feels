// GLSL port of the painting9 passes by Maxime Heckel.
// Reference: https://r3f.maximeheckel.com/painting9
// WGSL compute buffers become WebGL2 render textures; math and Oil painting
// preset are retained. See docs/painting-reference.md for the mapping.
export const helpers = `
vec3 mixboxPolynomial(vec3 c) {
  float c0 = c[0];
  float c1 = c[1];
  float c2 = c[2];
  float c3 = 1.0 - (c0 + c1 + c2);

  float c00 = c0 * c0;
  float c11 = c1 * c1;
  float c22 = c2 * c2;
  float c01 = c0 * c1;
  float c02 = c0 * c2;
  float c12 = c1 * c2;
  float c33 = c3 * c3;

  return (c0*c00) * vec3(0.07717053, 0.02826978, 0.24832992) +
         (c1*c11) * vec3(0.95912302, 0.80256528, 0.03561839) +
         (c2*c22) * vec3(0.74683774, 0.04868586, 0.00000000) +
         (c3*c33) * vec3(0.99518138, 0.99978149, 0.99704802) +
         (c00*c1) * vec3(0.04819146, 0.83363781, 0.32515377) +
         (c01*c1) * vec3(-0.68146950, 1.46107803, 1.06980936) +
         (c00*c2) * vec3(0.27058419, -0.15324870, 1.98735057) +
         (c02*c2) * vec3(0.80478189, 0.67093710, 0.18424500) +
         (c00*c3) * vec3(-0.35031003, 1.37855826, 3.68865000) +
         (c0*c33) * vec3(1.05128046, 1.97815239, 2.82989073) +
         (c11*c2) * vec3(3.21607125, 0.81270228, 1.03384539) +
         (c1*c22) * vec3(2.78893374, 0.41565549, -0.04487295) +
         (c11*c3) * vec3(3.02162577, 2.55374103, 0.32766114) +
         (c1*c33) * vec3(2.95124691, 2.81201112, 1.17578442) +
         (c22*c3) * vec3(2.82677043, 0.79933038, 1.81715262) +
         (c2*c33) * vec3(2.99691099, 1.22593053, 1.80653661) +
         (c01*c2) * vec3(1.87394106, 2.05027182, -0.29835996) +
         (c01*c3) * vec3(2.56609566, 7.03428198, 0.62575374) +
         (c02*c3) * vec3(4.08329484, -1.40408358, 2.14995522) +
         (c12*c3) * vec3(6.00078678, 2.55552042, 1.90739502);
}

mat2x3 mixboxLatent(vec3 rgbIn,sampler2D lut){
 vec3 rgb=clamp(rgbIn,0.,1.),xyz=rgb*63.;float iz=floor(xyz.z),nextZ=min(iz+1.,63.);
 vec2 uv0=(vec2(mod(iz,8.),floor(iz/8.))*64.+xyz.xy+.5)/512.;
 vec2 uv1=(vec2(mod(nextZ,8.),floor(nextZ/8.))*64.+xyz.xy+.5)/512.;
 if(texture2D(lut,vec2(.5/512.)).b<.1){uv0.y=1.-uv0.y;uv1.y=1.-uv1.y;}
 vec3 c=mix(texture2D(lut,uv0).rgb,texture2D(lut,uv1).rgb,fract(xyz.z));
 return mat2x3(c,rgb-mixboxPolynomial(c));
}
vec3 mixPigments(vec3 a,vec3 b,float amount,sampler2D lut){
 mat2x3 latent=(1.-amount)*mixboxLatent(a,lut)+amount*mixboxLatent(b,lut);
 return clamp(mixboxPolynomial(latent[0])+latent[1],0.,1.);
}
float random(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453123);}
vec2 hash22(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*18.5453);}
float brushNoise(vec2 p){
 vec2 cell=floor(p),f=fract(p),blend=f*f*(3.-2.*f);
 return mix(mix(random(cell),random(cell+vec2(1,0)),blend.x),mix(random(cell+vec2(0,1)),random(cell+1.),blend.x),blend.y);
}
vec2 proceduralBrush(vec2 uv,float shapeMask,vec2 pixel,vec2 variation,vec4 grain,float density){
 float ridges=brushNoise(uv*vec2(2.5/grain.z,density)+variation*97.);
 float cloud=brushNoise(uv*vec2(3,5)+variation*43.);
 float tooth=brushNoise(pixel*.65);
 float threshold=grain.x*(1.-(ridges*.55+tooth*.25+cloud*.2))-.25;
 float load=mix(.85,.25,smoothstep(.15,1.,uv.x));
 float edge=mix(1.,grain.w,smoothstep(.55,1.,abs(uv.y*2.-1.)));
 float landing=smoothstep(0.,.06+variation.x*.08,uv.x);
 float coverage=shapeMask*landing*smoothstep(threshold-grain.y,threshold+grain.y,load*edge);
 float height=load*(.25+.75*ridges)*(.8+.2*tooth);
 return vec2(coverage,height);
}
vec4 strokeProfile(vec2 seed){
 float choice=random(seed+vec2(17.3,53.7));
 vec4 profile=mix(vec4(1.15,1.,.85,.12),vec4(.8,.6,1.,.95),smoothstep(.38,.48,choice));
 profile=mix(profile,vec4(.9,1.65,1.6,.4),smoothstep(.68,.78,choice));
 vec2 detail=hash22(seed+vec2(91.7,26.4));
 profile.x*=mix(.9,1.1,detail.x);profile.y*=mix(.9,1.1,detail.y);
 profile.z*=mix(.9,1.1,random(seed+vec2(7.1,83.2)));
 profile.w=clamp(profile.w+(detail.x-.5)*.16,0.,1.);return profile;
}
vec3 rgbToHsv(vec3 c){
 vec4 k=vec4(0.,-1./3.,2./3.,-1.);
 vec4 p=c.g>=c.b?vec4(c.gb,k.xy):vec4(c.bg,k.wz);
 vec4 q=c.r>=p.x?vec4(c.r,p.yzx):vec4(p.xyw,c.r);
 float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)),d/(q.x+1e-10),q.x);
}
vec3 hsvToRgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
`;

export const tensorShader = `
uniform sampler2D source,depthMap;uniform vec2 resolution,cameraPlanes;
varying vec2 vUv;
float distanceAt(vec2 uv){float z=texture2D(depthMap,uv).r;return cameraPlanes.x*cameraPlanes.y/(cameraPlanes.y-z*(cameraPlanes.y-cameraPlanes.x));}
void main(){
 vec3 sx=vec3(0),sy=vec3(0);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec3 c=texture2D(source,clamp(vUv+vec2(x,y)*4./resolution,.5/resolution,1.-.5/resolution)).rgb;
  sx+=c*float(x)*(y==0?2.:1.);sy+=c*float(y)*(x==0?2.:1.);
 }
 float gx=dot(sx,sx),gy=dot(sy,sy),distance=distanceAt(vUv),depthEdge=0.;
 for(int axis=0;axis<4;axis++){
  vec2 offset=axis==0?vec2(4,0):axis==1?vec2(-4,0):axis==2?vec2(0,4):vec2(0,-4);
  depthEdge=max(depthEdge,abs(distanceAt(clamp(vUv+offset/resolution,0.,1.))-distance)/max(distance,.01));
 }
 float detail=max(smoothstep(.04,.16,sqrt(gx+gy)),smoothstep(.01,.08,depthEdge));
 float farAmount=clamp((distance-5.)/20.,0.,1.);
 float sizeFactor=clamp(mix(1.,1.6,farAmount*.7)*mix(1.,.55,detail),.55,1.6);
 gl_FragColor=vec4(gx,gy,dot(sx,sy),sizeFactor);
}`;

export const refreshShader = `
uniform sampler2D source,history;uniform bool hasHistory;varying vec2 vUv;
void main(){
 vec3 current=texture2D(source,vUv).rgb,reference=current;float remaining=48.;
 if(hasHistory){vec4 previous=texture2D(history,vUv);vec3 delta=abs(current-previous.rgb);
  remaining=max(previous.a-1.,0.);reference=previous.rgb;
  if(max(delta.r,max(delta.g,delta.b))>.03){remaining=48.;reference=current;}
 }gl_FragColor=vec4(reference,remaining);
}`;

export const poolShader = `
uniform sampler2D state;uniform vec2 resolution;varying vec2 vUv;
void main(){ivec2 tile=ivec2(gl_FragCoord.xy),limit=ivec2(resolution)-1;float budget=0.;
 for(int y=0;y<16;y++)for(int x=0;x<16;x++)budget=max(budget,texelFetch(state,min(tile*16+ivec2(x,y),limit),0).a);
 gl_FragColor=vec4(budget,0,0,1);
}`;

export const expandShader = `
uniform sampler2D tiles;uniform vec2 tileSize;uniform int radius;varying vec2 vUv;
void main(){ivec2 tile=ivec2(gl_FragCoord.xy),limit=ivec2(tileSize)-1;float pixelBudget=0.,strokeBudget=0.;
 for(int y=-2*radius;y<=2*radius;y++)for(int x=-2*radius;x<=2*radius;x++){
  float budget=texelFetch(tiles,clamp(tile+ivec2(x,y),ivec2(0),limit),0).r;
  pixelBudget=max(pixelBudget,budget);if(abs(x)<=radius&&abs(y)<=radius)strokeBudget=max(strokeBudget,budget);
 }gl_FragColor=vec4(pixelBudget,strokeBudget,0,1);
}`;

export const strokesShader = `
${helpers}
uniform sampler2D source,tensor,refreshTiles;uniform vec2 resolution,strokeGrid;
uniform bool frameEnabled,painterly;uniform vec2 frameHalfSize;
uniform vec4 rules[32];uniform int padding;uniform float time;uniform bool hasHistory;
varying vec2 vUv;
void main(){
 ivec2 outputCoord=ivec2(gl_FragCoord.xy);int row=outputCoord.y%int(strokeGrid.y),record=outputCoord.y/int(strokeGrid.y);
 vec2 cell=vec2(outputCoord.x,row)-float(padding);float aspect=resolution.x/resolution.y;
 vec2 p=(cell+hash22(cell+time))/(22.*vec2(aspect,1.));
 if(frameEnabled&&any(greaterThan(abs(p-.5),frameHalfSize))){gl_FragColor=vec4(0);return;}
 ivec2 coord=clamp(ivec2(p*resolution),ivec2(0),ivec2(resolution)-1);
 if(hasHistory&&texelFetch(refreshTiles,coord/16,0).g<=0.){gl_FragColor=vec4(0);return;}
 vec3 base=texelFetch(source,coord,0).rgb,sourceHSV=rgbToHsv(base);
 vec4 chosenShape=vec4(1.2,1.4,1.2,.65),chosenPaint=vec4(.6,.85,.75,28.),chosenGrain=vec4(.65,.12,1.5,.3);
 float chosenRelief=1.,chosenBend=0.,adaptiveStrength=1.;
 for(int i=0;i<4;i++){
  int r=i*8;vec4 hs=rules[r],vs=rules[r+1];float delta=abs(sourceHSV.x-hs.x),hueDistance=min(delta,1.-delta);
  float h=vs.w>.5?1.-smoothstep(hs.y,hs.y+vs.z,hueDistance):1.;
  float sat=smoothstep(hs.z-vs.z,hs.z,sourceHSV.y)*(1.-smoothstep(hs.w,hs.w+vs.z,sourceHSV.y));
  float val=smoothstep(vs.x-vs.z,vs.x,sourceHSV.z)*(1.-smoothstep(vs.y,vs.y+vs.z,sourceHSV.z));
  float weight=h*sat*val;
  chosenShape=mix(chosenShape,rules[r+2],weight);chosenPaint=mix(chosenPaint,rules[r+3],weight);
  chosenGrain=mix(chosenGrain,rules[r+4],weight);chosenRelief=mix(chosenRelief,rules[r+5].x,weight);
  chosenBend=mix(chosenBend,rules[r+5].w,weight);adaptiveStrength=mix(adaptiveStrength,rules[r+7].z,weight);
 }
 if(painterly){
  chosenGrain.x*=.70;chosenGrain.y=max(chosenGrain.y,.14);chosenGrain.w=max(chosenGrain.w,.65);
  chosenPaint.w*=.70;chosenRelief*=.65;chosenShape.y*=1.12;chosenShape.z*=.90;
 }
 vec4 profile=strokeProfile(cell),field=texelFetch(tensor,coord,0);
 if(painterly)field.a=max(field.a,.72);
 float size=chosenShape.x*mix(1.,profile.x,chosenPaint.x)*mix(1.,field.a,adaptiveStrength);
 float strokeLength=chosenShape.y*mix(1.,profile.y,chosenPaint.x),thinness=chosenShape.z*mix(1.,profile.z,chosenPaint.x);
 float roundness=clamp(chosenShape.w+chosenPaint.x*(profile.w-.35),0.,1.);
 vec2 direction=vec2(field.r-field.g,2.*field.b);float angle=0.;
 if(length(direction)>1e-8)angle=.5*atan(direction.y,direction.x)+1.57079632679;
 vec3 hsv=rgbToHsv(base);float hueShift=random(p)<.75?mix(-.02,.01,random(p+1.)):mix(-.04,.04,random(p+1.));
 hsv.x+=chosenPaint.z*hueShift*(painterly?.55:1.);hsv.y=clamp(hsv.y*(painterly?1.06:1.2),0.,1.);
 if(painterly){angle+=(random(cell+vec2(37.7,9.3))-.5)*.24;hsv.z*=mix(.97,1.035,random(cell+vec2(5.1,23.8)));}
 vec3 pigment=pow(max(hsvToRgb(hsv),vec3(0)),vec3(1./2.2));
 if(record==0)gl_FragColor=vec4(p,vec2(2./strokeLength,2.8*thinness)/size);
 else if(record==1)gl_FragColor=vec4(cos(angle),sin(angle),roundness,1.+chosenBend);
 else if(record==2)gl_FragColor=vec4(pigment,chosenPaint.y);
 else if(record==3)gl_FragColor=vec4(hash22(cell+vec2(31.7,9.2)),chosenPaint.w,chosenRelief);
 else gl_FragColor=chosenGrain;
}`;

export const paintingShader = `
${helpers}
uniform sampler2D strokes,refreshTiles,history,paper,lut,source;uniform vec2 resolution,strokeGrid;
uniform bool hasHistory,frameEnabled,painterly;uniform vec2 frameHalfSize;uniform int padding;varying vec2 vUv;
vec4 recordAt(ivec2 cell,int record){return texelFetch(strokes,ivec2(cell.x,cell.y+record*int(strokeGrid.y)),0);}
void main(){
 ivec2 coord=ivec2(gl_FragCoord.xy);float aspect=resolution.x/resolution.y;
 if(hasHistory&&texelFetch(refreshTiles,coord/16,0).r<=0.){gl_FragColor=texelFetch(history,coord,0);return;}
 vec3 col=texture2D(paper,vUv*vec2(aspect,1.)).rgb;float height=0.;
 if(painterly){
  // A fully covered, softly blocked-in first coat prevents white paper holes.
  // It uses the same current source and is retained by the pigment history.
  vec2 texel=1./resolution;
  vec3 ground=texture2D(source,vUv).rgb*4.;
  ground+=texture2D(source,clamp(vUv+vec2(3,0)*texel,texel*.5,1.-texel*.5)).rgb;
  ground+=texture2D(source,clamp(vUv-vec2(3,0)*texel,texel*.5,1.-texel*.5)).rgb;
  ground+=texture2D(source,clamp(vUv+vec2(0,3)*texel,texel*.5,1.-texel*.5)).rgb;
  ground+=texture2D(source,clamp(vUv-vec2(0,3)*texel,texel*.5,1.-texel*.5)).rgb;
  col=pow(max(ground/8.,vec3(.001)),vec3(1./2.2))*.96;
 }
 if(frameEnabled&&any(greaterThan(abs(vUv-.5),frameHalfSize)))col=vec3(1);
 if(hasHistory){vec4 previous=texelFetch(history,coord,0);col=previous.rgb;height=previous.a;}
 ivec2 cell=ivec2(floor(vUv*22.*vec2(aspect,1.)))+padding;
 int searchRadius=padding-1;
 for(int y=-searchRadius;y<=searchRadius;y++)for(int x=-searchRadius;x<=searchRadius;x++){
  ivec2 candidate=cell+ivec2(x,y);vec4 shape=recordAt(candidate,1);if(shape.w==0.)continue;
  vec4 placement=recordAt(candidate,0);vec2 delta=(vUv-placement.xy)*vec2(aspect,1.);
  vec2 offset=vec2(shape.x*delta.x+shape.y*delta.y,-shape.y*delta.x+shape.x*delta.y)*placement.zw;
  vec2 local=offset*vec2(aspect,1.)/(vec2(.018*aspect,.01)+.01);
  if(any(greaterThanEqual(abs(local),vec2(1))))continue;
  vec4 surface=recordAt(candidate,3);float bend=shape.w-1.;float signedBend=bend*(surface.x>.5?-1.:1.);
  local.y=(local.y-signedBend*(1.-local.x*local.x))/(1.-bend);
  float radius=shape.z,capX=max(abs(local.x)-(1.-radius),0.);
  float crossSection=1.-radius+sqrt(max(radius*radius-capX*capX,0.));
  if(crossSection<=.0001||abs(local.y)>=crossSection)continue;
  vec2 brushUV=vec2(local.x,local.y/crossSection)*.5+.5;
  float shapeMask=1.-smoothstep(crossSection-.015,crossSection,abs(local.y));
  vec4 pigment=recordAt(candidate,2),grain=recordAt(candidate,4);
  vec2 brush=proceduralBrush(brushUV,shapeMask,vec2(coord),surface.xy,grain,surface.z);
  if(brush.x>.01&&pigment.a>0.){
   float amount=brush.x*pigment.a;
   // Bristle loading changes pigment within a mark, without a white gloss overlay.
   vec3 loadedPigment=pigment.rgb*(painterly?(.94+.10*brush.y):1.);
   col=mixPigments(col,loadedPigment,amount,lut);
   height=mix(height,brush.y*surface.w,amount);
  }
 }
 gl_FragColor=vec4(clamp(col,.05,.975),height);
}`;

export const lightShader = `
uniform sampler2D painting,paper;uniform vec2 resolution,frameHalfSize;uniform bool frameEnabled,painterly;varying vec2 vUv;
void main(){
 ivec2 size=ivec2(resolution),coord=clamp(ivec2(vUv*resolution),ivec2(0),size-1);
 vec4 paint=texelFetch(painting,coord,0);float aspect=resolution.x/resolution.y;
 bool onFrame=frameEnabled&&any(greaterThan(abs(vUv-.5),frameHalfSize));
 if(onFrame&&paint.a<=0.){gl_FragColor=vec4(1);return;}
 float paperAmount=(onFrame?0.:(painterly?.05:.15))*mix(1.,.25,clamp(paint.a,0.,1.)),dx=0.,dy=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  ivec2 neighbor=clamp(coord+ivec2(x,y),ivec2(0),size-1);
  float height=texelFetch(painting,neighbor,0).a;
  vec2 uv=(vec2(neighbor)+.5)/resolution;
  float paperHeight=dot(texture2D(paper,uv*vec2(aspect,1.)).rgb,vec3(.299,.587,.114));
  height=height*(painterly?.11:.15)+paperHeight*paperAmount;
  dx+=height*float(x)*(y==0?2.:1.);dy+=height*float(y)*(x==0?2.:1.);
 }
 vec3 normal=normalize(vec3(-dx,-dy,1./(painterly?3.:1.)));
 // Original light (1.2,1.2,.5), converted from top-down storage to GL UV.
 vec3 lightDir=normalize(vec3(1.1*aspect,-.1,.5)-vec3(vUv.x*aspect,vUv.y,0));
 vec3 halfDir=normalize(lightDir+vec3(0,0,1));
 float diffuse=painterly?.94+max(dot(normal,lightDir),0.)*.09:.5+max(dot(normal,lightDir),0.)*.8;
 float specular=painterly?0.:pow(max(dot(normal,halfDir),0.),24.)*.12;
 vec3 linearPaint=pow(max(paint.rgb,vec3(0)),vec3(2.2));
 gl_FragColor=vec4(pow(max(linearPaint*diffuse+specular,vec3(0)),vec3(1./2.2)),1.);
}`;
