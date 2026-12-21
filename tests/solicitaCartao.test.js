// ==========================================
// IDENTIFICAÇÃO DO GRUPO
// ==========================================

// Informe o número do grupo:
const grupo = "GRUPO 10";

// Informe os nomes completos dos integrantes:
const integrantes = [
  "Kelvin Sammer Gonçalves Marques",
  "Jonathan Oliveira Silva",
  "José Welligton Rodrigues da Silva",
  "Rafael Hebert de Menezes Paixão",
  "Everlir Richardson da Silva"
];

console.log(`Executando testes do ${grupo}`);
console.log(`Integrantes: ${integrantes.join(", ")}`);

// ==========================================
// TESTES AUTOMATIZADOS
// ==========================================
const { solicitarCartao } = require("../src/solicitaCartao");
const { consultarInadimplencia } = require("../src/consultaCliente");

jest.mock("../src/consultaCliente", () => ({
  consultarInadimplencia: jest.fn()
}));

describe("A. Validação da idade", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("1. rejeita solicitante com idade inferior a 18 anos", () => {
    expect(() =>
      solicitarCartao("Ana Souza", 17, "12345678901", 2500)
    ).toThrow("Idade inválida");
  });

  test("2. rejeita idade que não seja um número inteiro", () => {
    expect(() =>
      solicitarCartao("Ana Souza", 18.5, "12345678901", 2500)
    ).toThrow("Idade inválida");
  });

  test("3. não consulta inadimplência quando a idade é inválida", () => {
    expect(() =>
      solicitarCartao("Ana Souza", 17, "12345678901", 2500)
    ).toThrow("Idade inválida");

    expect(consultarInadimplencia).not.toHaveBeenCalled();
  });

  test("4. aceita solicitante com idade exatamente igual a 18 anos", () => {
    consultarInadimplencia.mockReturnValue(false);

    const resultado = solicitarCartao(
      "Ana Souza",
      18,
      "12345678901",
      1500
    );

    expect(resultado.modalidade).toBe("Padrão");
    expect(resultado.limite).toBe(1500);
  });
});

describe("B. Consulta de inadimplencia", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("nega a solicitacao quando o cliente esta inadimplente", () => {
    consultarInadimplencia.mockReturnValue(true);

    const resultado = solicitarCartao("Ana Souza", 30, "12345678901", 2500);

    expect(resultado.modalidade).toBe("Não aprovado");
    expect(resultado.limite).toBe(0);
  });

  test("encaminha o CPF informado para consultarInadimplencia", () => {
    consultarInadimplencia.mockReturnValue(false);
    const cpf = "98765432100";

    solicitarCartao("Carlos Lima", 28, cpf, 3000);

    expect(consultarInadimplencia).toHaveBeenCalledWith(cpf);
  });

  test("impede aprovacao mesmo com renda Premium se houver inadimplencia", () => {
    consultarInadimplencia.mockReturnValue(true);

    const resultado = solicitarCartao("Marina Dias", 40, "11122233344", 10000);

    expect(resultado.modalidade).toBe("Não aprovado");
    expect(resultado.limite).toBe(0);
  });
});

describe("C. Análise da renda", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    consultarInadimplencia.mockReturnValue(false);
  });

  test("reprova cliente adimplente com renda inferior a R$ 1.500", () => {
    const resultado = solicitarCartao(
      "Lucas Ferreira",
      25,
      "12345678901",
      1499.99
    );

    expect(resultado.modalidade).toBe("Não aprovado");
    expect(resultado.limite).toBe(0);
    expect(resultado.motivo).toBe("Renda insuficiente");
  });

  test("aprova modalidade Padrão com renda exatamente igual a R$ 1.500", () => {
    const resultado = solicitarCartao(
      "Lucas Ferreira",
      25,
      "12345678901",
      1500
    );

    expect(resultado.modalidade).toBe("Padrão");
    expect(resultado.limite).toBe(1500);
    expect(resultado.motivo).toBe("Solicitação aprovada");
  });

  test("aprova modalidade Padrão com renda de R$ 4.999,99", () => {
    const resultado = solicitarCartao(
      "Lucas Ferreira",
      25,
      "12345678901",
      4999.99
    );

    expect(resultado.modalidade).toBe("Padrão");
    expect(resultado.limite).toBe(1500);
    expect(resultado.motivo).toBe("Solicitação aprovada");
  });

  test("aprova modalidade Premium com renda exatamente igual a R$ 5.000", () => {
    const resultado = solicitarCartao(
      "Lucas Ferreira",
      25,
      "12345678901",
      5000
    );

    expect(resultado.modalidade).toBe("Premium");
    expect(resultado.limite).toBe(10000);
    expect(resultado.motivo).toBe("Solicitação aprovada");
  });

  test("aprova modalidade Premium com renda superior a R$ 5.000", () => {
    const resultado = solicitarCartao(
      "Lucas Ferreira",
      25,
      "12345678901",
      8000
    );

    expect(resultado.modalidade).toBe("Premium");
    expect(resultado.limite).toBe(10000);
    expect(resultado.motivo).toBe("Solicitação aprovada");
  });
});

describe("D. Retorno da função", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    consultarInadimplencia.mockReturnValue(false);
  });

  test.each([
    ["inadimplente", true, 6000, "Não aprovado", 0],
    ["renda insuficiente", false, 1000, "Não aprovado", 0],
    ["Padrão", false, 2000, "Padrão", 1500],
    ["Premium", false, 6000, "Premium", 10000]
  ])(
    "13. retorna nome, modalidade, limite e motivo (%s)",
    (_cenario, inadimplente, renda, modalidade, limite) => {
      consultarInadimplencia.mockReturnValue(inadimplente);
      const resultado = solicitarCartao(
        "Maria Oliveira",
        30,
        "12345678900",
        renda
      );
      expect(resultado).toStrictEqual({
        nome: "Maria Oliveira",
        modalidade,
        limite,
        motivo: expect.any(String)
      });
    }
  );

  test.each([
    ["inadimplente", true, 6000],
    ["renda insuficiente", false, 1000],
    ["Padrão", false, 2000],
    ["Premium", false, 6000]
  ])(
    "14. remove os espaços no início e no final do nome (%s)",
    (_cenario, inadimplente, renda) => {
      consultarInadimplencia.mockReturnValue(inadimplente);
      const resultado = solicitarCartao(
        "   Maria Oliveira   ",
        30,
        "12345678900",
        renda
      );
      expect(resultado.nome).toBe("Maria Oliveira");
    }
  );
});
