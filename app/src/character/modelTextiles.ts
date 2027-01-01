import * as THREE from 'three';
import { TAU, type SurfaceTreatment } from './modelMesh';

// Knit each stitch into a small seamless atlas. Mips preserve the average
// luminance of the flecks when a row shrinks to a pixel in the chase camera.
function sweaterTexture() {
  const size=128;
  const data=new Uint8Array(size*size*4);
  for (let i=0;i<size*size;i++) {
    const x=(i%size+.5)/size, y=(Math.floor(i/size)+.5)/size;
    const dx=x-(x<.5?.25:.75), dy=y-(y<.5?.25:.75);
    const speck=(x<.5)===(y<.5) ? Math.max(0,1-Math.hypot(dx*7.6,dy*9.3)) : 0;
    const ply=Math.sin(TAU*9*x+1.45*Math.sin(y*TAU*6));
    const wale=Math.cos(TAU*6*y+.76*Math.cos(TAU*9*x));
    const fuzz=Math.sin(963.87*Math.sin(i*725.4));
    const base=27+5*ply+4*wale+2.1*fuzz;
    const fibre=185*Math.pow(speck,.62);
    data.set([base+fibre*1.07,base+fibre,base*1.04+fibre*.69,255],i*4);
  }
  const map=new THREE.DataTexture(data,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=2;
  map.needsUpdate=true;
  return map;
}

// Linear edge tint and finish ID. Pigment, key light and roughness stay in
// Three's physically based shader. These add directional window reflections,
// fabric nap and the cooler edge of the fluorescent fixtures overhead.
const sheen = {
  knit: [.116,.133,.212,1], twill:[.076,.082,.122,2], rib:[.079,.082,.125,3],
  leather:[.145,.098,.069,4], face:[.226,.142,.106,5], hair:[.41,.237,.107,6],
  frames:[.082,.08,.077,7],
};

function softenKey(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = shader => {
    const varying = 'varying vec4 vFinish; varying vec3 vBind; varying vec2 vThread;\n';
    shader.vertexShader = varying+'attribute vec4 edgeTint;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vFinish=edgeTint;
        vBind=position;
        vThread=uv;`);
    shader.fragmentShader = varying+shader.fragmentShader
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        float finishId=vFinish.a;
        vec3 edgeTint=vFinish.rgb;
        #ifndef FLAT_SHADED
          vec3 plane=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
          float facet=finishId<3.5?.34:finishId>5.5?.53:.074;
          normal=normalize(mix(normal,plane,facet));
        #endif`)
      .replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        vec3 ceiling=normalize(vec3(-.47,.78,.28));
        float wrap=dot(normal,ceiling);
        float edge=1.-saturate(dot(eye,normal));
        float window=smoothstep(-.21,.89,dot(normal,vec3(-.68,.59,-.39)));
        float cool=saturate(dot(normal,vec3(.79,.45,-.35)));
        float soft=pow(edge,2.55);
        float key=saturate(dot(normal,normalize(ceiling+eye)));
        float fill=dot(normal,vec3(.28,.12,.95));
        vec3 sheen=window*vec3(1.15,.99,.87)+cool*vec3(.46,.55,.87);
        vec3 light=outgoingLight;
        // Sample grain in undeformed garment coordinates. A derivative filter
        // keeps the individual rib channels and fibres stable at a distance.
        float ribPhase=6.283185*vThread.x;
        float ribFilter=1.-smoothstep(1.65,4.9,fwidth(ribPhase));
        float grain=(vBind.x+vBind.z*.74+vBind.y*.52)*2200.;
        float grainFilter=1.-smoothstep(1.6,4.,fwidth(grain));
        vec3 crown=vBind-vec3(0.,1.682,.004);
        float strand=vThread.x*6.283185+.47*sin(.08*vThread.y);
        float fibre=sin(strand+.82*sin(strand*.27))*cos(strand*.23);
        float fibreFilter=1.-smoothstep(1.,3.9,fwidth(strand));
        float stitch=.5+.5*cos(6.283185*vThread.y);
        float stitchFilter=1.-smoothstep(.21,.55,fwidth(vThread.y));
        if(finishId<3.5) {
          float occ=1.;
          // Contact at the underarm, pullover hem, hip and cuff. It is attached
          // to the fabric, not a camera-space vignette.
          float axilla=length((abs(vBind.xy)-vec2(.162,1.285))*vec2(22.,13.));
          occ*=.62+.38*smoothstep(.15,1.,axilla);
          float joint=length((abs(vBind.xy)-vec2(.22,.982))*vec2(15.,46.));
          if(finishId<1.5) {
            occ*=.7+.3*smoothstep(.2,1.,joint);
            // The two front panels meet the sleeves along the UV edge. This
            // seam bends with the pattern even when the upper arm is raised.
            float join=18.84-abs(vThread.x);
            float upper=smoothstep(1.23,1.315,vBind.y)*(1.-smoothstep(1.447,1.465,vBind.y));
            float trough=1.-smoothstep(.04,.43,abs(join));
            float ridge=1.-smoothstep(.03,.28,abs(join-.49));
            float thread=1.-smoothstep(.018,.12,abs(join-.79));
            float seam=-.38*trough+.14*ridge+thread*(.03+.22*stitch*stitchFilter);
            occ*=1.+seam*upper*smoothstep(.129,.155,abs(vBind.x));
            // A gently curved, topstitched yoke carries the shoulders
            // across the back. Fade out the stitches before they alias.
            float span=abs(vBind.x);
            float back=smoothstep(.058,.092,-vBind.z)*(1.-smoothstep(.17,.195,span));
            float joinY=vBind.y-1.342-1.32*span*span;
            float shoulder=smoothstep(-.002,.006,joinY)*(1.-smoothstep(1.421,1.47,vBind.y));
            float turn=1.-smoothstep(.001,.006,abs(joinY));
            float welt=1.-smoothstep(.001,.005,abs(joinY-.007));
            float seamStitch=.5+.5*cos(635.*vBind.x);
            float close=1.-smoothstep(.0015,.005,fwidth(vBind.x));
            float collar=length(vec2(vBind.x*8.,(vBind.y-1.447)*17.));
            occ*=1.+back*(.14*shoulder-.46*turn+welt*(.21+.45*seamStitch*close)
              -.46*(1.-smoothstep(.44,1.05,collar)));
          }
          if(finishId>1.5 && finishId<2.5) {
            occ*=1.-.39*smoothstep(.916,.985,vBind.y);
            light*=1.+.11*sin(grain)*grainFilter;
            float join=abs(vThread.x-28.);
            float pressed=abs(join-14.);
            float seam=-.29*(1.-smoothstep(.04,.58,join));
            seam+=.17*(1.-smoothstep(.05,.38,abs(join-.65)));
            seam+=.13*(1.-smoothstep(.06,.45,pressed));
            seam+=.15*(1.-smoothstep(.02,.24,abs(join-1.1)))*stitch*stitchFilter;
            light*=1.+seam*(1.-smoothstep(.72,.8,vBind.y));
          }
          if(finishId>2.5) {
            float groove=.19*cos(ribPhase)-.088*cos(2.*ribPhase);
            light*=1.+ribFilter*groove;
          }
          light*=clamp(.78+.66*wrap+.12*fill,.36,1.44);
          light+=edgeTint*(sheen*(.081+.91*soft)+.182*pow(key,8.)+.049*edge);
          light*=occ;
        } else if(finishId<4.5) {
          light*=clamp(.95+.31*wrap,.65,1.27);
          light+=edgeTint*(.33*pow(key,18.)+sheen*soft*.88);
        } else if(finishId<5.5) {
          // Warm diffuse skin at grazing incidence and small specular lobes.
          light*=clamp(1.00+.103*wrap+.067*fill,.87,1.17);
          light+=edgeTint*(.19*pow(key,12.)+sheen*soft*.99+.16*edge);
          light+=vec3(.041,.012,.004)*edge*(1.-wrap)*.5;
          vec2 side=abs(vBind.xy);
          float front=smoothstep(.056,.111,vBind.z);
          float cheek=length((side-vec2(.06,1.625))*vec2(30.,38.));
          float shadow=length((side-vec2(.039,1.666))*vec2(24.,41.));
          float chin=length((side-vec2(.0,1.559))*vec2(12.,36.));
          float neck=length((side-vec2(.017,1.505))*vec2(15.,17.));
          float wrist=length((side-vec2(.223,.95))*vec2(28.,34.));
          light*=1.-.18*front*(1.-smoothstep(.28,1.25,shadow));
          light*=1.-.16*(1.-smoothstep(.19,1.18,neck));
          light*=1.-.25*(1.-smoothstep(.22,1.5,wrist));
          light*=mix(vec3(1.),vec3(1.10,1.075,1.09),front*(1.-smoothstep(.43,1.06,chin)));
          light*=mix(vec3(1.),vec3(1.01,.93,.96),front*(1.-smoothstep(.08,1.18,cheek)));
          float lipLine=length((side-vec2(.046,1.595))*vec2(105.,52.));
          light*=1.-.22*front*(1.-smoothstep(.14,1.,lipLine));
        } else if(finishId<6.5) {
          float nape=smoothstep(-.09,.01,crown.y);
          float band=1.-smoothstep(.012,.095,abs(crown.y-.065));
          light*=clamp(.57+.57*wrap+.084*fill,.31,1.13);
          light*=1.+.18*fibre*fibreFilter;
          light+=edgeTint*(.14*pow(key,19.)+sheen*(.06+soft*1.7))*(.63+.37*nape);
          light+=edgeTint*band*(.01+.066*key*key);
        } else {
          light+=edgeTint*(.82*pow(key,20.)+.77*soft);
        }
        outgoingLight=max(vec3(0.),light);
        #include <opaque_fragment>`);
  };
}

// Finish the subdivided pattern before binding. These diagonal tension
// folds bridge several original pattern rows, so their positions are sampled
// after stitching. Paint a narrow self-shadow below each leading edge.
function press(pos: number[], rgb: number[], glints: number[]) {
  const ridge=(d:number,width:number)=>Math.exp(-((d/width)**2));
  const clamp=(n:number)=>Math.max(0,Math.min(1,n));
  for(let i=0;i<pos.length/3;i++) {
    const id=glints[i*4+3];
    if(id!==1 && id!==2)continue;
    const index=i*3, x=pos[index], y=pos[index+1], z=pos[index+2];
    const side=Math.abs(x);
    let shade=1;
    if(id===1 && z<-.055 && y>1 && y<1.435 && side<.183) {
      const weight=clamp((-z-.055)*17)*clamp((.183-side)*22);
      const roll=y-1.112-.027*Math.sin(x*19+.73);
      const tuck=y-1.054+.039*Math.sin(14*x-.77);
      const blade=y-1.295-.058*Math.sin(13*x+.07);
      const pull=y-1.156-.61*side+x*.12;
      const peak=.019*ridge(roll,.025)+.013*ridge(tuck,.026)+.014*ridge(blade,.048)+.008*ridge(pull,.018);
      const hollow=.015*ridge(roll+.028,.023)+.009*ridge(tuck+.033,.018)+
        .012*ridge(blade+.043,.039)+.007*ridge(pull+.018,.016);
      pos[index+2]-=(peak-hollow)*weight;
      shade=1+(12*peak-20*hollow)*weight;
    }
    if(id===2 && side>.02 && z<-.027 && y<.932 && y>.28) {
      const pivot=side-.095;
      const weight=clamp((-z-.027)*25)*clamp((side-.02)*26);
      const knee=y-.524-.7*pivot;
      const seat=y-.791+.51*pivot-.012*Math.sign(x);
      const peak=.011*ridge(knee-.026,.032)+.008*ridge(seat,.029);
      const hollow=.012*ridge(knee,.021)+.008*ridge(seat+.025,.02);
      pos[index+2]-=weight*(peak-hollow);
      shade=1+weight*(17*peak-31*hollow);
    }
    for(let j=0;j<3;j++) rgb[index+j]*=shade;
  }
}


export const pullover: SurfaceTreatment = { sheen, texture:sweaterTexture, lighting:softenKey, press };
