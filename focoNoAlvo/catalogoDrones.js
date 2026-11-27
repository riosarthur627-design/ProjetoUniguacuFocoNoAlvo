const busca = document.querySelector("#busca");
const categoria = document.querySelector("#categoria");
const limparFiltros = document.querySelector("#limpar-filtros");
const resultados = document.querySelector("#resultados");
const barraComparacao = document.querySelector("#barra-comparacao");
const selecao = document.querySelector("#selecao");
const comparar = document.querySelector("#comparar");
const janela = document.querySelector("#janela");
const tituloJanela = document.querySelector("#titulo-janela");
const conteudoJanela = document.querySelector("#conteudo-janela");

const drones = [...document.querySelectorAll(".grade > .card")].map(card => {
    const nome = card.querySelector("h2").textContent.trim();
    const tipo = card.querySelector(".categoria").textContent.trim();
    const controle = card.querySelector('input[type="checkbox"]');
    const ficha = new Map([...card.querySelectorAll(".ficha > div")].map(linha => [
        linha.querySelector("dt").textContent.trim(),
        linha.querySelector("dd").textContent.trim()
    ]));
    ficha.set("Categoria", tipo);
    controle.setAttribute("aria-label", `Comparar ${nome}`);
    return { card, nome, tipo, controle, ficha };
});

function normalizar(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function filtrar() {
    const termo = normalizar(busca.value);
    let total = 0;
    for (const drone of drones) {
        const visivel = (!categoria.value || drone.tipo === categoria.value)
            && normalizar(drone.nome).includes(termo);
        drone.card.hidden = !visivel;
        if (visivel) total++;
    }

    resultados.textContent = total === 0
        ? "Nenhum drone encontrado. Tente outro nome ou categoria."
        : `${total} ${total === 1 ? "modelo encontrado" : "modelos encontrados"}`;
    limparFiltros.hidden = !busca.value && !categoria.value;
}

function obterSelecionados() {
    return drones.filter(drone => drone.controle.checked);
}

function atualizarComparacao() {
    const selecionados = obterSelecionados();
    barraComparacao.hidden = selecionados.length === 0;
    comparar.disabled = selecionados.length !== 2;
    selecao.textContent = selecionados.map(drone => drone.nome).join(" e ");
    for (const { controle } of drones) {
        controle.disabled = selecionados.length === 2 && !controle.checked;
    }
}

function abrirJanela(titulo, ...conteudo) {
    janela.classList.toggle("janela-t40", conteudo[0]?.classList.contains("detalhes-t40"));
    tituloJanela.textContent = titulo;
    conteudoJanela.replaceChildren(...conteudo);
    janela.showModal();
    conteudoJanela.scrollTop = 0;
}

function abrirComparacao() {
    const selecionados = obterSelecionados();
    if (selecionados.length !== 2) return;

    const tabela = document.createElement("table");
    const cabecalho = tabela.createTHead().insertRow();
    for (const texto of ["Especificação", ...selecionados.map(drone => drone.nome)]) {
        const coluna = document.createElement("th");
        coluna.scope = "col";
        coluna.textContent = texto;
        cabecalho.append(coluna);
    }

    const campos = new Set(["Categoria", ...selecionados.flatMap(drone => [...drone.ficha.keys()])]);
    const corpo = tabela.createTBody();
    for (const campo of campos) {
        const linha = corpo.insertRow();
        const rotulo = document.createElement("th");
        rotulo.scope = "row";
        rotulo.textContent = campo;
        linha.append(rotulo);
        for (const drone of selecionados) {
            linha.insertCell().textContent = drone.ficha.get(campo) ?? "—";
        }
    }
    abrirJanela("Comparação de drones", tabela);
}

for (const tipo of new Set(drones.map(drone => drone.tipo))) {
    categoria.add(new Option(tipo, tipo));
}

for (const { card, nome, controle } of drones) {
    const foto = card.querySelector(".foto");
    const imagem = foto.querySelector("img");
    function mostrarAvisoFoto() {
        imagem.hidden = true;
        foto.querySelector("span").hidden = false;
    }
    imagem.addEventListener("error", mostrarAvisoFoto);
    if (imagem.complete && imagem.naturalWidth === 0) mostrarAvisoFoto();
    controle.addEventListener("change", atualizarComparacao);
    card.querySelector(".ver-detalhes").addEventListener("click", () => {
        if (card.id === "agras-t40") {
            const detalhes = document.querySelector("#detalhes-agras-t40").content.firstElementChild.cloneNode(true);
            for (const imagemGaleria of detalhes.querySelectorAll("img")) {
                imagemGaleria.addEventListener("error", () => {
                    const aviso = document.createElement("p");
                    aviso.textContent = "Imagem indisponível.";
                    imagemGaleria.replaceWith(aviso);
                }, { once: true });
            }
            abrirJanela(nome, detalhes);
            encerrarAnimacaoDetalhes = animarEntrada(detalhes.querySelectorAll(".bloco-t40"), conteudoJanela);
            return;
        }

        const fotoDetalhe = foto.cloneNode(true);
        const imagemDetalhe = fotoDetalhe.querySelector("img");
        imagemDetalhe.addEventListener("error", () => {
            imagemDetalhe.hidden = true;
            fotoDetalhe.querySelector("span").hidden = false;
        }, { once: true });
        abrirJanela(nome, fotoDetalhe, ...[".descricao", ".ficha"].map(
            seletor => card.querySelector(seletor).cloneNode(true)
        ));
    });
}

busca.addEventListener("input", filtrar);
categoria.addEventListener("change", filtrar);
limparFiltros.addEventListener("click", () => {
    busca.value = "";
    categoria.value = "";
    filtrar();
    busca.focus();
});
document.querySelector("#limpar-selecao").addEventListener("click", () => {
    const primeiroVisivel = obterSelecionados().find(drone => !drone.card.hidden);
    for (const { controle } of drones) controle.checked = false;
    atualizarComparacao();
    (primeiroVisivel?.controle ?? busca).focus();
});
comparar.addEventListener("click", abrirComparacao);
filtrar();
atualizarComparacao();

function animarEntrada(elementos, area = window) {
    const movimentoReduzido = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    if (
        !("IntersectionObserver" in window) ||
        typeof Element.prototype.animate !== "function"
    ) {
        return;
    }

    const raiz = area === window ? null : area;
    const posicao = () => raiz ? raiz.scrollTop : window.scrollY;

    const animacoes = new WeakMap();
    let ultimaPosicao = posicao();
    let deslocamento = 44;

    const atualizarDirecao = () => {
        const posicaoAtual = posicao();

        if (posicaoAtual !== ultimaPosicao) {
            deslocamento = posicaoAtual > ultimaPosicao ? 44 : -44;
            ultimaPosicao = posicaoAtual;
        }
    };
    area.addEventListener("scroll", atualizarDirecao, { passive: true });

    const observador = new IntersectionObserver(entradas => {
        entradas.forEach(({ target, isIntersecting }) => {
            animacoes.get(target)?.cancel();

            if (
                !isIntersecting ||
                target.hidden ||
                movimentoReduzido.matches ||
                target.contains(document.activeElement)
            ) {
                return;
            }

            const animacao = target.animate(
                [
                    { opacity: 0, translate: `0 ${deslocamento}px` },
                    { opacity: 1, translate: "0 0" }
                ],
                { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
            );

            animacoes.set(target, animacao);
        });
    }, { root: raiz });

    elementos.forEach(elemento => {
        observador.observe(elemento);

        // Mostra o bloco imediatamente ao receber foco pelo teclado.
        elemento.addEventListener("focusin", () => {
            animacoes.get(elemento)?.cancel();
        });
    });

    const ajustarMovimento = evento => {
        if (evento.matches) {
            elementos.forEach(elemento => animacoes.get(elemento)?.cancel());
        }
    };
    movimentoReduzido.addEventListener("change", ajustarMovimento);

    return () => {
        observador.disconnect();
        area.removeEventListener("scroll", atualizarDirecao);
        movimentoReduzido.removeEventListener("change", ajustarMovimento);
        elementos.forEach(elemento => animacoes.get(elemento)?.cancel());
    };
}

let encerrarAnimacaoDetalhes;
janela.addEventListener("close", () => {
    encerrarAnimacaoDetalhes?.();
    encerrarAnimacaoDetalhes = undefined;
});
animarEntrada(document.querySelectorAll(".controles, .grade > .card, .ajuda"));
