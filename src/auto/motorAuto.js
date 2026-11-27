// ===== MOTOR GENÃ‰RICO (etapa D do AUTONOMIA.md) =====
// O vÃ­deo inteiro Ã© DADO (src/auto/videos/<id>.json); nenhuma linha de cÃ³digo nova por vÃ­deo.
// Cada cena escolhe 1 dos 12 moldes de coringas/CENAS_CORINGA.md e sÃ³ usa peÃ§as do catalogo_pecas.json.
// Cada peÃ§a Ã© desenhada pelo exemplo aprovado dela (pecas/demo.js), encaixado no lugar pedido e na ESCALA FIXA:
// tamanho em bonecos (B = 526 px na frente, pÃ©s y=1405) Ã— fator da perspectiva (y do pÃ© â†’ horizonte).
// Pessoas = boneco normal (P_b â†’ desenharBoneco). Registro de apoio (AP_*) igual ao de Alexandria â†’ conferir.py.
// Formato do JSON: ver src/auto/videos/LEIA.md.
import catalogo from "./catalogo_pecas.json";
import escalaTabela from "./escala.json";   // gerado por autonomo/estilo.py a partir de coringas/OBJETOS_CORINGA.md
import { desenharInteriorEspacial, linhasDoPiso } from "./interiorEspacial";

const W = 1080, H = 1920, PE = 1405, B = 526;
// RESERVA (lista antiga): sÃ³ vale se escala.json nÃ£o tiver faixas. A rÃ©gua de verdade = escala.json = estilo.ESCALA,
// a mesma que o conferir.py usa (altura em B; navio e rolo = comprimento).
const ESCALA_RESERVA = {
  pessoa: [0.8, 1.25], crianca: [0.55, 0.85], porta: [1.0, 2.2], mesa: [0.38, 0.55], estante: [0.9, 2.0],
  caixa: [0.2, 0.45], rolo: [0.12, 0.3], lente: [0.04, 0.15], telescopio: [0.4, 1.2],
  casa: [1.8, null], templo: [3.0, null], predio: [3.0, null], farol: [4.0, null], navio: [3.0, null],
};
const ESCALA = escalaTabela && escalaTabela.faixas && Object.keys(escalaTabela.faixas).length ? escalaTabela.faixas : ESCALA_RESERVA;
const COMPRIMENTO = new Set((escalaTabela && escalaTabela.comprimento) || ["navio", "rolo"]);
const TOPO_MIN = 140;   // peÃ§a grande demais para a frente vai mais ao fundo atÃ© o topo caber (OBJETOS_CORINGA: "mais ao fundo")
const BARCOS = new Set(["navioDragao", "canoa", "caravela", "AL_navio", "barcoEletrico"]); // exemplo com a linha d'Ã¡gua em y=1200
const PECAS = Object.fromEntries(catalogo.pecas.map((p) => [p.nome, p]));

const CEUS = {
  dia: [[0, "#6FA0D0"], [.5, "#CFE0EA"], [1, "#E8D8B8"]],
  tarde: [[0, "#8FB4D0"], [.4, "#F0DCC0"], [.47, "#F8C88A"], [1, "#C8A070"]],
  por_do_sol: [[0, "#1E1A3A"], [.28, "#5A3A6A"], [.38, "#D07A5A"], [.43, "#F4C07A"], [1, "#2A1E1A"]],
  noite: [[0, "#0A0C1E"], [.5, "#1E2A4A"], [1, "#0E0A12"]],
  fogo: [[0, "#0E0E22"], [.45, "#3A1E2A"], [.55, "#8A3A2A"], [1, "#1A0E0E"]],
  cinza: [[0, "#4A4650"], [.5, "#8A8480"], [1, "#5A5450"]],
  frio: [[0, "#7FA6C8"], [.5, "#DDE8F0"], [1, "#F0F4F8"]],
  futuro: [[0, "#0B1030"], [.5, "#2A2F6A"], [.8, "#C060A0"], [1, "#1A1030"]],
};
const CHAOS = {
  areia: ["#E0C49A", "#8A6A48"], grama: ["#7A9A4A", "#3A5A2A"], pedra: ["#A89880", "#4A4034"], neve: ["#F0F4F8", "#A8B8C8"],
  madeira: ["#A88A64", "#4A3424"], terra: ["#8A6A48", "#3A2A1E"], cinza: ["#6A6058", "#3A3430"], rua: ["#7A7A80", "#3A3A40"],
};
const PAREDES = { pedra: ["#5A4230", "#24180F"], escura: ["#3A2E28", "#1A120E"], clara: ["#C8B090", "#6A5440"], hoje: ["#5A6A7A", "#22303A"] };
const MORROS = { dia: "#9AA8B0", tarde: "#B8A890", por_do_sol: "#5A3A4A", noite: "#1E2238", fogo: "#3A2028", cinza: "#5A5250", frio: "#A8B8C8", futuro: "#2A2050" };
const AGUAS = { dia: ["#5A90B8", "#1E4A70"], tarde: ["#6A98B8", "#2A4A68"], por_do_sol: ["#8A5A6A", "#1E1A2A"], noite: ["#1E2A4A", "#0A0E1E"],
  fogo: ["#4A2A2A", "#0E0A12"], cinza: ["#5A6068", "#2A3038"], frio: ["#6A9AC0", "#2A4A6A"], futuro: ["#2A2F6A", "#0B1030"] };

// ============================================================
// EFEITOS VISUAIS AVANÃ‡ADOS (PartÃ­culas, Shake, TransiÃ§Ãµes, ExpressÃµes)
// ============================================================

// Transition effects
const TRANSITION_TYPES = {
  FADE: "fade",
  SLIDE: "slide",
  ZOOM: "zoom",
  DISSOLVE: "dissolve",
  GLITCH: "glitch",
  FLASH: "flash",
};

function drawTransition(ctx, type, progress, fromCanvas, toCanvas, params = {}) {
  const p = Math.max(0, Math.min(1, progress));
  const eased = ease(p);

  switch (type) {
    case TRANSITION_TYPES.FADE:
      ctx.globalAlpha = 1 - eased;
      ctx.drawImage(fromCanvas, 0, 0);
      ctx.globalAlpha = eased;
      ctx.drawImage(toCanvas, 0, 0);
      ctx.globalAlpha = 1;
      break;

    case TRANSITION_TYPES.SLIDE:
      const dir = params.direction || "left";
      const offset = W * (1 - eased);
      if (dir === "left") {
        ctx.drawImage(fromCanvas, -offset, 0);
        ctx.drawImage(toCanvas, W - offset, 0);
      } else if (dir === "right") {
        ctx.drawImage(fromCanvas, offset, 0);
        ctx.drawImage(toCanvas, -W + offset, 0);
      } else if (dir === "up") {
        ctx.drawImage(fromCanvas, 0, -offset);
        ctx.drawImage(toCanvas, 0, H - offset);
      } else {
        ctx.drawImage(fromCanvas, 0, offset);
        ctx.drawImage(toCanvas, 0, -H + offset);
      }
      break;

    case TRANSITION_TYPES.ZOOM:
      const scale = 0.8 + 0.4 * eased;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(1 / scale, 1 / scale);
      ctx.translate(-W / 2, -H / 2);
      ctx.globalAlpha = 1 - eased;
      ctx.drawImage(fromCanvas, 0, 0);
      ctx.restore();
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(scale, scale);
      ctx.translate(-W / 2, -H / 2);
      ctx.globalAlpha = eased;
      ctx.drawImage(toCanvas, 0, 0);
      ctx.restore();
      break;

    case TRANSITION_TYPES.GLITCH:
      if (p < 1) {
        ctx.drawImage(fromCanvas, 0, 0);
        if (Math.random() < 0.1 * p) {
          ctx.save();
          ctx.globalAlpha = 0.3 * p;
          ctx.fillStyle = "#00FFFF";
          ctx.fillRect(0, Math.random() * H, W, Math.random() * 4 + 1);
          ctx.restore();
        }
        if (Math.random() < 0.05 * p) {
          ctx.save();
          const slice = Math.random() * H * 0.1;
          const y = Math.random() * H;
          ctx.drawImage(fromCanvas, (Math.random() - 0.5) * 20, y, W, slice, (Math.random() - 0.5) * 20, y, W, slice);
          ctx.restore();
        }
      } else {
        ctx.drawImage(toCanvas, 0, 0);
      }
      break;

    case TRANSITION_TYPES.FLASH:
      ctx.drawImage(fromCanvas, 0, 0);
      if (p < 0.5) {
        ctx.globalAlpha = p * 2;
        ctx.fillStyle = params.color || "#FFFFFF";
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.globalAlpha = (1 - p) * 2;
        ctx.fillStyle = params.color || "#FFFFFF";
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.drawImage(toCanvas, 0, 0);
      }
      break;
  }
}

// Ease function standalone (para drawTransition fora do criarMotorAuto)
function ease(t) { return t * t * (3 - 2 * t); }

// Character expressions and gestures
const EXPRESSIONS = {
  neutro: { eyebrows: 0, mouth: 0, eyes: 1 },
  feliz: { eyebrows: -0.2, mouth: 0.5, eyes: 1 },
  triste: { eyebrows: 0.3, mouth: -0.5, eyes: 0.7 },
  surpreso: { eyebrows: -0.5, mouth: 0.8, eyes: 1.3 },
  bravo: { eyebrows: 0.5, mouth: -0.3, eyes: 0.8 },
  pensando: { eyebrows: 0.2, mouth: 0, eyes: 0.6, lookUp: true },
  curioso: { eyebrows: -0.3, mouth: 0.1, eyes: 1.1 },
  assustado: { eyebrows: -0.6, mouth: 0.6, eyes: 1.4 },
  confiante: { eyebrows: -0.1, mouth: 0.3, eyes: 1 },
  cansado: { eyebrows: 0.2, mouth: -0.1, eyes: 0.4 },
};

const GESTURES = {
  bracosAoLado: { leftArm: 0, rightArm: 0 },
  apontando: { leftArm: 0, rightArm: -1.2 },
  maoNoQueixo: { leftArm: 0.5, rightArm: 0 },
  maosJuntas: { leftArm: 0.6, rightArm: -0.6 },
  acenando: { leftArm: 0, rightArm: -1.5 },
  cruzados: { leftArm: 0.8, rightArm: -0.8 },
  segurando: { leftArm: 0.4, rightArm: -0.4 },
  explicando: { leftArm: -0.5, rightArm: -0.8 },
};

function getBreathOffset(T, speed = 1) {
  return Math.sin(T * 2 * speed) * 2;
}

function getBlinkState(T, seed = 0) {
  const cycle = (T * 0.5 + seed * 7.3) % 4;
  return cycle < 0.1 ? 0 : (cycle < 0.15 ? 0.5 : 1);
}

export function criarMotorAuto(L, DEMOS, video) {
  const { clamp, lerp, prog, ease, easeBack, hash, mix, shade, lg, rg, rrect, circle } = L;
  const cam = (ctx, z, px = W / 2, py = H / 2, dx = 0, dy = 0) => { ctx.translate(px + dx, py + dy); ctx.scale(z, z); ctx.translate(-px, -py); };
  const fator = (yb, yh) => clamp((yb - yh) / (PE - yh), 0.05, 1.2);

  // Aplica expressÃ£o e gesto baseados no contexto da cena
  function getExpressionGesture(c, pessoaIndex, t) {
    const expressions = {
      "gancho": "curioso",
      "introducao": "curioso",
      "desenvolvimento": "neutro",
      "climax": "epico",
      "final": "feliz",
      "cta": "convidativo",
      "surpresa": "surpreso",
      "perigo": "assustado",
      "pensativo": "pensando",
      "confiante": "confiante",
      "triste": "triste",
    };

    const gestures = {
      "apontando": "apontando",
      "explicando": "explicando",
      "pensando": "maoNoQueixo",
      "aconchegante": "maosJuntas",
      "apresentando": "segurando",
      "bracosAoLado": "bracosAoLado",
    };

    // Detecta fase baseada no tempo da cena
    const progress = t / (c.duracao || 1);
    let expression = "neutro";
    let gesture = "bracosAoLado";

    if (progress < 0.2) { expression = "curioso"; gesture = "apontando"; }
    else if (progress < 0.6) { expression = "neutro"; gesture = "explicando"; }
    else if (progress < 0.9) { expression = "epico"; gesture = "apontando"; }
    else { expression = "feliz"; gesture = "bracosAoLado"; }

    // Sobrescreve se cena tem tags especÃ­ficas
    if (c.expressao) expression = c.expressao;
    if (c.gesto) gesture = c.gesto;
    if (c.pessoas && c.pessoas[pessoaIndex] && typeof c.pessoas[pessoaIndex] === "object") {
      if (c.pessoas[pessoaIndex].expressao) expression = c.pessoas[pessoaIndex].expressao;
      if (c.pessoas[pessoaIndex].gesto) gesture = c.pessoas[pessoaIndex].gesto;
    }

    return {
      expressao: expressions[expression] || expression,
      pose: gestures[gesture] || gesture,
    };
  }

  // ---------- medir cada peÃ§a uma vez (caixa do desenho de exemplo) ----------
  const MEDIDAS = {};
  let REG = null;     // registro de apoio ligado (sÃ³ na conferÃªncia)
  let CENA = {};      // cena sendo desenhada (correÃ§Ãµes do autonomo: dentro, chao_claro, arvores)
  let AJUSTE = {};   // correÃ§Ã£o da conferÃªncia: {classe: fator} por cena (c.ajuste_escala), escrita pelo autonomo
  function medir(nome) {
    if (MEDIDAS[nome]) return MEDIDAS[nome];
    if (!DEMOS[nome]) throw new Error(`peÃ§a sem exemplo em pecas/demo.js: ${nome}`);
    if (!PECAS[nome]) throw new Error(`peÃ§a fora do catalogo_pecas.json: ${nome}`);
    const PAD = 500, c = document.createElement("canvas"); c.width = W + 2 * PAD; c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true }); x.translate(PAD, 0);
    // o registro de apoio da prÃ³pria peÃ§a diz onde ela pisa e a altura que o conferir.py mede
    L.ligarApoio(); DEMOS[nome](L, x); const ap = L.desligarApoio();
    const reg = ap.obj.filter((o) => o.tipo !== "pessoa" || nome === "P_b").sort((a, b) => b.h - a.h)[0];
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = 0; y < c.height; y += 2) for (let xx = 0; xx < c.width; xx += 2) if (d[(y * c.width + xx) * 4 + 3] > 20) {
      if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) throw new Error(`peÃ§a nÃ£o desenhou nada: ${nome}`);
    x0 -= PAD; x1 -= PAD;
    const ancora = reg ? reg.yb : BARCOS.has(nome) ? 1200 : Math.abs(y1 - PE) < 16 ? PE : y1;
    return (MEDIDAS[nome] = { x0, x1, y0, y1, cx: (x0 + x1) / 2, ancora, h: Math.max(1, ancora - y0), w: x1 - x0, reg: reg ? reg.h : null,
      // partes registradas dentro da peÃ§a (ex.: porta da biblioteca): proporÃ§Ã£o em relaÃ§Ã£o Ã  parte principal
      partes: reg ? ap.obj.filter((o) => o !== reg && o.tipo !== "pessoa" && o.h > 0 && !COMPRIMENTO.has(o.tipo)).map((o) => ({ tipo: o.tipo, r: o.h / reg.h })) : [] });
  }
  // altura (ou comprimento) certa em B, dentro da faixa do ESCALA (medida = a mesma que a peÃ§a registra)
  function alvoB(nome, m, tam = 1) {
    const esc = PECAS[nome].escala, faixa = esc && ESCALA[esc], medida = m.reg || (esc && COMPRIMENTO.has(esc) ? m.w : m.h);
    let b = medida / B;
    // a peÃ§a inteira e cada parte dela (porta, mesa...) tÃªm que caber na rÃ©gua ao mesmo tempo
    let lo = faixa ? faixa[0] * 1.06 : 0, hi = faixa && faixa[1] != null ? faixa[1] * .94 : 1e9;
    let lo2 = lo, hi2 = hi;
    (m.partes || []).forEach(({ tipo, r }) => { const f = ESCALA[tipo]; if (!f) return; lo2 = Math.max(lo2, f[0] * 1.06 / r); if (f[1] != null) hi2 = Math.min(hi2, f[1] * .94 / r); });
    if (lo2 <= hi2) { lo = lo2; hi = hi2; }
    if (faixa || lo > 0 || hi < 1e9) b = clamp(b * tam, lo, hi);
    else b *= tam;
    return { b, medida };
  }
  // correÃ§Ã£o da conferÃªncia para esta peÃ§a: classe dela Ã— partes registradas dentro dela
  const aj = (nome, m) => [PECAS[nome].escala, ...new Set((m.partes || []).map((p) => p.tipo))].reduce((f, k) => f * (AJUSTE[k] ?? 1), 1);
  const escalaPeca = (nome, m, b, medida, k, surge = 1) => b * B * k / medida * surge * aj(nome, m);
  function pegadaPeca(nome, p) {
    const ponto = PECAS[nome].pegada;
    if (!ponto) return { x: p.x, y: p.y - 3.5 * p.s };
    const m = medir(nome), { b, medida } = alvoB(nome, m);
    const s = escalaPeca(nome, m, b, medida, p.s / 5.4);
    return { x: p.x + m.w * s * ponto[0], y: p.y - m.h * s * ponto[1] };
  }
  // desenha a peÃ§a com o pÃ© (ou a linha d'Ã¡gua) em (x, yb), na escala da perspectiva. Devolve topo, largura e o tampo.
  function peca(ctx, nome, x, yb, yh, T, o = {}) {
    const m = medir(nome), { b, medida } = o.livre ? { b: o.livre, medida: m.h } : alvoB(nome, m, o.tam || 1);
    const esc = PECAS[nome].escala;
    if (o.k == null && !o.livre && yh != null && !(esc && COMPRIMENTO.has(esc)) && !BARCOS.has(nome)) {
      const k = (b * B * aj(nome, m)) / (PE - yh);   // altura na frente Ã· espaÃ§o atÃ© o horizonte
      if (k > 1 && k * (yb - yh) > yb - TOPO_MIN) yb = Math.max(yh + 20, (k * yh - TOPO_MIN) / (k - 1));
    }
    const s = escalaPeca(nome, m, b, medida, o.k ?? fator(yb, yh), o.surge ?? 1);
    if (s <= 0.001) return { topo: yb, larg: 0, s: 0 };
    // dono 22/11 (ERROS_CONHECIDOS: peÃ§a solta cortada): ou aparece pelo menos metade na tela, ou tira
    if (dentroDaTela(ctx, x - m.w * s / 2, yb - m.h * s, x + m.w * s / 2, yb) < (CENA.dentro ?? .5)) return { topo: yb, larg: 0, s: 0 };
    const n0 = REG ? REG.obj.length : 0;
    ctx.save(); ctx.translate(x, yb); ctx.scale(o.flip ? -s : s, s); ctx.translate(-m.cx, -m.ancora);
    const r = DEMOS[nome](L, ctx, T, CENA.estados_pecas?.[nome] ?? o.p ?? 1);
    ctx.restore();
    if (REG) { const novo = REG.obj.slice(n0).sort((a, b2) => b2.h - a.h)[0]; if (novo) { novo.w = Math.round(m.w * s * L.AP_k(ctx)); novo.cx = Math.round(L.AP_pt(ctx, x, yb)[0]); } }
    return { base: yb, topo: yb - m.h * s, larg: m.w * s, s, tampo: typeof r === "number" ? yb + (r - m.ancora) * s : null };
  }
  // fraÃ§Ã£o da caixa (x0,y0)-(x1,y1) que aparece na tela; peÃ§a maior que a tela conta sÃ³ a parte que caberia
  function dentroDaTela(ctx, x0, y0, x1, y1) {
    const M = ctx.getTransform(), a = M.transformPoint(new DOMPoint(x0, y0)), b2 = M.transformPoint(new DOMPoint(x1, y1));
    const X0 = Math.min(a.x, b2.x), X1 = Math.max(a.x, b2.x), Y0 = Math.min(a.y, b2.y), Y1 = Math.max(a.y, b2.y);
    const vis = Math.max(0, Math.min(W, X1) - Math.max(0, X0)) * Math.max(0, Math.min(H, Y1) - Math.max(0, Y0));
    return vis / Math.max(1, Math.min(X1 - X0, W) * Math.min(Y1 - Y0, H));
  }
  // palmeira de enfeite: sÃ³ se metade dela couber na tela (e registrada para o conferir.py)
  function palmeira(ctx, x, yb, h, T) {
    if (CENA.arvores === false || dentroDaTela(ctx, x - h * .38, yb - h, x + h * .58, yb) < (CENA.dentro ?? .5)) return;
    L.E_palmeira(ctx, x, yb, h, T); L.AP_obj(ctx, "arvore", "palmeira", x, yb, h, h * .96, h * .1);
  }
  // peÃ§a sem chÃ£o (cÃ©u, painel, mapa): encaixa a caixa do desenho em (x, y) com largura w
  function painel(ctx, nome, x, y, w, T, p = 1) {
    if (nome === "AL_constelacoes") { const h = w * .76; L.AL_constelacoes(ctx, x - w / 2, y - h / 2, w, h, p, T); return { x0: x - w / 2, y0: y - h / 2, w, h }; } // o exemplo pinta o fundo
    const m = medir(nome), s = w / m.w, cy = (m.y0 + m.y1) / 2;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-m.cx, -cy); DEMOS[nome](L, ctx, T, p); ctx.restore();
    return { x0: x - w / 2, y0: y - (m.y1 - m.y0) * s / 2, w, h: (m.y1 - m.y0) * s };
  }
  function pessoa(ctx, p, x, yb, yh, T, extra = {}) {
    if (!p) return null;
    const q = typeof p === "string" ? { quem: p } : p;
    // SEMPRE usa perspectiva: escala base 5.4 no chÃ£o da frente (yb=PE), diminui conforme sobe (ybâ†’yh)
    const s = L.AL_esc(yb, yh) * (L.P_CRIANCAS.has(q.quem) ? .7 : 1);
    const { quem, ...resto } = Object.assign({}, extra, q);
    const escala = s * (q.tam || 1);

    // Aplica breathing offset e blink
    const ancoraFixa = Boolean(resto.paradoNoChao || resto.maoDirigida || resto.distanciaPassos != null);
    const breathOffset = ancoraFixa ? 0 : getBreathOffset(T);
    const blinkState = getBlinkState(T, Math.round(x));

    if (resto.sombra !== false && escala > 0) {
      ctx.save();
      ctx.translate(x, yb + breathOffset);
      ctx.scale(22 * escala, 3.15 * escala);
      ctx.fillStyle = rg(ctx, 0, 0, 0, 1, [[0, "rgba(46,29,22,.42)"], [.55, "rgba(46,29,22,.23)"], [1, "rgba(46,29,22,0)"]]);
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }

    // Passa expressÃ£o e blink para o desenho da pessoa
    return L.P_b(ctx, x, yb + breathOffset, escala, quem, {
      t: T,
      seed: Math.round(x) % 7,
      ...resto,
      paradoNoChao: ancoraFixa,
      sombra: false,
      blink: blinkState < 1 ? blinkState : undefined,
    });
  }
  const olharPara = (x, y, px, py) => { const dx = px - x, dy = py - y, n = Math.hypot(dx, dy) || 1; return { x: dx / n, y: clamp(dy / n, -.6, .6) }; };

  // ---------- cenÃ¡rio: cÃ©u, morros, Ã¡gua, fundo, chÃ£o ----------
  const tema = (c) => c.ceu || "dia";
  function ceu(ctx, c, T, yh) {
    L.sky(ctx, CEUS[tema(c)] || CEUS.dia);
    if (["noite", "fogo", "futuro"].includes(tema(c))) L.stars(ctx, T, 50, 3, yh - 60);
    else if (tema(c) === "por_do_sol") L.sun(ctx, 300, yh - 8, 60, "#FFE8B0", "#FF9A5C");
    else if (tema(c) !== "cinza") L.sun(ctx, 860, Math.min(420, yh - 300), 55);
    if (c.nuvens !== false && ["dia", "tarde", "frio"].includes(tema(c))) {
      L.E_nuvem(ctx, 250 + T * 8 % 600, Math.min(380, yh - 400), 130, "#FFFFFF", .6);
    }
  }
  function chao(ctx, y, nome = "areia", h = 2400, linhas = true) {
    const [c1, c2] = CHAOS[nome] || CHAOS.areia;
    ctx.fillStyle = lg(ctx, 0, y, 0, y + Math.min(h, 900), [[0, c1], [1, c2]]); ctx.fillRect(-400, y, W + 800, h);
    if (CENA.chao_claro) { ctx.fillStyle = "rgba(255,240,215,.28)"; ctx.fillRect(-400, y, W + 800, h); ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(-400, y, W + 800, 4); }
    ctx.strokeStyle = "rgba(0,0,0,.08)"; ctx.lineWidth = 2;
    if (linhas) for (let k = 1; k < 7; k++) { const yy = y + k * k * 10; if (yy > y + h) break; ctx.beginPath(); ctx.moveTo(-400, yy); ctx.lineTo(W + 400, yy); ctx.stroke(); }
    L.AP_sup(ctx, "chao", -3000, 4000, y);
  }
  function agua(ctx, y, c, T, h = 2400) {
    const [c1, c2] = AGUAS[tema(c)] || AGUAS.dia;
    ctx.fillStyle = lg(ctx, 0, y, 0, y + 700, [[0, c1], [1, c2]]); ctx.fillRect(-400, y, W + 800, h);
    ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 3;
    for (let k = 0; k < 30; k++) { const xx = ((k * 173 + T * 25) % 1700) - 300, yy = y + 10 + ((k * 37) % 9) * 22 + (k % 3) * 40; if (yy > y + h) continue; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 40 + (k % 4) * 14, yy); ctx.stroke(); }
    L.AP_sup(ctx, "agua", -3000, 4000, y);
  }
  // outra margem (faixa de terra) para o fundo nÃ£o ficar em cima da Ã¡gua
  function margem(ctx, x0, x1, y, h, nome = "terra") {
    const [c1, c2] = CHAOS[nome] || CHAOS.terra;
    ctx.fillStyle = lg(ctx, 0, y, 0, y + h, [[0, shade(c1, -.15)], [1, shade(c2, -.1)]]); ctx.fillRect(x0, y, x1 - x0, h);
    L.AP_sup(ctx, "chao", x0, x1, y);
  }
  // fileira de peÃ§as do fundo logo abaixo do horizonte (cidade, aldeia, floresta...)
  function fundo(ctx, c, yh, T, x0 = -150, x1 = W + 150, dy = 26) {
    const lista = c.fundo || [];
    if (!lista.length) return;
    const yb = yh + dy; let x = x0, i = 0;
    while (x < x1) {
      const nome = lista[i % lista.length], r = peca(ctx, nome, x, yb, yh, T, { tam: 1 + hash(i * 3.7) * .3, flip: i % 2 === 1 });
      x += Math.max(40, r.larg * .85) + 10; i++;
    }
  }
  function cenario(ctx, c, T, yh, o = {}) {
    ceu(ctx, c, T, yh);
    L.hills(ctx, yh - 2, 26, MORROS[tema(c)] || "#9AA8B0", 3 + (c.seed || 0), 0, .6);
    if (c.agua) { agua(ctx, yh, c, T); if (o.terra != null) chao(ctx, o.terra, c.chao); }
    else chao(ctx, yh, c.chao);
    if (!o.semFundo) fundo(ctx, c, yh, T);
  }
  function interior(ctx, c, T, yChao, espacial = false, cameraX = 0) {
    const [c1, c2] = PAREDES[c.parede] || PAREDES.pedra;
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, c2], [.5, c1], [1, c2]]); ctx.fillRect(-300, -300, W + 600, H + 600);
    const aberturas = espacial && c.parede !== "escura" ? [15, 285, 555, 825, 1095] : [160, 720];
    for (const abertura of aberturas) {
      const x = abertura - cameraX * L.AL_esc(yChao, 760);
      const y = espacial ? 355 : 420, w = espacial ? 135 : 180, h = espacial ? 240 : 300;
      rrect(ctx, x, y, w, h, [w / 2, w / 2, 0, 0]);
      ctx.fillStyle = lg(ctx, 0, y, 0, y + h, [[0, "#FFE0A0"], [1, "#C8A060"]]);
      ctx.fill();
      if (espacial) {
        L.poly(ctx, [x, y + h, x + w, y + h, x + 2.05 * w, yChao, x + .35 * w, yChao]);
        ctx.fillStyle = lg(ctx, 0, y + h, 0, yChao, [[0, "rgba(255,224,160,.22)"], [1, "rgba(255,224,160,.05)"]]);
        ctx.fill();
      }
    }
    chao(ctx, yChao, c.chao || "madeira", 2400, !espacial);
    if (espacial) linhasDoPiso(ctx, cameraX);
  }
  // Cada quadro deriva os efeitos do seu próprio tempo e da sua cena.
  function efeitos(ctx, c, T) {
    for (const e of c.efeitos || []) {
      if (e === "fogo") L.steam(ctx, 540, 1500, T, { n: 26, life: 1.5, rise: 165,
        color: "#FF6A2A", alpha: .66, seed: 5, spread: 320, size: 36 });
      else if (e === "magia") L.motes(ctx, T, 25, "#FFD700", 9, .65);
      else if (e === "brasas") L.motes(ctx, T, 40, "#FFB050", 5, .7);
      else if (e === "poeira") L.motes(ctx, T, 30, "#FFE7B0", 3, .5);
      else if (e === "neve") { ctx.save(); ctx.fillStyle = "#fff"; for (let k = 0; k < 70; k++) { const x = (hash(k) * W + Math.sin(T + k) * 30 + W) % W, y = (hash(k * 7) * H + T * (60 + hash(k * 3) * 80)) % H; ctx.globalAlpha = .5 + .5 * hash(k * 11); circle(ctx, x, y, 2 + hash(k * 5) * 4); ctx.fill(); } ctx.restore(); }
      else if (e === "fumaca") L.steam(ctx, 540, 1100, T, { n: 10, life: 2.4, rise: 500, size: 110, color: "#4A4444", alpha: .4, seed: 4 });
      else if (e === "estrelas") L.stars(ctx, T, 60, 5, 900);
    }
  }
  // texto por cima: placa de data, rÃ³tulo, nÃºmero/sinal grande, tÃ­tulo
  function textos(ctx, c, t) {
    if (c.placa) L.E_placa(ctx, c.placa, t, c.placa_em ?? .4, 1);
    for (const r of [].concat(c.rotulo || [])) { const q = typeof r === "string" ? { texto: r } : r; L.E_rotulo(ctx, q.texto, q.x ?? 540, q.y ?? 760, prog(t, q.em ?? 1, (q.em ?? 1) + .4)); }
    if (c.grande) { const g = typeof c.grande === "string" ? { texto: c.grande } : c.grande, em = g.em ?? 1, p = prog(t, em, em + .4) * (g.ate ? 1 - prog(t, g.ate, g.ate + .4) : 1); if (p > 0) L.E_txt(ctx, g.texto, g.x ?? 540, g.y ?? 620, g.tam ?? 220, g.cor ?? "#FFC23D", p, easeBack(p)); }
    if (c.titulo) {
      ctx.save();
      ctx.font = "112px Anton";
      const linhas = c.titulo.length === 1 ? L.EG_wrap(ctx, c.titulo[0], 880) : c.titulo;
      const passo = Math.min(190, 400 / Math.max(1, linhas.length - 1));
      linhas.forEach((linha, i) => {
        if (!linha) return;
        const ultima = i === linhas.length - 1;
        const tamanho = Math.min(linhas.length > 2 ? 114 : ultima ? 220 : 140, passo * 1.08);
        ctx.font = `${tamanho}px Anton`;
        const escala = Math.min(1, 920 / (ctx.measureText(linha).width + tamanho * .13));
        const p = prog(t, .15 + i * .19, .6 + i * .19);
        L.E_txt(ctx, linha, W / 2, 488 + (i - (linhas.length - 1) / 2) * passo,
          tamanho, ultima ? "#F5B83D" : "#FFFFFF", p, escala * lerp(.85, 1, p));
      });
      ctx.restore();
      const pb = prog(t, 1.2, 1.6), selo = c.selo ?? "HISTÓRIA ALTERNATIVA";
      if (pb > 0 && selo) { ctx.save(); ctx.globalAlpha = pb; ctx.font = "40px Anton"; ctx.textAlign = "center"; const w = Math.min(920, ctx.measureText(selo).width + 50); rrect(ctx, W / 2 - w / 2, 708, w, 62, 31); ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fill(); ctx.strokeStyle = "#F5B83D"; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = "#F5D28A"; ctx.textBaseline = "middle"; ctx.fillText(selo, W / 2, 741, w - 50); ctx.restore(); }
    }
  }
  function camera(ctx, c, t, d, cy = 1300) {
    const k = c.camera || "zoom_in";
    if (k === "zoom_in") cam(ctx, 1 + t * .02, W / 2, cy);
    else if (k === "zoom_out") cam(ctx, 1.1 - ease(prog(t, 0, d)) * .08, W / 2, cy);
    else if (k === "pan") cam(ctx, 1.06, W / 2, cy, -t * 22 + d * 11, 0);
  }
  const P = (c, i) => (c.pessoas || [])[i];
  const surge = (t, c) => easeBack(prog(t, c.surge_em ?? .2, (c.surge_em ?? .2) + .7));

  // ================= OS 12 MOLDES: f(ctx, t local, T global, d duraÃ§Ã£o, c dados da cena) =================
  const MOLDES = {
    // 1 Narrador: boneco no centro, fundo baixo dos lados
    1(ctx, t, T, d, c) {
      const yh = 1000; ctx.save(); camera(ctx, c, t, d); L.AP_ini(ctx, yh);
      cenario(ctx, c, T, yh);
      const drawables = [];
      // Pecas laterais no fundo (yb 1120)
      (c.pecas || []).slice(0, 2).forEach((n, i) => {
        const estado = getPieceState(c.nome, n);
        drawables.push({ tipo: 'peca', nome: n, x: i ? 950 : 130, yb: 1120, args: { flip: i === 1 }, estado, ordem: 1 });
      });
      // Pessoa no centro (yb PE = 1405 - frente)
      drawables.push({ tipo: 'pessoa', nome: P(c, 0), x: 540, yb: PE, args: { pose: "bracosAoLado", expressao: "feliz", olhar: { x: 0, y: .1 } }, ordem: 2 });
      drawSorted(ctx, drawables, yh, T);
      ctx.restore();
    },
    // 2 DiÃ¡logo: 2 pessoas frente a frente, 1,2 B de distÃ¢ncia, mesmo chÃ£o
    2(ctx, t, T, d, c) {
      const yh = 980; ctx.save(); camera(ctx, c, t, d); L.AP_ini(ctx, yh);
      if (c.parede) interior(ctx, c, T, yh); else cenario(ctx, c, T, yh);
      const drawables = [];
      // PeÃ§as no fundo (yb ~1180)
      (c.pecas || []).slice(0, 2).forEach((n, i) => {
        const estado = getPieceState(c.nome, n);
        drawables.push({ tipo: 'peca', nome: n, x: i ? 660 : 420, yb: 1180, args: { flip: i === 1 }, estado, ordem: 0 });
      });
      // Pessoas no chÃ£o (yb = PE = 1405 - frente)
      drawables.push({ tipo: 'pessoa', nome: P(c, 0), x: 220, yb: PE, args: { pose: "apontando", olhar: { x: 1, y: 0 } }, ordem: 1 });
      drawables.push({ tipo: 'pessoa', nome: P(c, 1), x: 860, yb: PE, args: { flip: true, pose: "maoNoQueixo", olhar: { x: -1, y: 0 } }, ordem: 1 });
      drawSorted(ctx, drawables, yh, T);
      ctx.restore();
    },
    // 3 Monumento: a obra principal â‰¥3 BÃ—fator com base em yâ‰ˆ1120; boneco de lado apontando
    3(ctx, t, T, d, c) {
      const yh = 900, yb = 1120; ctx.save(); camera(ctx, c, t, d); L.AP_ini(ctx, yh);
      cenario(ctx, c, T, yh);
      const drawables = [];
      // Monumento principal (yb = 1120)
      const nome = (c.pecas || [])[0];
      if (nome) {
        const estado = getPieceState(c.nome, nome);
        const x = c.x ?? 640, fogoEm = c.fogo_em ?? .8;
        const intensidade = c.fogo ? ease(prog(t, fogoEm, fogoEm + 1.5)) : 0;
        drawables.push({
          tipo: "peca", nome, x, yb, estado, ordem: 0,
          args: { tam: c.tam || 1, surge: c.surge ? surge(t, c) : 1 },
          depois: intensidade > 0 ? ({ base, topo, larg, s }) => {
            if (!s || !larg) return;
            const altura = base - topo;
            [-.3, 0, .3].forEach((offset, i) => {
              L.fire(ctx, x + offset * larg, base, larg * .18 * intensidade,
                altura * (i === 1 ? .65 : .48) * intensidade, t - fogoEm, 3 + i);
            });
          } : undefined,
        });
      }
      // PeÃ§as extras no fundo (yb ~1260-1300)
      (c.pecas || []).slice(1, 3).forEach((n, i) => {
        const estado = getPieceState(c.nome, n);
        drawables.push({ tipo: 'peca', nome: n, x: i ? 1010 : 980, yb: 1260 + i * 40, args: {}, estado, ordem: 0 });
      });
      // Pessoas no chÃ£o (yb = PE = 1405 - frente)
      drawables.push({ tipo: 'pessoa', nome: P(c, 0), x: 170, yb: PE, args: { pose: "apontando", expressao: "feliz", olhar: { x: 1, y: -.4 } }, ordem: 1 });
      drawables.push({ tipo: 'pessoa', nome: P(c, 1), x: 930, yb: 1300, args: { flip: true, olhar: { x: -1, y: -.4 } }, ordem: 1 });
      drawSorted(ctx, drawables, yh, T);
      ctx.restore();
    },
    // 4 Interior: parede até o chão (1120); fundo encostado na parede; mesa da frente com objeto em cima
    4(ctx, t, T, d, c) {
      const yh = 760, yc = 1120;
      const espacial = !c.mesa || c.mesa === "AL_mesa";
      const panEspacial = espacial && c.camera === "pan";
      const cameraX = panEspacial ? (t * 22 - d * 11) / 5.4 : 0;
      ctx.save();
      if (panEspacial) cam(ctx, 1.06, W / 2, 1400);
      else camera(ctx, c, t, d, 1400);
      L.AP_ini(ctx, yh);
      interior(ctx, c, T, yc, espacial, cameraX);
      (c.fundo || []).forEach((n, i, a) => {
        const x = espacial && a.length === 1 ? 540 : 120 + i * 840 / Math.max(1, a.length - 1);
        peca(ctx, n, x - cameraX * L.AL_esc(yc, yh), yc, yh, T, { flip: i % 2 === 1 });
      });
      if (espacial) {
        desenharInteriorEspacial(ctx, { L, c, t, T, d, peca, pessoa, pegadaPeca, cameraX, ajuste: AJUSTE.mesa });
      } else {
        const mesa = peca(ctx, c.mesa, 790, PE, yh, T);
        const sup = mesa.tampo ?? mesa.topo;
        if (mesa.s > 0) {
          L.AP_sup(ctx, "linha", 790 - mesa.larg / 2, 790 + mesa.larg / 2, sup, PE);
          (c.pecas || []).forEach((n, i, a) => {
            const x = 790 + ((i + .5) / a.length - .5) * mesa.larg;
            peca(ctx, n, x, sup, yh, T, { k: 1, surge: c.surge ? surge(t, c) : 1,
              p: getPieceState(c.nome, n) });
          });
        }
        pessoa(ctx, P(c, 0), 330, PE, yh, T, { expressao: "pensando", pose: "maoNoQueixo", olhar: { x: 1, y: .3 } });
      }
      ctx.restore();
    },
    // 5 MultidÃ£o: 3 fileiras (y 1060 / 1200 / 1405), x alternado
    5(ctx, t, T, d, c) {
      const yh = 950; ctx.save(); camera(ctx, { camera: c.camera || "pan" }, t, d); L.AP_ini(ctx, yh);
      cenario(ctx, c, T, yh);
      const drawables = [];
      if ((c.pecas || [])[0]) {
        const estado = getPieceState(c.nome, c.pecas[0]);
        drawables.push({ tipo: 'peca', nome: c.pecas[0], x: 540, yb: 1000, args: { tam: c.tam || 1 }, estado, ordem: 0 });
      }
      const gente = c.pessoas || ["lucas", "ana"], filas = [[1060, [120, 330, 540, 750, 960]], [1200, [230, 450, 670, 890]], [PE, [300, 790]]];
      let k = 0;
      for (const [yb, xs] of filas) for (const x of xs) {
        drawables.push({ tipo: 'pessoa', nome: gente[k % gente.length], x, yb, args: { flip: k % 2 === 1, seed: k, paradoNoChao: true, expressao: "feliz", olhar: { x: k % 2 ? -.4 : .4, y: -.2 } }, ordem: 1 });
        k++;
      }
      drawSorted(ctx, drawables, yh, T);
      ctx.restore();
    },
    // 6 Viagem: água (ou estrada) é a faixa; o veículo ≥2 B×fator anda em cima dela; cais na frente
    6(ctx, t, T, d, c) {
      const yh = 980; ctx.save(); camera(ctx, c, t, d, 1400); L.AP_ini(ctx, yh);
      ceu(ctx, c, T, yh); L.hills(ctx, yh - 4, 30, MORROS[tema(c)] || "#9AA8B0", 6, 0, .7);
      if (c.estrada) chao(ctx, yh, c.chao || "terra"); else { agua(ctx, yh, c, T); if ((c.fundo || []).length) margem(ctx, -400, 520, yh + 8, 36, c.chao); }
      fundo(ctx, c, yh, T, -150, 460);
      const drawables = [];
      const inicio = c.sai_em ?? .5;
      const ida = c.veiculo_parado ? 0 : ease(prog(t, inicio, Math.max(inicio + .1, d - .3)));
      const [xa, xb] = c.rota || [560, 1060];
      if ((c.pecas || [])[0]) {
        const estado = getPieceState(c.nome, c.pecas[0]);
        drawables.push({ tipo: 'peca', nome: c.pecas[0], x: lerp(xa, xb, ida), yb: lerp(1130, 1070, ida), args: { tam: c.tam || 1, flip: xb < xa }, estado, ordem: 0 });
      }
      // Cais/chão da frente em y=1250 - personagens ficam aqui (não em PE=1405)
      const CHAO_FRENTE = 1250;
      chao(ctx, CHAO_FRENTE, c.estrada ? (c.chao || "terra") : "madeira");
      if (!c.estrada) { ctx.fillStyle = "#3A281C"; for (let k = 0; k < 14; k++) ctx.fillRect(-100 + k * 100, CHAO_FRENTE, 8, 200); }
      (c.pecas || []).slice(1, 3).forEach((n, i) => {
        const estado = getPieceState(c.nome, n);
        drawables.push({ tipo: 'peca', nome: n, x: 720 + i * 190, yb: CHAO_FRENTE, args: {}, estado, ordem: 1 });
      });
      drawables.push({ tipo: 'pessoa', nome: P(c, 0), x: 220, yb: CHAO_FRENTE, args: { pose: "apontando", olhar: { x: 1, y: -.3 } }, ordem: 1 });
      drawSorted(ctx, drawables, yh, T);
      ctx.restore();
    },
    // 7 CÃ©u/evento: algo no cÃ©u; todos olham para o mesmo ponto; horizonte baixo
    7(ctx, t, T, d, c) {
      const yh = 1200, alvo = c.alvo || [640, 520]; ctx.save(); camera(ctx, { camera: c.camera || "zoom_out" }, t, d); L.AP_ini(ctx, yh);
      ceu(ctx, Object.assign({ ceu: "noite" }, c), T, yh);
      (c.no_ceu || []).forEach((n, i) => { const a = prog(t, (c.ceu_em || [])[i] ?? .3 + i * 1.2, ((c.ceu_em || [])[i] ?? .3 + i * 1.2) + .6); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; painel(ctx, n, alvo[0] + (i ? 160 : 0), alvo[1] + (i ? 260 : 0), (c.ceu_tam || [])[i] ?? (i ? 260 : 420), T, a); ctx.restore(); });
      L.hills(ctx, yh - 2, 20, MORROS[tema(Object.assign({ ceu: "noite" }, c))], 4, 0, .6);
      chao(ctx, yh, c.chao || "pedra"); fundo(ctx, c, yh, T);
      const drawables = [];
      (c.pecas || []).slice(0, 1).forEach((n) => {
        const estado = getPieceState(c.nome, n);
        drawables.push({ tipo: 'peca', nome: n, x: 820, yb: PE - 20, args: {}, estado, ordem: 0 });
      });
      const olhar = (x, y) => olharPara(x, y - 400, alvo[0], alvo[1]);
      drawables.push({ tipo: 'pessoa', nome: P(c, 1), x: 640, yb: 1300, args: { olhar: olhar(640, 1300), expressao: "surpreso", flip: alvo[0] < 640 }, ordem: 1 });
      drawables.push({ tipo: 'pessoa', nome: P(c, 0), x: 260, yb: PE, args: { pose: "apontando", expressao: "surpreso", olhar: olhar(260, PE) }, ordem: 1 });
      drawSorted(ctx, drawables, yh, T);
      ctx.restore();
    },
    // 8 Mapa: painel na parede; pontos aparecem 1 por vez
    8(ctx, t, T, d, c) {
      const yh = 760, yc = 1150; ctx.save();
      if (c.camera) camera(ctx, c, t, d, 900);
      else cam(ctx, 1 + Math.min(.05, t * .01), W / 2, 900);
      L.AP_ini(ctx, yh);
      interior(ctx, c, T, yc);
      ctx.fillStyle = "#5A3A22"; rrect(ctx, 100, 330, 880, 680, 18); ctx.fill(); // moldura presa na parede
      const r = painel(ctx, c.mapa || "AL_mapa", 540, 670, 820, T, 1);
      (c.pontos || []).forEach(([u, v, nome], i) => { const em = (c.pontos_em ?? .6) + i * (c.pontos_passo ?? .45), p = prog(t, em, em + .4); if (p > 0) L.AL_ponto(ctx, r.x0 + u * r.w, r.y0 + v * r.h, p, c.cor_ponto || "#B5523B", nome); });
      if (c.contador) { const p = prog(t, c.contador_em ?? 1, (c.contador_em ?? 1) + 1.2); if (p > 0) L.E_txt(ctx, Math.round(c.contador * ease(p)).toLocaleString("pt-BR"), 540, 1080, 130, "#FFC23D", 1, 1); }
      const drawables = [];
      drawables.push({ tipo: 'pessoa', nome: P(c, 0), x: 180, yb: PE, args: { pose: "apontando", expressao: "feliz", olhar: { x: 1, y: -.5 } }, ordem: 1 });
      drawables.push({ tipo: 'pessoa', nome: P(c, 1), x: 900, yb: PE, args: { flip: true, expressao: "surpreso", olhar: { x: -1, y: -.5 } }, ordem: 1 });
      drawSorted(ctx, drawables, yh, T);
      ctx.restore();
    },
    // 9 Destaque: fundo escuro, luz atrÃ¡s, objeto em cima do pedestal (close; Ãºnico sem chÃ£o/horizonte)
    9(ctx, t, T, d, c) {
      ctx.save();
      if (c.camera) camera(ctx, c, t, d, 1100);
      else cam(ctx, 1.04 + t * .015, W / 2, 1100);
      ctx.fillStyle = rg(ctx, W / 2, 900, 50, 1200, [[0, "#3A2A20"], [1, "#0A0606"]]); ctx.fillRect(-300, -300, W + 600, H + 600);
      L.glow(ctx, W / 2, 880, 560, c.luz || "#FFD27A", .5 + .08 * Math.sin(T * 2));
      const drawables = [];
      const ped = peca(ctx, c.pedestal || "altar", 540, 1330, 0, T, { k: .9 });
      const nome = (c.pecas || [])[0];
      if (nome) {
        const estado = getPieceState(c.nome, nome);
        // close de propÃ³sito: o objeto ocupa ~1 B de altura em cima do pedestal (fora da escala fixa sÃ³ aqui, molde 9)
        drawables.push({ tipo: 'peca', nome: nome, x: 540, yb: ped.topo + 6, args: { livre: c.close ?? 1, surge: surge(t, c) }, estado, ordem: 0 });
      }
      drawables.push({ tipo: 'pessoa', nome: P(c, 0), x: 150, yb: PE, args: { pose: "apontando", expressao: "feliz", olhar: { x: 1, y: -.4 } }, ordem: 1 });
      drawables.push({ tipo: 'pessoa', nome: P(c, 1), x: 930, yb: PE, args: { flip: true, pose: "maoNoQueixo", expressao: "pensando", olhar: { x: -1, y: -.4 } }, ordem: 1 });
      drawSorted(ctx, drawables, 760, T);
      ctx.restore();
    },
    // 10 Antes Ã— Depois: 2 faixas (em cima a nossa histÃ³ria, embaixo o "e se"), mesmo enquadramento
    10(ctx, t, T, d, c) {
      const DY = 480, yh = 1060; ctx.save();
      if (c.camera) camera(ctx, c, t, d, 900);
      else cam(ctx, 1 + t * .01, W / 2, 900);
      L.AP_ini(ctx, yh);
      const faixa = (dy, lado, depois) => {
        ctx.save(); ctx.beginPath(); ctx.rect(-300, depois ? 880 : -300, W + 600, depois ? 1400 : 1180); ctx.clip();
        ctx.translate(0, -dy);
        cenario(ctx, Object.assign({ ceu: depois ? "dia" : "cinza", chao: depois ? "areia" : "cinza" }, lado), T, yh, { semFundo: true });
        const drawables = [];
        const nome = (lado.pecas || [])[0];
        if (nome) {
          const estado = getPieceState(c.nome, nome);
          drawables.push({ tipo: 'peca', nome: nome, x: 770, yb: 1120, args: { tam: lado.tam || 1 }, estado, ordem: 0 });
        }
        if (!depois) L.steam(ctx, 770, 820, T, { n: 10, life: 2.4, rise: 300, size: 90, color: "#3A3434", alpha: .55, seed: 4 });
        drawables.push({ tipo: 'pessoa', nome: lado.pessoa, x: 260, yb: 1340, args: depois ? { expressao: "feliz", pose: "apontando", olhar: { x: .8, y: -.3 } } : { expressao: "triste", pose: "maosJuntas", olhar: { x: .6, y: .2 } }, ordem: 1 });
        drawSorted(ctx, drawables, yh, T);
        ctx.restore();
      };
      faixa(DY, c.antes || {}, false); faixa(0, c.depois || {}, true);
      ctx.fillStyle = "#fff"; ctx.fillRect(-300, 874, W + 600, 10);
      ctx.restore();
      L.E_rotulo(ctx, (c.antes || {}).rotulo || "NOSSA HISTÓRIA", 230, 120, 1);
      L.E_rotulo(ctx, (c.depois || {}).rotulo || "E SE...?", 160, 950, prog(t, .3, .7));
    },
    // 11 Plano aberto: mundo grande, bonecos pequenos no fundo (fator 0.5-0.7); 1 vez por video
    11(ctx, t, T, d, c) {
      const yh = 820; ctx.save(); camera(ctx, c, t, d, H * .55); L.AP_ini(ctx, yh);
      cenario(ctx, c, T, yh, { terra: c.agua ? 980 : null, semFundo: !!c.agua });
      if (c.agua && (c.fundo || []).length) { margem(ctx, 560, W + 400, yh + 40, 40, c.chao); fundo(ctx, c, yh, T, 600, W + 150, 60); }
      // Coleta drawables para ordenacao por profundidade (yb menor = mais ao fundo = desenha primeiro)
      const drawables = [];
      // Fundo pieces (yb ~990-1000)
      (c.fundo || []).forEach((n, i) => {
        drawables.push({ tipo: 'fundo', nome: n, x: i ? 860 : 300, yb: c.agua && !i ? 990 : 1000, args: { tam: c.tam || 1 }, ordem: 0 });
      });
      // Pecas principais (yb ~990-1000)
      (c.pecas || []).forEach((n, i) => {
        const estado = getPieceState(c.nome, n);
        drawables.push({ tipo: 'peca', nome: n, x: i ? 860 : 300, yb: c.agua && !i ? 990 : 1000, args: { tam: c.tam || 1 }, estado, ordem: 1 });
      });
      // Palmeiras no fundo (yb 1100)
      if (c.arvores !== false && tema(c) !== "frio") {
        const hp = 4 * 97.5 * L.AL_esc(1100, yh);
        drawables.push({ tipo: 'peca', nome: 'cypress', x: 70, yb: 1100, args: { tam: hp / 500 }, ordem: 1 });
        drawables.push({ tipo: 'peca', nome: 'cypress', x: 1000, yb: 1100, args: { tam: hp * 1.05 / 500 }, ordem: 1 });
      }
      // Pessoas no fundo (yb 1170+)
      (c.pessoas || []).forEach((p, i) => {
        const yb = 1170 + i * 10;
        const distanciaPassos = t * 14;
        drawables.push({ tipo: 'pessoa', nome: p, x: 660 + i * 140 - distanciaPassos, yb, args: { flip: true, distanciaPassos, seed: i + 2, olhar: { x: -1, y: -.2 } }, ordem: 2 });
      });
      // Desenha ordenado por profundidade
      drawSorted(ctx, drawables, yh, T);
      ctx.restore();
    },
// 12 Escolha 1 ou 2: SEMPRE a última; tela dividida, números grandes no topo, cada lado com chão
    12(ctx, t, T, d, c) {
      const yh = 1050, [o1, o2] = c.opcoes || [{}, {}];

      if (c.cartao) {
        L.AP_ini(ctx, yh);
        const CHAO_CARTAO = 1250; // chão do cartão (igual ao cais/molde 6)

        [o1, o2].forEach((o, i) => {
          const x0 = i ? W / 2 : 0;
          const ceuOpcao = o.ceu || (i ? "frio" : "noite");
          const chaoOpcao = o.chao || (i ? "neve" : "pedra");
          const aguaOpcao = o.agua ?? (o.chao === "agua");

          ctx.save();
          ctx.beginPath();
          ctx.rect(x0, 0, W / 2, H);
          ctx.clip();
          cenario(ctx, { ...o, ceu: ceuOpcao, chao: aguaOpcao ? "madeira" : chaoOpcao, agua: aguaOpcao },
            T, yh, { semFundo: true, terra: aguaOpcao ? 1350 : null });

          const drawables = [];
          if ((o.pecas || [])[0]) {
            const estado = getPieceState(c.nome, o.pecas[0]);
            drawables.push({ tipo: 'peca', nome: o.pecas[0], x: x0 + 270, yb: CHAO_CARTAO, args: { tam: o.tam || 1, registrarApoio: o.pecas[0] === 'onibus' }, estado, ordem: 0 });
          }
          // Personagens no chão do cartão (yb = CHAO_CARTAO, não PE)
          const pessoaNome = o.pessoa || (i ? "sabiaHoje" : "voceHoje");
          drawables.push({ tipo: 'pessoa', nome: pessoaNome, x: x0 + (i ? 420 : 120), yb: aguaOpcao ? PE : CHAO_CARTAO, args: { flip: !!i, pose: "apontando", expressao: "feliz", olhar: { x: i ? -1 : 1, y: -.4 } }, ordem: 1 });
          drawSorted(ctx, drawables, yh, T);
          ctx.restore();
        });

        // Divisória central
        ctx.fillStyle = "#fff"; ctx.fillRect(W / 2 - 5, 0, 10, H);

        // Overlay do cartão (texto, botões)
        ctx.fillStyle = L.lg(ctx, 0, 0, 0, 900, [[0, "rgba(10,6,4,.72)"], [1, "rgba(10,6,4,0)"]]); ctx.fillRect(0, 0, W, 900); L.motes(ctx, T, 60, "#F5B83D", 17, .6);
        const a = easeBack(prog(t, .1, .5));
        ctx.save(); ctx.translate(W / 2, 230); ctx.scale(a, a); ctx.font = "150px Anton"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 14; ctx.strokeStyle = "#1A0E0A"; ctx.strokeText("VOCÊ DECIDE", 0, 0); ctx.fillStyle = "#F5B83D"; ctx.fillText("VOCÊ DECIDE", 0, 0);
        if (c.pergunta) { ctx.font = "50px Anton"; ctx.lineWidth = 8; ctx.strokeText(c.pergunta, 0, 130); ctx.fillStyle = "#fff"; ctx.fillText(c.pergunta, 0, 130); }
        ctx.restore();
        [o1, o2].forEach((o, i) => { const p = easeBack(prog(t, .35 + i * .15, .8 + i * .15)); if (p <= 0) return; const ls = (o.texto || "").split(" "), meio = Math.ceil(ls.length / 2); ctx.save(); ctx.translate(W / 2 + (i ? 230 : -230), 620); ctx.scale(p, p); rrect(ctx, -170, -190, 340, 380, 30); ctx.fillStyle = i ? "#D0442F" : "#2F6FD0"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 8; ctx.stroke(); ctx.font = "180px Anton"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(i + 1), 0, -50); ctx.font = "46px Anton"; ctx.fillText(ls.slice(0, meio).join(" "), 0, 95); ctx.fillText(ls.slice(meio).join(" "), 0, 148); ctx.restore(); L.AP_txt(ctx, "numero", i + 1, W / 2 + (i ? 230 : -230), 570, 180 * p); L.AP_txt(ctx, "rotulo", o.texto || "", W / 2 + (i ? 230 : -230), 720, 46); });
        const pulse = 1 + .06 * Math.sin(T * 8), cp = prog(t, 2.0, 2.3);
        if (cp > 0) { ctx.save(); ctx.globalAlpha = cp; ctx.translate(W / 2, 1000); ctx.scale(pulse, pulse); rrect(ctx, -280, -60, 560, 120, 60); ctx.fillStyle = "#fff"; ctx.fill(); ctx.font = "72px Anton"; ctx.fillStyle = "#1A0E0A"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("COMENTA 1 OU 2", 0, 6); ctx.restore(); }
      } else {
        // Modo não-cartão (transição): mantém comportamento original com clip por lado
        const lado = (o, i) => {
          const x0 = i ? W / 2 : 0, ativo = prog(t, o.em ?? (i ? 3 : .2), (o.em ?? (i ? 3 : .2)) + .4);
          const ceuOpcao = o.ceu || (i ? "frio" : "noite");
          const chaoOpcao = o.chao || (i ? "neve" : "pedra");
          const aguaOpcao = o.agua ?? (o.chao === "agua");
          ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, W / 2, H); ctx.clip(); L.AP_ini(ctx, yh);
          cenario(ctx, { ...o, ceu: ceuOpcao, chao: aguaOpcao ? "madeira" : chaoOpcao, agua: aguaOpcao },
            T, yh, { semFundo: true, terra: aguaOpcao ? 1350 : null });
          const drawables = [];
          if ((o.pecas || [])[0]) {
            const estado = getPieceState(c.nome, o.pecas[0]);
            drawables.push({ tipo: 'peca', nome: o.pecas[0], x: x0 + 270, yb: 1250, args: { tam: o.tam || 1 }, estado, ordem: 0 });
          }
          drawables.push({ tipo: 'pessoa', nome: o.pessoa || (i ? "sabiaHoje" : "voceHoje"), x: x0 + (i ? 420 : 120), yb: aguaOpcao ? PE : 1250, args: { flip: !!i, pose: "apontando", expressao: "feliz", olhar: { x: i ? -1 : 1, y: -.4 } }, ordem: 1 });
          drawSorted(ctx, drawables, yh, T);
          ctx.fillStyle = "rgba(0,0,0," + (.45 * (1 - ativo)) + ")"; ctx.fillRect(x0, 0, W / 2, H);
          ctx.restore();
          const p = easeBack(ativo); if (p > 0) { L.E_txt(ctx, String(i + 1), x0 + 270, 330, 260, i ? "#FF6A4A" : "#5AA0FF", 1, p); L.E_rotulo(ctx, o.texto || "", x0 + 270, 540, ativo); L.AP_txt(ctx, "numero", i + 1, x0 + 270, 330, 260 * p); L.AP_txt(ctx, "rotulo", o.texto || "", x0 + 270, 540, 46); }
        };
        lado(o1, 0); lado(o2, 1);
        ctx.fillStyle = "#fff"; ctx.fillRect(W / 2 - 5, 0, 10, H);
      }
    },
  };

  // ---------- montagem: cortes, legendas, vapor entre cenas, marca d'Ã¡gua ----------
  // ===== MAPA DE ESTADOS DAS PEÃ‡AS POR CENA (baseado na TABELA_DE_CENAS_v3.md) =====
const PIECE_STATES = {
  praca: { bicicleta: 'pedalando', sacola_amarela: 'na_mao_ciclista', relogio_praca: '18:00', posteLotus: 'acesa' },
  salto: { bicicleta: 'pedalando', sacola_amarela: 'na_mao_ciclista', relogio_praca: '17:00', posteLotus: 'apagada' },
  repeticao: { bicicleta: 'pedalando', sacola_amarela: 'na_mao_ciclista' },
  apagao: {},
  retorno: { bicicleta: 'pedalando', relogio_praca: '17:00', posteLotus: 'acesa' },
  trajeto: { bicicleta: 'pedalando', sacola_amarela: 'na_mao_ciclista' },
  entrega: { laranjas: 'na_mao_padeiro', bicicleta: 'pedalando', sacola_amarela: 'na_mao_ciclista', posteLotus: 'apagada' },
  sacola: { sacola_amarela: 'na_mao_voce' },
  encontro: { mala: 'sobre_mesa', sacola_amarela: 'na_mao_voce' },
  horario: { mala: 'sobre_mesa' },
  foto: { foto_dois: 'na_mao', bicicleta: 'pedalando' },
  esquina: { onibus: 'porta_fechada', foto_dois: 'na_mao', posteLotus: 'apagada', lampada_poste: 'apagada' },
  atalho: { bicicleta: 'pedalando' },
  mala: { mala: 'sobre_mesa' },
  embarque: { onibus: 'porta_aberta', mala: 'no_onibus' },
  escolha: { onibus: 'porta_aberta', relogio_praca: '17:55' },
  escolhas: { onibus: 'porta_aberta', posteLotus: 'apagada', lampada_poste: 'apagada' },
  fim: { onibus: 'porta_aberta', posteLotus: 'apagada', lampada_poste: 'apagada' },
};

function getPieceState(cenaNome, pecaNome) {
  return PIECE_STATES[cenaNome]?.[pecaNome] || null;
}

// ===== DESENHO ORDENADO POR PROFUNDIDADE (yb: fundo -> frente) =====
function drawSorted(ctx, drawables, yh, T) {
  const sorted = [...drawables].sort((a, b) => {
    if (a.yb !== b.yb) return a.yb - b.yb;
    return (a.ordem ?? 0) - (b.ordem ?? 0);
  });
  for (const d of sorted) {
    if (d.tipo === 'peca') {
      const medida = peca(ctx, d.nome, d.x, d.yb, yh, T, { ...d.args, p: d.estado });
      d.depois?.(medida);
    } else if (d.tipo === 'pessoa') {
      pessoa(ctx, d.nome, d.x, d.yb, yh, T, d.args);
    } else if (d.tipo === 'fundo') {
      peca(ctx, d.nome, d.x, d.yb, yh, T, d.args);
    }
  }
}
const CENAS = video.cenas.map((c, i) => {
    if (!MOLDES[c.molde]) throw new Error(`cena ${i}: molde ${c.molde} nÃ£o existe (1 a 12)`);
    return [c.ini, c.fim, c];
  });
  CENAS.forEach(([, , c]) => [...(c.pecas || []), ...(c.fundo || []), ...(c.no_ceu || []), c.mapa, c.mesa, c.pedestal,
    ...[c.antes, c.depois, ...(c.opcoes || [])].flatMap((o) => (o ? [...(o.pecas || []), ...(o.fundo || [])] : []))]
    .filter((n) => n && n !== "AL_constelacoes").forEach(medir));   // mede tudo antes (e acusa peÃ§a que nÃ£o existe logo na criaÃ§Ã£o)
  ["AL_mesa", "altar"].forEach(medir);
  const CAPS = video.caps;
  const octx = L.EG_off.getContext("2d"), mctx = L.EG_msk.getContext("2d");

  function desenharCena(ctx, i, T) {
    const [a, b, c] = CENAS[i], t = T - a;
    const d = b - a;
    AJUSTE = c.ajuste_escala || {}; CENA = c;

    ctx.save();
    MOLDES[c.molde](ctx, t, T, d, c);
    ctx.restore();

    ctx.save();
    efeitos(ctx, c, T);
    if (typeof c.chuva_em === "number" && t >= c.chuva_em) {
      ctx.strokeStyle = "rgba(227,247,255,.7)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let k = 0; k < 120; k++) {
        const y = (hash(k + 19) * H + (t - c.chuva_em) * (740 + hash(k * 7) * 240)) % H;
        const x = (hash(k + 42) * W - y * .19 + W) % W;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 8, y + 33);
      }
      ctx.stroke();
    }
    textos(ctx, c, t);
    L.vignette(ctx, c.vinheta ?? .45);
    ctx.restore();
  }
  function legenda(ctx, t) {
    const c = CAPS.find((c) => t >= c[0] && t < c[1]); if (!c) return;
    const texto = c[2].trim().replace(/\s+/g, " ");
    if (!texto) return;
    const larguraTexto = 812, margem = 44;
    ctx.save();
    ctx.font = "96px Anton";
    let linhas = L.EG_wrap(ctx, texto, larguraTexto);
    if (linhas.length > 2) {
      const palavras = texto.split(" ");
      const meio = ctx.measureText(texto).width / 2;
      let corte = 1;
      while (corte < palavras.length - 1 && ctx.measureText(palavras.slice(0, corte + 1).join(" ")).width <= meio) {
        corte++;
      }
      linhas = [palavras.slice(0, corte).join(" "), palavras.slice(corte).join(" ")];
    }
    const maior = Math.max(...linhas.map(linha => ctx.measureText(linha).width));
    const escala = Math.min(1, larguraTexto / maior);
    const passo = Math.max(44, 108 * escala);
    const largura = maior * escala + margem * 2;
    const altura = linhas.length * passo + 44;
    ctx.globalAlpha = 1 - prog(t, c[1] - .06, c[1]);
    rrect(ctx, (W - largura) / 2, L.EG_CAP_TOP, largura, altura, 30);
    ctx.fillStyle = "rgba(8,6,14,.55)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(10,6,16,.85)";
    ctx.stroke();
    ctx.font = `${96 * escala}px Anton`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 12 * escala;
    ctx.strokeStyle = "#0A0610";
    ctx.fillStyle = c[3] ? "#FFC23D" : "#FFFFFF";
    linhas.forEach((linha, i) => {
      const y = L.EG_CAP_TOP + 22 + (i + .5) * passo + 4;
      ctx.strokeText(linha, W / 2, y, larguraTexto);
      ctx.fillText(linha, W / 2, y, larguraTexto);
    });
    ctx.restore();
  }
  const cenaEm = (t) => { const i = CENAS.findIndex((s) => t >= s[0] && t < s[1]); return i < 0 ? CENAS.length - 1 : i; };
  function render(t, cv) {
    const ctx = cv.getContext("2d"), TR = L.EG_TR;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    const i = cenaEm(t), [a, b] = CENAS[i];
    let blend = null;

    // Determina tipo de transiÃ§Ã£o baseado na cena
    let transitionType = TRANSITION_TYPES.FADE;
    if (i < CENAS.length - 1) {
      const nextScene = CENAS[i + 1][2];
      if (nextScene.transicao) transitionType = nextScene.transicao;
      else if (nextScene.molde !== CENAS[i][2].molde) transitionType = TRANSITION_TYPES.SLIDE;
    }

    if (i > 0 && !CENAS[i][2].corte_direto && t < a + TR) blend = [i - 1, i, (t - (a - TR)) / (2 * TR)];
    else if (i < CENAS.length - 1 && !CENAS[i + 1][2].corte_direto && t > b - TR) blend = [i, i + 1, (t - (b - TR)) / (2 * TR)];

    if (!blend) {
      desenharCena(ctx, i, t);
    } else {
      const [ia, ib, p] = blend;
      const q = ease(p);

      // Usa novo sistema de transiÃ§Ãµes se for tipo customizado
      if (transitionType !== TRANSITION_TYPES.FADE && transitionType !== TRANSITION_TYPES.DISSOLVE) {
        // Renderiza ambas as cenas em offscreen para transiÃ§Ã£o customizada
        octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, W, H); desenharCena(octx, ia, t);
        const nextCtx = L.EG_off.getContext("2d");
        nextCtx.setTransform(1, 0, 0, 1, 0, 0); nextCtx.clearRect(0, 0, W, H); desenharCena(nextCtx, ib, t);

        // Desenha transiÃ§Ã£o
        drawTransition(ctx, transitionType, p, L.EG_off, octx.canvas, {
          direction: "left",
          color: "#FFFFFF",
        });
      } else {
        // TransiÃ§Ã£o original (puff/dissolve)
        desenharCena(ctx, ia, t);
        octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, W, H); desenharCena(octx, ib, t);
        mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, W, H); mctx.fillStyle = "#fff";
        L.EG_PUFFS.forEach(([x, y, d]) => { const r = Math.max(0, q * 1.5 - d * .5) * 620; if (r > 0) { circle(mctx, x, y, r); mctx.fill(); } });
        octx.globalCompositeOperation = "destination-in"; octx.drawImage(L.EG_msk, 0, 0); octx.globalCompositeOperation = "source-over";
        ctx.drawImage(L.EG_off, 0, 0);
        const e = Math.sin(Math.PI * clamp(p)); ctx.save(); ctx.globalAlpha = .75 * e;
        L.EG_PUFFS.forEach(([x, y, d], k) => { const r = Math.max(0, q * 1.5 - d * .5) * 620; if (r > 10) { const rr = r * .25 + 60, ax = x + Math.cos(k) * r, ay = y + Math.sin(k) * r; ctx.fillStyle = rg(ctx, ax, ay, 0, rr, [[0, "rgba(255,255,255,.95)"], [1, "rgba(255,255,255,0)"]]); ctx.fillRect(ax - rr, ay - rr, rr * 2, rr * 2); } });
        ctx.restore();
      }
    }
    legenda(ctx, t);
    L.EG_marca(ctx);
  }
  // conferÃªncia (conferir.py): desenha sÃ³ a cena do segundo t e devolve onde cada coisa pisa
  function apoio(t, cv) {
    const ctx = cv.getContext("2d"); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const i = cenaEm(t), [a, b, c] = CENAS[i];
    const AP = L.ligarApoio(); Object.assign(AP, { yh: null, ini: false, M0: null });
    AJUSTE = c.ajuste_escala || {}; CENA = c; REG = AP;
    ctx.save(); MOLDES[c.molde](ctx, t - a, t, b - a, c); ctx.restore();
    L.desligarApoio(); REG = null;
    return { cena: i, nome: c.nome || `molde${c.molde}`, ini: AP.ini, yh: AP.yh, sup: AP.sup, obj: AP.obj,
      gestos: AP.gestos || [], cam: L.AP_cam(AP) };
  }
  return { render, apoio, DURACAO: video.duracao, CENAS: CENAS.map(([a, b, c]) => [a, b, c.nome || `molde${c.molde}`]) };
}


