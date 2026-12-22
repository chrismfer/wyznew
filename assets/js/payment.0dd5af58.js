// =================================================================================
// VARIÁVEIS GLOBAIS
// =================================================================================

let cart = [];
let verificacaoStatusInterval = null;
let activeCheckoutButtonId = null;

// =================================================================================
// FUNÇÕES AUXILIARES
// =================================================================================

function _appendMobileMenuFooter(container) {
    const mobileMenuFooter = document.querySelector('.mobile-menu-footer');
    if (mobileMenuFooter && container) {
        const clonedFooter = mobileMenuFooter.cloneNode(true);
        clonedFooter.className = 'cart-injected-footer';
        container.appendChild(clonedFooter);
    }
}

function copyPixKey() {
    const pixKeyInput = document.getElementById('pix-key-input');
    const copyBtn = document.getElementById('copy-pix-btn');
    if (!pixKeyInput || !copyBtn) return;

    pixKeyInput.select();
    pixKeyInput.setSelectionRange(0, 99999);

    try {
        navigator.clipboard.writeText(pixKeyInput.value).then(() => {
            const originalContent = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="fas fa-check"></i>';
            copyBtn.classList.add('copied');
            
            setTimeout(() => {
                copyBtn.innerHTML = originalContent;
                copyBtn.classList.remove('copied');
            }, 2500);
        });
    } catch (err) {
        console.error('Falha ao copiar a chave PIX:', err);
        try {
            document.execCommand('copy');
            const originalContent = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="fas fa-check"></i>';
            copyBtn.classList.add('copied');
            
            setTimeout(() => {
                copyBtn.innerHTML = originalContent;
                copyBtn.classList.remove('copied');
            }, 2500);
        } catch (execErr) {
            alert('Não foi possível copiar o código. Por favor, copie manualmente.');
        }
    }
}

// ==========================================
// OPERAÇÕES DO CARRINHO
// ==========================================

function adicionarAoCarrinho(code) {
    const produto = produtos.find(p => p.code === code);
    if (!produto) {
        console.error("Produto não encontrado:", code);
        return;
    }

    const itemNoCarrinho = cart.find(item => item.code === code);
    if (itemNoCarrinho) {
        mostrarNotificacao('Este produto já está no seu carrinho!', 'erro');
        return;
    }

    const preco = precoFinalProduto(produto, isVIP);
    if (!isProductActionAvailable(produto) || !(preco > 0)) return;

    cart.push({
        code: produto.code,
        nome: nomeOferta(produto),
        preco: preco,
        imagem: produto.imagem || CAPA_INDISPONIVEL
    });

    animateCartIcon();
    mostrarNotificacao(`${produto.nome} adicionado!`, 'sucesso');
    atualizarContadorCarrinho();
    atualizarCarrinho();
    atualizarBotoesAddCarrinho(code);
}

function removerDoCarrinho(code) {
    const item = cart.find(item => item.code === code);
    if (!item) return;

    cart = cart.filter(item => item.code !== code);
    atualizarCarrinho();
    atualizarContadorCarrinho();
    atualizarBotoesAddCarrinho(code);
}

function limparCarrinho() {
    if (cart.length === 0) return;
    
    if (confirm(`Deseja remover todos os ${cart.length} itens do carrinho?`)) {
        const codigos = cart.map(item => item.code);
        cart = [];
        atualizarCarrinho();
        atualizarContadorCarrinho();
        codigos.forEach(code => atualizarBotoesAddCarrinho(code));
        mostrarNotificacao('Carrinho limpo com sucesso!', 'sucesso');
    }
}

// ==========================================
// ATUALIZAÇÃO DA INTERFACE
// ==========================================

function atualizarContadorCarrinho() {
    const quantidade = cart.length;
    
    const contadorHeader = document.getElementById('cart-count-header-desktop');
    if (contadorHeader) contadorHeader.textContent = quantidade;
    
    const contador = document.querySelector('.tab[data-tab="carrinho"] .cart-count');
    if (contador) {
        contador.textContent = quantidade;
        contador.classList.toggle('has-items', quantidade > 0);
    }
    
    const bottomCartCount = document.getElementById('bottom-cart-count');
    if (bottomCartCount) {
        bottomCartCount.textContent = quantidade;
        bottomCartCount.classList.toggle('show', quantidade > 0);
    }
}

function atualizarCarrinho() {
    const cartItems = document.getElementById('cart-items');
    const cartSummary = document.getElementById('cart-summary');
    
    if (!cartItems || !cartSummary) return;

    const obsoleteElements = document.querySelectorAll('.cart-item-badge, .item-number, .cart-header-professional');
    obsoleteElements.forEach(el => el.remove());

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart-professional">
                <div class="empty-cart-icon"><i class="fas fa-shopping-cart"></i></div>
                <h3 class="empty-cart-title">Seu carrinho está vazio</h3>
                <p class="empty-cart-description">Adicione produtos incríveis à sua coleção</p>
                <div class="empty-cart-animation"><div class="floating-dots"><span></span><span></span><span></span></div></div>
            </div>`;
        _appendMobileMenuFooter(cartItems);
        cartSummary.innerHTML = '';
        cartSummary.style.display = 'none';
        return;
    }

    cartSummary.style.display = 'block';

    let cartItemsContainer = cartItems.querySelector('.cart-items-container');
    if (!cartItemsContainer) {
        cartItemsContainer = document.createElement('div');
        cartItemsContainer.className = 'cart-items-container';
        cartItems.replaceChildren(cartItemsContainer);
    }
    // Preservar a imagem decodificada e a revisão local de cada produto.
    const codigos = new Set(cart.map(item=>String(item.code)));
    const existentes = new Map();
    for (const linha of [...cartItemsContainer.children]) {
        if (codigos.has(linha.dataset.code)) existentes.set(linha.dataset.code,linha);
        else linha.remove();
    }
    let cursor = cartItemsContainer.firstElementChild;

    cart.forEach((item) => {
        const anterior = existentes.get(String(item.code));
        if (anterior) {
            atualizarLinhaCarrinho(anterior,item);
            if (anterior !== cursor) cartItemsContainer.insertBefore(anterior,cursor);
            cursor = anterior.nextElementSibling;
            return;
        }
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item-professional';
        cartItem.dataset.code = item.code;
        cartItem.innerHTML = `
            <div class="cart-item-image-container"><img decoding="async" src="${_escapeAttr(getOptimizedCoverUrl(item.imagem || CAPA_INDISPONIVEL))}" data-original="${_escapeAttr(item.imagem || CAPA_INDISPONIVEL)}" alt="${_escapeAttr(item.nome)}" class="cart-item-img-professional" onerror="handleImageFallback(this,this.dataset.original)"></div>
            <div class="cart-item-details">
                <div class="cart-item-info-professional">
                    <h4 class="cart-item-title-professional">${item.nome}</h4>
                    <span class="cart-item-price-professional">${formatarMoeda(item.preco)}</span>
                </div>
                <div class="cart-item-actions-professional"><button class="remove-item-professional" onclick="removerDoCarrinho('${item.code}')" title="Remover item"><i class="fas fa-times"></i></button></div>
            </div>`;
        cartItemsContainer.insertBefore(cartItem,cursor);
    });

    cartItems.querySelector('.cart-injected-footer')?.remove();
    _appendMobileMenuFooter(cartItems);
    atualizarResumoCarrinho();
}

function atualizarResumoCarrinho() {
    const cartSummary = document.getElementById('cart-summary');
    if (!cartSummary) return;

    const total = cart.reduce((total, item) => total + item.preco, 0);
    const originalTotal = cart.reduce((total, item) => {
        const produtoOriginal = produtos.find(p => p.code === item.code);
        const precoOriginal = precoEmReais(produtoOriginal?.valorAvulso) || item.preco;
        return total + precoOriginal;
    }, 0);
    const savings = originalTotal - total;

    cartSummary.innerHTML = '';
    cartSummary.className = '';

    const fixedSummary = document.createElement('div');
    fixedSummary.className = 'cart-summary-fixed';

    fixedSummary.innerHTML = `
        <div class="persuasion-bar">
            ${savings > 0 ? `<span id="savings-indicator"><i class="fas fa-tags"></i> Você economiza: <strong>${formatarMoeda(savings)}</strong></span>` : ''}
        </div>
        <div class="summary-content">
            <button id="checkout-btn" onclick="checkout()" class="checkout-btn-fixed">
                <div class="btn-content"><i class="fab fa-pix"></i><span>Finalizar ${formatarMoeda(total)}</span></div>
                <div class="spinner"></div>
            </button>
        </div>
        <div class="reassurance-bar"><i class="fas fa-shield-alt"></i><span>Pagamento Seguro e Acesso Imediato</span></div>`;

    cartSummary.appendChild(fixedSummary);
}

function atualizarBotoesAddCarrinho(code) {
    document.querySelectorAll(`.add-to-cart[data-id="${code}"]`).forEach(botao => {
        const inCart = cart.some(item => item.code === code);
        botao.classList.toggle('in-cart', inCart);
        botao.innerHTML = inCart ? '<i class="fas fa-check"></i> No Carrinho' : '<i class="fas fa-cart-plus"></i> Adicionar';
        botao.disabled = inCart;
    });
}

// ==========================================
// ANIMAÇÕES
// ==========================================

function animateCartIcon() {
    const cartTab = document.querySelector('.tab[data-tab="carrinho"]');
    const cartCount = document.querySelector('.tab[data-tab="carrinho"] .cart-count');
    if (cartTab && cartCount) {
        cartTab.classList.add("animated");
        cartCount.classList.add("animated");
        setTimeout(() => {
            cartTab.classList.remove("animated");
            cartCount.classList.remove("animated");
        }, 700);
    }
    const bottomNavCart = document.querySelector('.bottom-nav-item[data-tab="carrinho"]');
    const bottomCartBadge = document.getElementById("bottom-cart-count");
    if (bottomNavCart && bottomCartBadge) {
        bottomNavCart.style.transform = "scale(1.1)";
        bottomCartBadge.classList.add("animated");
        setTimeout(() => {
            bottomNavCart.style.transform = "";
            bottomCartBadge.classList.remove("animated");
        }, 700);
    }
}

// ==========================================
// CHECKOUT E PAGAMENTO
// ==========================================

function atualizarItensDoCatalogo() {
    if (!cart.length) return;
    const atuais = new Map(window.produtos.map(p => [p.code, p]));
    let mudou = false;
    cart = cart.flatMap(item => {
        const produto = atuais.get(item.code);
        const preco = precoFinalProduto(produto, isVIP);
        if (preco !== item.preco && !window.produtosComprados?.some(p=>p.itens?.some(i=>String(i.code)===String(item.code)))) mudou = true;
        if (!(preco > 0)) return [];
        return [{ ...item, nome: nomeOferta(produto), imagem: produto.imagem || CAPA_INDISPONIVEL, preco }];
    });
    if (mudou) mostrarNotificacao('O catálogo mudou. Revise seu carrinho antes de pagar.', 'sucesso');
}

function calcularTotal() {
    return cart.reduce((sum, item) => sum + Math.round(item.preco * 100), 0) / 100;
}

let operacaoPix = 0;
let retomarPix = null;
let coordenacaoPix = null;
function interromperPix() {
    operacaoPix++;
    coordenacaoPix?.fechar();
    coordenacaoPix = null;
    if (verificacaoStatusInterval !== null) clearInterval(verificacaoStatusInterval);
    verificacaoStatusInterval = null;
    retomarPix = null;
}
window.addEventListener('online', () => retomarPix?.());

async function checkout() {
    if (!cart.length) return mostrarNotificacao('Seu carrinho está vazio', 'erro');
    return abrirPix(cart.map(({code,nome,preco}) => ({code,nome,preco})), calcularTotal());
}

function nomeOferta(p) {
    return p.tempo ? p.nome + ' · ' + p.tempo : p.nome;
}

async function checkoutDiretoVIP(productCode, buttonId) {
    const produto = produtos.find(p => p.code === productCode);
    const preco = produto && precoFinalProduto(produto, false);
    if (!buttonId || !(preco > 0) || !isProductActionAvailable(produto)) {
        return mostrarNotificacao('Assinatura indisponível no momento.', 'erro');
    }
    return abrirPix([{ code:produto.code, nome:nomeOferta(produto), preco }], preco);
}

// A mesma intenção precisa ter exatamente os mesmos códigos e valores em centavos.
function cestaPix(itens) {
    return JSON.stringify(itens.map(i=>[String(i.code), Math.round(i.preco*100)])
        .sort(([a],[b])=>a.localeCompare(b)));
}

async function identificarAbertura(estado, itens, total) {
    const grupo = await estado.grupo;
    if (!grupo || !await estado.chave) return '';
    const dados = JSON.stringify([grupo,currentCatalogHash,isVIP,Math.round(total*100),cestaPix(itens)]);
    const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(dados));
    return Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,'0')).join('');
}

async function abrirPixEntreAbas(itens, total, vigente, solicitar) {
    const estado = canalPedidos;
    if (!estado || !navigator.locks?.request || !canalVigente(estado)) return solicitar();
    const base = currentCatalogHash, vip = isVIP;
    const ativa = () => vigente() && canalVigente(estado) && base === currentCatalogHash && vip === isVIP;
    const agora = () => performance.timeOrigin + performance.now();
    const erro = {sucesso:false,mensagem:'Não foi possível confirmar o Pix. Confira Meus Produtos antes de tentar novamente.'};
    let leitura, receber, limite, existente;
    const local = () => leitura ??= solicitar();
    const controle = new AbortController();
    try {
        const cesta = await identificarAbertura(estado,itens,total);
        if (!cesta) return local();
        if (!ativa()) return erro;
        const nonce = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
        const enviar = msg => enviarNoCanalPedidos(estado,{abertura:{...msg,cesta,nonce}});
        const interessados = new Set();
        let oferta, atual, aviso, recebido, lojaPaga, notificar;
        const entrega = new Promise(resolve=>{notificar=resolve});
        const oferecido = new Promise(resolve=>{oferta=resolve});
        const atualizado = new Promise(resolve=>{atual=resolve});
        const publicado = new Promise(resolve=>{aviso=resolve});
        const esperar = async (evento,ms) => {
            let timer;
            try { return await Promise.race([evento,new Promise(resolve=>{timer=setTimeout(resolve,ms)})]); }
            finally { clearTimeout(timer); }
        };
        receber = estado.abertura = msg => {
            if (!ativa() || msg.cesta!==cesta) return;
            if (msg.tipo==='presente') interessados.add(msg.nonce);
            if (msg.tipo==='sondar') enviar({tipo:'presente'});
            if (msg.tipo==='oferta' && msg.destino===nonce && /^\d{1,30}$/.test(msg.id)) oferta(msg.id);
            if (msg.tipo==='atual' && msg.destino===nonce && msg.id===existente) atual(msg);
            if (msg.tipo==='resposta' && msg.destinos?.includes(nonce)) {
                recebido=msg;
                aviso();
            }
        };
        receber.pedidos = loja => {
            if (!ativa() || !Array.isArray(loja.pedidos)) return;
            lojaPaga=loja;
            notificar();
        };
        const validar = async msg => {
            if (!ativa() || !msg) return erro;
            if (msg.pago) {
                if (!lojaPaga) await esperar(entrega,500);
                const pedido=lojaPaga?.pedidos.find(p=>String(p.numero)===msg.id && p.status==='Pago');
                if (ativa() && pedido && cestaPix(pedido.itens)===cestaPix(itens) &&
                    _processarRespostaStoreData(lojaPaga,false,true)) {
                    sequenciaCatalogo++;
                    return {sucesso:true,confirmado:true,lojaAplicada:true,idPagamento:msg.id};
                }
                return {...erro,jaPago:true,idPagamento:msg.id};
            }
            const qr=msg.qr;
            if (!qr || !/^\d{1,30}$/.test(qr.idPagamento) || !qr.qrCode || !qr.qrCodeBase64 ||
                !(msg.ate > agora()+5000) || !(msg.enviado>=agora()-3000) ||
                (msg.tipo==='atual' && (!qr.itens || qr.idPagamento!==existente))) return erro;
            if (qr.itens && JSON.stringify([...qr.itens].sort(([a],[b])=>a.localeCompare(b)))!==cestaPix(itens)) return erro;
            return {sucesso:true,idPagamento:qr.idPagamento,qrCode:qr.qrCode,qrCodeBase64:qr.qrCodeBase64};
        };
        const executar = async () => {
            clearTimeout(limite);
            if (!ativa()) return erro;
            if (recebido) return validar(recebido);
            await enviar({tipo:'sondar'});
            existente=await esperar(oferecido,150);
            if (!ativa()) return erro;
            if (recebido) return validar(recebido);
            let res, retorno;
            if (existente) {
                // O QR exibido em outra aba nunca é usado como cache de autorização.
                const texto=document.querySelector('#pix-modal .pix-loading-overlay span');
                if (texto) texto.textContent='Conferindo o Pix já aberto…';
                await enviar({tipo:'revalidar',id:existente,inicio:agora()});
                retorno=await esperar(atualizado,37000);
                res=await validar(retorno);
            } else {
                const inicio=agora();
                res=await local();
                if (!res.sucesso || !res.validadeMs) retorno={pago:!!res.confirmado,id:String(res.idPagamento || '')};
                else {
                    const {idPagamento,qrCode,qrCodeBase64}=res;
                    retorno={qr:{idPagamento,qrCode,qrCodeBase64},ate:inicio+res.validadeMs};
                }
            }
            if (ativa() && interessados.size) {
                await enviar({tipo:'resposta',destinos:[...interessados],id:retorno?.id,qr:res.sucesso ? retorno?.qr : null,ate:retorno?.ate,pago:retorno?.pago,enviado:agora()});
            }
            return res;
        };
        limite=setTimeout(()=>controle.abort(),65000);
        const chave='skullstore-abrir-'+cesta;
        await enviar({tipo:'presente'});
        const primeira=await navigator.locks.request(chave,{ifAvailable:true},lock=>lock ? executar() : null);
        if (primeira) return primeira;
        return await navigator.locks.request(chave,{signal:controle.signal},async()=>{
            clearTimeout(limite);
            if (!recebido) await esperar(publicado,350);
            return recebido ? validar(recebido) : executar();
        });
    } catch (_) {
        if (leitura) return leitura;
        return ativa() && !existente && !controle.signal.aborted ? local() : erro;
    } finally {
        clearTimeout(limite);
        if (estado.abertura===receber) delete estado.abertura;
    }
}

// Exibe a mesma seleção enviada ao Pix, inclusive o prazo já incluído em nomeOferta.
function exibirResumoPix(itens, total) {
    const resumo = document.getElementById('pix-resumo');
    if (!resumo) return;
    const lista = document.createElement('ul');
    for (const item of itens) {
        const linha = document.createElement('li');
        const nome = document.createElement('span');
        nome.textContent = item.nome;
        linha.append(nome);
        if (itens.length > 1) {
            const valor = document.createElement('b');
            valor.textContent = formatarMoeda(item.preco);
            linha.append(valor);
        }
        lista.append(linha);
    }
    const soma = document.createElement('div');
    const preco = document.createElement('strong');
    preco.textContent = formatarMoeda(total);
    soma.append('Total a pagar', preco);
    resumo.replaceChildren(lista, soma);
}

async function abrirPix(itens, total) {
    const modal = document.getElementById('pix-modal');
    const conteudo = modal?.querySelector('.modal-content');
    if (!conteudo || !SkullSession.isVerified()) return mostrarNotificacao('Confira sua sessão e tente novamente.', 'erro');
    if (modal.style.display === 'flex') return;
    const operacao = ++operacaoPix;
    const geracao = SkullSession.generation();
    const vigente = () => operacao === operacaoPix && geracao === SkullSession.generation();
    const imagem = document.getElementById('qr-code-img');
    const chave = document.getElementById('pix-key-input');
    chave.value = '';
    imagem.removeAttribute('src');
    exibirResumoPix(itens, total);
    modal.style.display = 'flex';
    conteudo.scrollTop = 0;
    document.body.classList.add('no-scroll');
    const textoAbertura=conteudo.querySelector('.pix-loading-overlay span');
    if (textoAbertura) textoAbertura.textContent='Preparando Pix…';
    conteudo.classList.add('loading');
    try {
        const params = new URLSearchParams({ action:'criarPagamentoPix', entregaPix:'1', email:currentUser, nome:currentUserName,
            valor:String(total), itens:JSON.stringify(itens) });
        const res = await abrirPixEntreAbas(itens,total,vigente,()=>consultarComLimite(scriptURL + '?' + params,60000));
        if (!vigente()) return;
        if (res.jaPago) {
            closeModal('pix-modal');
            const ok = await recuperarPedidosEntreAbas(
                ()=>geracao===SkullSession.generation() && SkullSession.isVerified(),
                ()=>window.produtosComprados?.some(p=>String(p.numero)===String(res.idPagamento) &&
                    p.status==='Pago' && cestaPix(p.itens)===cestaPix(itens)));
            if (geracao === SkullSession.generation() && SkullSession.isVerified()) {
                abrirProdutosConfirmados();
                exibirEstadoPedidos(ok ? 'Confira seus produtos atualizados.' : 'Confira o pagamento novamente.',!ok);
            }
            return;
        }
        if (res.atualizarCatalogo) sincronizarComServidor();
        if (res.sucesso && res.confirmado) {
            sessionStorage.setItem('pagamentoAtual',res.idPagamento);
            await processarConfirmacaoPagamento(res.idPagamento,itens,res,vigente);
            return;
        }
        if (!res.sucesso || !res.idPagamento || !res.qrCode || !res.qrCodeBase64) {
            closeModal('pix-modal');
            mostrarNotificacao(res.mensagem || 'Não foi possível obter o QR Code. Confira Meus Produtos.', 'erro');
            return;
        }
        imagem.src = 'data:image/png;base64,' + res.qrCodeBase64;
        chave.value = res.qrCode;
        conteudo.classList.remove('loading');
        sessionStorage.setItem('pagamentoAtual', res.idPagamento);
        iniciarVerificacaoStatus(res.idPagamento, itens);
    } catch (_) {
        if (!vigente()) return;
        closeModal('pix-modal');
        mostrarNotificacao('Falha de conexão. Confira Meus Produtos antes de tentar novamente.', 'erro');
    }
}

// A trava só cobre uma leitura de status. A emissão, o webhook e a gravação
// continuam sob responsabilidade do servidor, mesmo se uma aba desaparecer.
function coordenarLeituraPix(id, itens, vigente, reagendar, encerrar, entregar, consultarAgora) {
    const estado = canalPedidos;
    if (!estado || !canalVigente(estado) || !/^\d{1,30}$/.test(id) || !navigator.locks?.request) return null;
    const agora = () => performance.timeOrigin + performance.now();
    const abertura = agora();
    const ativo = () => vigente() && canalVigente(estado) && estado.pix === coordenador;
    let ultimaRodada = 0, bloqueios = 0, agendada = null;
    const aceita = msg => ativo() && navigator.onLine && (!msg.foco || msg.foco === (msg.id || id)) &&
        msg.base === currentCatalogHash && msg.publico === hashPublico && msg.anterior === ordersHash &&
        msg.inicio >= abertura && agora() - msg.inicio >= -10 && agora() - msg.inicio < (msg.imediata ? 1300 : 11500);
    // A eleição é por conta. A lista de IDs só existe durante esta rodada.
    const nome = Promise.all([estado.grupo,estado.chave]).then(([grupo,chave]) =>
        grupo && chave ? 'skullstore-pix-conta-' + grupo : null).catch(()=>null);
    const cestaAberta = identificarAbertura(estado,itens,itens.reduce((s,i)=>s+i.preco,0)).catch(()=>'');
    const reaberturas = new Map();
    let coleta = null, recuperar = false;
    async function reunir(inicio) {
        const ids = new Set([id]);
        coleta = {inicio,ids};
        try {
            await enviarNoCanalPedidos(estado,{pix:{tipo:'listar',inicio}});
            // Janela local única. Não dispara consultas à rede.
            await new Promise(resolve => setTimeout(resolve,120));
            return [...ids];
        } finally { coleta = null; }
    }

    const coordenador = {
        async abertura(msg) {
            if (!ativo() || !navigator.onLine) return;
            if (msg.tipo==='sondar' && msg.cesta && msg.cesta===await cestaAberta && ativo()) {
                enviarNoCanalPedidos(estado,{abertura:{tipo:'oferta',id,cesta:msg.cesta,destino:msg.nonce}});
            }
            if (msg.tipo==='revalidar' && /^\d{1,30}$/.test(msg.id) && agora()-msg.inicio<1000 &&
                msg.inicio>=abertura && reaberturas.size<32) reaberturas.set(msg.id,msg);
            if (msg.tipo==='atual' && reaberturas.get(msg.id)?.nonce===msg.destino) reaberturas.delete(msg.id);
        },
        recuperarDepoisDeTimeout() { recuperar = true; },
        fechar() {
            if (estado.pix === coordenador) delete estado.pix;
        },
        combinar(msg) {
            if (recuperar || !aceita(msg)) return;
            if (msg.tipo === 'sondar') {
                enviarNoCanalPedidos(estado,{combinar:{tipo:'oferta',id,rodada:msg.rodada}});
            } else if (msg.tipo === 'agendar') {
                agendada = msg;
                // O botão antecipa uma rodada completa. Só o QR escolhido tenta
                // iniciá-la, mantendo a eleição por conta e a coleta dos demais IDs.
                if (msg.imediata && msg.id===id) consultarAgora(msg.rodada);
            }
        },
        aviso(msg) {
            const instante = agora();
            if (!ativo() || !Number.isFinite(msg.inicio) || msg.inicio < abertura ||
                msg.inicio > instante + 10 || msg.inicio < ultimaRodada) return;
            if (msg.tipo === 'listar') {
                if (!recuperar && instante - msg.inicio < 1000) {
                    enviarNoCanalPedidos(estado,{pix:{tipo:'ativo',inicio:msg.inicio,id}});
                }
                return;
            }
            if (msg.tipo === 'ativo') {
                if (coleta?.inicio === msg.inicio && coleta.ids.size < 32 && /^\d{1,30}$/.test(msg.id)) {
                    coleta.ids.add(msg.id);
                }
                return;
            }
            if (msg.status === 'consultando') {
                if (agendada && agendada.rodada === msg.rodada) agendada = null;
                // Uma aba que perdeu a janela de coleta ou excedeu o limite
                // não deve ficar esperando para sempre uma vaga no lote.
                if (!msg.ids?.includes(id)) { recuperar = true; return; }
                if (recuperar) return;
                if (msg.inicio > ultimaRodada && instante - msg.inicio < 10000) {
                    ultimaRodada = msg.inicio;
                    bloqueios = 0;
                    reagendar();
                }
                return;
            }
            if (msg.tipo === 'resultado') {
                if (!msg.ids?.includes(id)) return;
                const status = msg.estados?.[id];
                // Um aviso de aprovação sem os itens correspondentes nunca fecha o QR.
                // Se faltar a entrega até o próximo ciclo, consultar o próprio ID.
                recuperar = !status || status === 'Pago';
                if (['Recusado','Cancelado','Expirado'].includes(status)) encerrar(status);
            } else if (msg.id === id && ['Recusado','Cancelado','Expirado'].includes(msg.status)) {
                encerrar(msg.status);
            }
        },
        async pedidos(loja) {
            if (!ativo() || !loja.sucesso || !Array.isArray(loja.pedidos)) return;
            const pedido = loja.pedidos.find(p => String(p.numero) === id && p.status === 'Pago');
            if (!pedido || pedido.itens?.length !== itens.length ||
                !itens.every(i => pedido.itens.some(p => String(p.code) === String(i.code)))) return;
            if (!_processarRespostaStoreData(loja, false, true) || !ativo()) return;
            sequenciaCatalogo++;
            await entregar({confirmado:true, lojaAplicada:true, idPagamento:id});
        },
        async consultar(ler, retomando, solicitada) {
            let iniciada;
            const local = () => iniciada ??= ler();
            try {
                const trava = await nome;
                if (!trava || !ativo()) return local();
                if (recuperar) {
                    recuperar = false;
                    return local();
                }
                // Se esta aba falhou, dar preferência a outra com rede saudável.
                if (retomando) {
                    await new Promise(resolve => setTimeout(resolve, 200));
                    if (!ativo()) return;
                }
                // Depois de 3 rodadas bloqueadas, a aba dona pode estar congelada
                // além do timeout da rede. Coordenar a recuperação separadamente.
                const chave = bloqueios >= 3 ? trava + '-retomada' : trava;
                await navigator.locks.request(chave,{ifAvailable:true},async lock => {
                    if (!ativo()) return;
                    if (!lock) { bloqueios++; return; }
                    const inicio = agora();
                    // Margem para a precisão dos relógios e do intervalo do navegador.
                    const imediata = solicitada && agendada?.rodada===solicitada && aceita(agendada);
                    if (solicitada && !imediata) return;
                    if (!imediata && inicio - ultimaRodada < 9900) return;
                    bloqueios = 0;
                    const ids = await reunir(inicio);
                    if (!ativo()) return;
                    const combinada = agendada && aceita(agendada) && ids.includes(agendada.id) ? agendada : null;
                    if (solicitada && !combinada) return;
                    agendada = null;
                    if (combinada?.imediata) {
                        ultimaRodada = inicio;
                        reagendar();
                    }
                    const rodada = combinada?.rodada;
                    const avisar = (status,estados) => enviarNoCanalPedidos(estado,{pix:{
                        tipo:estados ? 'resultado' : 'aviso', id, ids, inicio, status, rodada, estados
                    }});
                    const aviso = avisar('consultando');
                    const solicitacoes=[];
                    for (const [codigo,msg] of reaberturas) {
                        if (inicio-msg.inicio>11500) reaberturas.delete(codigo);
                        else if (ids.includes(codigo)) {
                            solicitacoes.push(msg);
                            reaberturas.delete(codigo);
                        }
                    }
                    iniciada = ler(avisar, combinada, ids, solicitacoes);
                    await iniciada;
                    await aviso;
                });
            } catch (_) {
                // Nunca repetir uma chamada que já começou, mesmo se a trava falhar.
                return local();
            }
        }
    };
    estado.pix = coordenador;
    return coordenador;
}

function iniciarVerificacaoStatus(idPagamento, carrinhoAtual) {
    interromperPix();
    const operacao = operacaoPix;
    const geracao = SkullSession.generation();
    const vigente = () => operacao === operacaoPix && geracao === SkullSession.generation();
    const painel = document.getElementById('status-verificacao');
    painel.style.display = 'flex';
    const texto = painel.querySelector('span');
    texto.textContent = 'Aguardando pagamento...';
    let verificando = false, retomar = false, concluindo = false;
    const encerrar = status => {
        if (!vigente() || concluindo) return;
        if (sessionStorage.getItem('pagamentoAtual') === String(idPagamento)) sessionStorage.removeItem('pagamentoAtual');
        closeModal('pix-modal');
        mostrarNotificacao('Pix ' + status.toLowerCase() + '. Gere outro código para pagar.', 'erro');
    };
    const entregar = async res => {
        if (!vigente() || concluindo) return;
        concluindo = true;
        texto.textContent = 'Pagamento aprovado. Atualizando seus produtos...';
        try { await processarConfirmacaoPagamento(idPagamento, carrinhoAtual, res, vigente); }
        finally { concluindo = false; }
    };
    const ler = async (avisar, combinada, ids, solicitacoes=[]) => {
        if (!vigente() || concluindo) return;
        if (!navigator.onLine) {
            retomar = true;
            texto.textContent = 'Sem conexão. Aguardando a rede...';
            return;
        }
        const controle = new AbortController();
        const limite = setTimeout(() => controle.abort(), 25000);
        const inicio = performance.timeOrigin + performance.now();
        const complemento = solicitacoes.length ? '&reabrirPix=' + encodeURIComponent(solicitacoes.map(s=>s.id).join(',')) : '';
        const responder = res => {
            for (const {id,cesta,nonce} of solicitacoes) {
                const qr = res.reaberturas?.[id] || res.qrAtual;
                const status = res.estadosPix?.[id] || res.estadoAtual || res.statusInterno;
                enviarNoCanalPedidos(canalPedidos,{abertura:{tipo:'atual',id,cesta,destino:nonce,
                    pago:status==='Pago',qr:status==='Pendente' && qr?.idPagamento===id ? qr : null,
                    enviado:performance.timeOrigin+performance.now(),ate:inicio+(qr?.validadeMs || 0)}});
            }
        };
        try {
            let res;
            if (combinada || ids?.length > 1) {
                // O foco de Meus Produtos pode pertencer a outra aba. Para fechar
                // este QR, usar exclusivamente o estado do seu próprio ID.
                const meuId = String(idPagamento);
                const foco = combinada?.id || meuId;
                const estado = canalPedidos;
                const informar = tipo => combinada && enviarNoCanalPedidos(estado,
                    {combinar:{tipo,id:foco,rodada:combinada.rodada}});
                informar('iniciou');
                try {
                    res = await fetchAPI(urlPendencias(foco,ids,!!combinada)+complemento,{signal:controle.signal});
                    if (!vigente() || !res.sucesso) throw new Error();
                    responder(res);
                    if (ids.length > 1) await avisar('conferido',res.estadosPix || {});
                    if (combinada) {
                        const {rodada,base,publico,anterior} = combinada;
                        if ((!res.estadoAtual && !res.falhas) || !compartilharConferencia(estado,res,foco,base,publico,anterior,rodada)) {
                            informar('falhou');
                        }
                    }
                } catch (erro) {
                    if (vigente() && ids.length > 1 && controle.signal.aborted) {
                        // Uma rodada lenta não pode impedir a conferência de todos os IDs.
                        estado.pix?.recuperarDepoisDeTimeout();
                        avisar('conferido',{});
                    }
                    informar('falhou');
                    throw erro;
                }
                const status = ids.length > 1 ? res.estadosPix?.[meuId] : res.estadoAtual;
                if (!status || status === 'Indisponivel') throw new Error();
                res = {...res,idPagamento:meuId,statusInterno:status,confirmado:status==='Pago',
                    encerrado:['Cancelado','Recusado','Expirado'].includes(status)};
            } else {
                res = await fetchAPI(scriptURL + '?action=verificarStatusPagamentoManual&idPagamento=' + encodeURIComponent(idPagamento)+complemento, {signal:controle.signal});
                if (vigente() && res.sucesso) responder(res);
            }
            if (!vigente()) return;
            if (!res?.sucesso || (res.idPagamento && String(res.idPagamento)!==String(idPagamento))) throw new Error();
            retomar = false;
            if (res.encerrado) {
                if (!(ids?.length > 1) && String(res.idPagamento) === String(idPagamento)) await avisar?.(res.statusInterno);
                encerrar(res.statusInterno);
            } else if (res.statusInterno === 'Pago') {
                await entregar(res);
            } else {
                texto.textContent = 'Aguardando pagamento...';
            }
        } catch (_) {
            if (!vigente()) return;
            retomar = true;
            texto.textContent = 'Aguardando confirmação. Vamos tentar novamente.';
        } finally {
            clearTimeout(limite);
        }
    };
    const consultar = async (solicitada = null) => {
        if (!vigente() || verificando || concluindo) return;
        verificando = true;
        try {
            if (coordenacaoPix && navigator.onLine) await coordenacaoPix.consultar(ler, retomar, solicitada);
            else await ler();
        } finally { verificando = false; }
    };
    const agendar = () => {
        if (verificacaoStatusInterval !== null) {
            clearInterval(verificacaoStatusInterval);
            if (navigator.onLine && !concluindo) {
                retomar = false;
                texto.textContent = 'Aguardando pagamento...';
            }
        }
        verificacaoStatusInterval = setInterval(consultar, 10000);
    };
    try {
        coordenacaoPix = coordenarLeituraPix(String(idPagamento), carrinhoAtual, vigente, agendar, encerrar, entregar, consultar);
    } catch (_) { coordenacaoPix = null; }
    retomarPix = () => { if (retomar) consultar(); };
    agendar();
}

async function processarConfirmacaoPagamento(idPagamento, itens, resposta, vigente) {
    if (!vigente()) return;
    if (!resposta.confirmado) {
        // Compatibilidade com o servidor anterior, que apenas consultava o provedor.
        const form = new FormData();
        form.append('action','salvarPedido');
        form.append('email',currentUser);
        form.append('pedido',JSON.stringify({numero:idPagamento,status:'Pago',itens:JSON.stringify(itens)}));
        const salvo = await fetchAPI(scriptURL,{method:'POST',body:form});
        if (!vigente() || !salvo.sucesso) return;
    }
    const entregue = () => window.produtosComprados?.some(p => String(p.numero) === String(idPagamento) &&
        itens.every(i => p.itens.some(item => String(item.code) === String(i.code))));
    if (!resposta.lojaAplicada || !entregue()) await recuperarPedidosEntreAbas(vigente,entregue);
    if (!vigente()) return;
    const pagos = new Set(itens.map(i => String(i.code)));
    cart = cart.filter(item => !pagos.has(String(item.code)));
    atualizarContadorCarrinho();
    atualizarCarrinho();
    if (entregue() && sessionStorage.getItem('pagamentoAtual') === String(idPagamento)) sessionStorage.removeItem('pagamentoAtual');
    closeModal('pix-modal');
    abrirProdutosConfirmados();
    document.querySelectorAll('.notificacao-flutuante').forEach(n=>n.remove());
    if (entregue()) {
        exibirEstadoPedidos('Pagamento confirmado! Seus produtos estão disponíveis.',false,true);
    } else {
        exibirEstadoPedidos('Pagamento confirmado. Atualize seus produtos para ver a compra.', true);
    }
}

// ==========================================
// ESTILOS E INICIALIZAÇÃO
// ==========================================

function injectCartProfessionalStyles() {
    if (document.getElementById('cart-professional-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'cart-professional-styles';
    style.textContent = `
        .cart-item-badge, .item-number, .cart-header-professional, .cart-header-info,
        .cart-header-title, .cart-header-count, .clear-cart-btn { display: none !important; }
        
        body.cart-active .site-footer { display: none !important; }

        .cart-items-container { display: flex; flex-direction: column; gap: 20px; padding: 30px; max-width: 1400px; margin: 0 auto; width: 95%; }
        #carrinho #cart-items { padding-bottom: 180px; }
        .empty-cart-professional { text-align: center; padding: 80px 30px; background: linear-gradient(135deg, var(--dark-bg-lighter) 0%, var(--dark-bg-lightest) 100%); border-radius: var(--border-radius-lg); margin: 30px auto; border: 2px dashed var(--border-color); position: relative; overflow: hidden; max-width: 1200px; width: 90%; }
        .empty-cart-icon { font-size: 4rem; color: var(--accent-color); margin-bottom: 20px; opacity: 0.8; }
        .empty-cart-title { color: var(--text-light); margin-bottom: 10px; font-size: 1.5rem; }
        .empty-cart-description { color: var(--text-light-muted); margin-bottom: 30px; }
        .floating-dots { display: flex; justify-content: center; gap: 10px; }
        .floating-dots span { width: 8px; height: 8px; background: var(--accent-color); border-radius: 50%; animation: pulse 2s ease-in-out infinite; }
        .floating-dots span:nth-child(2) { animation-delay: 0.3s; }
        .floating-dots span:nth-child(3) { animation-delay: 0.6s; }
        @keyframes pulse { 0%, 100% { opacity: 0.5; transform: scale(1); } 50% { opacity: 1; transform: scale(1.1); } }
        @keyframes glow-pulse { 0% { box-shadow: 0 6px 20px color-mix(in srgb, var(--verde-linha) 30%, transparent); } 50% { box-shadow: 0 8px 25px color-mix(in srgb, var(--verde-linha) 50%, transparent); } 100% { box-shadow: 0 6px 20px color-mix(in srgb, var(--verde-linha) 30%, transparent); } }
        .cart-item-professional { display: flex; align-items: center; padding: 25px 30px; background: linear-gradient(135deg, var(--dark-bg-lighter) 0%, var(--dark-bg-lightest) 100%); border-radius: var(--border-radius-lg); border: 1px solid var(--border-color); transition: all 0.2s ease; position: relative; overflow: hidden; width: 100%; margin: 0 auto; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1); }
        .cart-item-professional:hover { transform: translateY(-2px); border-color: var(--accent-color); box-shadow: 0 8px 25px color-mix(in srgb, var(--verde-linha) 15%, transparent); }
        .cart-item-image-container { margin-right: 25px; flex-shrink: 0; }
        .cart-item-img-professional { width: 100px; height: 75px; object-fit: cover; border-radius: var(--border-radius-md); border: 2px solid var(--border-color); }
        .cart-item-details { flex: 1; display: flex; justify-content: space-between; align-items: center; gap: 20px; }
        .cart-item-info-professional { flex: 1; display: flex; justify-content: space-between; align-items: center; gap: 20px; }
        .cart-item-title-professional { color: var(--text-light); margin: 0; font-size: 1.2rem; font-weight: 600; text-align: left; flex: 1; }
        .cart-item-price-professional { color: var(--accent-color); font-weight: 600; font-size: 1.3rem; white-space: nowrap; }
        .remove-item-professional { width: 36px; height: 36px; border: none; background: transparent; color: var(--error-color); border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; opacity: 0.6; font-size: 0.85rem; }
        .remove-item-professional:hover { background: rgba(224, 49, 49, 0.15); border: 1px solid rgba(224, 49, 49, 0.3); transform: scale(1.05); opacity: 1; }
        .cart-summary-fixed { position: fixed; bottom: 0; left: 0; right: 0; background: linear-gradient(135deg, var(--dark-bg-lighter) 0%, var(--dark-bg-lightest) 100%); backdrop-filter: blur(10px); border-top: 2px solid var(--accent-color); padding: 15px 30px; z-index: 500; box-shadow: 0 -6px 25px rgba(0, 0, 0, 0.3); }
        .persuasion-bar { display: flex; justify-content: center; align-items: center; gap: 25px; margin-bottom: 15px; font-size: 0.8rem; color: var(--text-light-muted); flex-wrap: wrap; min-height: 20px; }
        .persuasion-bar span { display: flex; align-items: center; gap: 6px; }
        #savings-indicator { color: var(--success-color); font-weight: 600; }
        .summary-content { max-width: 1400px; margin: 0 auto; display: flex; justify-content: center; align-items: center; }
        .checkout-btn-fixed { display: flex; align-items: center; justify-content: center; min-height: 58px; background: var(--gradiente-verde); border: none; padding: 18px 40px; border-radius: 50px; color: var(--sobre-verde); font-size: 1.1rem; font-weight: 600; cursor: pointer; transition: all 0.2s ease; position: relative; overflow: hidden; min-width: 220px; animation: glow-pulse 2.5s infinite; }
        
        .checkout-btn-fixed .btn-content { display: flex; align-items: center; justify-content: center; gap: 10px; }

        .checkout-btn-fixed:hover { transform: translateY(-2px) scale(1.02); animation-play-state: paused; box-shadow: 0 8px 25px color-mix(in srgb, var(--verde-linha) 50%, transparent); }
        .checkout-btn-fixed.loading .btn-content { visibility: hidden; opacity: 0; }
        .checkout-btn-fixed .spinner { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); opacity: 0; visibility: hidden; transition: opacity 0.2s, visibility 0.2s; }
        .checkout-btn-fixed.loading .spinner { visibility: visible; opacity: 1; }
        .reassurance-bar { text-align: center; margin-top: 10px; color: var(--success-color); font-size: 0.8rem; display: flex; align-items: center; justify-content: center; gap: 8px; font-weight: 500; opacity: 0.9; }
        
        @media (max-width: 768px) {
            .cart-summary-fixed { bottom: var(--bottom-nav-height, 70px); padding: 12px 15px; }
            .cart-items-container { padding: 15px; width: 100%; margin: 0; gap: 15px; }
            #carrinho #cart-items { padding-bottom: 200px; }
            .empty-cart-professional { margin: 30px auto 0; }
            .cart-injected-footer { display: block; max-width: 100%; padding: 30px 15px 0; }
            .cart-item-professional { padding: 18px 20px; }
            .cart-item-img-professional { width: 65px; height: 50px; }
            .cart-item-details { gap: 12px; }
            .cart-item-info-professional { gap: 8px; flex-direction: column; align-items: flex-start; }
            .cart-item-title-professional { font-size: 0.8rem; white-space: normal; }
            .cart-item-price-professional { font-size: 0.95rem; }
            .persuasion-bar { gap: 15px; justify-content: space-around; }
            .checkout-btn-fixed { width: 100%; font-size: 1.15rem; min-height: 56px; }
        }

        @keyframes qr-glow { 0%, 100% { box-shadow: 0 0 15px color-mix(in srgb, var(--verde-linha) 60%, transparent); } 50% { box-shadow: 0 0 25px color-mix(in srgb, var(--verde-linha) 90%, transparent); } }
        #pix-modal .modal-content { background: linear-gradient(135deg, var(--dark-bg-lighter) 0%, var(--dark-bg-lightest) 100%); border: 1px solid var(--border-color); border-radius: var(--border-radius-lg); box-shadow: 0 8px 30px rgba(0,0,0,0.3); max-width: 400px; width: 90%; padding: 0; overflow: hidden; animation: modalFadeIn 0.3s ease; position: relative; }
        #pix-modal .close-modal { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; background: rgba(0,0,0,0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--text-light-muted); cursor: pointer; transition: all 0.2s ease; z-index: 10; border: none; font-size: 1rem; }
        #pix-modal .close-modal:hover { background: var(--error-color); color: var(--text-light); transform: scale(1.1); }
        .pix-header { text-align: center; padding: 20px; border-bottom: 1px solid var(--border-color); }
        .pix-header h3 { font-family: 'Orbitron', sans-serif; margin: 0; font-size: 1.2rem; color: var(--accent-color); display: flex; align-items: center; justify-content: center; gap: 10px; }
        .pix-header h3 i { font-size: 1.5rem; }
        .pix-body { padding: 20px; text-align: center; display: flex; flex-direction: column; gap: 12px; }
        .pix-qrcode-container { padding: 8px; background: rgba(255,255,255,0.95); border-radius: var(--border-radius-md); margin: 0 auto; display: inline-block; animation: qr-glow 2.5s infinite ease-in-out; }
        .qr-code-image { width: 180px; height: 180px; display: block; border-radius: var(--border-radius-sm); }
        .pix-scan-text { font-size: 0.8rem; color: var(--text-light-muted); margin: 0; }
        .pix-separator { display: none; }
        .pix-copy-text { font-size: 0.8rem; color: var(--text-light-muted); margin: 0; }
        .pix-key-container { display: flex; margin: 0; }
        #pix-key-input { flex-grow: 1; background: var(--dark-bg); border: 1px solid var(--border-color); color: var(--text-light); padding: 12px; border-radius: var(--border-radius-md) 0 0 var(--border-radius-md); font-size: 0.8rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .copy-btn { border: none; background: var(--accent-color); color: var(--sobre-verde); padding: 0 15px; cursor: pointer; border-radius: 0 var(--border-radius-md) var(--border-radius-md) 0; transition: background-color 0.2s ease; }
        .copy-btn:hover { background: var(--accent-hover); }
        .copy-btn.copied { background: var(--success-color); }
        
        #status-verificacao {
            display: flex;
            flex-direction: column; 
            align-items: center;
            justify-content: center;
            gap: 10px; 
            padding: 15px; 
            background: rgba(0,0,0,0.2);
            border-radius: var(--border-radius-md);
            color: var(--text-light-muted);
            font-size: 0.9rem;
        }
        
        #pix-modal .pix-loading-overlay {
            position: absolute;
            top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(22, 25, 33, 0.95);
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 10;
            gap: 15px;
            color: var(--text-light-muted);
            border-radius: var(--border-radius-lg);
        }
        #pix-modal .modal-content.loading .pix-loading-overlay {
            display: flex;
        }
        
        .cart-injected-footer {
            display: none;
            padding: 40px 20px 20px;
            margin-top: 20px;
            text-align: center;
            width: 100%;
            max-width: 600px;
            margin-left: auto;
            margin-right: auto;
            border-top: 1px solid var(--border-color);
        }
        .cart-injected-footer .footer-heading {
            font-size: 1rem;
            margin-bottom: 15px;
            color: var(--text-light-muted);
        }
        .cart-injected-footer .social-icons {
            justify-content: center;
            margin-bottom: 20px;
        }
        .cart-injected-footer .social-icon {
            width: 38px;
            height: 38px;
            font-size: 1rem;
        }
        .cart-injected-footer .copyright {
            font-size: 0.8rem;
            color: var(--text-light-muted);
        }
    `;
    
    document.head.appendChild(style);
}

document.addEventListener('DOMContentLoaded', function() {
    injectCartProfessionalStyles();
    
    function hideMainFooter() {
        document.body.classList.add('cart-active');
    }
    
    function showMainFooter() {
        document.body.classList.remove('cart-active');
    }
    
    function checkTabState() {
        const carrinhoContent = document.getElementById('carrinho');
        if (carrinhoContent && carrinhoContent.classList.contains('active')) {
             hideMainFooter();
        } else {
            showMainFooter();
        }
    }
    
    setTimeout(checkTabState, 150);
    const observer = new MutationObserver(checkTabState);
    const carrinhoContent = document.getElementById('carrinho');
    if (carrinhoContent) {
        observer.observe(carrinhoContent, { attributes: true, attributeFilter: ['class'] });
    }
    
    document.querySelectorAll('.header-nav-btn, .bottom-nav-item').forEach(tab => {
        tab.addEventListener('click', function() {
            setTimeout(() => {
                checkTabState();
                if (this.dataset.tab === 'carrinho') {
                    atualizarCarrinho();
                }
            }, 50);
        });
    });
});
