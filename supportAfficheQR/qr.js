/*
 * Générateur de QR code (norme ISO/IEC 18004), sans bibliothèque ni service externe.
 * Mode octet (texte UTF-8), correction d'erreur niveau M (~15 %), versions 1 à 10 (jusqu'à 213 octets).
 * qrSvg(texte) renvoie le QR code en SVG ; qrMatrice(texte) renvoie la grille de modules (true = noir).
 */

// Par version (1 à 10) : nombre total de mots de code, nombre de blocs, mots de correction par bloc (niveau M)
const QR_VERSIONS = [
  null,
  [26, 1, 10], [44, 1, 16], [70, 1, 26], [100, 2, 18], [134, 2, 24],
  [172, 4, 16], [196, 4, 18], [242, 4, 22], [292, 5, 22], [346, 5, 26],
];
const QR_ALIGNEMENTS = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

/** Multiplication dans GF(256), polynôme 0x11D. */
function qrMul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

/** Mots de correction Reed-Solomon d'un bloc. */
function qrCorrection(donnees, n) {
  const diviseur = new Array(n).fill(0);
  diviseur[n - 1] = 1;
  let racine = 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      diviseur[j] = qrMul(diviseur[j], racine);
      if (j + 1 < n) diviseur[j] ^= diviseur[j + 1];
    }
    racine = qrMul(racine, 0x02);
  }
  const reste = new Array(n).fill(0);
  for (const b of donnees) {
    const facteur = b ^ reste.shift();
    reste.push(0);
    for (let i = 0; i < n; i++) reste[i] ^= qrMul(diviseur[i], facteur);
  }
  return reste;
}

function qrMatrice(texte) {
  const octets = [...new TextEncoder().encode(texte)];

  // 1. Plus petite version qui contient le texte
  let version = 0;
  for (let v = 1; v <= 10; v++) {
    const [total, blocs, ec] = QR_VERSIONS[v];
    const bitsUtiles = (total - blocs * ec) * 8;
    if (4 + (v < 10 ? 8 : 16) + octets.length * 8 <= bitsUtiles) {
      version = v;
      break;
    }
  }
  if (!version) throw new Error("Texte trop long pour le QR code (213 octets maximum).");
  const [total, nbBlocs, ecParBloc] = QR_VERSIONS[version];
  const capacite = total - nbBlocs * ecParBloc;

  // 2. Flux de bits : mode octet, longueur, données, terminaison, remplissage
  const bits = [];
  const ajoute = (val, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  ajoute(0b0100, 4);
  ajoute(octets.length, version < 10 ? 8 : 16);
  octets.forEach((b) => ajoute(b, 8));
  ajoute(0, Math.min(4, capacite * 8 - bits.length));
  ajoute(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacite * 8; pad ^= 0xec ^ 0x11) ajoute(pad, 8);
  const donnees = [];
  for (let i = 0; i < bits.length; i += 8) donnees.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  // 3. Découpage en blocs, correction d'erreur, entrelacement
  const nbCourts = nbBlocs - (total % nbBlocs);
  const longCourt = Math.floor(total / nbBlocs);
  const blocs = [];
  for (let i = 0, k = 0; i < nbBlocs; i++) {
    const d = donnees.slice(k, k + longCourt - ecParBloc + (i < nbCourts ? 0 : 1));
    k += d.length;
    const ec = qrCorrection(d, ecParBloc);
    if (i < nbCourts) d.push(0);
    blocs.push(d.concat(ec));
  }
  const mots = [];
  for (let i = 0; i < blocs[0].length; i++)
    blocs.forEach((b, j) => {
      if (i !== longCourt - ecParBloc || j >= nbCourts) mots.push(b[i]);
    });

  // 4. Motifs fixes : repères, alignement, synchronisation, informations de version
  const taille = version * 4 + 17;
  const m = Array.from({ length: taille }, () => new Array(taille).fill(false));
  const fixe = Array.from({ length: taille }, () => new Array(taille).fill(false));
  const pose = (x, y, noir) => {
    m[y][x] = noir;
    fixe[y][x] = true;
  };
  for (let i = 0; i < taille; i++) {
    pose(6, i, i % 2 === 0);
    pose(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [taille - 4, 3], [3, taille - 4]])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < taille && y >= 0 && y < taille) pose(x, y, d !== 2 && d !== 4);
      }
  const al = QR_ALIGNEMENTS[version];
  al.forEach((ax, i) =>
    al.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pose(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    })
  );
  const poseFormat = (masque) => {
    const d = (0b00 << 3) | masque; // niveau M = 00
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const f = ((d << 10) | r) ^ 0x5412;
    const bit = (i) => ((f >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) pose(8, i, bit(i));
    pose(8, 7, bit(6));
    pose(8, 8, bit(7));
    pose(7, 8, bit(8));
    for (let i = 9; i < 15; i++) pose(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) pose(taille - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) pose(8, taille - 15 + i, bit(i));
    pose(8, taille - 8, true); // module noir obligatoire
  };
  poseFormat(0); // réserve les emplacements
  if (version >= 7) {
    let r = version;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const v = (version << 12) | r;
    for (let i = 0; i < 18; i++) {
      const noir = ((v >>> i) & 1) === 1, a = taille - 11 + (i % 3), b = Math.floor(i / 3);
      pose(a, b, noir);
      pose(b, a, noir);
    }
  }

  // 5. Placement des données en zigzag, de bas en haut et de droite à gauche
  let n = 0;
  for (let droite = taille - 1; droite >= 1; droite -= 2) {
    if (droite === 6) droite = 5;
    for (let k = 0; k < taille; k++)
      for (let j = 0; j < 2; j++) {
        const x = droite - j;
        const y = ((droite + 1) & 2) === 0 ? taille - 1 - k : k;
        if (!fixe[y][x] && n < mots.length * 8) {
          m[y][x] = ((mots[n >>> 3] >>> (7 - (n & 7))) & 1) === 1;
          n++;
        }
      }
  }

  // 6. Choix du masque le plus lisible (pénalités de la norme)
  const MASQUES = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const appliquer = (k) => {
    for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) if (!fixe[y][x] && MASQUES[k](x, y)) m[y][x] = !m[y][x];
  };
  const penalite = () => {
    let p = 0;
    const lignes = [];
    for (let y = 0; y < taille; y++) lignes.push(m[y]);
    for (let x = 0; x < taille; x++) lignes.push(m.map((r) => r[x]));
    const motif = [true, false, true, true, true, false, true];
    for (const l of lignes) {
      for (let i = 0, run = 1; i < taille; i++) {
        if (i + 1 < taille && l[i + 1] === l[i]) run++;
        else {
          if (run >= 5) p += run - 2;
          run = 1;
        }
      }
      for (let i = 0; i + 7 <= taille; i++) {
        if (!motif.every((v, k) => l[i + k] === v)) continue;
        const avant = l.slice(Math.max(0, i - 4), i), apres = l.slice(i + 7, i + 11);
        if ((i < 4 || avant.every((v) => !v)) || (i + 11 > taille || apres.every((v) => !v))) p += 40;
      }
    }
    let noirs = 0;
    for (let y = 0; y < taille; y++)
      for (let x = 0; x < taille; x++) {
        if (m[y][x]) noirs++;
        if (x + 1 < taille && y + 1 < taille && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
      }
    return p + 10 * Math.floor(Math.abs((noirs * 100) / (taille * taille) - 50) / 5);
  };
  let meilleur = 0, min = Infinity;
  for (let k = 0; k < 8; k++) {
    appliquer(k);
    poseFormat(k);
    const p = penalite();
    if (p < min) [min, meilleur] = [p, k];
    appliquer(k); // annule
  }
  appliquer(meilleur);
  poseFormat(meilleur);
  return m;
}

/** QR code en SVG (marge blanche de 4 modules incluse). */
function qrSvg(texte, couleur = "#000") {
  const m = qrMatrice(texte);
  const t = m.length + 8;
  let d = "";
  m.forEach((ligne, y) => ligne.forEach((noir, x) => noir && (d += `M${x + 4} ${y + 4}h1v1h-1z`)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="${couleur}"/></svg>`;
}
