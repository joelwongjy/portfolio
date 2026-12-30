import * as T from "three";

// Where the camera looks from behind: the player's place in the world, and how far this counts (0 inside a ride or a shop). What stands between is left out pixel by pixel.
export const way = { value: new T.Vector4() };
// where the camera stood when the last picture was drawn. During the reckoning of a frame ctx.camera is still in the rider's own head; it is only moved behind the ride at the end.
export const gaze = { on: false, at: new T.Vector3() };
export const WAY = /* glsl */ `
uniform vec4 uWay;
float inTheWay( vec3 seen ) {     // seen: from the eye, in the camera's own axes
  vec3 to = ( viewMatrix * vec4( uWay.xyz, 1.0 ) ).xyz; float far = length( to ), along = dot( seen, to / far );
  float k = min( smoothstep( 0.8, 1.9, length( seen ) ), 1.0 - 0.9 * smoothstep( 0.95, 0.4, length( seen - to / far * along ) ) * smoothstep( 0.7, 1.2, far - along ) * step( 0.0, along ) );
  return mix( 1.0, k, far < 7.0 ? uWay.w : 0.0 );
}
`;

const turn = { value: 0 };
export const flick = () => { turn.value = (turn.value + 5.588238) % 357.6; };
// for solid things thin enough to have the camera behind them: trunks, lamps, bins
export const seeThrough = <M extends T.Material>(m: M): M => {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    Object.assign(s.uniforms, { uWay: way, uTurn: turn });
    s.fragmentShader = s.fragmentShader.replace("void main() {", `uniform float uTurn;\n${WAY}\nvoid main() {\n float open_ = inTheWay( -vViewPosition ); if ( open_ < 0.99 && open_ < 0.03 + 0.94 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy + uTurn, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard;`);
  };
  m.customProgramCacheKey = () => `${key()}|way`;
  return m;
};
