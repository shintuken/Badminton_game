import assert from 'node:assert/strict'
import * as T from './dist/three.module.min.js'
import {makeShuttle,keepShuttleAboveCourt} from './dist/shuttle-feel.mjs'
import {basicAthlete,drawBasic} from './dist/basic-athlete.mjs'
import {readFile} from 'node:fs/promises'
const v=new T.Vector3()
for(const scale of [.4,.75,1,1.4])for(let i=0;i<24;i++){
 const s=makeShuttle();s.scale.setScalar(scale);s.rotation.set(i*.49,i*.31,i*.67);s.position.set(1,-.1,2)
 keepShuttleAboveCourt(s);s.updateMatrixWorld(true)
 for(const c of s.children){const pos=c.geometry.attributes.position;for(let j=0;j<pos.count;j++)assert(v.fromBufferAttribute(pos,j).applyMatrix4(c.matrixWorld).y>=.115-1e-6)}
 assert.equal(s.position.x,1);assert.equal(s.position.z,2)
 s.position.y=3;keepShuttleAboveCourt(s);assert.equal(s.position.y,3)
}
const a=basicAthlete(),b=basicAthlete();assert.notEqual(a.root,b.root);assert.equal(a.root.children.length,b.root.children.length);assert(a.rim)
drawBasic(a,{dx:1,swing:.17},1,.016);assert(a.arms[0].rotation.x<-.5)
const html=await readFile('dist/index.html','utf8'),js=await readFile('dist/game.mjs','utf8'),css=await readFile('dist/ui410.css','utf8')
for(const mode of ['online','bot','duo','training']){assert(html.includes('mode-'+mode+'.webp'));assert((await readFile('dist/art/mode-'+mode+'.webp')).length>10000)}
assert(js.includes("mode!=='online'&&mode!=='ai'&&lobbyPage!=='setup'"))
assert(js.includes('const useGlb=!!glb'));assert(!js.includes('champion(id,heroes[id])'))
assert(css.includes('from 15deg'));assert(css.includes('vsFlyIn .42s .65s'));assert(js.includes('depthTest:!strong'))
console.log('PASS V4.10: exact shuttle ground support (96 poses), neutral fallback, mode art, integrated AI setup, right attack arc, VS order')
