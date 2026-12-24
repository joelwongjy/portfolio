export const AGE = /* glsl */ `
struct Age { float chip, bare, dirt, dust, fade; };
float flaked( float field, float amount ) { float t = pow( 1.0 - clamp( amount, 0.0, 0.9 ), 6.0 ); return smoothstep( t, t + 0.04 + t * 0.06, field ); }
void aged( inout vec3 c, inout float rough, Age a, vec3 under ) {
  c = mix( c, vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ) * 1.06 + 0.016, a.fade );
  c = mix( c, mix( c * 1.25, vec3( 0.42, 0.37, 0.29 ), 0.14 + 0.28 * smoothstep( 0.01, 0.16, dot( c, vec3( 0.333 ) ) ) ), a.chip * 0.8 );
  c = mix( c, under, a.bare );
  c = mix( c, c * vec3( 0.42, 0.355, 0.28 ), a.dirt );
  c = mix( c, vec3( 0.25, 0.215, 0.17 ), a.dust );
  rough = mix( mix( rough, 0.78, max( a.chip * 0.7, a.bare ) ), 0.92, max( a.dirt * 0.55, a.dust * 0.85 ) );
}
`;

export const WARE = /* glsl */ `
      vec3 w = texture2D( uWear, vFlat * 1.7 ).rgb;
      vec3 wide = texture2D( uWear, vFlat * 0.21 + 0.37 ).rgb;
      vec3 fine = texture2D( uWear, vFlat * 3.7 ).rgb;
      float bend = length( fwidth( nonPerturbedNormal ) ) / max( length( fwidth( vAt ) ), 1e-5 ), away = length( vViewPosition );
      float edge = smoothstep( 35.0, 130.0, bend ) * ( 1.0 - smoothstep( 4.0, 11.0, away ) );
      float shine = step( 0.5, vKind.x ) * step( vKind.x, 1.5 ), low = exp( -max( vAt.y - 0.13, 0.0 ) * 4.0 ), old = vKind.z * step( 0.02, vKind.z );
      float ready = old * ( 0.012 + 0.05 * smoothstep( 0.3, 0.5, wide.g ) + 0.05 * low ) + edge * ( 0.08 + 0.55 * old ) * ( 0.25 + 1.6 * smoothstep( 0.25, 0.45, w.g ) );
      Age age;
      age.chip = flaked( max( w.r, fine.r * 0.7 ), ready ) * step( 0.02, vKind.z );
      age.bare = flaked( w.r, ready * 0.62 ) * step( 0.02, vKind.z );
      age.dirt = saturate( w.b * ( 1.0 - abs( upN.y ) ) * ( old + 0.35 * vKind.w ) * 1.1 + ( low * ( 0.35 + wide.g ) + smoothstep( 0.0, -0.8, upN.y ) * 0.35 ) * vKind.w * 0.75 );
      age.dust = saturate( vKind.w * smoothstep( 0.35, 1.0, upN.y ) * ( 0.12 + 0.75 * wide.g ) ) * 0.5;
      age.fade = ( 1.0 - shine ) * old * ( 0.1 + 0.3 * saturate( upN.y ) ) * wide.g * 1.6;`;

export const SHEET = ( low: boolean ) => /* glsl */ `
      float cloth = step( 0.05, vKind.w );
      vec3 w = texture2D( uWear, vAt.xy * 0.55 + vAt.zz * 0.31 ).rgb, run = ${low ? "w" : "texture2D( uWear, vec2( vAt.x + vAt.z, vAt.y * 0.35 ) * 1.3 + 0.4 ).rgb"};
      ${low ? "" : `vec2 yarn = vFlat * 5200.0; float close = saturate( 1.3 - 0.62 * max( length( fwidth( yarn ) ), 0.001 ) );
      diffuseColor.rgb *= 0.74 + 0.5 * w.g;
      diffuseColor.rgb *= 1.0 + cloth * close * ( 0.2 * sin( yarn.x ) * sin( yarn.y ) + 0.05 * sin( yarn.x * 0.23 + w.g * 9.0 ) );`}
      diffuseColor.rgb *= 1.0 + cloth * ( run.g - 0.337 ) * 0.7;
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.66, 0.58, 0.48 ), saturate( mix( w.b, run.b, cloth ) * 0.7 + 0.5 * exp( -max( vAt.y - 0.13, 0.0 ) * 5.0 ) ) );
      roughnessFactor = saturate( mix( 0.3 + run.b * 0.25 + smoothstep( 0.3, 0.5, run.g ) * 0.3, vKind.z, max( cloth, step( 0.7, vKind.z ) ) ) + ( w.g - 0.337 ) * 0.5 );`;
