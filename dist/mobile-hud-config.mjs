/** Owner-submitted configuration, captured from HUD sync server. */
export const HUD_RECEIPT = {
  "id": "3cb2ee2c-3c92-4938-8a08-ecb900a90799",
  "savedAt": "2026-12-21T08:07:47.773Z",
  "config": {
    "camera": "Focus Hero",
    "cameraScale": 1.31,
    "controls": [
      {
        "name": "Joystick",
        "x": 10.5,
        "y": 56.5,
        "s": 106,
        "o": 28
      },
      {
        "name": "Đánh",
        "x": 93,
        "y": 74.7,
        "s": 134,
        "o": 40
      },
      {
        "name": "Đập",
        "x": 84.1,
        "y": 57.1,
        "s": 132,
        "o": 40
      },
      {
        "name": "Lướt",
        "x": 80.9,
        "y": 80.9,
        "s": 133,
        "o": 40
      },
      {
        "name": "Ultimate",
        "x": 93.4,
        "y": 42.7,
        "s": 126,
        "o": 40
      },
      {
        "name": "Bảng điểm",
        "x": 81,
        "y": 7,
        "s": 84,
        "o": 95
      },
      {
        "name": "Menu",
        "x": 97,
        "y": 7,
        "s": 100,
        "o": 85
      },
      {
        "name": "Thanh tích lực",
        "x": 58,
        "y": 75,
        "s": 100,
        "o": 90
      }
    ],
    "joystick": {
      "type": "fixed",
      "sensitivity": 100,
      "deadzone": 14,
      "range": 100
    }
  }
};
export const HUD_CONFIG = HUD_RECEIPT.config;
const bases=[[120,120],[70,70],[60,60],[50,50],[50,50],[224,42],[30,32],[50,100]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function hudBox(i,w,h){
 const c=HUD_CONFIG.controls[i],unit=Math.min(w/800,h/365),b=bases[i],min=i<5||i===6?44:0;
 const width=Math.max(min,b[0]*unit*c.s/100),height=Math.max(min,b[1]*unit*c.s/100);
 return {width,height,x:clamp(c.x*w/100,width/2+3,w-width/2-3),y:clamp(c.y*h/100,height/2+3,h-height/2-3),opacity:c.o/100};
}
export function mountHudLayout(doc,win){
 const probe=doc.createElement('div');
 probe.style.cssText='position:fixed;inset:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);visibility:hidden;pointer-events:none';
 doc.body.append(probe);
 const sels=['.mobile-stick','[data-touch=clear]','[data-touch=smash]','[data-touch=dash]','[data-touch=ult]','.score-top','#matchMenuToggle'];
 let safe;
 const update=()=>{
  safe=probe.getBoundingClientRect();
  if(!safe.width||!safe.height)return;
  sels.forEach((sel,i)=>{
   const el=doc.querySelector(sel);if(!el)return;
   const b=hudBox(i,safe.width,safe.height);
   for(const [k,v] of Object.entries({x:b.x+safe.left,y:b.y+safe.top,w:b.width,h:b.height,o:b.opacity}))el.style.setProperty('--hud-'+k,k==='o'?String(v):v+'px');
  });
 };
 win.addEventListener('resize',update);win.visualViewport?.addEventListener('resize',update);update();
 return {safe:()=>safe,update};
}

// Screen-space arc follows the body rather than a percentage of viewport width.
// The right semicircle is centered over the body; radius scales with its screen height.
export function mobileChargeBounds(head,foot,safe,scale=1){
 const body=Math.max(1,Math.abs(foot.y-head.y));
 const size=Math.max(22,Math.min(112,body*1.16))*scale;
 const x=head.x+size*.12,y=(head.y+foot.y)/2;
 return {size,x:clamp(x,safe.left+size/2,safe.right-size/2),y:clamp(y,safe.top+size/2,safe.bottom-size/2)};
}
// Only release a pause the menu itself acquired; never pause a network match.
export function createMenuPause(){
 let owner=null;
 return (open,match,eligible)=>{
  if(!open){if(owner&&owner===match)owner.paused=false;owner=null;return false;}
  if(!eligible||!match||match.paused)return false;
  owner=match;match.paused=true;return true;
 };
}
