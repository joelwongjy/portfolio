const KEEN = /^(map|emissiveMap|print|gilt|uMap|uCol|uAtlas|uStone|uLeaf|uWood)$/;

export const keen = (gl: WebGL2RenderingContext, bias: string) => {
  const source = gl.shaderSource.bind(gl), extra = `, ${bias} `;
  const rewrite = (text: string) => {
    const call = /\btexture(?:2D)?\s*\(/g;
    let out = "", from = 0;
    for (let hit = call.exec(text); hit; hit = call.exec(text)) {
      const start = call.lastIndex;
      let depth = 1, commas = 0, i = start;
      for (; i < text.length && depth; i++) {
        const c = text.charCodeAt(i);
        if (c === 40 || c === 91) depth++;
        else if (c === 41 || c === 93) depth--;
        else if (c === 44 && depth === 1) commas++;
      }
      if (commas !== 1 || !KEEN.test(text.slice(start, text.indexOf(",", start)).trim())) continue;
      out += text.slice(from, i - 1) + extra;
      from = i - 1;
    }
    return out + text.slice(from);
  };
  const once = (text: string) => {
    let last = "", now = text;
    for (let i = 0; i < 3 && now !== last; i++) { last = now; now = rewrite(now); }
    return now;
  };
  const veil = (text: string) => {
    if (!text.includes("#define ALPHA_TO_COVERAGE") && !text.includes("#define VEIL")) return text;
    const main = text.lastIndexOf("void main()"), end = text.lastIndexOf("}");
    if (main < 0) return text;
    const cut = (of: string) => `\n float veilTurn = fract( projectionMatrix[ 2 ].x * 4093.7 + projectionMatrix[ 2 ].y * 2711.3 );\n if ( ${of} < 0.03 + 0.94 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) + veilTurn ) ) discard;\n`;
    const early = text.indexOf("float faceDirection", main), head = `${text.slice(0, main)}uniform highp mat4 projectionMatrix;\n`;
    const veiled = early > 0 ? `${head}${text.slice(main, early)}${cut("diffuseColor.a")}${text.slice(early, end)}` : `${head}${text.slice(main, end)}${cut("gl_FragColor.a")}`;
    return `${veiled}\n gl_FragColor.a = 1.0;\n}${text.slice(end + 1)}`;
  };
  const mixing = gl.blendFuncSeparate.bind(gl);
  gl.blendFuncSeparate = (a, b) => mixing(a, b, gl.ZERO, gl.ONE);
  gl.shaderSource = (shader, text) => source(shader, text.includes("#define varying in") && text.includes("#define texture2D texture") ? veil(once(text)) : text);
};
