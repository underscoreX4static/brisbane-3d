// Writes the Material Maker sources (.ptex) of the portable materials: assets-portables/matieres/sources/*.ptex
// node tools/pre-unity/matieres.mjs      then tools/pre-unity/matieres.sh exports the pictures with Material Maker 1.8.
// Asphalt, pavers, render and sandstone are the drawings of public/surface.js, read from it: what Unity gets is what the game shows. Wood and metal are new.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const src = readFileSync(new URL('../../public/surface.js', import.meta.url), 'utf8'), out = new URL('../../assets-portables/matieres/sources/', import.meta.url); mkdirSync(out, { recursive: true });
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); if (i < 0 || j < 0) throw Error('surface.js changed: ' + a); return src.slice(i + a.length, j); };
const tools = src.slice(src.indexOf('float h1(vec2 p)', src.indexOf('const TILE')), src.indexOf('void main()', src.indexOf('const TILE')));
const own = s => s.replace(/\b(h1|h2|vn|fb|vo|bond)\(/g, 'wh_$1(').split('\n').map(l => l.replace(/\/\/.*$/, ''));      // names of their own inside Material Maker
const more = `float vq(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,n),b=mod(i+1.,n);return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}`.replace(/\bvq\b/, 'wh_vq');
const lin = c => [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).toFixed(4); }).join(',');
// drawing: sets c (grey around .5, times the colour) and h (height); then roughness, occlusion, metal. m: metres covered by one tile. relief: metres between the lowest and the highest point
const L = {
  asphalte: { m: 4, tint: '#5c5e61', relief: .0035, draw: cut('// asphalt, 4 m\n', '\n }else if(uK<1.5)'), rough: '.94-.16*h', ao: 'mix(.72,1.,smoothstep(.15,.55,h))', metal: '0.' },
  trottoir: { m: 3.6, tint: '#b9b1a5', relief: .006, draw: cut('// granite pavers 600x300 in stretcher bond, 3.6 m\n', '\n }else if(uK<2.5)'), rough: '.88-.18*h', ao: 'mix(.55,1.,smoothstep(.20,.60,h))', metal: '0.' },
  beton: { m: 4, tint: '#b4b0a8', relief: .003, draw: cut('// rendered concrete, 4 m\n', '\n }else{'), rough: '.90-.12*h', ao: 'mix(.60,1.,smoothstep(.15,.50,h))', metal: '0.' },
  gres: { m: 3.6, tint: '#c2a985', relief: .010, draw: cut('// sandstone blocks 900x450, 3.6 m\n', '\n }else if(uK<4.5)'), rough: '.92-.14*h', ao: 'mix(.55,1.,smoothstep(.20,.60,h))', metal: '0.' },
  bois: { m: 2, tint: '#a9784c', relief: .0015, draw: `vec2 n=vec2(2.,12.);vec4 t=bond(u*n,n,.0,.5);float e=min(t.x*1.,t.y*.1667),j=smoothstep(.0008,.0030,e),id=h1(t.zw+3.),i2=h1(t.zw+11.);
   vec2 g=vec2(u.x,u.y)+vec2(id*.5,0.);float wv=(vq(g*vec2(6.,24.),vec2(6.,24.))-.5)*.012;vec2 q=vec2(g.x,u.y+wv);float gr=vq(q*vec2(8.,180.),vec2(8.,180.)),fi=vq(q*vec2(24.,512.),vec2(24.,512.)),bd=vq(q*vec2(4.,48.),vec2(4.,48.));
   float v=.50+.16*(id-.5)+.18*(bd-.5)+.16*(gr-.5)+.10*(fi-.5);c=vec3(v*(1.+.08*(i2-.5)),v,v*(1.-.10*(i2-.5)));c=mix(c*.30,c,j);h=.15+.65*j+.10*(gr-.5)+.10*(fi-.5);`, rough: '.62-.16*c.g-.06*j_', ao: 'mix(.55,1.,smoothstep(.20,.65,h))', metal: '0.' },
  metal: { m: 1, tint: '#b9bcc0', relief: .00012, draw: `float a=vq(u*vec2(6.,512.),vec2(6.,512.)),b=vq(u*vec2(16.,256.),vec2(16.,256.)),d=fb(u,4.);float v=.50+.05*(a-.5)+.04*(b-.5)+.05*(d-.5);c=vec3(v);h=.5+.25*(a-.5)+.20*(b-.5);`, rough: '.30+.16*(h-.5)+.10*(c.g-.5)', ao: '1.', metal: '1.' },
};
const list = {};
for (const [k, q] of Object.entries(L)) {
  const body = q.draw.replace(/\bvq\(/g, 'wh_vq('), code = [...own(tools), ...own(more), `vec4 wh_look(vec2 u){vec3 c=vec3(.5);float h=.5;`, ...own(body), `return vec4(clamp(c,0.,1.),clamp(h,0.,1.));}`,
    `vec3 wh_base(vec2 u){vec3 v=clamp(wh_look(u).rgb*2.*vec3(${lin(q.tint)}),0.,1.);return mix(1.055*pow(v,vec3(1./2.4))-.055,v*12.92,lessThanEqual(v,vec3(.0031308)));}`,
    `float wh_height(vec2 u){return wh_look(u).a;}`, `float wh_rough(vec2 u){vec4 l=wh_look(u);vec3 c=l.rgb;float h=l.a,j_=h;return clamp(${q.rough},0.04,1.);}`, `float wh_ao(vec2 u){float h=wh_look(u).a;return ${q.ao};}`, `float wh_metal(vec2 u){return ${q.metal};}`,
    // the relief, green towards the top of the picture once exported (OpenGL, three.js, Unity: Material Maker turns green and blue over). Drawn here: the normal map node of Material Maker 1.8 crashes in command line
    `vec3 wh_normal(vec2 u){float e=1./1024.,k=${(q.relief * 1024 / q.m / 2).toFixed(5)};return normalize(vec3(-(wh_height(u+vec2(e,0.))-wh_height(u-vec2(e,0.)))*k,-(wh_height(u+vec2(0.,e))-wh_height(u-vec2(0.,e)))*k,-1.))*.5+.5;}`, ''];
  const white = { a: 1, b: 1, g: 1, r: 1, type: 'Color' }, o = (type, f, shortdesc) => ({ type, [type]: f, shortdesc, longdesc: '' }), wire = (from, from_port, to, to_port) => ({ from, from_port, to, to_port });
  const g = { name: 'whm_' + k, label: 'Graph', type: 'graph', node_position: { x: 0, y: 0 }, parameters: {},
    nodes: [{ name: 'dessin', type: 'shader', node_position: { x: 0, y: 0 }, parameters: {}, shader_model: { name: 'Brisbane ' + k, shortdesc: 'Brisbane ' + k, longdesc: `tools/pre-unity/matieres.mjs, one tile = ${q.m} m`, code: '', global: code.join('\n'), instance: '', inputs: [], parameters: [], outputs: [o('rgb', 'wh_base($uv)', 'baseColor'), o('f', 'wh_metal($uv)', 'metallic'), o('f', 'wh_rough($uv)', 'roughness'), o('f', 'wh_height($uv)', 'height'), o('f', 'wh_ao($uv)', 'occlusion'), o('rgb', 'wh_normal($uv)', 'normal')] } },
      { name: 'Material', type: 'material', node_position: { x: 600, y: 0 }, export_paths: {}, parameters: { albedo_color: white, ao: 1, depth_scale: .2, emission_energy: 1, flags_transparent: false, metallic: 1, normal: 1, roughness: 1, size: 10, sss: 0 } }],
    connections: [wire('dessin', 0, 'Material', 0), wire('dessin', 1, 'Material', 1), wire('dessin', 2, 'Material', 2), wire('dessin', 5, 'Material', 4), wire('dessin', 4, 'Material', 5), wire('dessin', 3, 'Material', 6)] };
  writeFileSync(new URL(k + '.ptex', out), JSON.stringify(g, null, 1)); list[k] = { metresParCarreau: q.m, reliefEnMetres: q.relief, teinte: q.tint, origine: q.m === 2 || q.m === 1 ? 'nouveau dessin' : 'dessin de public/surface.js' };
}
writeFileSync(new URL('../matieres.json', out), JSON.stringify(list, null, 1)); console.log(Object.keys(list).join(' '));
