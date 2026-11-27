// Um dia na loja: balcão, atendimento, entrega e fim do dia.
// As fases em si continuam em jogo.js.

// Clientes de cada dia, na ordem de chegada. Para mudar um pedido, mexa só aqui.
// pet: chave da ficha em pets.js. acessorio: null quando o cliente não pede nenhum.
// Há duas agendas, que se alternam a cada novo dia para os seis cachorros aparecerem.
// As duas seguem a mesma sequência: pedido simples, tosa com laço e tratamento completo.
const agendas = [
  [
    { cliente: "Dona Lúcia", nomePet: "Mel", pet: "maltes", servicos: ["banho", "secagem"], acessorio: null,
      chegada: "Mel brincou na terra. Banho e secagem, por favor!" },
    { cliente: "Seu Carlos", nomePet: "Pipoca", pet: "yorkshire-terrier", servicos: ["tosa"], acessorio: "laco-rosa",
      chegada: "Só aparar os tufinhos. E um laço rosa!" },
    { cliente: "Ana", nomePet: "Thor", pet: "golden-retriever", servicos: ["banho", "secagem", "tosa"], acessorio: "gravata-amarela",
      chegada: "Tem festa hoje! Quero o tratamento completo." },
  ],
  [
    { cliente: "Dona Rosa", nomePet: "Bolinha", pet: "shih-tzu", servicos: ["banho", "secagem"], acessorio: null,
      chegada: "Bolinha rolou no quintal. Banho e secagem, por favor!" },
    { cliente: "Bia", nomePet: "Faísca", pet: "spitz-alemao", servicos: ["tosa"], acessorio: "laco-azul",
      chegada: "Só aparar os tufinhos. E um laço azul!" },
    { cliente: "Paulo", nomePet: "Tião", pet: "buldogue-frances", servicos: ["banho", "secagem", "tosa"], acessorio: "gravata-amarela",
      chegada: "Hoje tem foto da família! Quero o tratamento completo." },
  ],
];
let diasAbertos = 0;
let pedidos = agendas[0];

const SERVICOS = {
  banho: { nome: "Banho", moedas: 10 },
  secagem: { nome: "Secagem", moedas: 10 },
  tosa: { nome: "Tosa", moedas: 15 },
};
const MOEDAS_ACESSORIO = 10;
const BONUS_PEDIDO_COMPLETO = 5;

// Dia 2: quatro clientes, sempre os mesmos e na mesma ordem, e uma meta de moedas.
const pedidosDia2 = [
  { cliente: "Marina", nomePet: "Lola", pet: "shih-tzu", servicos: ["banho", "secagem"], acessorio: "laco-azul",
    chegada: "Banho e secagem para Lola. E um laço azul!" },
  { cliente: "Seu Jorge", nomePet: "Bento", pet: "yorkshire-terrier", servicos: ["tosa"], acessorio: null,
    chegada: "Hoje é só a tosa. Sem acessório, por favor." },
  { cliente: "Duda", nomePet: "Amora", pet: "spitz-alemao", servicos: ["tosa"], acessorio: "gravata-amarela",
    chegada: "Uma tosa e uma gravata amarela, bem chique!" },
  { cliente: "Dona Célia", nomePet: "Fred", pet: "golden-retriever", servicos: ["banho", "secagem", "tosa"], acessorio: "laco-rosa",
    chegada: "Fred precisa de tudo! E um laço rosa." },
];

// Moedas de um dia com todos os pedidos certos.
function maximoDeMoedas(lista) {
  return lista.reduce((soma, pedido) => soma + avaliar(pedido, pedido.acessorio).moedas, 0);
}

// A meta perdoa um acessório errado: é o máximo (135) menos o que esse erro tira (10 + 5) = 120.
// Com dois acessórios errados, o total fica em 105 e a meta não é atingida.
function metaDoDia2() {
  return maximoDeMoedas(pedidosDia2) - MOEDAS_ACESSORIO - BONUS_PEDIDO_COMPLETO;
}

const balcao = document.querySelector("#balcao");
const entrega = document.querySelector("#entrega");
const fimDia = document.querySelector("#fim-dia");
const entregar = document.querySelector("#entregar");
const pedidoNaCena = document.querySelector("#pedido-cena");

// Contagem do dia. Cada entrega acrescenta um resultado; o total é sempre a soma deles.
let dia = null;

function total() {
  return dia.resultados.reduce((soma, resultado) => soma + resultado.moedas, 0);
}

function nomeDoAcessorio(tipo) {
  return tipo ? acessorios[tipo].nome : "Sem acessório";
}

function escrever(seletor, texto) {
  document.querySelector(seletor).textContent = texto;
}

function criar(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function atualizarPlacar() {
  escrever("#placar-cliente", `Cliente ${dia.indice + 1} de ${pedidos.length}`);
  escrever("#placar-moedas", String(total()));
  // Só o Dia 2 tem meta; no Dia 1, dia.meta é null.
  document.querySelector("#placar-meta").hidden = dia.meta === null;
  escrever("#placar-meta", dia.meta === null ? "" : ` · meta ${dia.meta}`);
}

// Retrato do pet para o balcão e a entrega, montado com as mesmas fichas das fases.
function montarRetrato(lugar, id, { sujo = false, acessorio = null } = {}) {
  const ficha = pets[id];
  const figura = criar("div", "figura");
  figura.style.setProperty("--proporcao", ficha.proporcao);
  figura.dataset.pet = id;
  const imagem = new Image();
  // "retrato" é a versão sem fundo, usada sobre o cenário quando a imagem do banho tem fundo branco.
  imagem.src = sujo && ficha.imagemSuja ? ficha.retratoSujo ?? ficha.imagemSuja : ficha.retrato ?? ficha.imagem;
  imagem.alt = `${ficha.nome}${sujo ? " precisando de banho" : ""}${acessorio ? ` com ${nomeDoAcessorio(acessorio).toLowerCase()}` : ""}`;
  figura.append(imagem);
  if (sujo && !ficha.imagemSuja) figura.append(...ficha.manchas.map(criarCamadaDeSujeira));
  if (acessorio) {
    const adorno = criar("span", "enfeite");
    adorno.innerHTML = '<svg viewBox="0 0 100 70" aria-hidden="true"><use href="#forma-laco"/></svg>';
    vestirAcessorio(adorno, acessorio, ficha);
    figura.append(adorno);
  }
  lugar.replaceChildren(figura);
}

function comecarDia() {
  pedidos = agendas[diasAbertos % agendas.length];
  diasAbertos += 1;
  dia = { indice: 0, resultados: [], meta: null };
  mostrarBalcao();
}

// Começa ou repete o Dia 2. Não mexe em diasAbertos: o rodízio das agendas do Dia 1 continua igual.
function comecarDia2() {
  if (fimDia.hidden) return;
  pedidos = pedidosDia2;
  dia = { indice: 0, resultados: [], meta: metaDoDia2() };
  mostrarBalcao();
}

function falaDoBalcao() {
  if (dia.indice > 0) return "Mais um cliente no balcão!";
  if (dia.meta !== null) return `Loja aberta! A meta de hoje é ${dia.meta} moedas.`;
  return "Bom dia! Chegou nossa primeira visita.";
}

function mostrarBalcao() {
  const pedido = pedidos[dia.indice];
  atendimento = {
    pedido,
    rota: pedido.acessorio ? [...pedido.servicos, "acessorios"] : [...pedido.servicos],
    entregue: false,
  };
  zerarPartida();
  aplicarPet(pedido.pet);
  montarRetrato(document.querySelector("#balcao-pet"), pedido.pet, { sujo: pedido.servicos.includes("banho") });

  escrever("#balcao-fala", falaDoBalcao());
  escrever("#cliente-fala", `“${pedido.chegada}”`);
  escrever("#ficha-pet", pedido.nomePet);
  escrever("#ficha-raca", `${pets[pedido.pet].nome} · Tutor: ${pedido.cliente}`);

  const lista = document.querySelector("#ficha-servicos");
  lista.replaceChildren(...pedido.servicos.map((servico) => criar("li", `servico servico-${servico}`, SERVICOS[servico].nome)));

  const quer = document.querySelector("#ficha-acessorio");
  quer.replaceChildren();
  if (pedido.acessorio) {
    const desenho = criar("span", "desenho");
    desenho.dataset.tipo = pedido.acessorio;
    desenho.innerHTML = `<svg viewBox="0 0 100 70" aria-hidden="true"><use href="${acessorios[pedido.acessorio].forma}"/></svg>`;
    quer.append(desenho);
  }
  quer.append(criar("strong", "", nomeDoAcessorio(pedido.acessorio)));

  atualizarPlacar();
  mostrarSecao(balcao);
  // Na abertura da loja com meta, a página sobe para o placar e o balão da meta aparecerem.
  const abrindoComMeta = dia.meta !== null && dia.indice === 0;
  document.querySelector("#titulo-balcao").focus({ preventScroll: abrindoComMeta });
  if (abrindoComMeta) window.scrollTo({ top: 0, behavior: "instant" });
}

function iniciarAtendimento() {
  if (balcao.hidden || !atendimento) return;
  tocarNota(494);
  comecarNaEstacao(atendimento.rota[0]);
}

// Lembrete do pedido no alto da cena: o que já foi feito, o que está em andamento e o que falta.
function atualizarPedidoNaCena(atual) {
  pedidoNaCena.hidden = !atendimento;
  if (!atendimento) return;
  const posicao = atendimento.rota.indexOf(atual);
  const passos = atendimento.rota.map((estacao, indice) => {
    const nome = estacao === "acessorios" ? nomeDoAcessorio(atendimento.pedido.acessorio) : SERVICOS[estacao].nome;
    const classe = indice < posicao ? "feito" : indice === posicao ? "agora" : "";
    const passo = criar("li", classe, nome);
    if (indice === posicao) passo.setAttribute("aria-current", "step");
    return passo;
  });
  if (!atendimento.pedido.acessorio) passos.push(criar("li", "nenhum", "Sem acessório"));
  pedidoNaCena.replaceChildren(criar("li", "dono", `${atendimento.pedido.nomePet} pede:`), ...passos);
}

// Compara o pedido com o que foi feito. As estações garantem os serviços; o acessório é escolha do jogador.
function avaliar(pedido, acessorioEntregue) {
  const itens = pedido.servicos.map((servico) => ({
    texto: SERVICOS[servico].nome,
    certo: true,
    moedas: SERVICOS[servico].moedas,
  }));
  if (pedido.acessorio) {
    const certo = acessorioEntregue === pedido.acessorio;
    itens.push({
      texto: certo
        ? nomeDoAcessorio(pedido.acessorio)
        : `Pediu ${nomeDoAcessorio(pedido.acessorio).toLowerCase()}, recebeu ${nomeDoAcessorio(acessorioEntregue).toLowerCase()}`,
      certo,
      moedas: certo ? MOEDAS_ACESSORIO : 0,
    });
  }
  const completo = itens.every((item) => item.certo);
  const bonus = completo ? BONUS_PEDIDO_COMPLETO : 0;
  return { itens, completo, bonus, moedas: itens.reduce((soma, item) => soma + item.moedas, bonus) };
}

function mostrarEntrega() {
  if (banho.hidden || !atendimento || atendimento.entregue) return;
  const escolhendo = banho.dataset.tela === "acessorios";
  const prontoSemAcessorio = banho.dataset.tela === "etapa" && etapaConcluida() && proximaEstacao() === "entrega";
  if (!(escolhendo && escolhido) && !prontoSemAcessorio) return;

  atendimento.entregue = true;
  pararArrasto();
  const { pedido } = atendimento;
  const resultado = { ...avaliar(pedido, escolhido), nomePet: pedido.nomePet, cliente: pedido.cliente };
  dia.resultados.push(resultado);
  montarRetrato(document.querySelector("#entrega-pet"), pedido.pet, { acessorio: escolhido });

  escrever("#titulo-entrega", resultado.completo ? "Pedido completo!" : "Entregue com diferença");
  entrega.dataset.completo = String(resultado.completo);
  escrever("#entrega-fala", resultado.completo
    ? "Perfeito! Era isso mesmo."
    : "Ficou fofo, mas o acessório era outro.");
  escrever("#entrega-cliente", resultado.completo
    ? `${pedido.cliente}: “Amei! Quanto carinho!”`
    : `${pedido.cliente}: “Que gracinha! Mas pedi outro acessório.”`);

  const linhas = resultado.itens.map((item, indice) => {
    const linha = criar("li", item.certo ? "certo" : "errado");
    linha.style.animationDelay = `${indice * 0.15}s`;
    linha.append(
      criar("span", "sinal", item.certo ? "✓" : "✗"),
      criar("span", "texto", item.texto),
      criar("span", "valor", `+${item.moedas}`),
    );
    linha.firstChild.setAttribute("aria-label", item.certo ? "Cumprido:" : "Não cumprido:");
    return linha;
  });
  if (resultado.bonus) {
    const linha = criar("li", "certo bonus");
    linha.style.animationDelay = `${resultado.itens.length * 0.15}s`;
    linha.append(criar("span", "sinal", "★"), criar("span", "texto", "Bônus de pedido completo"), criar("span", "valor", `+${resultado.bonus}`));
    linhas.push(linha);
  }
  document.querySelector("#entrega-itens").replaceChildren(...linhas);
  escrever("#entrega-moedas", `+${resultado.moedas} moedas`);
  escrever("#proximo-cliente", dia.indice + 1 < pedidos.length ? "Chamar próximo cliente" : "Ver o fim do dia");

  atualizarPlacar();
  mostrarSecao(entrega);
  document.querySelector("#titulo-entrega").focus();
  tocarNota(resultado.completo ? 880 : 440);
}

function proximoCliente() {
  if (entrega.hidden || !atendimento?.entregue) return;
  dia.indice += 1;
  if (dia.indice < pedidos.length) mostrarBalcao();
  else mostrarFimDia();
}

function mostrarFimDia() {
  atendimento = null;
  zerarPartida();
  escrever("#fim-clientes", String(dia.resultados.length));
  escrever("#fim-completos", `${dia.resultados.filter((resultado) => resultado.completo).length} de ${dia.resultados.length}`);
  escrever("#fim-moedas", String(total()));
  document.querySelector("#fim-lista").replaceChildren(...dia.resultados.map((resultado) => {
    const linha = criar("li", resultado.completo ? "certo" : "errado");
    linha.append(
      criar("span", "sinal", resultado.completo ? "✓" : "✗"),
      criar("span", "texto", `${resultado.nomePet} (${resultado.cliente}): ${resultado.completo ? "completo" : "com diferença"}`),
      criar("span", "valor", `+${resultado.moedas}`),
    );
    return linha;
  }));
  mostrarFechamento();
  mostrarSecao(fimDia);
  document.querySelector("#titulo-fim").focus();
  tocarNota(988);
}

// O que muda entre o fechamento do Dia 1 e o do Dia 2: título, meta e botões.
function mostrarFechamento() {
  const comMeta = dia.meta !== null;
  escrever("#titulo-fim", comMeta ? "Fim do Dia 2!" : "Fim do dia!");
  escrever("#dia-2", comMeta ? "Repetir Dia 2" : "Começar Dia 2");
  document.querySelector("#outro-dia").hidden = comMeta;

  const aviso = document.querySelector("#fim-meta");
  aviso.hidden = !comMeta;
  if (!comMeta) {
    aviso.textContent = "";
    delete aviso.dataset.atingida;
    return;
  }
  const atingida = total() >= dia.meta;
  aviso.dataset.atingida = String(atingida);
  aviso.textContent = atingida
    ? `★ Meta atingida! Você fez ${total()} moedas. A meta era ${dia.meta}.`
    : `Meta não atingida. Você fez ${total()} moedas de ${dia.meta}; faltaram ${dia.meta - total()}.`;
}

document.querySelector("#abrir-loja").addEventListener("click", comecarDia);
document.querySelector("#dia-2").addEventListener("click", comecarDia2);
document.querySelector("#outro-dia").addEventListener("click", comecarDia);
document.querySelector("#atender").addEventListener("click", iniciarAtendimento);
document.querySelector("#proximo-cliente").addEventListener("click", proximoCliente);
entregar.addEventListener("click", mostrarEntrega);
for (const botao of document.querySelectorAll(".sair-do-dia")) botao.addEventListener("click", voltarAoInicio);
