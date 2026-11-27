// Todos os sons do jogo. São criados na hora com a Web Audio: não há arquivos de áudio.
// tocarEfeito("nome") toca um som curto. ligarSomContinuo("nome") e desligarSomContinuo()
// cuidam dos sons que duram enquanto o comando está pressionado (água, vento e máquina).

// Para deixar tudo mais alto ou mais baixo, mexa aqui.
const VOLUME_GERAL = 0.8;
// Intervalo mínimo, em segundos, entre dois sons de esfregada.
const PAUSA_DA_ESFREGADA = 0.13;

const botaoDeSom = document.querySelector("#som");
let audio;
let saida; // volume geral; todos os sons passam por aqui
let chiado; // ruído branco, base da água, do vento, da espuma e da tesoura
let somAtivo = false;
let continuo = null; // { nome, volume, fontes }
let ultimaEsfregada = 0;

function podeTocar() {
  return somAtivo && audio?.state === "running";
}

function prepararAudio(contexto) {
  audio = contexto;
  saida = audio.createGain();
  saida.gain.value = VOLUME_GERAL;
  // Segura os picos quando vários sons tocam juntos.
  const limitador = audio.createDynamicsCompressor();
  saida.connect(limitador);
  limitador.connect(audio.destination);
  chiado = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const amostras = chiado.getChannelData(0);
  for (let i = 0; i < amostras.length; i++) amostras[i] = Math.random() * 2 - 1;
}

// Sobe rápido e some aos poucos, para não estalar.
function envelope(inicio, duracao, forca, ataque = 0.008) {
  const volume = audio.createGain();
  volume.gain.setValueAtTime(0.0001, inicio);
  volume.gain.exponentialRampToValueAtTime(forca, inicio + ataque);
  volume.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  volume.connect(saida);
  return volume;
}

// Uma nota. "ate" faz a altura deslizar até outra frequência.
function nota(frequencia, { em = 0, duracao = 0.19, forca = 0.08, tipo = "sine", ate = null } = {}) {
  const inicio = audio.currentTime + em;
  const fonte = audio.createOscillator();
  fonte.type = tipo;
  fonte.frequency.setValueAtTime(frequencia, inicio);
  if (ate) fonte.frequency.exponentialRampToValueAtTime(ate, inicio + duracao);
  fonte.connect(envelope(inicio, duracao, forca));
  fonte.start(inicio);
  fonte.stop(inicio + duracao + 0.02);
}

function filtro(tipo, frequencia, q = 1) {
  const no = audio.createBiquadFilter();
  no.type = tipo;
  no.frequency.value = frequencia;
  no.Q.value = q;
  return no;
}

// Um sopro curto de ruído filtrado.
function sopro({ em = 0, duracao = 0.1, forca = 0.1, tipo = "bandpass", frequencia = 2000, ate = null, q = 1 } = {}) {
  const inicio = audio.currentTime + em;
  const fonte = audio.createBufferSource();
  fonte.buffer = chiado;
  const passagem = filtro(tipo, frequencia, q);
  if (ate) {
    passagem.frequency.setValueAtTime(frequencia, inicio);
    passagem.frequency.exponentialRampToValueAtTime(ate, inicio + duracao);
  }
  fonte.connect(passagem);
  passagem.connect(envelope(inicio, duracao, forca, Math.min(0.02, duracao / 3)));
  // Começa em um trecho qualquer do ruído, para os sons não ficarem iguais.
  fonte.start(inicio, Math.random());
  fonte.stop(inicio + duracao + 0.02);
}

// Um "au": nota áspera que sobe e cai, passando por um filtro que imita a boca.
function au(em, altura) {
  const inicio = audio.currentTime + em;
  const fonte = audio.createOscillator();
  fonte.type = "sawtooth";
  fonte.frequency.setValueAtTime(altura, inicio);
  fonte.frequency.exponentialRampToValueAtTime(altura * 1.6, inicio + 0.035);
  fonte.frequency.exponentialRampToValueAtTime(altura * 0.8, inicio + 0.14);
  const boca = filtro("bandpass", altura * 2.6, 2);
  fonte.connect(boca);
  boca.connect(envelope(inicio, 0.15, 0.22, 0.012));
  fonte.start(inicio);
  fonte.stop(inicio + 0.17);
  sopro({ em, duracao: 0.07, forca: 0.04, frequencia: altura * 3, q: 1.5 });
}

function melodia(frequencias, { em = 0, passo = 0.1, duracao = 0.28, forca = 0.07, tipo = "triangle" } = {}) {
  frequencias.forEach((frequencia, i) => nota(frequencia, { em: em + i * passo, duracao, forca, tipo }));
}

const EFEITOS = {
  clique: () => nota(520, { duracao: 0.08, forca: 0.15, tipo: "triangle", ate: 760 }),
  pegar: () => {
    nota(330, { duracao: 0.1, forca: 0.14, tipo: "triangle", ate: 660 });
    sopro({ duracao: 0.05, forca: 0.03, frequencia: 3000 });
  },
  // Aviso de que falta pegar a ferramenta.
  aviso: () => melodia([392, 330], { passo: 0.09, duracao: 0.14, forca: 0.06 }),
  esfregar: () => {
    sopro({ duracao: 0.12, forca: 0.3, frequencia: 1400 + Math.random() * 600, ate: 3200, q: 1.8 });
    if (Math.random() < 0.5) nota(500 + Math.random() * 500, { em: 0.03, duracao: 0.07, forca: 0.07, ate: 1500 });
  },
  // Região ensaboada: três bolhas estourando.
  bolhas: ({ passo = 0 } = {}) => {
    for (let i = 0; i < 3; i++) {
      const base = 420 + passo * 30 + i * 110;
      nota(base, { em: i * 0.06, duracao: 0.09, forca: 0.09, ate: base * 2.2 });
    }
  },
  // Região enxaguada ou seca. Sobe um pouco a cada região pronta.
  brilho: ({ passo = 0 } = {}) => {
    const base = 660 + passo * 55;
    melodia([base, base * 1.5], { passo: 0.07, duracao: 0.22, forca: 0.07, tipo: "sine" });
  },
  // Um tufo aparado: dois cortes secos. "passo" deixa o tom subir ao longo da tosa.
  tesoura: ({ passo = 0 } = {}) => {
    sopro({ duracao: 0.04, forca: 0.14, tipo: "highpass", frequencia: 3500 });
    sopro({ em: 0.06, duracao: 0.05, forca: 0.11, tipo: "highpass", frequencia: 4500 });
    nota(520 + passo * 45, { em: 0.03, duracao: 0.1, forca: 0.045, tipo: "triangle" });
  },
  etapaPronta: () => melodia([523, 659, 784, 1047], { passo: 0.09 }),
  encaixe: () => {
    nota(440, { duracao: 0.12, forca: 0.08, ate: 880 });
    melodia([1175, 1568], { em: 0.1, passo: 0.06, duracao: 0.18, forca: 0.045, tipo: "sine" });
  },
  // Sininho da porta quando o cliente chega.
  porta: () => {
    for (const [frequencia, em] of [[1319, 0], [1047, 0.22]]) {
      nota(frequencia, { em, duracao: 0.7, forca: 0.08 });
      nota(frequencia * 2.76, { em, duracao: 0.25, forca: 0.02 });
    }
  },
  latido: ({ em = 0, altura = 420 } = {}) => {
    au(em, altura);
    au(em + 0.22, altura * 1.08);
  },
  moedas: () => {
    for (let i = 0; i < 4; i++) {
      const em = i * 0.09;
      nota(988, { em, duracao: 0.07, forca: 0.05, tipo: "square" });
      nota(1319, { em: em + 0.045, duracao: 0.2, forca: 0.05, tipo: "square" });
    }
  },
  // Entrega com acessório diferente: poucas moedas e um tom mais baixo, sem soar como bronca.
  quase: () => melodia([587, 494, 440], { passo: 0.13, duracao: 0.24 }),
  festa: () => {
    melodia([523, 659, 784, 1047, 784, 1047], { passo: 0.12, duracao: 0.26 });
    for (const frequencia of [523, 659, 784]) nota(frequencia, { em: 0.74, duracao: 0.7, forca: 0.05, tipo: "triangle" });
    for (let i = 0; i < 8; i++) nota(1800 + Math.random() * 1600, { em: 0.7 + i * 0.07, duracao: 0.12, forca: 0.02 });
  },
};

function tocarEfeito(nome, opcoes) {
  if (podeTocar()) EFEITOS[nome](opcoes);
}

// A esponja se move muitas vezes por segundo; o som é espaçado para não virar um chiado só.
function somDeEsfregar() {
  if (!podeTocar() || audio.currentTime - ultimaEsfregada < PAUSA_DA_ESFREGADA) return;
  ultimaEsfregada = audio.currentTime;
  EFEITOS.esfregar();
}

function ruidoEmLaco(volume, fontes, filtros, forca) {
  const fonte = audio.createBufferSource();
  fonte.buffer = chiado;
  fonte.loop = true;
  const nivel = audio.createGain();
  nivel.gain.value = forca;
  [fonte, ...filtros, nivel, volume].reduce((anterior, proximo) => anterior.connect(proximo));
  fontes.push(fonte);
}

// Oscilador que fica tocando. O destino pode ser o volume ou outro controle (para fazer tremer).
function tomContinuo(destino, fontes, tipo, frequencia, forca) {
  const fonte = audio.createOscillator();
  fonte.type = tipo;
  fonte.frequency.value = frequencia;
  const nivel = audio.createGain();
  nivel.gain.value = forca;
  fonte.connect(nivel);
  nivel.connect(destino);
  fontes.push(fonte);
}

const CONTINUOS = {
  agua: (volume, fontes) => {
    ruidoEmLaco(volume, fontes, [filtro("highpass", 900), filtro("lowpass", 6000)], 0.09);
    // Gorgolejo: uma faixa do ruído que balança.
    const gorgolejo = filtro("bandpass", 700, 4);
    tomContinuo(gorgolejo.frequency, fontes, "sine", 7, 220);
    ruidoEmLaco(volume, fontes, [gorgolejo], 0.07);
  },
  vento: (volume, fontes) => {
    ruidoEmLaco(volume, fontes, [filtro("lowpass", 1100)], 0.16);
    ruidoEmLaco(volume, fontes, [filtro("bandpass", 2400, 1.2)], 0.035);
    tomContinuo(volume, fontes, "triangle", 150, 0.025);
  },
  maquina: (volume, fontes) => {
    const motor = audio.createGain();
    motor.gain.value = 1;
    motor.connect(volume);
    const abafado = filtro("lowpass", 1400);
    abafado.connect(motor);
    tomContinuo(abafado, fontes, "sawtooth", 118, 0.07);
    tomContinuo(abafado, fontes, "square", 236, 0.02);
    tomContinuo(motor.gain, fontes, "sine", 38, 0.35);
  },
};

function ligarSomContinuo(nome) {
  if (continuo?.nome === nome) return;
  desligarSomContinuo();
  if (!podeTocar()) return;
  const volume = audio.createGain();
  volume.gain.setValueAtTime(0, audio.currentTime);
  volume.gain.linearRampToValueAtTime(1, audio.currentTime + 0.07);
  volume.connect(saida);
  const fontes = [];
  CONTINUOS[nome](volume, fontes);
  for (const fonte of fontes) fonte.start();
  continuo = { nome, volume, fontes };
}

function desligarSomContinuo() {
  if (!continuo) return;
  const { volume, fontes } = continuo;
  continuo = null;
  const agora = audio.currentTime;
  volume.gain.cancelScheduledValues(agora);
  volume.gain.setValueAtTime(volume.gain.value, agora);
  volume.gain.linearRampToValueAtTime(0, agora + 0.09);
  for (const fonte of fontes) fonte.stop(agora + 0.1);
}

botaoDeSom.addEventListener("click", async () => {
  const Contexto = window.AudioContext ?? window.webkitAudioContext;
  if (!Contexto) return;
  const ativar = !somAtivo;
  if (ativar) {
    try {
      if (!audio) prepararAudio(new Contexto());
      await audio.resume();
    } catch {
      return;
    }
  }
  somAtivo = ativar;
  botaoDeSom.setAttribute("aria-pressed", String(somAtivo));
  botaoDeSom.textContent = somAtivo ? "Som ligado" : "Som desligado";
  if (!audio) return;
  // Desligar corta também o que já estava tocando ou agendado.
  saida.gain.cancelScheduledValues(audio.currentTime);
  saida.gain.setValueAtTime(somAtivo ? VOLUME_GERAL : 0, audio.currentTime);
  if (!somAtivo) desligarSomContinuo();
  tocarEfeito("latido");
});

// Nenhum som contínuo pode ficar preso ao trocar de aba, de aplicativo ou de janela.
window.addEventListener("blur", desligarSomContinuo);
window.addEventListener("pagehide", desligarSomContinuo);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) desligarSomContinuo();
});
