(function (global) {
  'use strict';

  /* ==================== DETERMINISTIC PRNG ==================== */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ==================== SHARED GLSL MATH ==================== */
  const SHARED_FAN_GLSL = /* glsl */ `
    const float TAN_HALF_FOV = 0.26794919243; // tan(15 deg)
    const float HH = 1.6076951546;            // 6.0 * tan(15 deg)
    const float PI = 3.14159265359;
    const float TAU = 6.28318530718;

    vec3 cameraTransform(vec3 worldPos, float dolly, float yaw) {
      float cy = cos(yaw);
      float sy = sin(yaw);
      // Yaw around world origin (z = 0)
      vec3 p;
      p.x = worldPos.x * cy - worldPos.z * sy;
      p.y = worldPos.y;
      p.z = worldPos.x * sy + worldPos.z * cy;
      float camZ = 6.0 - dolly;
      return vec3(p.x, p.y, p.z - camZ);
    }

    vec4 projectCam(vec3 pCam, float aspect) {
      float w = max(0.22, -pCam.z);
      float ndcX = pCam.x / (w * TAN_HALF_FOV * aspect);
      float ndcY = pCam.y / (w * TAN_HALF_FOV);
      return vec4(ndcX, ndcY, w, 1.0);
    }

    // Fan mode: integrates heading in 20 steps of arc length.
    // Returns world position mirrored horizontally so fans erupt from right and sweep left.
    vec3 evalFanPos(
      float u,
      vec4 s1,
      vec4 s2,
      vec2 originScreen,
      float fanLen,
      float spread,
      float waveAmp,
      float droop,
      float curl,
      float trumpetMix,
      float time,
      float aspect
    ) {
      float HW = HH * aspect;
      float ox = (originScreen.x - 0.5) * 2.0 * HW;
      float oy = (0.5 - originScreen.y) * 2.0 * HH;

      // Target angle (signed, weighted via seed1.x in [-1, 1])
      float theta0 = (s1.x * 2.0 - 1.0) * spread * 0.62;
      float strandLen = fanLen * (0.72 + 0.42 * s1.w);
      float freq = mix(1.6, 3.6, s2.z);
      float phase = s2.x * TAU;
      float speed = 0.65 + 0.75 * s2.w;
      float az = (s2.y - 0.5) * 1.4;
      float isFgBokeh = step(0.965, s1.z);

      float s0 = mix(0.24, 0.56, s1.y);
      float du = u / 20.0;
      float xAcc = 0.0;
      float yAcc = 0.0;

      for (int i = 0; i < 20; i++) {
        float tNorm = (float(i) + 0.5) * du;
        float s = tNorm * strandLen;

        // 1. Early bend: trumpet (1 - exp(-s/s0)) + late bend (1 - exp(-(s/s0)^2)) + subtle drift
        float r1 = 1.0 - exp(-s / max(0.08, s0));
        float r2 = 1.0 - exp(-(s * s) / max(0.04, s0 * s0));
        float earlyBend = theta0 * (mix(r2, r1, trumpetMix) + 0.08 * tNorm);

        // 2. Travelling wave fading in over first 35% of arc length
        float waveEnv = smoothstep(0.0, 0.35, tNorm);
        float wave = sin(s * freq + phase - time * speed * 1.4) * waveAmp * (0.35 + 0.65 * s1.y) * waveEnv;

        // 3. Droop (gravity downward, capped at -1.62 rad so strands never curl backward)
        float droopTerm = -droop * tNorm * (0.55 + 0.65 * s2.y);

        // 4. Extra length-growing curl
        float curlTerm = curl * tNorm * (1.0 - 0.35 * tNorm) * theta0 * 0.55 * (0.5 + 0.5 * s1.y);

        float theta = max(-1.62, earlyBend + wave + droopTerm + curlTerm);
        float ds = du * strandLen;
        xAcc += cos(theta) * ds;
        yAcc += sin(theta) * ds;
      }

      // Depth spread along azimuth + ~3.5% foreground bokeh strands near camera lens
      float zWorld = sin(az) * xAcc * 0.45 + (s2.y - 0.5) * 0.55;
      zWorld += isFgBokeh * (2.6 * smoothstep(0.08, 0.65, u));

      // Mirror horizontally: erupt right -> sweep left
      return vec3(ox - xAcc, oy + yAcc, zWorld);
    }
  `;

  /* ==================== STRAND SHADERS (MODES 0, 1, 2) ==================== */
  const STRAND_VS = `#version 300 es
    precision highp float;

    layout(location = 0) in vec2 aVert;   // (u in [0,1], side in {-1, +1})
    layout(location = 1) in vec4 aSeed1;  // x: angle/order, y: thickness/rand, z: brightness/fg, w: length
    layout(location = 2) in vec4 aSeed2;  // x: phase, y: az/droop, z: freq, w: speed/wallOffset

    uniform int   uMode;        // 0 = fan/brush/signal, 1 = beam/hourglass/tube, 2 = iris
    uniform float uTime;
    uniform float uAspect;
    uniform float uDPR;
    uniform vec2  uRes;
    uniform float uDolly;
    uniform float uYaw;
    uniform float uWidth;
    uniform float uFocus;
    uniform float uDof;
    uniform float uAlpha;
    uniform float uReveal;
    uniform float uDensity;

    // Fan uniforms
    uniform vec2  uOrigin;
    uniform float uFanLen;
    uniform float uSpread;
    uniform float uWaveAmp;
    uniform float uDroop;
    uniform float uCurl;
    uniform float uTrumpet;
    uniform float uWallX;
    uniform float uWallDim;     // 1.0 = no wall dim, 0.30 = hero settle, 0.0 = brush W2 dissolve
    uniform float uWallSoft;    // softness width of wall boundary

    // Beam / Hourglass / Satin Tube uniforms
    uniform float uBeamLen;
    uniform float uHornRad;
    uniform float uRingRad;
    uniform float uTwist;
    uniform float uRoll;
    uniform float uHourglassMix;
    uniform float uSnap;
    uniform float uTubeMix;
    uniform float uTubeRad;
    uniform float uTubeScale;
    uniform float uTubeX;
    uniform float uTubeZ;
    uniform float uTubeTilt;

    // Iris uniforms
    uniform float uIrisIn;
    uniform float uIrisOut;
    uniform float uIrisTilt;
    uniform float uIrisY;
    uniform float uIrisBright;

    out float vSide;
    out float vU;
    out float vBright;
    out float vDofAtten;
    out float vTipFade;
    out float vWallFactor;
    out float vSatin;
    out float vOuterWeight;
    out float vModeF;

    ${SHARED_FAN_GLSL}

    // 16-point Catmull-Rom spline for the glossy satin conduit fly-by
    vec3 getTubeCP(int idx) {
      int k = clamp(idx, 0, 15);
      if (k == 0)  return vec3(-3.30, -1.75, -1.80);
      if (k == 1)  return vec3(-2.65, -1.30, -1.15);
      if (k == 2)  return vec3(-2.05, -0.75, -0.50);
      if (k == 3)  return vec3(-1.45, -0.08,  0.10);
      if (k == 4)  return vec3(-0.88,  0.66,  0.55);
      if (k == 5)  return vec3(-0.34,  1.22,  0.80);
      if (k == 6)  return vec3( 0.22,  1.42,  0.76);
      if (k == 7)  return vec3( 0.72,  1.16,  0.48);
      if (k == 8)  return vec3( 0.94,  0.55,  0.14);
      if (k == 9)  return vec3( 0.76, -0.18, -0.10);
      if (k == 10) return vec3( 0.36, -0.78,  0.02);
      if (k == 11) return vec3( 0.14, -1.08,  0.34);
      if (k == 12) return vec3( 0.45, -1.02,  0.66);
      if (k == 13) return vec3( 1.12, -0.64,  0.80);
      if (k == 14) return vec3( 1.98, -0.16,  0.52);
      return vec3(2.95, 0.25, -0.15);
    }

    vec3 catmullRom(float t) {
      float scaled = clamp(t, 0.0, 0.9999) * 13.0 + 1.0;
      int i1 = int(floor(scaled));
      float f = fract(scaled);
      vec3 p0 = getTubeCP(i1 - 1);
      vec3 p1 = getTubeCP(i1);
      vec3 p2 = getTubeCP(i1 + 1);
      vec3 p3 = getTubeCP(i1 + 2);
      float f2 = f * f;
      float f3 = f2 * f;
      return 0.5 * (
        (2.0 * p1) +
        (-p0 + p2) * f +
        (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * f2 +
        (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * f3
      );
    }

    vec3 evalBeamOrTubePos(float u, vec4 s1, vec4 s2) {
      float HW = HH * uAspect;
      float ox = (uOrigin.x - 0.5) * 2.0 * HW;
      float oy = (0.5 - uOrigin.y) * 2.0 * HH;

      // Angle snapped progressively to 72 evenly ordered slots around the ring
      float rawPhi = s1.x * TAU;
      float snapPhi = (floor(s1.x * 72.0) / 72.0) * TAU;
      float phi = mix(rawPhi, snapPhi, uSnap);

      // 1) Beam / Horn morphing to ruled woven hourglass
      float halfSpan = uBeamLen * 0.5;
      float xLocalBeam = mix(0.0, -uBeamLen, u);
      float hornProfile = mix(0.18, 1.0, pow(u, 0.72));
      float rBeam = uHornRad * hornProfile * (0.45 + 0.75 * s1.y);
      vec3 beamPt = vec3(
        xLocalBeam,
        cos(phi + u * 0.6) * rBeam,
        sin(phi + u * 0.6) * rBeam
      );

      // Ruled hourglass: straight chord between two twisted circular end rings
      float phiA = phi - uTwist * 0.5 + uTime * 0.14;
      float phiB = phi + uTwist * 0.5 + uTime * 0.14;
      vec3 ringA = vec3(-halfSpan, cos(phiA) * uRingRad, sin(phiA) * uRingRad);
      vec3 ringB = vec3( halfSpan, cos(phiB) * uRingRad, sin(phiB) * uRingRad);
      // Slight gentle breathing wave
      float breath = sin(u * 4.0 + s2.x - uTime * 1.1) * 0.018 * (1.0 - uSnap * 0.7);
      vec3 hgPt = mix(ringA, ringB, u) + vec3(0.0, breath, breath * 0.6);

      vec3 pLocal = mix(beamPt, hgPt, uHourglassMix);

      // Counter-clockwise roll in XY plane
      float cr = cos(uRoll);
      float sr = sin(uRoll);
      vec3 pRolled = vec3(
        pLocal.x * cr - pLocal.y * sr,
        pLocal.x * sr + pLocal.y * cr,
        pLocal.z
      );

      vec3 anchor = mix(vec3(ox, oy, 0.0), vec3(0.0, 0.06, 0.0), uHourglassMix);
      vec3 hgWorld = anchor + pRolled;

      if (uTubeMix <= 0.001) {
        return hgWorld;
      }

      // 2) 16-point Catmull-Rom Satin Tube
      vec3 c0 = catmullRom(u);
      vec3 cNext = catmullRom(min(1.0, u + 0.01));
      vec3 cPrev = catmullRom(max(0.0, u - 0.01));
      vec3 tang = normalize(cNext - cPrev);
      vec3 refUp = abs(tang.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
      vec3 nrm = normalize(cross(refUp, tang));
      vec3 bnm = cross(tang, nrm);

      float phTube = rawPhi + u * 2.2;
      vec3 tubePt = c0 + (nrm * cos(phTube) + bnm * sin(phTube)) * uTubeRad * (0.72 + 0.45 * s1.y);
      tubePt *= uTubeScale;

      // Tilt tube around X and drift X/Z toward camera
      float ct = cos(uTubeTilt);
      float st = sin(uTubeTilt);
      vec3 tubeTilted = vec3(
        tubePt.x + uTubeX,
        tubePt.y * ct - tubePt.z * st,
        tubePt.y * st + tubePt.z * ct + uTubeZ
      );

      return mix(hgWorld, tubeTilted, uTubeMix);
    }

    vec3 evalIrisPos(float u, vec4 s1, vec4 s2) {
      float theta = s1.x * TAU + sin(uTime * 0.25 + s2.x) * 0.018;
      float rOut = uIrisOut * (0.86 + 0.24 * s1.w);
      float r = mix(uIrisIn, rOut, u);
      // Shallow cone facing camera
      float zCone = (1.0 - u) * 0.24 + (s2.y - 0.5) * 0.06;
      vec3 p = vec3(cos(theta) * r, sin(theta) * r, zCone);

      // Subtle tilt around X
      float ct = cos(uIrisTilt);
      float st = sin(uIrisTilt);
      vec3 pt = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);
      float cy = (0.5 - uIrisY) * 2.0 * HH;
      return pt + vec3(0.0, cy, 0.25);
    }

    vec3 evalPos(float u) {
      if (uMode == 0) {
        return evalFanPos(
          u, aSeed1, aSeed2,
          uOrigin, uFanLen, uSpread, uWaveAmp, uDroop, uCurl, uTrumpet, uTime, uAspect
        );
      } else if (uMode == 1) {
        return evalBeamOrTubePos(u, aSeed1, aSeed2);
      } else {
        return evalIrisPos(u, aSeed1, aSeed2);
      }
    }

    void main() {
      // Density gating (cleanly reveals strand count 30% -> 100%)
      if (aSeed1.z > uDensity || uAlpha <= 0.001 || uReveal <= 0.001) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }

      float u = aVert.x;
      float side = aVert.y;
      float eps = 0.0104;

      vec3 p0 = evalPos(u);
      vec3 pPrev = evalPos(max(0.0, u - eps));
      vec3 pNext = evalPos(min(1.0, u + eps));

      vec3 c0 = cameraTransform(p0, uDolly, uYaw);
      vec3 cPrev = cameraTransform(pPrev, uDolly, uYaw);
      vec3 cNext = cameraTransform(pNext, uDolly, uYaw);

      vec4 pr0 = projectCam(c0, uAspect);
      vec4 prPrev = projectCam(cPrev, uAspect);
      vec4 prNext = projectCam(cNext, uAspect);

      vec2 sc0 = pr0.xy * uRes * 0.5;
      vec2 scDir = (prNext.xy - prPrev.xy) * uRes * 0.5;
      float dirLen = length(scDir);
      vec2 tangent = dirLen > 0.0001 ? scDir / dirLen : vec2(1.0, 0.0);
      vec2 normal = vec2(-tangent.y, tangent.x);

      float wDepth = pr0.z;
      float baseWidth = uWidth * uDPR * (6.0 / wDepth) * (0.55 + 0.9 * aSeed1.y);
      float dofBlur = abs(wDepth - uFocus) * uDof * uDPR;
      float totalWidth = min(baseWidth + dofBlur, 110.0 * uDPR);
      float dofAtten = baseWidth / max(baseWidth, totalWidth);

      vec2 offsetNdc = (normal * side * totalWidth) / uRes;
      gl_Position = vec4(pr0.xy + offsetNdc, 0.0, 1.0);

      vSide = side;
      vU = u;
      vDofAtten = dofAtten;
      vModeF = float(uMode);
      vOuterWeight = abs(aSeed1.x * 2.0 - 1.0);

      // Tip & reveal fade over soft 6% band
      float revealFade = 1.0 - smoothstep(uReveal - 0.06, uReveal, u);
      float endTaper = smoothstep(0.0, 0.03, u) * (1.0 - smoothstep(0.92, 1.0, u));
      vTipFade = revealFade * (uMode == 2 ? (smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.82, 1.0, u))) : endTaper);

      // Wall dim boundary (screen X in [0, 1])
      float sx = pr0.x * 0.5 + 0.5;
      float wallBoundary = uWallX + (aSeed2.w - 0.5) * 0.035;
      if (uMode == 0 && uWallDim < 0.999) {
        float tWall = smoothstep(wallBoundary - uWallSoft, wallBoundary + uWallSoft, sx);
        vWallFactor = mix(uWallDim, 1.0, tWall);
      } else {
        vWallFactor = 1.0;
      }

      // Satin shading for Mode 1 tube
      if (uMode == 1 && uTubeMix > 0.001) {
        float ph = aSeed1.x * TAU;
        float rim = pow(abs(cos(ph)), 2.0);
        vSatin = mix(1.0, mix(0.12, 1.5, rim), uTubeMix);
      } else {
        vSatin = 1.0;
      }

      float baseBright = (0.55 + 0.9 * fract(aSeed1.z * 7.13));
      vBright = baseBright * uAlpha * (uMode == 2 ? uIrisBright : 1.0);
    }
  `;

  const STRAND_FS = `#version 300 es
    precision highp float;

    in float vSide;
    in float vU;
    in float vBright;
    in float vDofAtten;
    in float vTipFade;
    in float vWallFactor;
    in float vSatin;
    in float vOuterWeight;
    in float vModeF;

    out vec4 fragColor;

    // Linear-space palette (channels squared)
    const vec3 COL_DEEP   = vec3(0.02108, 0.15072, 0.84928); // #2563EB^2
    const vec3 COL_COBALT = vec3(0.05349, 0.25991, 0.93065); // #3B82F6^2
    const vec3 COL_SOFT   = vec3(0.14173, 0.41843, 0.96117); // #60A5FA^2
    const vec3 COL_WHITE  = vec3(1.0,     1.0,     1.0    ); // #FFFFFF^2

    void main() {
      float x = vSide;
      float body = exp(-x * x * 2.4);
      float core = exp(-x * x * 14.0);

      vec3 strandCol;
      if (vModeF > 1.5) {
        // Cobalt Iris: white-hot centre -> #3B82F6 -> #2563EB outer tips
        vec3 radialCol = mix(COL_WHITE, COL_COBALT, smoothstep(0.0, 0.48, vU));
        radialCol = mix(radialCol, COL_DEEP, smoothstep(0.48, 1.0, vU));
        strandCol = radialCol * body + COL_WHITE * core * (1.0 - vU * 0.65) * 0.7;
      } else {
        // Fan / Brush / Beam / Hourglass / Satin Tube
        vec3 baseTint = mix(COL_COBALT, COL_DEEP, vOuterWeight * 0.65);
        vec3 bodyCol = mix(baseTint, COL_SOFT, smoothstep(0.0, 0.35, 1.0 - vU) * 0.25);
        strandCol = bodyCol * body + mix(COL_SOFT, COL_WHITE, 0.72) * core * 0.88;
      }

      float intensity = vBright * vDofAtten * vTipFade * vWallFactor * vSatin;
      vec3 finalCol = strandCol * intensity;
      if (max(finalCol.r, max(finalCol.g, finalCol.b)) < 0.0004) discard;
      fragColor = vec4(finalCol, 1.0);
    }
  `;

  /* ==================== PARTICLE WALL SHADERS (28-STEP CROSSING WALK) ==================== */
  const WALL_VS = `#version 300 es
    precision highp float;

    layout(location = 0) in vec4 aSeed1;
    layout(location = 1) in vec4 aSeed2;

    uniform float uTime;
    uniform float uAspect;
    uniform float uDPR;
    uniform float uDolly;
    uniform float uYaw;
    uniform vec2  uOrigin;
    uniform float uFanLen;
    uniform float uSpread;
    uniform float uWaveAmp;
    uniform float uDroop;
    uniform float uCurl;
    uniform float uTrumpet;
    uniform float uWallX;
    uniform float uAlpha;
    uniform float uNarrowScale;

    out float vBright;
    out float vIsBokeh;

    ${SHARED_FAN_GLSL}

    void main() {
      // ~62% of strands produce a glowing wall bead
      if (uAlpha <= 0.001 || aSeed1.z > 0.62) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        return;
      }

      float jitter = (aSeed2.w - 0.5) * 0.032;
      float targetX = uWallX - 0.008 + jitter;

      // Walk the strand in 28 steps to locate its exact wall crossing
      vec4 bestPr = vec4(2.0, 2.0, 6.0, 0.0);
      float bestDist = 99.0;
      float prevSx = 1.5;
      bool found = false;

      for (int s = 1; s <= 28; s++) {
        float u = float(s) / 28.0;
        vec3 wp = evalFanPos(
          u, aSeed1, aSeed2,
          uOrigin, uFanLen, uSpread, uWaveAmp, uDroop, uCurl, uTrumpet, uTime, uAspect
        );
        vec3 cp = cameraTransform(wp, uDolly, uYaw);
        vec4 pr = projectCam(cp, uAspect);
        float sx = pr.x * 0.5 + 0.5;
        float dist = abs(sx - targetX);

        if (dist < bestDist) {
          bestDist = dist;
          bestPr = pr;
        }
        if (prevSx >= targetX && sx <= targetX) {
          found = true;
          break;
        }
        prevSx = sx;
      }

      if (!found && bestDist > 0.045) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        return;
      }

      gl_Position = vec4(bestPr.xy, 0.0, 1.0);

      float r = aSeed1.y;
      float w = bestPr.z;
      // ~7% expand into large defocused cobalt bokeh discs (7x size, capped 110px, 16% alpha)
      float isBig = step(0.576, aSeed1.z); // ~7% of the 62% active particles
      float basePx = min(13.0, (3.0 + r * r * 10.0) * (6.0 / w)) * uNarrowScale;
      float finalPx = isBig > 0.5 ? min(110.0, basePx * 7.0) : basePx;

      gl_PointSize = finalPx * uDPR;
      float beadBright = mix(0.7, 1.9, fract(aSeed2.x * 3.7));
      vBright = beadBright * uAlpha * (isBig > 0.5 ? 0.16 : 1.0);
      vIsBokeh = isBig;
    }
  `;

  const WALL_FS = `#version 300 es
    precision highp float;

    in float vBright;
    in float vIsBokeh;
    out vec4 fragColor;

    const vec3 COL_COBALT = vec3(0.05349, 0.25991, 0.93065);
    const vec3 COL_SOFT   = vec3(0.14173, 0.41843, 0.96117);
    const vec3 COL_WHITE  = vec3(1.0,     1.0,     1.0    );

    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      float d2 = dot(p, p);
      if (d2 > 1.0) discard;

      vec3 col;
      if (vIsBokeh > 0.5) {
        float disc = smoothstep(1.0, 0.18, d2);
        col = mix(COL_COBALT, COL_SOFT, 0.45) * disc * vBright;
      } else {
        float halo = exp(-d2 * 3.4);
        float core = exp(-d2 * 16.0);
        col = (COL_SOFT * halo * 0.72 + COL_WHITE * core * 1.15) * vBright;
      }
      fragColor = vec4(col, 1.0);
    }
  `;

  /* ==================== BOKEH & IGNITION NODE SHADERS ==================== */
  const BOKEH_VS = `#version 300 es
    precision highp float;

    layout(location = 0) in vec4 aBokeh; // x, y (0..1), z: sizeRand, w: phase

    uniform float uTime;
    uniform float uDPR;
    uniform float uAlpha;
    uniform vec2  uParallax;
    uniform int   uIsNode;
    uniform vec2  uNodePos;
    uniform float uNodeSize;

    out float vAlpha;
    out float vTint;
    out float vIsNodeF;

    void main() {
      if (uAlpha <= 0.001) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        return;
      }

      if (uIsNode == 1) {
        vec2 ndc = vec2(uNodePos.x * 2.0 - 1.0, 1.0 - uNodePos.y * 2.0);
        gl_Position = vec4(ndc, 0.0, 1.0);
        gl_PointSize = uNodeSize * uDPR;
        vAlpha = uAlpha;
        vTint = 1.0;
        vIsNodeF = 1.0;
        return;
      }

      float r = aBokeh.z;
      float driftX = fract(aBokeh.x - uTime * (0.007 + 0.012 * r));
      float floatY = aBokeh.y + sin(uTime * (0.4 + 0.5 * r) + aBokeh.w * 6.2831) * 0.032;
      vec2 screenPos = vec2(driftX, floatY) + uParallax * (0.015 + 0.035 * r);
      vec2 ndc = vec2(screenPos.x * 2.0 - 1.0, 1.0 - screenPos.y * 2.0);

      gl_Position = vec4(ndc, 0.0, 1.0);
      gl_PointSize = (10.0 + r * r * 150.0) * uDPR;
      vAlpha = 0.38 * uAlpha * (0.45 + 0.55 * (1.0 - r * 0.5));
      vTint = aBokeh.w;
      vIsNodeF = 0.0;
    }
  `;

  const BOKEH_FS = `#version 300 es
    precision highp float;

    in float vAlpha;
    in float vTint;
    in float vIsNodeF;
    out vec4 fragColor;

    const vec3 COL_DEEP   = vec3(0.02108, 0.15072, 0.84928);
    const vec3 COL_COBALT = vec3(0.05349, 0.25991, 0.93065);
    const vec3 COL_SOFT   = vec3(0.14173, 0.41843, 0.96117);
    const vec3 COL_WHITE  = vec3(1.0,     1.0,     1.0    );

    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      float d2 = dot(p, p);
      if (d2 > 1.0) discard;

      if (vIsNodeF > 0.5) {
        float halo = exp(-d2 * 3.8);
        float core = exp(-d2 * 22.0);
        vec3 col = (COL_COBALT * halo * 0.85 + COL_WHITE * core * 2.4) * vAlpha;
        fragColor = vec4(col, 1.0);
        return;
      }

      // Soft defocused lens disc with slight optical edge ring
      float soft = smoothstep(1.0, 0.12, d2) * (0.78 + 0.22 * smoothstep(0.25, 0.82, d2));
      vec3 c = mix(COL_DEEP, COL_SOFT, vTint);
      fragColor = vec4(c * soft * vAlpha * 0.34, 1.0);
    }
  `;

  /* ==================== FULLSCREEN POSTPROCESS (BLUR + COMPOSITE) ==================== */
  const QUAD_VS = `#version 300 es
    precision highp float;
    out vec2 vUv;
    void main() {
      vec2 pos = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
      vUv = pos * 0.5 + 0.5;
      gl_Position = vec4(pos, 0.0, 1.0);
    }
  `;

  // 9-tap separable Gaussian blur
  const BLUR_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uStep;
    out vec4 fragColor;

    void main() {
      vec3 sum = texture(uTex, vUv).rgb * 0.2270270270;
      sum += texture(uTex, vUv + uStep * 1.0).rgb * 0.1945945946;
      sum += texture(uTex, vUv - uStep * 1.0).rgb * 0.1945945946;
      sum += texture(uTex, vUv + uStep * 2.0).rgb * 0.1216216216;
      sum += texture(uTex, vUv - uStep * 2.0).rgb * 0.1216216216;
      sum += texture(uTex, vUv + uStep * 3.0).rgb * 0.0540540541;
      sum += texture(uTex, vUv - uStep * 3.0).rgb * 0.0540540541;
      sum += texture(uTex, vUv + uStep * 4.0).rgb * 0.0162162162;
      sum += texture(uTex, vUv - uStep * 4.0).rgb * 0.0162162162;
      fragColor = vec4(sum, 1.0);
    }
  `;

  const COPY_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    out vec4 fragColor;
    void main() {
      fragColor = texture(uTex, vUv);
    }
  `;

  // Composite: sharp + blur1/4 * 0.26 + blur1/8 * 0.34, tone curve 1 - exp(-c * 0.95) over #090B0F
  const COMPOSITE_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uSharp;
    uniform sampler2D uBlurQ;
    uniform sampler2D uBlurE;
    out vec4 fragColor;

    // #090B0F linear (channel squared)
    const vec3 STAGE_LIN = vec3(0.0012457, 0.0018608, 0.0034602);

    void main() {
      vec3 sharp = texture(uSharp, vUv).rgb;
      vec3 blurQ = texture(uBlurQ, vUv).rgb;
      vec3 blurE = texture(uBlurE, vUv).rgb;

      vec3 c = sharp + blurQ * 0.26 + blurE * 0.34;
      vec3 tone = 1.0 - exp(-c * 0.95);
      vec3 outLin = STAGE_LIN + tone * (1.0 - STAGE_LIN);
      fragColor = vec4(sqrt(max(outLin, 0.0)), 1.0);
    }
  `;

  /* ==================== ENGINE CLASS ==================== */
  class GridFibreEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = null;
      this.ready = false;
      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.useFloat = false;
      this.fbos = {};

      this.init();
    }

    init() {
      const gl = this.canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        powerPreference: 'high-performance'
      });
      if (!gl) return;
      this.gl = gl;

      // RGBA16F when EXT_color_buffer_float is available, fallback RGBA8
      this.useFloat = !!gl.getExtension('EXT_color_buffer_float');

      // Compile programs
      this.progStrand = this.createProgram(STRAND_VS, STRAND_FS);
      this.progWall = this.createProgram(WALL_VS, WALL_FS);
      this.progBokeh = this.createProgram(BOKEH_VS, BOKEH_FS);
      this.progBlur = this.createProgram(QUAD_VS, BLUR_FS);
      this.progCopy = this.createProgram(QUAD_VS, COPY_FS);
      this.progComp = this.createProgram(QUAD_VS, COMPOSITE_FS);

      if (!this.progStrand || !this.progWall || !this.progBokeh || !this.progBlur || !this.progComp) {
        return;
      }

      // Cache uniform locations
      this.uStrand = this.getUniforms(this.progStrand, [
        'uMode', 'uTime', 'uAspect', 'uDPR', 'uRes', 'uDolly', 'uYaw', 'uWidth', 'uFocus', 'uDof',
        'uAlpha', 'uReveal', 'uDensity', 'uOrigin', 'uFanLen', 'uSpread', 'uWaveAmp', 'uDroop',
        'uCurl', 'uTrumpet', 'uWallX', 'uWallDim', 'uWallSoft', 'uBeamLen', 'uHornRad', 'uRingRad',
        'uTwist', 'uRoll', 'uHourglassMix', 'uSnap', 'uTubeMix', 'uTubeRad', 'uTubeScale',
        'uTubeX', 'uTubeZ', 'uTubeTilt', 'uIrisIn', 'uIrisOut', 'uIrisTilt', 'uIrisY', 'uIrisBright'
      ]);

      this.uWall = this.getUniforms(this.progWall, [
        'uTime', 'uAspect', 'uDPR', 'uDolly', 'uYaw', 'uOrigin', 'uFanLen', 'uSpread',
        'uWaveAmp', 'uDroop', 'uCurl', 'uTrumpet', 'uWallX', 'uAlpha', 'uNarrowScale'
      ]);

      this.uBokeh = this.getUniforms(this.progBokeh, [
        'uTime', 'uDPR', 'uAlpha', 'uParallax', 'uIsNode', 'uNodePos', 'uNodeSize'
      ]);

      this.uBlur = this.getUniforms(this.progBlur, ['uTex', 'uStep']);
      this.uCopy = this.getUniforms(this.progCopy, ['uTex']);
      this.uComp = this.getUniforms(this.progComp, ['uSharp', 'uBlurQ', 'uBlurE']);

      // Build shared 96-segment triangle strip (194 vertices)
      const segs = 96;
      const stripVerts = new Float32Array((segs + 1) * 2 * 2);
      let ptr = 0;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        stripVerts[ptr++] = u;
        stripVerts[ptr++] = -1.0;
        stripVerts[ptr++] = u;
        stripVerts[ptr++] = 1.0;
      }
      this.stripVertCount = (segs + 1) * 2;
      this.vboStrip = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboStrip);
      gl.bufferData(gl.ARRAY_BUFFER, stripVerts, gl.STATIC_DRAW);

      // Build instanced VAOs for each strand object
      this.heroData = this.createStrandSet(300, 101, 'hero');
      this.signalData = this.createStrandSet(8, 202, 'signal');
      this.brushData = this.createStrandSet(460, 303, 'brush');
      this.beamData = this.createStrandSet(250, 404, 'beam');
      this.irisData = this.createStrandSet(720, 505, 'iris');

      // Wall sprite VAOs reusing hero & brush seed buffers
      this.heroWallVao = this.createWallVao(this.heroData.vbo1, this.heroData.vbo2);
      this.brushWallVao = this.createWallVao(this.brushData.vbo1, this.brushData.vbo2);

      // Bokeh (30 discs) + 1 ignition node
      this.bokehVao = this.createBokehVao(30, 606);
      this.nodeVao = this.createBokehVao(1, 707);

      // Empty VAO for fullscreen triangle
      this.quadVao = gl.createVertexArray();

      this.resize();
      this.ready = true;
    }

    createShader(type, src) {
      const gl = this.gl;
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('GRID WebGL2 Shader Error:', gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    createProgram(vsSrc, fsSrc) {
      const gl = this.gl;
      const vs = this.createShader(gl.VERTEX_SHADER, vsSrc);
      const fs = this.createShader(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return null;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('GRID WebGL2 Link Error:', gl.getProgramInfoLog(prog));
        return null;
      }
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return prog;
    }

    getUniforms(prog, names) {
      const gl = this.gl;
      const map = {};
      for (const n of names) map[n] = gl.getUniformLocation(prog, n);
      return map;
    }

    createStrandSet(count, seed, kind) {
      const gl = this.gl;
      const rand = mulberry32(seed);
      const s1 = new Float32Array(count * 4);
      const s2 = new Float32Array(count * 4);

      for (let i = 0; i < count; i++) {
        let angleSlot = rand();
        if (kind === 'hero') {
          // Weighted toward outer bands, with 55% snapped to 7 loose layers
          const signed = angleSlot * 2 - 1;
          const weighted = Math.sign(signed) * Math.pow(Math.abs(signed), 0.72);
          angleSlot = weighted * 0.5 + 0.5;
          if (rand() < 0.55) {
            const layer = Math.floor(angleSlot * 7) / 6;
            angleSlot = Math.max(0, Math.min(1, layer + (rand() - 0.5) * 0.055));
          }
        } else if (kind === 'signal') {
          angleSlot = 0.5 + (rand() - 0.5) * 0.04;
        } else if (kind === 'brush') {
          // Split evenly above / below stem
          const side = i % 2 === 0 ? 1 : -1;
          angleSlot = 0.5 + side * (0.08 + 0.42 * Math.pow(rand(), 0.8));
        } else if (kind === 'beam' || kind === 'iris') {
          angleSlot = (i + rand() * 0.45) / count;
        }

        s1[i * 4 + 0] = angleSlot;
        s1[i * 4 + 1] = rand();
        s1[i * 4 + 2] = (i + 0.5) / count; // uniform density ramp + fg bokeh top 3.5%
        s1[i * 4 + 3] = rand();

        s2[i * 4 + 0] = rand();
        s2[i * 4 + 1] = rand();
        s2[i * 4 + 2] = rand();
        s2[i * 4 + 3] = rand();
      }

      const vbo1 = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo1);
      gl.bufferData(gl.ARRAY_BUFFER, s1, gl.STATIC_DRAW);

      const vbo2 = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo2);
      gl.bufferData(gl.ARRAY_BUFFER, s2, gl.STATIC_DRAW);

      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboStrip);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, vbo1);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(1, 1);

      gl.bindBuffer(gl.ARRAY_BUFFER, vbo2);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(2, 1);

      gl.bindVertexArray(null);
      return { vao, count, vbo1, vbo2 };
    }

    createWallVao(vbo1, vbo2) {
      const gl = this.gl;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      gl.bindBuffer(gl.ARRAY_BUFFER, vbo1);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, vbo2);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);

      gl.bindVertexArray(null);
      return vao;
    }

    createBokehVao(count, seed) {
      const gl = this.gl;
      const rand = mulberry32(seed);
      const data = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) {
        data[i * 4 + 0] = rand();
        data[i * 4 + 1] = 0.08 + rand() * 0.84;
        data[i * 4 + 2] = rand();
        data[i * 4 + 3] = rand();
      }
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      return { vao, count };
    }

    createFBO(w, h) {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const intFmt = this.useFloat ? gl.RGBA16F : gl.RGBA8;
      const type = this.useFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
      gl.texImage2D(gl.TEXTURE_2D, 0, intFmt, w, h, 0, gl.RGBA, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (status !== gl.FRAMEBUFFER_COMPLETE && this.useFloat) {
        gl.deleteFramebuffer(fbo);
        gl.deleteTexture(tex);
        this.useFloat = false;
        return this.createFBO(w, h);
      }
      return { fbo, tex, w, h };
    }

    deleteFBO(obj) {
      if (!obj) return;
      const gl = this.gl;
      gl.deleteFramebuffer(obj.fbo);
      gl.deleteTexture(obj.tex);
    }

    resize() {
      if (!this.gl) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      const cssW = Math.max(1, window.innerWidth);
      const cssH = Math.max(1, window.innerHeight);
      const w = Math.max(2, Math.floor(cssW * this.dpr));
      const h = Math.max(2, Math.floor(cssH * this.dpr));

      if (w === this.width && h === this.height && this.fbos.scene) return;
      this.width = w;
      this.height = h;
      this.canvas.width = w;
      this.canvas.height = h;

      Object.values(this.fbos).forEach(f => this.deleteFBO(f));
      const qw = Math.max(2, w >> 2);
      const qh = Math.max(2, h >> 2);
      const ew = Math.max(2, w >> 3);
      const eh = Math.max(2, h >> 3);

      this.fbos = {
        scene: this.createFBO(w, h),
        q1: this.createFBO(qw, qh),
        q2: this.createFBO(qw, qh),
        e1: this.createFBO(ew, eh),
        e2: this.createFBO(ew, eh)
      };
    }

    drawStrands(set, params) {
      const gl = this.gl;
      const u = this.uStrand;
      if (params.alpha <= 0.002 || params.reveal <= 0.002) return;

      gl.useProgram(this.progStrand);
      gl.bindVertexArray(set.vao);

      gl.uniform1i(u.uMode, params.mode);
      gl.uniform1f(u.uTime, params.time);
      gl.uniform1f(u.uAspect, this.width / this.height);
      gl.uniform1f(u.uDPR, this.dpr);
      gl.uniform2f(u.uRes, this.width, this.height);
      gl.uniform1f(u.uDolly, params.dolly || 0);
      gl.uniform1f(u.uYaw, params.yaw || 0);
      gl.uniform1f(u.uWidth, params.width || 2.0);
      gl.uniform1f(u.uFocus, params.focus || 6.0);
      gl.uniform1f(u.uDof, params.dof || 1.2);
      gl.uniform1f(u.uAlpha, params.alpha);
      gl.uniform1f(u.uReveal, params.reveal);
      gl.uniform1f(u.uDensity, params.density !== undefined ? params.density : 1.0);

      gl.uniform2f(u.uOrigin, params.originX ?? 1.0, params.originY ?? 0.55);
      gl.uniform1f(u.uFanLen, params.fanLen || 4.0);
      gl.uniform1f(u.uSpread, params.spread || 1.5);
      gl.uniform1f(u.uWaveAmp, params.waveAmp || 0.08);
      gl.uniform1f(u.uDroop, params.droop || 0.0);
      gl.uniform1f(u.uCurl, params.curl || 0.0);
      gl.uniform1f(u.uTrumpet, params.trumpet !== undefined ? params.trumpet : 0.65);
      gl.uniform1f(u.uWallX, params.wallX ?? 0.47);
      gl.uniform1f(u.uWallDim, params.wallDim !== undefined ? params.wallDim : 1.0);
      gl.uniform1f(u.uWallSoft, params.wallSoft || 0.045);

      gl.uniform1f(u.uBeamLen, params.beamLen || 3.4);
      gl.uniform1f(u.uHornRad, params.hornRad || 0.2);
      gl.uniform1f(u.uRingRad, params.ringRad || 1.0);
      gl.uniform1f(u.uTwist, params.twist || 0.6);
      gl.uniform1f(u.uRoll, params.roll || 0.0);
      gl.uniform1f(u.uHourglassMix, params.hourglassMix || 0.0);
      gl.uniform1f(u.uSnap, params.snap || 0.0);
      gl.uniform1f(u.uTubeMix, params.tubeMix || 0.0);
      gl.uniform1f(u.uTubeRad, params.tubeRad || 0.045);
      gl.uniform1f(u.uTubeScale, params.tubeScale || 1.0);
      gl.uniform1f(u.uTubeX, params.tubeX || 0.0);
      gl.uniform1f(u.uTubeZ, params.tubeZ || 0.0);
      gl.uniform1f(u.uTubeTilt, params.tubeTilt || 0.0);

      gl.uniform1f(u.uIrisIn, params.irisIn || 0.03);
      gl.uniform1f(u.uIrisOut, params.irisOut || 0.5);
      gl.uniform1f(u.uIrisTilt, params.irisTilt || 0.6);
      gl.uniform1f(u.uIrisY, params.irisY || 0.45);
      gl.uniform1f(u.uIrisBright, params.irisBright || 1.0);

      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.stripVertCount, set.count);
    }

    drawWall(vao, count, params) {
      const gl = this.gl;
      const u = this.uWall;
      if (params.alpha <= 0.002) return;

      gl.useProgram(this.progWall);
      gl.bindVertexArray(vao);
      gl.uniform1f(u.uTime, params.time);
      gl.uniform1f(u.uAspect, this.width / this.height);
      gl.uniform1f(u.uDPR, this.dpr);
      gl.uniform1f(u.uDolly, params.dolly || 0);
      gl.uniform1f(u.uYaw, params.yaw || 0);
      gl.uniform2f(u.uOrigin, params.originX, params.originY);
      gl.uniform1f(u.uFanLen, params.fanLen);
      gl.uniform1f(u.uSpread, params.spread);
      gl.uniform1f(u.uWaveAmp, params.waveAmp);
      gl.uniform1f(u.uDroop, params.droop);
      gl.uniform1f(u.uCurl, params.curl);
      gl.uniform1f(u.uTrumpet, params.trumpet);
      gl.uniform1f(u.uWallX, params.wallX);
      gl.uniform1f(u.uAlpha, params.alpha);
      gl.uniform1f(u.uNarrowScale, params.narrowScale || 1.0);

      gl.drawArrays(gl.POINTS, 0, count);
    }

    drawBokeh(alpha, time, px, py) {
      const gl = this.gl;
      const u = this.uBokeh;
      if (alpha <= 0.002) return;

      gl.useProgram(this.progBokeh);
      gl.bindVertexArray(this.bokehVao.vao);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uDPR, this.dpr);
      gl.uniform1f(u.uAlpha, alpha);
      gl.uniform2f(u.uParallax, px, py);
      gl.uniform1i(u.uIsNode, 0);
      gl.drawArrays(gl.POINTS, 0, this.bokehVao.count);
    }

    drawIgnitionNode(alpha, x, y, size) {
      const gl = this.gl;
      const u = this.uBokeh;
      if (alpha <= 0.002) return;

      gl.useProgram(this.progBokeh);
      gl.bindVertexArray(this.nodeVao.vao);
      gl.uniform1f(u.uDPR, this.dpr);
      gl.uniform1f(u.uAlpha, alpha);
      gl.uniform1i(u.uIsNode, 1);
      gl.uniform2f(u.uNodePos, x, y);
      gl.uniform1f(u.uNodeSize, size);
      gl.drawArrays(gl.POINTS, 0, 1);
    }

    blurPass(src, dst, stepX, stepY) {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.useProgram(this.progBlur);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(this.uBlur.uTex, 0);
      gl.uniform2f(this.uBlur.uStep, stepX, stepY);
      gl.bindVertexArray(this.quadVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    copyPass(src, dst) {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.useProgram(this.progCopy);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(this.uCopy.uTex, 0);
      gl.bindVertexArray(this.quadVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    render(state) {
      if (!this.ready) return;
      const gl = this.gl;
      const { scene, q1, q2, e1, e2 } = this.fbos;

      // 1. Render additive cobalt fibres + wall sprites + bokeh to sceneFBO
      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo);
      gl.viewport(0, 0, scene.w, scene.h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      // Ambient bokeh discs
      this.drawBokeh(state.bokehAlpha, state.time, state.px, state.py);

      // Hero fan (300 strands) + Hero Particle Wall W1
      if (state.hero.alpha > 0.002) {
        this.drawStrands(this.heroData, state.hero);
        if (state.wall1Alpha > 0.002) {
          this.drawWall(this.heroWallVao, this.heroData.count, {
            time: state.time,
            dolly: state.hero.dolly,
            yaw: state.hero.yaw,
            originX: state.hero.originX,
            originY: state.hero.originY,
            fanLen: state.hero.fanLen,
            spread: state.hero.spread,
            waveAmp: state.hero.waveAmp,
            droop: state.hero.droop,
            curl: state.hero.curl,
            trumpet: state.hero.trumpet,
            wallX: state.hero.wallX,
            alpha: state.wall1Alpha,
            narrowScale: state.narrowScale
          });
        }
      }

      // Single Signal (beat 2) + Ignition Node
      if (state.signal.alpha > 0.002) {
        this.drawStrands(this.signalData, state.signal);
      }
      if (state.node.alpha > 0.002) {
        this.drawIgnitionNode(state.node.alpha, state.node.x, state.node.y, state.node.size);
      }

      // Circle Brush (460 strands) + Brush Wall W2
      if (state.brush.alpha > 0.002) {
        this.drawStrands(this.brushData, state.brush);
        if (state.wall2Alpha > 0.002) {
          this.drawWall(this.brushWallVao, this.brushData.count, {
            time: state.time,
            dolly: 0,
            yaw: 0,
            originX: state.brush.originX,
            originY: state.brush.originY,
            fanLen: state.brush.fanLen,
            spread: state.brush.spread,
            waveAmp: state.brush.waveAmp,
            droop: state.brush.droop,
            curl: state.brush.curl,
            trumpet: state.brush.trumpet,
            wallX: state.brush.wallX,
            alpha: state.wall2Alpha,
            narrowScale: state.narrowScale
          });
        }
      }

      // Beam -> Horn -> Woven Hourglass -> Collapse -> 16-pt Satin Tube (250 strands)
      if (state.beam.alpha > 0.002) {
        this.drawStrands(this.beamData, state.beam);
      }

      // Radial Cobalt Iris (720 fibres)
      if (state.iris.alpha > 0.002) {
        this.drawStrands(this.irisData, state.iris);
      }

      gl.disable(gl.BLEND);

      // 2. Two-level separable 9-tap Gaussian bloom: 1/4 res (2 passes) & 1/8 res (2 passes)
      this.copyPass(scene, q1);
      for (let i = 0; i < 2; i++) {
        this.blurPass(q1, q2, 1.35 / q1.w, 0);
        this.blurPass(q2, q1, 0, 1.35 / q1.h);
      }

      this.copyPass(q1, e1);
      for (let i = 0; i < 2; i++) {
        this.blurPass(e1, e2, 1.5 / e1.w, 0);
        this.blurPass(e2, e1, 0, 1.5 / e1.h);
      }

      // 3. Final composite to default framebuffer
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.width, this.height);
      gl.useProgram(this.progComp);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene.tex);
      gl.uniform1i(this.uComp.uSharp, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, q1.tex);
      gl.uniform1i(this.uComp.uBlurQ, 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, e1.tex);
      gl.uniform1i(this.uComp.uBlurE, 2);

      gl.bindVertexArray(this.quadVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  global.GridFibreEngine = GridFibreEngine;
})(window);
