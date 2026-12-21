export const BASE={
  "camera": "Focus Hero",
  "cameraScale": 1.31,
  "controls": [
    {
      "name": "Joystick",
      "x": 17,
      "y": 70,
      "s": 106,
      "o": 28
    },
    {
      "name": "Đánh",
      "x": 87,
      "y": 83,
      "s": 121,
      "o": 40
    },
    {
      "name": "Đập",
      "x": 80,
      "y": 61,
      "s": 123,
      "o": 40
    },
    {
      "name": "Lướt",
      "x": 75,
      "y": 83,
      "s": 136,
      "o": 40
    },
    {
      "name": "Ultimate",
      "x": 90,
      "y": 55,
      "s": 141,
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
  ]
};
export const IDS=['stick','clear','smash','dash','ult','score','menu','charge'];
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function normalize(input={}){const n=(v,d,a,b)=>Number.isFinite(v)?clamp(v,a,b):d;return {camera:'Focus Hero',cameraScale:n(input.cameraScale,1.31,1,1.45),controls:BASE.controls.map((c,i)=>{const v=input.controls?.find(x=>x.name===c.name)||{};return {name:c.name,x:n(v.x,c.x,0,100),y:n(v.y,c.y,0,100),s:n(v.s,c.s,50,160),o:n(v.o,c.o,10,100)}}),joystick:{type:input.joystick?.type==='floating'?'floating':'fixed',sensitivity:n(input.joystick?.sensitivity,100,50,150),deadzone:n(input.joystick?.deadzone,14,5,20),range:n(input.joystick?.range,100,70,130)}}};
export function layout(c,i,w,h){const unit=Math.min(w/800,h/365),b=[[120,120],[70,70],[60,60],[50,50],[50,50],[224,42],[30,32],[50,100]][i],min=i<5||i===6?44:0;const width=Math.max(min,b[0]*unit*c.s/100),height=Math.max(min,b[1]*unit*c.s/100);return {width,height,x:clamp(c.x*w/100,width/2+3,w-width/2-3),y:clamp(c.y*h/100,height/2+3,h-height/2-3),unit}}