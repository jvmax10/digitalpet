// Banho e secagem com ferramentas: esponja, chuveirinho e secador.
// A tosa continua em jogo.js. As regiões são os alvos de pets.js: "manchas" no banho e "gotas" na secagem.

// Para ajustar a dificuldade, mexa aqui.
const ESFREGAR_PX = 110; // caminho, em pixels da tela, que a esponja percorre sobre um ponto para ensaboar
const TEMPO_ENXAGUE = 0.7; // segundos de água sobre um ponto
const TEMPO_SECAGEM = 1.0; // segundos de vento sobre um ponto
const PASSO_MINIMO = 6; // movimento menor que isto é tremor: a esponja não conta
const PASSO_TECLADO = 12; // quanto cada seta move a ferramenta (com Shift, o triplo)
// Para onde a placa furada de assets/chuveirinho.png aponta no desenho original, em graus na tela
// (0 = direita, 90 = baixo). Medido pelo formato da elipse dos furos. Se a imagem mudar, meça de novo.
const DIRECAO_DOS_FUROS = 134.5;
// Cada região tem cinco pontos (centro e quatro lados), em frações do raio. Cada um enche separadamente.
const PONTOS_DA_REGIAO = [[0, 0], [-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.5]];

const FASES = {
  ensaboar: {
    ferramenta: "esponja", instrucao: "Esfregue com a esponja", pegar: "Pegue a esponja no suporte.",
    usar: "Segure sobre o pelo e mova. No teclado: setas movem; segure Espaço enquanto move.",
    contagem: "Regiões ensaboadas", fala: "Capricha nesse banho!",
  },
  enxaguar: {
    ferramenta: "chuveiro", instrucao: "Enxágue a espuma", pegar: "Pegue o chuveirinho no suporte.",
    usar: "Segure para ligar a água. No teclado: setas movem; segure Espaço.",
    contagem: "Regiões enxaguadas", fala: "Quanta espuma! Agora vamos enxaguar.",
  },
  secar: {
    ferramenta: "secador", instrucao: "Seque o pelo", pegar: "Pegue o secador no suporte.",
    usar: "Segure para ligar o vento. No teclado: setas movem; segure Espaço.",
    contagem: "Regiões secas", fala: "Agora vamos secar esse pelo!",
  },
};

const suporte = document.querySelector("#suporte");
const botoesDeFerramenta = [...suporte.querySelectorAll("[data-ferramenta]")];
const alcance = document.querySelector("#alcance");
const jato = document.querySelector("#jato");
const molhado = document.querySelector("#molhado");

let servico = null; // { fase, regioes } enquanto o banho ou a secagem está em andamento
let selecionada = null; // ferramenta pega no suporte
let uso = null; // só existe enquanto o comando está pressionado: água e vento dependem dele
let mira = { u: 0.5, v: 0.5 }; // ponto onde a ferramenta age, em frações da imagem do cachorro

function temPelo(u, v) {
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
  const coluna = Math.floor(u * 64);
  const digito = parseInt(silhuetas[idDoPet()][Math.floor(v * 64)][coluna >> 2], 16);
  return Boolean(digito & (8 >> (coluna % 4)));
}

function idDoPet() {
  return Object.keys(pets).find((id) => pets[id] === pet);
}

function caixaDoCachorro() {
  return cachorro.getBoundingClientRect();
}

function naTela({ u, v }) {
  const caixa = caixaDoCachorro();
  return { x: caixa.left + u * caixa.width, y: caixa.top + v * caixa.height };
}

function naImagem(x, y) {
  const caixa = caixaDoCachorro();
  return { u: (x - caixa.left) / caixa.width, v: (y - caixa.top) / caixa.height };
}

// Raio em que a ferramenta age, em pixels. Cresce um pouco nas telas maiores.
function raioDaFerramenta() {
  return Math.min(44, Math.max(24, caixaDoCachorro().width * 0.085));
}

// Posição de um ponto da região na tela. Vem do círculo desenhado, então acompanha o tamanho da cena.
function posicaoDoPonto(regiao, ponto) {
  const caixa = regiao.guia.getBoundingClientRect();
  return {
    x: caixa.left + caixa.width * (0.5 + ponto.dx / 2),
    y: caixa.top + caixa.height * (0.5 + ponto.dy / 2),
  };
}

// Chamada por montarEtapa, já com a cena visível.
function montarFerramentas() {
  const noBanho = etapa === etapas.banho;
  const fase = noBanho ? "ensaboar" : "secar";
  area.tabIndex = 0;
  area.setAttribute("role", "application");
  area.setAttribute("aria-describedby", "instrucao");
  area.classList.add("com-ferramentas");
  suporte.hidden = false;

  const regioes = alvos().map((alvo, indice) => {
    const guia = document.createElement("span");
    guia.className = `guia guia-${etapa.classe}`;
    posicionar(guia, alvo);
    marcadores.append(guia);

    // No Shih Tzu, a sujeira faz parte da imagem: um recorte limpo aparece por baixo da espuma.
    let remendo = null;
    if (noBanho && pet.imagemSuja) {
      remendo = new Image();
      remendo.alt = "";
      remendo.src = limpo.src;
      remendo.style.opacity = "0";
      remendo.style.clipPath = `ellipse(${alvo.largura / 2 + 1}% ${alvo.altura / 2 + 1}% at ${alvo.x}% ${alvo.y}%)`;
      remendos.append(remendo);
    }
    return { indice, nome: alvo.nome, guia, remendo, pronta: false, pontos: [] };
  });

  for (const regiao of regioes) {
    for (const [dx, dy] of PONTOS_DA_REGIAO) {
      const ponto = { dx, dy, valor: 0 };
      const { x, y } = posicaoDoPonto(regiao, ponto);
      const { u, v } = naImagem(x, y);
      // Fica só o que está sobre o pelo. O centro sempre fica (todos estão sobre o cachorro).
      if ((dx || dy) && !temPelo(u, v)) continue;
      const marca = document.createElement("span");
      marca.className = noBanho ? "bolha" : "umido";
      marca.style.left = `${50 + dx * 50}%`;
      marca.style.top = `${50 + dy * 50}%`;
      regiao.guia.append(marca);
      ponto.marca = marca;
      regiao.pontos.push(ponto);
    }
  }

  servico = { fase, regioes };
  mira = { u: 0.5, v: 0.5 };
  for (const botao of botoesDeFerramenta) {
    botao.hidden = noBanho ? botao.dataset.ferramenta === "secador" : botao.dataset.ferramenta !== "secador";
  }
  prepararFase(fase);
}

function prepararFase(fase) {
  servico.fase = fase;
  selecionada = null;
  for (const regiao of servico.regioes) {
    regiao.pronta = false;
    regiao.guia.classList.remove("pronta", "ativa");
    for (const ponto of regiao.pontos) {
      ponto.valor = 0;
      desenharPonto(ponto);
    }
  }
  for (const botao of botoesDeFerramenta) {
    botao.disabled = botao.dataset.ferramenta !== FASES[fase].ferramenta;
  }
  marcarFerramenta();
  banho.dataset.fase = fase;
  escrever("#instrucao-texto", FASES[fase].instrucao);
  escrever("#instrucao-passo", FASES[fase].pegar);
  dica.textContent = FASES[fase].usar;
  fala.textContent = FASES[fase].fala;
}

function marcarFerramenta() {
  for (const botao of botoesDeFerramenta) {
    botao.setAttribute("aria-pressed", String(botao.dataset.ferramenta === selecionada));
  }
  area.dataset.selecionada = selecionada ?? "";
}

function pegarFerramenta(nome, peloTeclado) {
  if (!servico || FASES[servico.fase].ferramenta !== nome) return;
  pararUso();
  selecionada = nome;
  marcarFerramenta();
  esponja.className = `esponja centrada ${nome === "esponja" ? "" : nome}`.trim();
  escrever("#instrucao-passo", nome === "esponja" ? "Segure e esfregue sobre o pelo." : "Segure sobre o cachorro para usar.");
  estado.textContent = `${botoesDeFerramenta.find((b) => b.dataset.ferramenta === nome).textContent.trim()} na mão. ${FASES[servico.fase].usar}`;
  tocarNota(523);
  // Pelo teclado, o foco vai para o cachorro e a ferramenta aparece sobre ele.
  if (peloTeclado) {
    area.focus({ preventScroll: true });
    desenharFerramenta();
  }
}

function guardarFerramenta() {
  pararUso();
  selecionada = null;
  marcarFerramenta();
  esconderFerramenta();
  if (servico) escrever("#instrucao-passo", FASES[servico.fase].pegar);
}

// Desenha a ferramenta, o alcance e, com o comando pressionado, o jato de água ou o vento.
function desenharFerramenta() {
  if (!servico || !selecionada) return;
  const caixa = area.getBoundingClientRect();
  const ponto = naTela(mira);
  const x = ponto.x - caixa.left;
  const y = ponto.y - caixa.top;
  const raio = raioDaFerramenta();

  alcance.hidden = false;
  alcance.dataset.modo = selecionada;
  alcance.style.width = alcance.style.height = `${raio * 2}px`;
  alcance.style.left = `${x}px`;
  alcance.style.top = `${y}px`;

  // Chuveirinho e secador ficam afastados do ponto de ação, virados para ele. Perto da borda, mudam de lado.
  let afastamentoX = 0;
  let afastamentoY = 0;
  if (selecionada !== "esponja") {
    // O chuveirinho é maior que o secador: troca de lado um pouco antes, para o cabo não ser cortado.
    afastamentoX = x > caixa.width - (selecionada === "chuveiro" ? 112 : 76) ? -52 : 52;
    afastamentoY = y < 70 ? 46 : -46;
  }
  esponja.hidden = false;
  esponja.style.translate = `${x + afastamentoX}px ${y + afastamentoY}px`;
  if (selecionada === "chuveiro") virarChuveirinho(Math.atan2(-afastamentoY, -afastamentoX) * 180 / Math.PI);
  else esponja.style.rotate = esponja.style.scale = "";

  const soprando = Boolean(uso) && selecionada !== "esponja";
  jato.hidden = !soprando;
  if (soprando) {
    jato.className = selecionada === "chuveiro" ? "jato agua" : "jato vento";
    jato.style.left = `${x + afastamentoX}px`;
    jato.style.top = `${y + afastamentoY}px`;
    jato.style.width = `${Math.hypot(afastamentoX, afastamentoY) + raio * 0.5}px`;
    jato.style.rotate = `${Math.atan2(-afastamentoY, -afastamentoX)}rad`;
  }
}

// Gira a imagem em torno do centro dos furos para a placa apontar para onde a água vai.
// Quando a água vai para a direita, a imagem é espelhada, e o cabo continua do lado oposto ao jato.
function virarChuveirinho(direcao) {
  const espelhado = Math.cos(direcao * Math.PI / 180) > 0;
  esponja.style.rotate = `${direcao - (espelhado ? 180 - DIRECAO_DOS_FUROS : DIRECAO_DOS_FUROS)}deg`;
  esponja.style.scale = espelhado ? "-1 1" : "1 1";
}

function esconderFerramenta() {
  esponja.hidden = true;
  // A tosa usa o mesmo elemento: não pode herdar o giro do chuveirinho.
  esponja.style.rotate = esponja.style.scale = "";
  alcance.hidden = true;
  alcance.classList.remove("agindo");
  jato.hidden = true;
}

// Pontos que ainda faltam e estão dentro do alcance, a partir de um lugar na tela.
function pontosAoAlcance(x, y) {
  const raio = raioDaFerramenta();
  const encontrados = [];
  for (const regiao of servico.regioes) {
    if (regiao.pronta) continue;
    for (const ponto of regiao.pontos) {
      if (ponto.valor >= 1) continue;
      const posicao = posicaoDoPonto(regiao, ponto);
      if (Math.hypot(posicao.x - x, posicao.y - y) <= raio) encontrados.push({ regiao, ponto });
    }
  }
  return encontrados;
}

// Destaca as regiões em que a ferramenta está agindo agora.
function destacar(regioes) {
  for (const regiao of servico.regioes) regiao.guia.classList.toggle("ativa", regioes.has(regiao));
  alcance.classList.toggle("agindo", regioes.size > 0);
}

function desenharPonto(ponto) {
  // Ensaboando, a espuma cresce. Enxaguando, diminui. Secando, a parte molhada some.
  const quantidade = servico && servico.fase === "ensaboar" ? ponto.valor : 1 - ponto.valor;
  ponto.marca.style.opacity = String(Math.min(1, quantidade * 1.3));
  ponto.marca.style.scale = String(0.45 + 0.55 * quantidade);
}

// Soma "quanto" aos pontos e conclui as regiões que ficaram completas.
function aplicar(encontrados, quanto) {
  const tocadas = new Set();
  for (const { regiao, ponto } of encontrados) {
    ponto.valor = Math.min(1, ponto.valor + quanto);
    // Evita que a soma de frações pare em 0,9999999.
    if (ponto.valor > 0.999) ponto.valor = 1;
    desenharPonto(ponto);
    tocadas.add(regiao);
  }
  for (const regiao of tocadas) {
    if (servico.fase === "ensaboar") {
      // A sujeira se desfaz sob a espuma; quando a água tira a espuma, o pelo limpo aparece.
      const media = regiao.pontos.reduce((soma, ponto) => soma + ponto.valor, 0) / regiao.pontos.length;
      const camada = sujeiras.children[regiao.indice];
      if (camada) camada.style.opacity = String(1 - media);
      if (regiao.remendo) regiao.remendo.style.opacity = String(media);
    }
  }
  atualizarProgresso();
  for (const regiao of tocadas) {
    if (!servico) return;
    if (!regiao.pronta && regiao.pontos.every((ponto) => ponto.valor >= 1)) concluirRegiao(regiao);
  }
}

function concluirRegiao(regiao) {
  regiao.pronta = true;
  regiao.guia.classList.add("pronta");
  regiao.guia.classList.remove("ativa");
  const prontas = servico.regioes.filter((outra) => outra.pronta).length;
  estado.textContent = `${FASES[servico.fase].contagem}: ${prontas} de ${servico.regioes.length}`;
  tocarNota(360 + prontas * 36);

  // Ensaboar é só metade do banho: a região conta para concluir a etapa depois de enxaguada.
  if (servico.fase !== "ensaboar") removidas.add(regiao.indice);
  atualizarProgresso();
  if (prontas < servico.regioes.length) return;

  const tinhaFoco = document.activeElement === area;
  if (servico.fase === "ensaboar") {
    pararUso();
    esconderFerramenta();
    prepararFase("enxaguar");
    estado.textContent = "Tudo ensaboado! Enxágue a espuma com o chuveirinho.";
    if (tinhaFoco) botoesDeFerramenta.find((botao) => botao.dataset.ferramenta === "chuveiro").focus();
    return;
  }
  const acabouOBanho = etapa === etapas.banho;
  desmontarFerramentas();
  marcadores.replaceChildren();
  if (acabouOBanho) molharCachorro();
  concluirEtapa(tinhaFoco);
}

// Fim do banho: o cachorro fica molhado nos mesmos lugares que o secador vai secar.
function molharCachorro() {
  molhado.replaceChildren(...pet.gotas.map((gota) => {
    const marca = document.createElement("span");
    marca.className = "umido";
    posicionar(marca, gota);
    return marca;
  }));
}

function progressoDasFerramentas() {
  let fracao = 1;
  if (servico) {
    const pontos = servico.regioes.flatMap((regiao) => regiao.pontos);
    fracao = pontos.reduce((soma, ponto) => soma + ponto.valor, 0) / pontos.length;
    // No banho, ensaboar vale a primeira metade da barra e enxaguar, a segunda.
    if (servico.fase === "ensaboar") fracao /= 2;
    if (servico.fase === "enxaguar") fracao = 0.5 + fracao / 2;
  }
  // 100% aparece somente quando a etapa termina de verdade.
  const valor = etapaConcluida() ? 100 : Math.min(99, Math.floor(fracao * 100 + 1e-6));
  progresso.max = 100;
  progresso.value = valor;
  percentual.value = `${valor}%`;
}

// Esponja: só o movimento conta, e só enquanto ela está sobre o pelo.
function esfregar(destino) {
  const origem = uso.ancora;
  const dx = destino.x - origem.x;
  const dy = destino.y - origem.y;
  const distancia = Math.hypot(dx, dy);
  if (distancia < PASSO_MINIMO) return;
  uso.ancora = destino;

  const passos = Math.ceil(distancia / PASSO_MINIMO);
  const tocadas = new Set();
  for (let passo = 1; passo <= passos && uso; passo++) {
    const x = origem.x + dx * passo / passos;
    const y = origem.y + dy * passo / passos;
    const { u, v } = naImagem(x, y);
    if (!temPelo(u, v)) continue;
    const encontrados = pontosAoAlcance(x, y);
    for (const { regiao } of encontrados) tocadas.add(regiao);
    aplicar(encontrados, distancia / passos / ESFREGAR_PX);
  }
  if (uso && servico) destacar(tocadas);
}

// Água e vento: agem com o tempo, um quadro de cada vez, enquanto o comando estiver pressionado.
function soprar(agora) {
  if (!uso || !servico) return;
  const atual = uso;
  // O limite evita um salto grande se o navegador atrasar um quadro.
  const segundos = Math.min(0.05, Math.max(0, (agora - atual.tempo) / 1000));
  atual.tempo = agora;
  const { x, y } = naTela(mira);
  const encontrados = pontosAoAlcance(x, y);
  destacar(new Set(encontrados.map(({ regiao }) => regiao)));
  aplicar(encontrados, segundos / (servico.fase === "enxaguar" ? TEMPO_ENXAGUE : TEMPO_SECAGEM));
  if (uso === atual) atual.quadro = requestAnimationFrame(soprar);
}

function comecarUso(origem, id = null) {
  uso = { origem, id, ancora: naTela(mira), tempo: performance.now(), quadro: 0 };
  area.classList.add("usando");
  desenharFerramenta();
  if (selecionada !== "esponja") uso.quadro = requestAnimationFrame(soprar);
}

// Soltou o comando: água e vento param na hora. O que já foi feito continua feito.
function pararUso() {
  if (!uso) return;
  const { origem, id, quadro } = uso;
  uso = null;
  cancelAnimationFrame(quadro);
  if (id !== null && area.hasPointerCapture(id)) area.releasePointerCapture(id);
  area.classList.remove("usando");
  if (servico) destacar(new Set());
  // No teclado, a ferramenta continua visível para a próxima seta.
  if (origem === "teclado" && document.activeElement === area) desenharFerramenta();
  else esconderFerramenta();
  jato.hidden = true;
}

// Usada ao concluir, ao trocar de tela e ao sair: desliga tudo e esconde o suporte.
function desmontarFerramentas() {
  pararUso();
  servico = null;
  selecionada = null;
  marcarFerramenta();
  esconderFerramenta();
  suporte.hidden = true;
  area.removeAttribute("tabindex");
  area.removeAttribute("role");
  area.removeAttribute("aria-describedby");
  area.classList.remove("com-ferramentas", "usando");
  delete banho.dataset.fase;
}

for (const botao of botoesDeFerramenta) {
  botao.addEventListener("click", (evento) => pegarFerramenta(botao.dataset.ferramenta, evento.detail === 0));
}

area.addEventListener("pointerdown", (evento) => {
  if (!servico || evento.button !== 0 || uso) return;
  evento.preventDefault();
  if (!selecionada) {
    estado.textContent = FASES[servico.fase].pegar;
    // Reinicia a animação que chama a atenção para o suporte.
    suporte.classList.remove("chamando");
    void suporte.offsetWidth;
    suporte.classList.add("chamando");
    return;
  }
  area.setPointerCapture(evento.pointerId);
  mira = naImagem(evento.clientX, evento.clientY);
  comecarUso("ponteiro", evento.pointerId);
});

area.addEventListener("pointermove", (evento) => {
  if (!uso || uso.id !== evento.pointerId) return;
  // Segurança: se o botão do mouse já não está pressionado, o comando acabou.
  if (evento.buttons === 0) {
    pararUso();
    return;
  }
  mira = naImagem(evento.clientX, evento.clientY);
  desenharFerramenta();
  if (selecionada === "esponja") esfregar({ x: evento.clientX, y: evento.clientY });
});

for (const tipo of ["pointerup", "pointercancel", "lostpointercapture"]) {
  area.addEventListener(tipo, (evento) => {
    if (uso && uso.id === evento.pointerId) pararUso();
  });
}

// Segurar o dedo parado abriria o menu do navegador e interromperia a água ou o vento.
area.addEventListener("contextmenu", (evento) => {
  if (servico) evento.preventDefault();
});

const SETAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

area.addEventListener("keydown", (evento) => {
  if (!servico) return;
  const seta = SETAS[evento.key];
  if (!seta && evento.key !== " " && evento.key !== "Escape") return;
  evento.preventDefault();
  if (evento.key === "Escape") {
    guardarFerramenta();
    return;
  }
  if (!selecionada) {
    estado.textContent = FASES[servico.fase].pegar;
    return;
  }
  if (uso?.origem === "ponteiro") return;

  if (!seta) {
    if (!evento.repeat && !uso) comecarUso("teclado");
    return;
  }
  const caixa = area.getBoundingClientRect();
  const atual = naTela(mira);
  const passo = PASSO_TECLADO * (evento.shiftKey ? 3 : 1);
  const x = Math.min(caixa.right - 4, Math.max(caixa.left + 4, atual.x + seta[0] * passo));
  const y = Math.min(caixa.bottom - 4, Math.max(caixa.top + 4, atual.y + seta[1] * passo));
  mira = naImagem(x, y);
  desenharFerramenta();
  anunciarRegiao(x, y);
  if (uso && selecionada === "esponja") esfregar({ x, y });
});

// Para quem usa o teclado com leitor de tela: avisa quando a ferramenta chega a outra região.
let ultimoAviso = "";
function anunciarRegiao(x, y) {
  const [primeiro] = pontosAoAlcance(x, y);
  const nome = primeiro?.regiao.nome ?? "";
  if (nome && nome !== ultimoAviso) estado.textContent = `Sobre: ${nome}`;
  ultimoAviso = nome;
}

document.addEventListener("keyup", (evento) => {
  if (evento.key === " " && uso?.origem === "teclado") {
    evento.preventDefault();
    pararUso();
  }
});

area.addEventListener("blur", () => {
  pararUso();
  if (servico) esconderFerramenta();
});
area.addEventListener("focus", () => {
  // Só mostra a ferramenta ao voltar pelo teclado; com mouse e toque ela aparece ao pressionar.
  if (servico && selecionada && area.matches(":focus-visible")) desenharFerramenta();
});

// Trocar de aba, de aplicativo ou de janela também solta o comando.
window.addEventListener("blur", pararUso);
window.addEventListener("pagehide", pararUso);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pararUso();
});
