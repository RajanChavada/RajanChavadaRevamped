import { DoubleSide, Mesh, ShaderMaterial, type Group } from "three"

export function eggMaterial(egg: Group, atlas: ShaderMaterial) {
  const mesh = egg.getObjectByProperty("isMesh", true) as Mesh
  mesh.updateWorldMatrix(true, false)
  // Keep the toasted spots attached to the egg as it flips and shrinks onto the plate.
  const toEgg = egg.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  const heat = { value: 0 }
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...atlas.uniforms, heat, toEgg: { value: toEgg } },
    vertexShader: `
      uniform mat4 toEgg;
      varying vec2 coord;
      varying vec3 local;
      void main() {
        coord = uv;
        local = (toEgg * vec4(position, 1.)).xyz / .268;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D day, night;
      uniform float blend, heat;
      varying vec2 coord;
      varying vec3 local;

      float grain(vec2 p) {
        vec3 v = fract(p.xyx * vec3(.1031, .103, .0973));
        v += dot(v, v.yzx + 33.33);
        return fract((v.x + v.y) * v.z);
      }
      float noiseAt(vec2 p) {
        vec2 i = floor(p), f = smoothstep(0., 1., fract(p));
        return mix(mix(grain(i), grain(i + vec2(1,0)), f.x),
                   mix(grain(i + vec2(0,1)), grain(i + 1.), f.x), f.y);
      }
      void main() {
        vec3 color = mix(texture2D(day, coord), texture2D(night, coord), blend).rgb;
        if (heat > 0.) {
          vec2 pos = local.xz;
          float edge = smoothstep(.48, 1., length(pos));
          float rim = 1. - smoothstep(-.09, -.036, local.y);
          float yolk = 1. - smoothstep(.41, .47, length(pos - vec2(.015, -.06)));
          float spots = mix(noiseAt(pos * 9.), noiseAt(pos * 32.), .4);
          float toast = .76 * heat + .39 * edge - .21 * yolk + .5 * (spots - .5);
          float brown = smoothstep(.14, .6, toast);
          float charred = smoothstep(.49, .94, toast);
          vec3 crust = mix(vec3(.34, .13, .05), vec3(.115, .07, .065), smoothstep(.56, 1.18, toast));
          vec3 gold = color * vec3(1., .59, .22);
          vec3 cooked = mix(mix(color, gold, brown), crust * (.15 + color.r), charred);
          vec3 ash = mix(vec3(.075, .055, .06), vec3(.26, .20, .15), spots);
          ash += vec3(.32, .105, .015) * yolk * (1. - smoothstep(.37, .69, spots));
          cooked = mix(cooked, ash * (.27 + color.r), smoothstep(.84, 1., heat));
          cooked += rim * heat * vec3(.21, .115, .045);
          color = mix(color, cooked, smoothstep(0., .16, heat));
        }
        gl_FragColor = vec4(color, 1.);
      }
    `,
  })
  mesh.material = material
  return { heat, material }
}
