(function (global) {
    'use strict';
    if (global.SkullMotion) return;

    // Bloqueia as ações nativas sobre imagens, sem interceptar a navegação da
    // galeria, a seleção de texto ou a cópia do código Pix.
    const imageStyle = document.createElement('style');
    imageStyle.textContent = 'img{-webkit-touch-callout:none;-webkit-user-drag:none;-webkit-user-select:none;user-select:none}';
    document.head.appendChild(imageStyle);
    const imageTarget = event => event.target.closest?.('img, picture, a[href$=".png" i], a[href$=".jpg" i], a[href$=".webp" i], a[href$=".gif" i]');
    const preventImageAction = event => {
        if (imageTarget(event)) event.preventDefault();
    };
    for (const type of ['dragstart','auxclick']) document.addEventListener(type,preventImageAction,true);
    document.addEventListener('click',event=>{
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.target.closest?.('a[href] img')) preventImageAction(event);
    },true);
    // Desestímulo visual. A autorização de cada operação pertence ao servidor.
    const editavel = alvo => alvo.isContentEditable || alvo.closest?.('input,textarea,select,[role="textbox"]');
    document.addEventListener('contextmenu',event=>{
        if (!editavel(event.target) && (imageTarget(event) || !global.getSelection()?.toString())) event.preventDefault();
    },true);
    document.addEventListener('keydown',event=>{
        if (event.isComposing || event.getModifierState?.('AltGraph')) return;
        const key = event.key?.toLowerCase();
        const comando = event.ctrlKey || event.metaKey;
        if (key === 'f12' || (comando && (event.shiftKey || (event.metaKey && event.altKey)) &&
            ['i','j','c'].includes(key)) || (comando && !editavel(event.target) && ['s','u'].includes(key))) {
            event.preventDefault();
        }
    },true);
    document.addEventListener('copy',event=>{
        const selection=global.getSelection();
        if (event.target.closest?.('input,textarea,[contenteditable]')) return;
        if (imageTarget(event) || (selection?.rangeCount && !selection.isCollapsed &&
            selection.getRangeAt(0).cloneContents().querySelector('img'))) {
            if (selection?.toString()) event.clipboardData?.setData('text/plain',selection.toString());
            event.preventDefault();
        }
    },true);

    const hover = matchMedia('(hover: hover) and (pointer: fine)');
    const updatePointer = () => document.documentElement.classList.toggle('has-hover', hover.matches);
    updatePointer();
    hover.addEventListener('change', updatePointer);

    function removeHint(element) {
        if (!element.hasAttribute('title')) return;
        const label = element.getAttribute('title');
        if (label && !element.hasAttribute('aria-label')) element.setAttribute('aria-label', label);
        element.removeAttribute('title');
    }
    function removeHints(root) {
        if (root.nodeType !== 1) return;
        removeHint(root);
        root.querySelectorAll('[title]').forEach(removeHint);
    }
    function initHints() {
        removeHints(document.body);
        new MutationObserver(records => {
            records.forEach(record => {
                if (record.type === 'attributes') removeHint(record.target);
                else record.addedNodes.forEach(removeHints);
            });
        }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['title'] });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHints, { once: true });
    else initHints();

    function getViewport() {
        const viewport = global.visualViewport;
        let top = viewport?.offsetTop || 0;
        let left = viewport?.offsetLeft || 0;
        let bottom = top + (viewport?.height || global.innerHeight);
        let right = left + (viewport?.width || global.innerWidth);
        const header = document.getElementById('site-header')?.getBoundingClientRect();
        const nav = document.getElementById('bottom-nav')?.getBoundingClientRect();
        if (header?.height && header.bottom > top && header.top < bottom) top = Math.max(top, header.bottom);
        if (nav?.height && nav.top < bottom && nav.bottom > top) bottom = Math.min(bottom, nav.top);
        try {
            const frame = global.frameElement;
            if (frame && global.parent.SkullMotion) {
                const parent = global.parent.SkullMotion.getViewport();
                const rect = frame.getBoundingClientRect();
                top = Math.max(top, parent.top - rect.top - frame.clientTop);
                bottom = Math.min(bottom, parent.bottom - rect.top - frame.clientTop);
                left = Math.max(left, parent.left - rect.left - frame.clientLeft);
                right = Math.min(right, parent.right - rect.left - frame.clientLeft);
            }
        } catch (_) {}
        return { top, bottom, left, right, width: right - left, height: bottom - top };
    }

    function layoutRect(card, rect) {
        const transform = getComputedStyle(card).transform;
        let x = 0, y = 0;
        if (transform !== 'none') {
            const values = transform.slice(transform.indexOf('(') + 1, -1).split(',').map(Number);
            x = values.length === 16 ? values[12] : values[4];
            y = values.length === 16 ? values[13] : values[5];
        }
        return { top: rect.top - (y || 0), bottom: rect.bottom - (y || 0), left: rect.left - (x || 0), right: rect.right - (x || 0), height: rect.height, width: rect.width };
    }

    function createCardFocus(options) {
        let root = null, dirty = true, frame = 0, focused = null;
        const nearby = new Set(), cards = new Set();
        const className = options.className || 'center-focus';
        const removers = [];
        const movingHeaders = new Set();
        function listen(target, name, fn, settings) {
            target?.addEventListener(name, fn, settings);
            removers.push(() => target?.removeEventListener(name, fn, settings));
        }
        function schedule() {
            if (!frame) frame = requestAnimationFrame(update);
        }
        function refresh() { dirty = true; schedule(); }
        function trackHeader(header) {
            if (!header) return;
            listen(header, 'transitionrun', event => {
                if (event.target === header && event.propertyName === 'transform') { movingHeaders.add(header); schedule(); }
            });
            for (const name of ['transitionend', 'transitioncancel']) listen(header, name, event => {
                if (event.target === header && event.propertyName === 'transform') { movingHeaders.delete(header); schedule(); }
            });
            if (header.getAnimations?.().some(animation => animation.transitionProperty === 'transform' && animation.playState === 'running')) movingHeaders.add(header);
        }
        function commit(next) {
            if (next === focused) return;
            if (next) {
                next.classList.add(className);
                next.querySelector('.gallery-icon')?.classList.add('auto-show');
            }
            if (focused) {
                focused.classList.remove(className);
                focused.querySelector('.gallery-icon')?.classList.remove('auto-show');
            }
            focused = next;
        }
        const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting && root?.contains(entry.target)) nearby.add(entry.target);
                else nearby.delete(entry.target);
            });
            schedule();
        }, { rootMargin: '100% 0px' }) : null;
        const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
        const containsCard = node => node.nodeType === 1 &&
            (cards.has(node) || node.matches(options.selector) || node.querySelector(options.selector));
        const mutation = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === 'childList') {
                    if ([...record.addedNodes,...record.removedNodes].some(containsCard)) return refresh();
                    // Uma troca de preço ou texto pode mover vizinhos, sem trocar os cartões.
                    schedule();
                } else if (record.target.classList.contains('filter-hidden') !==
                    String(record.oldValue || '').split(/\s+/).includes('filter-hidden')) schedule();
            }
        });
        function update() {
            frame = 0;
            const mobile = global.innerWidth <= 768 || !hover.matches;
            const nextRoot = mobile ? options.getRoot() : null;
            if (nextRoot !== root || dirty) {
                dirty = false;
                mutation.disconnect();
                if (root) resize?.unobserve(root);
                root = nextRoot;
                const next = new Set(root?.querySelectorAll(options.selector));
                for (const card of cards) if (!next.has(card)) {
                    observer?.unobserve(card);
                    nearby.delete(card);
                    cards.delete(card);
                }
                for (const card of next) if (!cards.has(card)) {
                    cards.add(card);
                    observer?.observe(card);
                }
                if (root) {
                    resize?.observe(root);
                    mutation.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
                }
            }
            if (!root) { commit(null); return; }
            if (document.hidden || document.body.classList.contains('no-scroll')) return;
            try { if (global.frameElement && global.parent.document.body.classList.contains('no-scroll')) return; } catch (_) {}
            const viewport = getViewport();
            if (viewport.height <= 0 || viewport.width <= 0) return;
            // O observador atualiza a vizinhança inclusive em saltos grandes.
            const candidates = observer ? nearby : cards;
            let best = null, bestScore = Infinity, currentScore = Infinity, oversized = null, oversizedScore = Infinity;
            candidates.forEach(card => {
                if (!card.isConnected || card.classList.contains('filter-hidden')) return;
                const visual = card.getBoundingClientRect();
                if (!visual.width || !visual.height || visual.bottom < viewport.top - 12 || visual.top > viewport.bottom + 12) return;
                const rect = layoutRect(card, visual);
                const score = Math.abs((rect.top + rect.bottom - viewport.top - viewport.bottom) / 2) + Math.abs((rect.left + rect.right - viewport.left - viewport.right) / 2) * 0.2;
                const complete = rect.top >= viewport.top - 0.5 && rect.bottom <= viewport.bottom + 0.5 && rect.left >= viewport.left - 0.5 && rect.right <= viewport.right + 0.5;
                if (complete) {
                    if (score < bestScore) { best = card; bestScore = score; }
                    if (card === focused) currentScore = score;
                } else if (rect.height > viewport.height && Math.min(rect.bottom, viewport.bottom) - Math.max(rect.top, viewport.top) >= viewport.height * 0.8 && score < oversizedScore) {
                    oversized = card; oversizedScore = score;
                }
            });
            const previousValid = focused?.isConnected && root.contains(focused) && !focused.classList.contains('filter-hidden');
            const next = best ? (previousValid && currentScore <= bestScore + 24 ? focused : best) : (previousValid ? focused : oversized);
            commit(next || null);
            movingHeaders.forEach(header => {
                if (!header.isConnected || !header.getAnimations?.().some(animation => animation.transitionProperty === 'transform' && animation.playState === 'running')) movingHeaders.delete(header);
            });
            if (movingHeaders.size) schedule();
        }
        listen(global, 'scroll', schedule, { capture: true, passive: true });
        listen(global, 'resize', refresh, { passive: true });
        listen(hover, 'change', refresh);
        listen(global, 'pageshow', refresh);
        listen(global.visualViewport, 'resize', schedule, { passive: true });
        listen(global.visualViewport, 'scroll', schedule, { passive: true });
        listen(document, 'load', schedule, true);
        listen(document, 'visibilitychange', refresh);
        function layoutSettled(event) {
            if (root && event.target instanceof Element && event.target.contains(root)) schedule();
        }
        listen(document, 'animationend', layoutSettled, true);
        listen(document, 'transitionend', layoutSettled, true);
        const bodyObserver = new MutationObserver(schedule);
        bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        resize?.observe(document.body);
        for (const id of ['site-header', 'bottom-nav']) {
            const element = document.getElementById(id);
            if (element) resize?.observe(element);
            trackHeader(element);
        }
        try {
            if (global.frameElement) {
                listen(global.parent, 'scroll', schedule, { capture: true, passive: true });
                listen(global.parent, 'resize', refresh, { passive: true });
                trackHeader(global.parent.document.getElementById('site-header'));
                const parentObserver = new MutationObserver(refresh);
                let ancestor = global.frameElement;
                while (ancestor) {
                    parentObserver.observe(ancestor, { attributes: true, attributeFilter: ['class', 'style'] });
                    ancestor = ancestor.parentElement;
                }
                removers.push(() => parentObserver.disconnect());
            }
        } catch (_) {}
        document.fonts?.ready.then(schedule);
        refresh();
        return { refresh, schedule, getFocused: () => focused, destroy() {
            cancelAnimationFrame(frame); observer?.disconnect(); resize?.disconnect(); mutation.disconnect(); bodyObserver.disconnect();
            removers.forEach(remove => remove()); commit(null);
        } };
    }
    function getDuration() {
        const value = getComputedStyle(document.documentElement).getPropertyValue('--ui-motion-duration').trim();
        return (parseFloat(value) || 0) * (value.endsWith('ms') ? 1 : 1000);
    }
    global.SkullMotion = { createCardFocus, getViewport, getDuration };
})(window);;
document.addEventListener('DOMContentLoaded', function() {
    window.landingCardFocus = SkullMotion.createCardFocus({
        getRoot: () => document.body,
        selector: '.benefit-card,.step-card,.audience-card,.menu-item,.wintrax-advantage-item,.advantage-item,.feature-card,.feedback-item,.system-gallery-item,.system-feature-card,.faq-item,.comparison-table tr',
        className: 'centered-active'
    });

    // =================================================================================
    // LÓGICA DA GALERIA - ENVIA MENSAGEM PARA A PÁGINA PAI
    // =================================================================================

    /**
     * Em vez de tentar abrir o lightbox diretamente (o que falha por causa do iframe),
     * esta função agora coleta as imagens e o índice inicial e envia uma mensagem
     * para a janela pai (index.html), que é responsável por abrir o modal.
     */
    function openUnifiedLightbox(images, startIndex) {
        // As imagens são enviadas com o caminho relativo à landing page
        const message = {
            type: 'openLightbox',
            images: images,
            startIndex: startIndex
        };
        // Envia a mensagem para a página que contém o iframe
        window.parent.postMessage(message, '*');
    }

    // =================================================================================
    // POPULAÇÃO DINÂMICA DAS GALERIAS
    // =================================================================================

    const feedbacksGrid = document.getElementById('feedbacks-grid');
    const feedbacks = [
        { image: '../img/feeds/feed1.png', alt: 'Feedback de usuário mostrando sistema ultra-rápido' },
        { image: '../img/feeds/feed2.png', alt: 'Feedback de usuário sobre instalação em apenas 3 minutos' },
        { image: '../img/feeds/feed3.png', alt: 'Feedback de usuário relatando zero travamentos com nosso sistema' },
        { image: '../img/feeds/feed2.png', alt: 'Feedback de usuário sobre revitalização de PC antigo' },
        { image: '../img/feeds/feed2.png', alt: 'Feedback de gamer relatando melhoria de FPS com nosso sistema' }
    ];

    if (feedbacksGrid) {
        feedbacksGrid.innerHTML = '';
        const fragment = document.createDocumentFragment();
        feedbacks.forEach((feedback, index) => {
            const feedbackItem = document.createElement('div');
            feedbackItem.className = 'feedback-item';
            const img = document.createElement('img');
            img.src = feedback.image;
            img.alt = feedback.alt;
            img.className = 'feedback-image';
            img.loading = 'lazy';
            img.decoding = 'async';
            feedbackItem.addEventListener('click', () => openUnifiedLightbox(feedbacks, index));
            feedbackItem.appendChild(img);
            fragment.appendChild(feedbackItem);
        });
        feedbacksGrid.appendChild(fragment);
    }

    const systemGallery = document.getElementById('system-gallery');
    const systemImages = [
        { image: '../img/sistema/detalhes1.png', alt: 'Interface otimizada do Sistema FURY' },
        { image: '../img/sistema/detalhes2.png', alt: 'Painel de controle simplificado do FURY' },
        { image: '../img/sistema/detalhes3.png', alt: 'Ferramentas exclusivas do Sistema FURY' },
        { image: '../img/sistema/detalhes4.png', alt: 'Desempenho superior do Sistema FURY' }
    ];

    if (systemGallery) {
        systemGallery.innerHTML = '';
        const fragment = document.createDocumentFragment();
        systemImages.forEach((imgData, index) => {
            const galleryItem = document.createElement('div');
            galleryItem.className = 'system-gallery-item';
            const imgEl = document.createElement('img');
            imgEl.src = imgData.image;
            imgEl.alt = imgData.alt;
            imgEl.className = 'system-gallery-image';
            imgEl.loading = 'lazy';
            imgEl.decoding = 'async';
            galleryItem.addEventListener('click', () => openUnifiedLightbox(systemImages, index));
            galleryItem.appendChild(imgEl);
            fragment.appendChild(galleryItem);
        });
        systemGallery.appendChild(fragment);
    }

    // =================================================================================
    // LÓGICA DE UI E ANIMAÇÕES
    // =================================================================================

    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach((item) => {
        const question = item.querySelector('.faq-question');
        question.addEventListener('click', () => {
            item.classList.toggle('active');
        });
    });
    
    const featureCards = document.querySelectorAll('.feature-card');
    featureCards.forEach(card => {
        const header = card.querySelector('.feature-header');
        if (header) {
            header.addEventListener('click', () => {
                card.classList.toggle('active');
            });
        }
    });

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            if (this.getAttribute('href') !== "#") {
                e.preventDefault();
                const targetId = this.getAttribute('href');
                const targetElement = document.querySelector(targetId);
                if (targetElement) {
                    const targetPosition = targetElement.getBoundingClientRect().top + window.scrollY - 70;
                    window.scrollTo({ top: targetPosition, behavior: 'smooth' });
                }
            }
        });
    });

    const fadeElements = document.querySelectorAll('.fade-in');
    if (fadeElements.length > 0) {
        if ('IntersectionObserver' in window) {
            const fadeObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('active');
                        observer.unobserve(entry.target);
                    }
                });
            }, { rootMargin: '0px 0px -15% 0px' });
            fadeElements.forEach(el => fadeObserver.observe(el));
        } else {
            const checkFadeElements = () => {
                const triggerBottom = window.innerHeight * 0.8;
                fadeElements.forEach(element => {
                    if (element.getBoundingClientRect().top < triggerBottom) {
                        element.classList.add('active');
                    }
                });
            };
            window.addEventListener('scroll', checkFadeElements, { passive: true });
            checkFadeElements();
        }
    }
});

// =================================================================================
// SCRIPT DE COMUNICAÇÃO COM IFRAME (PÁGINA PAI)
// =================================================================================

(function() {
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    let lastHeight = 0;

    function sendHeight() {
        const newHeight = document.body.scrollHeight;
        if (Math.abs(newHeight - lastHeight) > 1) {
            lastHeight = newHeight;
            if (window.parent) {
                window.parent.postMessage({ type: 'iframeResize', height: newHeight }, '*');
            }
        }
    }

    const debouncedSendHeight = debounce(sendHeight, 150);

    window.addEventListener('load', sendHeight);

    if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(debouncedSendHeight);
        observer.observe(document.body);
    } else {
        window.addEventListener('resize', debouncedSendHeight);
        document.addEventListener('load', debouncedSendHeight, true);
    }
})();;