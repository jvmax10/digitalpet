// Configuração de cada cachorrinho. Para ajustar um pet, mexa somente na ficha dele.
// x e y são o centro, em % da largura e da altura da imagem.
//
// manchas:  [x, y, nome, tipo]            tipo de sujeira: "folha", "lama" ou "patinha"
// gotas:    [x, y, nome]
// tufos:    [x, y, giro, cor, nome]       "ponta" é a cor clara no alto do tufo
// enfeites: posição dos laços e da gravata (largura em % e giro em graus)

function criarGotas(lista) {
  return lista.map(([x, y, nome]) => ({ x, y, nome, largura: 10, altura: 11 }));
}

function criarTufos(ponta, lista) {
  return lista.map(([x, y, giro, pelo, nome]) => ({ x, y, giro, pelo, ponta, nome, largura: 11, altura: 12 }));
}

function criarSujeiras(lista) {
  const tamanhos = { folha: 11, lama: 14, patinha: 13 };
  return lista.map(([x, y, nome, tipo]) => ({ x, y, nome, tipo, largura: tamanhos[tipo], altura: tamanhos[tipo] }));
}

const pets = {
  // O Shih Tzu tem duas imagens próprias: a suja (com as sete manchas) e a limpa.
  "shih-tzu": {
    nome: "Shih Tzu",
    imagem: "assets/cachorrinho-limpo.png",
    imagemSuja: "assets/cachorrinho.png",
    // Cópias sem o fundo branco, usadas só no cenário do balcão e da entrega.
    retrato: "assets/cachorrinho-limpo-recorte.png",
    retratoSujo: "assets/cachorrinho-recorte.png",
    proporcao: 1312 / 1199,
    fundoBranco: true,
    manchas: [
      { x: 77.5, y: 18, largura: 9, altura: 8, nome: "folha direita da cabeça" },
      { x: 45.5, y: 23.5, largura: 9, altura: 9, nome: "folha esquerda da cabeça" },
      { x: 54.5, y: 48, largura: 12, altura: 14, nome: "sujeira no focinho" },
      { x: 24, y: 57, largura: 9, altura: 9, nome: "folha no lombo" },
      { x: 30.5, y: 67, largura: 13, altura: 13, nome: "sujeira na lateral" },
      { x: 21.5, y: 80.5, largura: 14, altura: 16, nome: "sujeira na pata traseira" },
      { x: 47.5, y: 85.5, largura: 16, altura: 16, nome: "sujeira na pata dianteira" },
    ],
    gotas: criarGotas([
      [50, 21, "gota na cabeça"],
      [76, 38, "gota na bochecha"],
      [47, 46, "gota na orelha"],
      [15, 46, "gota no rabo"],
      [31, 65, "gota na lateral"],
      [61, 70, "gota no peito"],
      [22, 85, "gota na pata traseira"],
      [50, 88, "gota na pata dianteira"],
    ]),
    tufos: criarTufos("#fbe7cd", [
      [46, 13, -8, "#d9a56f", "tufo no topete"],
      [77, 35, 55, "#a8662f", "tufo na bochecha"],
      [41, 43, -60, "#a8662f", "tufo na orelha"],
      [14, 43, -35, "#dcae7c", "tufo no rabo"],
      [27, 61, -20, "#d9a56f", "tufo no lombo"],
      [61, 70, 12, "#e0b585", "tufo no peito"],
      [21, 82, -45, "#dcae7c", "tufo na pata traseira"],
      [48, 85, 25, "#e0b585", "tufo na pata dianteira"],
    ]),
    enfeites: {
      laco: { x: 84.5, y: 26, largura: 18, giro: 24 },
      gravata: { x: 61.5, y: 60, largura: 21, giro: 8 },
    },
  },

  // Os demais usam um PNG limpo e transparente; a sujeira vai em camadas por cima.
  "spitz-alemao": {
    nome: "Spitz Alemão",
    imagem: "assets/cachorros/spitz-alemao.png",
    proporcao: 1,
    manchas: criarSujeiras([
      [60, 19, "folha na cabeça", "folha"],
      [84, 38, "folha na juba", "folha"],
      [66, 60, "lama no peito", "lama"],
      [18, 32, "folha no rabo", "folha"],
      [23, 62, "lama no lombo", "lama"],
      [19, 84, "patinha de lama na pata traseira", "patinha"],
      [54, 87, "patinha de lama na pata dianteira", "patinha"],
    ]),
    gotas: criarGotas([
      [62, 18, "gota na cabeça"],
      [83, 43, "gota na bochecha"],
      [44, 46, "gota na juba"],
      [18, 31, "gota no rabo"],
      [24, 62, "gota no lombo"],
      [68, 63, "gota no peito"],
      [19, 84, "gota na pata traseira"],
      [54, 86, "gota na pata dianteira"],
    ]),
    tufos: criarTufos("#ffe3bd", [
      [62, 17, -5, "#d9691c", "tufo no topete"],
      [83, 43, 55, "#e0822f", "tufo na bochecha"],
      [44, 48, -55, "#e0822f", "tufo na juba"],
      [17, 33, -40, "#e8a560", "tufo no rabo"],
      [23, 63, -20, "#c96016", "tufo no lombo"],
      [66, 64, 10, "#e6a964", "tufo no peito"],
      [19, 84, -35, "#d9772a", "tufo na pata traseira"],
      [71, 87, 30, "#d9772a", "tufo na pata dianteira"],
    ]),
    enfeites: {
      laco: { x: 80, y: 18, largura: 17, giro: 24 },
      gravata: { x: 68, y: 53, largura: 21, giro: 6 },
    },
  },

  "buldogue-frances": {
    nome: "Buldogue Francês",
    imagem: "assets/cachorros/buldogue-frances.png",
    proporcao: 1,
    manchas: criarSujeiras([
      [64, 23, "lama na testa", "lama"],
      [79, 12, "folha na orelha", "folha"],
      [66, 65, "lama no peito", "lama"],
      [32, 51, "folha no lombo", "folha"],
      [20, 67, "lama no quadril", "lama"],
      [17, 86, "patinha de lama na pata traseira", "patinha"],
      [49, 87, "patinha de lama na pata dianteira", "patinha"],
    ]),
    gotas: criarGotas([
      [63, 24, "gota na testa"],
      [42, 16, "gota na orelha esquerda"],
      [79, 13, "gota na orelha direita"],
      [49, 46, "gota na bochecha"],
      [31, 53, "gota no lombo"],
      [66, 66, "gota no peito"],
      [17, 86, "gota na pata traseira"],
      [49, 87, "gota na pata dianteira"],
    ]),
    tufos: criarTufos("#f3e2d6", [
      [64, 22, -5, "#c9a690", "tufo na testa"],
      [42, 17, -30, "#6a5350", "tufo na orelha"],
      [31, 52, -25, "#b7a39d", "tufo no lombo"],
      [20, 68, -40, "#c9a690", "tufo no quadril"],
      [65, 66, 12, "#c9a690", "tufo no peito"],
      [17, 86, -35, "#c9a690", "tufo na pata traseira"],
      [49, 87, 15, "#c9a690", "tufo na pata dianteira"],
      [71, 87, 35, "#c9a690", "tufo na outra pata dianteira"],
    ]),
    enfeites: {
      laco: { x: 43, y: 25, largura: 17, giro: -22 },
      gravata: { x: 67, y: 61, largura: 21, giro: 6 },
    },
  },

  "golden-retriever": {
    nome: "Golden Retriever",
    imagem: "assets/cachorros/golden-retriever.png",
    proporcao: 1,
    manchas: criarSujeiras([
      [63, 12, "folha na cabeça", "folha"],
      [47, 31, "lama na orelha", "lama"],
      [14, 42, "folha no rabo", "folha"],
      [32, 52, "lama no lombo", "lama"],
      [65, 58, "lama no peito", "lama"],
      [19, 84, "patinha de lama na pata traseira", "patinha"],
      [56, 87, "patinha de lama na pata dianteira", "patinha"],
    ]),
    gotas: criarGotas([
      [66, 12, "gota na cabeça"],
      [47, 30, "gota na orelha esquerda"],
      [86, 30, "gota na orelha direita"],
      [14, 42, "gota no rabo"],
      [31, 53, "gota no lombo"],
      [64, 57, "gota no peito"],
      [19, 84, "gota na pata traseira"],
      [56, 87, "gota na pata dianteira"],
    ]),
    tufos: criarTufos("#ffe6bf", [
      [64, 12, -5, "#d58f3f", "tufo no topete"],
      [47, 31, -45, "#bd6a1f", "tufo na orelha esquerda"],
      [86, 29, 50, "#bd6a1f", "tufo na orelha direita"],
      [13, 41, -40, "#d58f3f", "tufo no rabo"],
      [31, 52, -20, "#cc7f2f", "tufo no lombo"],
      [66, 59, 10, "#dc9c50", "tufo no peito"],
      [19, 84, -35, "#cc7f2f", "tufo na pata traseira"],
      [76, 86, 30, "#cc7f2f", "tufo na pata dianteira"],
    ]),
    enfeites: {
      laco: { x: 86, y: 18, largura: 17, giro: 28 },
      gravata: { x: 67, y: 49, largura: 21, giro: 8 },
    },
  },

  "yorkshire-terrier": {
    nome: "Yorkshire Terrier",
    imagem: "assets/cachorros/yorkshire-terrier.png",
    proporcao: 1,
    manchas: criarSujeiras([
      [61, 20, "folha no topete", "folha"],
      [82, 48, "lama na bochecha", "lama"],
      [17, 43, "folha no rabo", "folha"],
      [33, 59, "lama no lombo", "lama"],
      [66, 68, "lama no peito", "lama"],
      [18, 87, "patinha de lama na pata traseira", "patinha"],
      [55, 88, "patinha de lama na pata dianteira", "patinha"],
    ]),
    gotas: criarGotas([
      [61, 19, "gota no topete"],
      [42, 24, "gota na orelha"],
      [82, 47, "gota na bochecha"],
      [17, 43, "gota no rabo"],
      [33, 59, "gota no lombo"],
      [66, 67, "gota no peito"],
      [18, 87, "gota na pata traseira"],
      [55, 87, "gota na pata dianteira"],
    ]),
    tufos: criarTufos("#f6d9b4", [
      [62, 19, -5, "#b97836", "tufo no topete"],
      [42, 24, -35, "#b97836", "tufo na orelha"],
      [51, 51, -40, "#a96a2c", "tufo na barbinha"],
      [17, 43, -35, "#bdb4c4", "tufo no rabo"],
      [32, 61, -20, "#bdb4c4", "tufo no lombo"],
      [66, 69, 10, "#b97836", "tufo no peito"],
      [18, 86, -35, "#b97836", "tufo na pata traseira"],
      [72, 87, 30, "#b97836", "tufo na pata dianteira"],
    ]),
    enfeites: {
      laco: { x: 59, y: 18, largura: 17, giro: -10 },
      gravata: { x: 67, y: 60, largura: 20, giro: 6 },
    },
  },

  "maltes": {
    nome: "Maltês",
    imagem: "assets/cachorros/maltes.png",
    proporcao: 1,
    manchas: criarSujeiras([
      [62, 15, "folha na cabeça", "folha"],
      [40, 37, "lama na orelha", "lama"],
      [15, 39, "folha no rabo", "folha"],
      [29, 61, "lama no lombo", "lama"],
      [63, 63, "lama no peito", "lama"],
      [17, 86, "patinha de lama na pata traseira", "patinha"],
      [51, 87, "patinha de lama na pata dianteira", "patinha"],
    ]),
    gotas: criarGotas([
      [63, 15, "gota na cabeça"],
      [40, 36, "gota na orelha esquerda"],
      [87, 35, "gota na orelha direita"],
      [15, 39, "gota no rabo"],
      [28, 61, "gota no lombo"],
      [63, 63, "gota no peito"],
      [17, 86, "gota na pata traseira"],
      [51, 87, "gota na pata dianteira"],
    ]),
    tufos: criarTufos("#fffaf4", [
      [62, 14, -5, "#cdb39e", "tufo no topete"],
      [40, 37, -45, "#cdb39e", "tufo na orelha esquerda"],
      [87, 34, 50, "#cdb39e", "tufo na orelha direita"],
      [15, 40, -40, "#cdb39e", "tufo no rabo"],
      [29, 62, -20, "#cdb39e", "tufo no lombo"],
      [63, 64, 10, "#cdb39e", "tufo no peito"],
      [17, 85, -35, "#cdb39e", "tufo na pata traseira"],
      [71, 87, 30, "#cdb39e", "tufo na pata dianteira"],
    ]),
    enfeites: {
      laco: { x: 83, y: 18, largura: 17, giro: 28 },
      gravata: { x: 64, y: 55, largura: 21, giro: 6 },
    },
  },
};
