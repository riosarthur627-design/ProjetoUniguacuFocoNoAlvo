// Mantém as seções e os links internos ajustados ao cabeçalho fixado no topo.
const cabecalho = document.querySelector("body > header");

if (cabecalho) {
    const atualizarAlturaCabecalho = () => {
        const altura = cabecalho.getBoundingClientRect().height;
        document.documentElement.style.setProperty("--altura-cabecalho", `${altura}px`);
    };

    atualizarAlturaCabecalho();

    if ("ResizeObserver" in window) {
        new ResizeObserver(atualizarAlturaCabecalho).observe(cabecalho);
    } else {
        window.addEventListener("resize", atualizarAlturaCabecalho);
        window.addEventListener("load", atualizarAlturaCabecalho);
    }
}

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

animarEntrada(document.querySelectorAll([
        ".vantagem",
        ".texto-nossa-linha",
        ".lista-produtos .card-produto",
        ".text-depoimentos",
        ".lista-depoimentos .card-depoimentos",
        ".text-lista-contatos-fale-com-equipe",
        ".container-formulario"
    ].join(", ")));

const abrirT55 = document.querySelector("#abrir-t55");
const detalhesT55 = document.querySelector("#detalhes-t55");

if (abrirT55 && typeof detalhesT55?.showModal === "function") {
    const rolagem = detalhesT55.querySelector(".janela-lancamento-rolagem");
    let encerrarAnimacao;

    abrirT55.addEventListener("click", evento => {
        if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
        evento.preventDefault();
        detalhesT55.showModal();
        rolagem.scrollTop = 0;
        encerrarAnimacao = animarEntrada(rolagem.querySelectorAll(".bloco-lancamento"), rolagem);
    });

    detalhesT55.addEventListener("close", () => {
        encerrarAnimacao?.();
        encerrarAnimacao = undefined;
    });

    detalhesT55.querySelector("#orcamento-t55").addEventListener("click", evento => {
        if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
        detalhesT55.close();
    });
}
