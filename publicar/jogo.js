// As fichas dos cachorrinhos (imagens e posições) ficam em pets.js.
// O que muda de uma etapa para a outra. O restante da lógica é compartilhado.
const etapas = {
  banho: {
    id: "banho",
    // Banho e secagem usam ferramentas (ferramentas.js). Os alvos viram guias das regiões.
    comFerramentas: true,
    alvos: "manchas",
    classe: "mancha",
    titulo: "Hora do banho",
    progresso: "Progresso do banho",
    area: "Cachorrinho na área de banho",
    falaFinal: "Banho concluído! Limpinho e molhado!",
    estadoFinal: "Banho concluído!",
  },
  secagem: {
    id: "secagem",
    comFerramentas: true,
    alvos: "gotas",
    classe: "gota",
    titulo: "Hora da secagem",
    progresso: "Progresso da secagem",
    area: "Cachorrinho na área de secagem",
    falaFinal: "Prontinho! Pelo sequinho!",
    estadoFinal: "Secagem concluída!",
  },
  tosa: {
    id: "tosa",
    alvos: "tufos",
    classe: "tufo",
    acao: "Aparar",
    titulo: "Hora da tosa",
    progresso: "Progresso da tosa",
    area: "Cachorrinho na área de tosa",
    fala: "Vamos aparar esses tufinhos!",
    dica: "Passe a máquina ou toque nos tufos.",
    contagem: "Tufos aparados",
    falaFinal: "Tosa concluída!",
    estadoFinal: "Tosa concluída!",
    efeito: "pelinhos",
    ferramenta: "maquina",
  },
};

const acessorios = {
  "laco-rosa": { nome: "Laço rosa", forma: "#forma-laco", posicao: "laco" },
  "laco-azul": { nome: "Laço azul", forma: "#forma-laco", posicao: "laco" },
  "gravata-amarela": { nome: "Gravata amarela", forma: "#forma-gravata", posicao: "gravata" },
};

// Ordem das estações. A partida livre faz todas; no dia da loja, o pedido do cliente define a rota.
const ROTA_LIVRE = ["banho", "secagem", "tosa", "acessorios"];
// Botão que aparece ao concluir uma etapa, conforme o que vem depois dela.
const BOTAO_PARA = { secagem: "#secar", tosa: "#tosar", acessorios: "#escolher", entrega: "#entregar" };
// null na partida livre. Durante um atendimento é preenchido por dia.js.
let atendimento = null;

const inicio = document.querySelector("#inicio");
const banho = document.querySelector("#banho");
const comecar = document.querySelector("#comecar");
const repetir = document.querySelector("#repetir");
const secar = document.querySelector("#secar");
const tosar = document.querySelector("#tosar");
const titulo = document.querySelector("#titulo-banho");
const area = document.querySelector("#area");
const cachorro = document.querySelector("#cachorro");
const limpo = document.querySelector("#limpo");
const marcadores = document.querySelector("#manchas");
const remendos = document.querySelector("#remendos");
const efeitos = document.querySelector("#efeitos");
const esponja = document.querySelector("#esponja");
const progresso = document.querySelector("#progresso");
const percentual = document.querySelector("#percentual");
const fala = document.querySelector("#fala-banho");
const dica = document.querySelector("#dica");
const estado = document.querySelector("#estado");
const som = document.querySelector("#som");
const escolher = document.querySelector("#escolher");
const finalizar = document.querySelector("#finalizar");
const opcoes = document.querySelector("#opcoes");
const enfeite = document.querySelector("#enfeite");
const resumo = document.querySelector("#resumo");
const selecao = document.querySelector("#selecao");
const listaPets = document.querySelector("#lista-pets");
const trocar = document.querySelector("#trocar");
const foto = document.querySelector("#foto");
const sujeiras = document.querySelector("#sujeiras");
const removidas = new Set();
let pet = pets["shih-tzu"];
let escolhido = null;
let etapa = etapas.banho;
let ponteiro = null;
let ultimoPonto = null;
let arrastando = false;
// Até este deslocamento, em pixels da tela, o gesto conta como toque.
const FOLGA_DO_TOQUE = 10;
let audio;
let somAtivo = false;

limpo.addEventListener("load", mostrarCachorroLimpo);

function posicionar(elemento, mancha) {
  if (mancha.pelo) {
    elemento.style.setProperty("--pelo", mancha.pelo);
    elemento.style.setProperty("--ponta", mancha.ponta);
    elemento.style.setProperty("--giro", `${mancha.giro}deg`);
  }
  elemento.style.left = `${mancha.x}%`;
  elemento.style.top = `${mancha.y}%`;
  elemento.style.width = `${mancha.largura}%`;
  elemento.style.height = `${mancha.altura}%`;
}

// Os alvos da etapa atual vêm da ficha do cachorrinho escolhido.
function alvos() {
  return pet[etapa.alvos];
}

function etapaConcluida() {
  return removidas.size === alvos().length;
}

function atualizarProgresso() {
  if (etapa.comFerramentas) {
    progressoDasFerramentas();
    return;
  }
  progresso.max = alvos().length;
  progresso.value = removidas.size;
  percentual.value = `${Math.round(100 * removidas.size / alvos().length)}%`;
}

function rota() {
  return atendimento?.rota ?? ROTA_LIVRE;
}

function proximaEstacao() {
  return rota()[rota().indexOf(etapa.id) + 1] ?? "entrega";
}

// Só avança depois de 100% e somente para a estação seguinte da rota.
function podeIrPara(estacao) {
  return !banho.hidden && banho.dataset.tela === "etapa" && etapaConcluida() && proximaEstacao() === estacao;
}

// Mostra uma única seção. O placar do dia acompanha os atendimentos.
function mostrarSecao(secao) {
  for (const outra of document.querySelectorAll("main > section")) outra.hidden = outra !== secao;
  document.querySelector("#placar").hidden = !atendimento;
}

// Limpa progresso, efeitos, sujeira e acessório. Usado em toda troca de fase, reinício ou de pet.
function zerarPartida() {
  pararArrasto();
  desmontarFerramentas();
  molhado.replaceChildren();
  removidas.clear();
  sujeiras.replaceChildren();
  remendos.replaceChildren();
  efeitos.replaceChildren();
  marcadores.replaceChildren();
  zerarAcessorio();
}

// Zera o que pertence a uma etapa e monta os alvos da próxima.
function montarEtapa(novaEtapa) {
  zerarPartida();
  etapa = novaEtapa;
  mostrarTela("etapa");

  // No banho e na secagem, os alvos são montados por montarFerramentas, depois que a cena aparece.
  if (!etapa.comFerramentas) alvos().forEach((alvo, indice) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = etapa.classe;
    botao.setAttribute("aria-label", `${etapa.acao} ${alvo.nome}`);
    posicionar(botao, alvo);
    // Só o teclado usa este clique (detail 0). Toque e mouse são tratados pela área; sem este
    // filtro, o clique que o Chrome gera depois de um toque limparia também o alvo vizinho.
    botao.addEventListener("click", (evento) => {
      if (evento.detail === 0) limpar(indice);
    });
    marcadores.append(botao);
  });

  mostrarSecao(banho);
  document.querySelector("#voltar").textContent = atendimento ? "Sair do dia" : "Voltar ao início";
  atualizarPedidoNaCena(etapa.id);
  dica.hidden = false;
  dica.textContent = etapa.dica ?? "";
  estado.textContent = "";
  fala.textContent = etapa.fala ?? "";
  titulo.textContent = etapa.titulo;
  progresso.setAttribute("aria-label", etapa.progresso);
  area.setAttribute("aria-label", `${etapa.area}: ${pet.nome}`);
  esponja.className = `esponja ${etapa.ferramenta ?? ""}`.trim();
  if (etapa.comFerramentas) montarFerramentas();
  atualizarProgresso();
  titulo.focus();
  // Rola o necessário para o cachorro e o suporte ficarem visíveis juntos.
  if (etapa.comFerramentas) document.querySelector(".painel-banho").scrollIntoView({ block: "nearest" });
}

function restaurarFoto() {
  cachorro.classList.remove("lavado");
  limpo.hidden = true;
  foto.style.visibility = "";
}

// Primeira estação de um atendimento: pode não ser o banho, e então o pet já chega limpo.
function comecarNaEstacao(estacao) {
  if (estacao === "banho") {
    comecarBanho();
    return;
  }
  restaurarFoto();
  montarEtapa(etapas[estacao]);
  mostrarCachorroLimpo();
}

function comecarBanho() {
  restaurarFoto();
  montarEtapa(etapas.banho);
  if (!pet.imagemSuja) montarSujeiras();
}

// Uma camada de sujeira para cada mancha, na mesma ordem dos botões.
function montarSujeiras() {
  sujeiras.append(...pet.manchas.map(criarCamadaDeSujeira));
}

function criarCamadaDeSujeira(mancha) {
  const camada = document.createElement("span");
  camada.className = "sujeira";
  camada.innerHTML = `<svg viewBox="0 0 100 100"><use href="#sujeira-${mancha.tipo}"/></svg>`;
  posicionar(camada, mancha);
  return camada;
}

function aplicarPet(id) {
  pet = pets[id];
  foto.src = pet.imagemSuja ?? pet.imagem;
  foto.alt = pet.nome;
  limpo.src = pet.imagem;
  cachorro.style.setProperty("--proporcao", pet.proporcao);
  cachorro.classList.toggle("transparente", !pet.fundoBranco);
  document.querySelector("#resumo-pet").textContent = pet.nome;
}

function escolherPet(id) {
  if (selecao.hidden) return;
  aplicarPet(id);
  comecarBanho();
}

function mostrarSelecao() {
  atendimento = null;
  zerarPartida();
  mostrarSecao(selecao);
  document.querySelector("#titulo-selecao").focus();
}

function montarSelecao() {
  for (const [id, ficha] of Object.entries(pets)) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "opcao-pet";
    botao.dataset.pet = id;
    const imagem = new Image();
    imagem.src = ficha.imagem;
    imagem.alt = "";
    imagem.draggable = false;
    if (ficha.fundoBranco) imagem.className = "fundo-branco";
    const nome = document.createElement("span");
    nome.textContent = ficha.nome;
    botao.append(imagem, nome);
    botao.addEventListener("click", () => escolherPet(id));
    listaPets.append(botao);
  }
}

function comecarSecagem() {
  if (!podeIrPara("secagem")) return;
  montarEtapa(etapas.secagem);
  mostrarCachorroLimpo();
}

function comecarTosa() {
  if (!podeIrPara("tosa")) return;
  montarEtapa(etapas.tosa);
  mostrarCachorroLimpo();
}

// As telas "etapa", "acessorios" e "final" usam a mesma cena. Aqui se define o que cada uma mostra.
function mostrarTela(tela) {
  banho.dataset.tela = tela;
  progresso.hidden = percentual.hidden = tela !== "etapa";
  opcoes.hidden = tela !== "acessorios";
  finalizar.hidden = tela !== "acessorios";
  resumo.hidden = tela !== "final";
  // Os botões de próxima fase aparecem só quando a fase é concluída.
  secar.hidden = tosar.hidden = escolher.hidden = true;
  repetir.hidden = trocar.hidden = tela !== "final";
  document.querySelector("#entregar").hidden = true;
}

function marcarOpcao() {
  for (const botao of opcoes.children) {
    botao.setAttribute("aria-pressed", String(botao.dataset.acessorio === escolhido));
  }
}

function zerarAcessorio() {
  escolhido = null;
  enfeite.hidden = true;
  delete enfeite.dataset.tipo;
  finalizar.disabled = true;
  document.querySelector("#resumo-acessorio").textContent = "";
  marcarOpcao();
}

function vestirAcessorio(elemento, tipo, ficha) {
  const { forma, posicao } = acessorios[tipo];
  const lugar = ficha.enfeites[posicao];
  elemento.style.left = `${lugar.x}%`;
  elemento.style.top = `${lugar.y}%`;
  elemento.style.width = `${lugar.largura}%`;
  elemento.style.rotate = `${lugar.giro}deg`;
  elemento.dataset.tipo = tipo;
  elemento.querySelector("use").setAttribute("href", forma);
}

function comecarAcessorios() {
  if (!podeIrPara("acessorios")) return;
  zerarAcessorio();
  efeitos.replaceChildren();
  mostrarTela("acessorios");
  atualizarPedidoNaCena("acessorios");
  titulo.textContent = "Escolha um acessório";
  area.setAttribute("aria-label", `${pet.nome} sem acessório escolhido`);
  fala.textContent = "Qual acessório vamos usar?";
  dica.textContent = "Experimente. Dá para trocar antes de finalizar.";
  dica.hidden = false;
  estado.textContent = "";
  titulo.focus({ preventScroll: true });
  // Rola o necessário para o pet e as três opções ficarem visíveis juntos.
  document.querySelector(".painel-banho").scrollIntoView({ block: "nearest" });
}

function escolherAcessorio(tipo) {
  if (banho.dataset.tela !== "acessorios") return;
  escolhido = tipo;
  const { nome } = acessorios[tipo];
  vestirAcessorio(enfeite, tipo, pet);
  // Esconde e mostra de novo para a animação de encaixe repetir a cada troca.
  enfeite.hidden = true;
  void enfeite.offsetWidth;
  enfeite.hidden = false;
  finalizar.disabled = false;
  marcarOpcao();
  area.setAttribute("aria-label", `${pet.nome} com ${nome.toLowerCase()}`);
  estado.textContent = `${nome} no cachorrinho`;
  tocarNota(587);
}

function mostrarFinal() {
  if (banho.dataset.tela !== "acessorios" || !escolhido) return;
  mostrarTela("final");
  titulo.textContent = "Pet pronto!";
  fala.textContent = "Parabéns! Mais um pet lindo e feliz na Bebê Pet Shop!";
  document.querySelector("#resumo-acessorio").textContent = acessorios[escolhido].nome;
  dica.hidden = true;
  estado.textContent = fala.textContent;
  titulo.focus();
  tocarNota(784);
}

function limpar(indice) {
  if (removidas.has(indice)) return;

  const botao = marcadores.children[indice];
  const tinhaFoco = document.activeElement === botao;
  removidas.add(indice);
  botao.hidden = true;

  const efeito = document.createElement("span");
  efeito.className = etapa.efeito;
  posicionar(efeito, alvos()[indice]);
  efeitos.append(efeito);
  atualizarProgresso();

  if (etapaConcluida()) {
    pararArrasto();
    concluirEtapa(tinhaFoco);
    return;
  }

  if (tinhaFoco) marcadores.querySelector("button:not([hidden])").focus();
  estado.textContent = `${etapa.contagem}: ${removidas.size} de ${alvos().length}`;
  tocarNota(360 + removidas.size * 36);
}

// Fim de qualquer etapa (também chamada por ferramentas.js): fala final e botão da próxima estação.
function concluirEtapa(tinhaFoco) {
  atualizarProgresso();
  mostrarCachorroLimpo();
  fala.textContent = etapa.falaFinal;
  estado.textContent = etapa.estadoFinal;
  dica.hidden = true;
  const proximo = document.querySelector(BOTAO_PARA[proximaEstacao()]);
  proximo.hidden = false;
  if (tinhaFoco) proximo.focus();
  tocarNota(659);
}

function mostrarCachorroLimpo() {
  const aindaNoBanho = etapa === etapas.banho && !etapaConcluida();
  if (aindaNoBanho || !limpo.naturalWidth) return;
  limpo.hidden = false;
  remendos.replaceChildren();
  cachorro.classList.add("lavado");
  foto.style.visibility = "hidden";
}

// Alvos ainda ativos cujo círculo contém o ponto, com a distância até o centro de cada um.
function alvosNoPonto(x, y) {
  const encontrados = [];
  for (const [indice, botao] of Array.from(marcadores.children).entries()) {
    if (removidas.has(indice)) continue;
    const caixa = botao.getBoundingClientRect();
    const dx = x - (caixa.left + caixa.width / 2);
    const dy = y - (caixa.top + caixa.height / 2);
    if ((dx / (caixa.width / 2)) ** 2 + (dy / (caixa.height / 2)) ** 2 <= 1) {
      encontrados.push({ indice, distancia: Math.hypot(dx, dy) });
    }
  }
  return encontrados;
}

// Arrasto: limpa tudo por onde passa.
function limparNoPonto(x, y) {
  for (const { indice } of alvosNoPonto(x, y)) limpar(indice);
}

// Toque: onde dois círculos se cruzam, limpa só o de centro mais próximo.
function limparMaisProximo(x, y) {
  const [maisProximo] = alvosNoPonto(x, y).sort((a, b) => a.distancia - b.distancia);
  if (maisProximo) limpar(maisProximo.indice);
}

function moverFerramenta(x, y) {
  const caixa = area.getBoundingClientRect();
  // A propriedade translate não é girada pelo rotate do desenho; com transform, a ferramenta saía do lugar.
  esponja.style.translate = `${x - caixa.left}px ${y - caixa.top}px`;
}

function arrastar(evento) {
  if (evento.pointerId !== ponteiro) return;
  const x = evento.clientX;
  const y = evento.clientY;
  moverFerramenta(x, y);

  // Perto de onde começou, o gesto ainda é um toque: o tremor do dedo não limpa o alvo vizinho.
  if (!arrastando && Math.hypot(x - ultimoPonto.x, y - ultimoPonto.y) <= FOLGA_DO_TOQUE) return;
  arrastando = true;

  // Pontos intermediários registram a passagem da esponja mesmo ao arrastar rápido.
  const anterior = ultimoPonto;
  const dx = x - anterior.x;
  const dy = y - anterior.y;
  const passos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 12));
  for (let passo = 1; passo <= passos && ponteiro !== null; passo++) {
    limparNoPonto(anterior.x + dx * passo / passos, anterior.y + dy * passo / passos);
  }
  if (ponteiro !== null) ultimoPonto = { x, y };
}

function pararArrasto() {
  const id = ponteiro;
  ponteiro = null;
  ultimoPonto = null;
  arrastando = false;
  if (id !== null && area.hasPointerCapture(id)) area.releasePointerCapture(id);
  esponja.hidden = true;
}

function tocarNota(frequencia) {
  if (!somAtivo || audio?.state !== "running") return;
  const nota = audio.createOscillator();
  const volume = audio.createGain();
  const tempo = audio.currentTime;
  nota.frequency.value = frequencia;
  volume.gain.setValueAtTime(0.065, tempo);
  volume.gain.exponentialRampToValueAtTime(0.001, tempo + 0.19);
  nota.connect(volume);
  volume.connect(audio.destination);
  nota.start(tempo);
  nota.stop(tempo + 0.2);
}

som.addEventListener("click", async () => {
  const Contexto = window.AudioContext ?? window.webkitAudioContext;
  if (!Contexto) return;
  const ativar = !somAtivo;
  if (ativar) {
    try {
      audio ??= new Contexto();
      await audio.resume();
    } catch {
      return;
    }
  }
  somAtivo = ativar;
  som.setAttribute("aria-pressed", String(somAtivo));
  som.textContent = somAtivo ? "Som ligado" : "Som desligado";
  tocarNota(523);
});

// Gesto de tocar e arrastar da tosa. Banho e secagem têm os próprios eventos em ferramentas.js.
area.addEventListener("pointerdown", (evento) => {
  if (etapa.comFerramentas || evento.button !== 0 || ponteiro !== null || etapaConcluida()) return;
  evento.preventDefault();
  ponteiro = evento.pointerId;
  area.setPointerCapture(ponteiro);
  esponja.hidden = false;
  const { clientX: x, clientY: y } = evento;
  ultimoPonto = { x, y };
  moverFerramenta(x, y);
  limparMaisProximo(x, y);
});
area.addEventListener("pointermove", arrastar);
for (const tipo of ["pointerup", "pointercancel", "lostpointercapture"]) {
  area.addEventListener(tipo, (evento) => {
    if (evento.pointerId === ponteiro) pararArrasto();
  });
}

montarSelecao();
comecar.addEventListener("click", mostrarSelecao);
trocar.addEventListener("click", mostrarSelecao);
secar.addEventListener("click", comecarSecagem);
tosar.addEventListener("click", comecarTosa);
escolher.addEventListener("click", comecarAcessorios);
finalizar.addEventListener("click", () => (atendimento ? mostrarEntrega() : mostrarFinal()));
for (const botao of opcoes.children) {
  botao.addEventListener("click", () => escolherAcessorio(botao.dataset.acessorio));
}
repetir.addEventListener("click", comecarBanho);

// Também serve para sair no meio de um dia: a contagem é descartada.
function voltarAoInicio() {
  atendimento = null;
  zerarPartida();
  mostrarSecao(inicio);
  document.querySelector("#abrir-loja").focus();
}
document.querySelector("#voltar").addEventListener("click", voltarAoInicio);
document.querySelector("#voltar-selecao").addEventListener("click", voltarAoInicio);
