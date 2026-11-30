/** Review moments, derived from the alignment so they follow any re-timing. */
import fs from 'node:fs';

export const story = () => JSON.parse(fs.readFileSync('src/eden/alignment.json', 'utf8'));

/** One or more narratively meaningful frames per scene, plus the ending. */
export function keyFrames() {
  const {markers: M, scenes, durationInFrames} = story();
  const list = [
    ['gancho-inicio', 40],
    ['gancho-dos', M.dosArboles + 30],
    ['antes', M.preguntaAntes + 70],
    ['formacion-polvo', M.polvo + 26],
    ['formacion-aliento', M.aliento + 8],
    ['formacion-viviente', M.viviente + 36],
    ['huerto-revelacion', M.planto + 34],
    ['huerto-vivo', M.comerArboles + 12],
    ['arboles', M.arbolConocimiento + 28],
    ['rios', M.eufrates + 14],
    ['labrar-descanso', M.disfrutar + 6],
    ['labrar-guardar', M.guardar + 26],
    ['instruccion-comer', M.todos + 12],
    ['instruccion-moriria', M.moriria + 10],
    ['solo', M.solo + 8],
    ['animales', M.nombre + 22],
    ['animales-solo', M.adecuada + 20],
    ['sueno-luz', M.costillas + 14],
    ['sueno-eva', M.presento + 28],
    ['encuentro', M.hueso + 14],
    ['unacarne-hilo', M.unaSola + 30],
    ['unacarne-paz', M.avergonzaban + 22],
    ['epilogo', M.recibioInstruccion + 24],
    ['siguiente-prueba', M.prueba + 14],
    ['siguiente-capitulo', M.siguienteCapitulo + 24],
    ['cierre', durationInFrames - 8],
  ];
  return list.map(([name, frame]) => ({name, frame: Math.max(0, Math.min(durationInFrames - 1, frame)), scene: scenes.filter((s) => frame >= s.start).at(-1).id}));
}

/** Frames immediately before, inside and after every scene change. */
export function transitionFrames() {
  const {scenes} = story();
  return scenes.slice(1).flatMap((s) => [-2, 1, 12, 30].map((d) => ({name: `t-${s.id}${d >= 0 ? '+' : ''}${d}`, frame: s.start + d, scene: s.id})));
}
