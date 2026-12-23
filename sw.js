'use strict';

// Skull Legion Service Worker — Cache de imagens do Drive com renovação sob demanda + 0ms em bundles com hash
// Bypass absoluto (100% intocado) em Google Apps Script, GViz, Mercado Pago e localhost.

const CACHE_NAME = 'skull-store-1798056494861';
const IMAGE_PREFIX = 'skull-store-images-';
const CACHE_IMAGES = IMAGE_PREFIX + 'persistent-v1';
const DAY = 86400000;
const MAX_IMAGE_AGE = 30 * DAY;
const MAX_IMAGES = 256;
const MAX_IMAGE_BYTES = 96 * 1024 * 1024;
// Sem pacote embarcado. O índice vazio preserva a compatibilidade com instalações antigas.
const publicGallery = {};
const galleryRoot = null;

function galleryFile(key) {
  const match = /=(s0|w(100|160|200|360)-rw)(?=\?|$)/.exec(key);
  if (!match) return;
  const entry = publicGallery[key.replace(match[0],'')];
  if (!entry) return;
  if (!match[2]) return entry[0];
  const origem=entry.at(-1)?.origem;
  if (entry.includes(Number(match[2]))) return (origem ? origem+'.png' : entry[0])+'.'+match[2]+'.jpg';
}

// Por aba, sobrepor a latência do próximo pedido ao fim da foto atual.
// O cache persistente e as miniaturas não passam por esta fila.
const transferenciasGaleria = new Map();
async function reservarOriginal(cliente) {
  const anterior = transferenciasGaleria.get(cliente);
  let liberar;
  const vez = new Promise(resolve=>{ liberar=resolve; });
  transferenciasGaleria.set(cliente,vez);
  await anterior;
  return ()=>{
    if (transferenciasGaleria.get(cliente)===vez) transferenciasGaleria.delete(cliente);
    liberar();
  };
}

async function lerOriginal(res, liberar, inicio) {
  const tamanho = Number(res.headers.get('content-length'));
  if (!res.body?.getReader || !Number.isSafeInteger(tamanho) || tamanho<=0 ||
      tamanho>12*1024*1024 || res.headers.has('content-encoding')) return res.arrayBuffer();
  const leitor = res.body.getReader();
  const bytes = new Uint8Array(tamanho);
  const primeiro = performance.now();
  const latencia = Math.min(200,Math.max(20,primeiro-inicio));
  let recebidos = 0, liberada = false;
  for (;;) {
    const {done,value} = await leitor.read();
    if (done) break;
    bytes.set(value,recebidos);
    recebidos += value.length;
    const tempo = performance.now()-primeiro;
    if (!liberada && tempo>=30 && tamanho-recebidos <= recebidos*latencia/tempo) {
      liberar();
      liberada = true;
    }
  }
  if (recebidos!==tamanho) throw new Error('Transferência incompleta');
  return bytes.buffer;
}

async function digestImagem(bytes) {
  const digest = await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}

async function publishedImage(cache,key,cliente) {
  const file=galleryFile(key);
  // Uma substituição detectada no Drive invalida todas as variantes publicadas.
  if (!file || await cache.match(revisionKey(key))) return;
  // A fila da interface já limita os destinos pedidos. Fotos pequenas podem
  // compartilhar a latência, mas devem aguardar a prioridade de uma foto grande.
  let liberar;
  if (cliente && /=s0(?:\?|$)/.test(key)) {
    const meta=publicGallery[key.replace(/=s0(?=\?|$)/,'')]?.at(-1);
    if (meta?.bytes<=192*1024) await transferenciasGaleria.get(cliente);
    else liberar=await reservarOriginal(cliente);
  }
  try {
    const inicio=performance.now();
    if (!galleryRoot) return;
    const url=new URL(galleryRoot+file, SW_SCOPE_URL);
    const res=await fetch(url,{credentials:'omit',redirect:'error',cache:'force-cache',
      priority: /=s0(?:\?|$)/.test(key) ? 'high' : 'low',
      signal:AbortSignal.timeout?.(6000)});
    if(res.ok && /^image\/(jpeg|png|webp)\b/i.test(res.headers.get('content-type')||'')){
      // Validar no próprio buffer recebido, sem reler o arquivo inteiro de um Blob.
      const bytes=liberar ? await lerOriginal(res,liberar,inicio) : await res.arrayBuffer();
      liberar?.();
      if (!bytes.byteLength) return;
      const headers={'content-type':res.headers.get('content-type'),'x-sw-gallery':file};
      if (/=s0(?:\?|$)/.test(key)) {
        if (!file.startsWith(await digestImagem(bytes)+'.')) return;
        const origem=publicGallery[key.replace(/=s0(?=\?|$)/,'')]?.at(-1)?.origem;
        if (origem) headers['x-sw-original-hash']=origem;
      }
      return new Response(bytes,{headers});
    }
  } catch { /* Se o Pages não entregar, usar o caminho normal do Drive. */ }
  finally { liberar?.(); }
}

const BYPASS_HOSTS = ['localhost', '127.0.0.1', '::1'];
const BACKEND_DOMAINS = [
  'docs.google.com',
  'script.google.com',
  'script.googleusercontent.com',
  'sdk.mercadopago.com',
  'api.mercadopago.com',
];
const PRODUCT_IMAGE_HOSTS = new Set([
  'lh3.googleusercontent.com',
  'lh4.googleusercontent.com',
  'lh5.googleusercontent.com',
  'lh6.googleusercontent.com',
]);

const SW_SCOPE_URL = self.registration ? self.registration.scope : new URL('./', self.location.href).href;
const APP_SHELL_URL = SW_SCOPE_URL;
const CORE_ASSETS = ['', 'assets/manifest.json'].map(p => new URL(p, SW_SCOPE_URL).href);

function isProductImageUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl, SW_SCOPE_URL);
    return parsed.protocol === 'https:' && PRODUCT_IMAGE_HOSTS.has(parsed.hostname) && parsed.pathname.startsWith('/d/');
  } catch (e) {
    return false;
  }
}

function offlineHtmlResponse() {
  return new Response(
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0c0f15"><title>Skull Legion — Offline</title></head><body style="margin:0;background:#07090d;color:#f1f3f5;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px"><main><h1 style="font-size:18px;margin:0 0 8px;color:#65edc1">Skull Legion</h1><p style="margin:0;color:#adb5bd">Sem conexão no momento. Tente novamente em instantes.</p></main></body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

async function getAppShellFallback() {
  const cached = (await caches.match(APP_SHELL_URL)) || (await caches.match(new URL('index.html', SW_SCOPE_URL).href));
  return cached || offlineHtmlResponse();
}

function fallbackImageResponse() {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><rect width="100%" height="100%" fill="#0c0f15"/><text x="50%" y="50%" font-family="sans-serif" font-size="18" fill="#6c757d" text-anchor="middle" dominant-baseline="middle">Imagem indisponível</text></svg>';
  return new Response(svg, { status: 200, headers: { 'Content-Type': 'image/svg+xml' } });
}

// Cache por URL (inclusive tamanho e versão manual). Só uma interação pode renovar uma entrada.
const imageRequests = new Map();
const retiredRequests = new Set();
// Agrupar eventos de carga/visibilidade da mesma renderização, inclusive entre abas.
const recentAttempts = new Map();
const FIRST_DISPLAY_MS = 3000;
function rememberAttempt(key) {
  recentAttempts.delete(key);
  recentAttempts.set(key,{at:Date.now()});
  if (recentAttempts.size > MAX_IMAGES) recentAttempts.delete(recentAttempts.keys().next().value);
}
const waiting = [];
let originaisExtras = 0;
let previasExtras = 0;
// Uma aba só pode retirar seu próprio interesse em revalidações ainda na fila.
const batches = new Set();
const requiredImages = new Set();
let active = 0;
let pauseUntil = 0;
function pausarPorLimite(res) {
  const retry=res.headers.get('Retry-After');
  const ate=retry && !/^\d+$/.test(retry) ? Date.parse(retry) : Date.now()+Number(retry)*1000;
  pauseUntil=Math.max(pauseUntil,Date.now()+15000,ate || 0);
}

function releaseImages(client, urls) {
  if (!client) return;
  for (const batch of batches) {
    if (batch.id !== client.id) continue;
    if (!urls) batch.keys.clear();
    else for (const key of urls) batch.keys.delete(key);
  }
}

function distribuirImagens() {
  // Cada conclusão libera a vaga para outra entrada elegível, inclusive nas
  // quatro vagas de prévias. Reservar uma vaga para o original selecionado.
  for (let i=0; i<waiting.length;) {
    const {key,resolve,original} = waiting[i];
    const direta = requiredImages.has(key);
    let liberar;
    if (direta && original && !originaisExtras) {
      originaisExtras++;
      liberar = ()=>originaisExtras--;
    } else if (direta && /=w\d+-rw(?:\?|$)/.test(key) && previasExtras<4) {
      previasExtras++;
      liberar = ()=>previasExtras--;
    } else if (active<2) {
      active++;
      liberar = ()=>active--;
    } else { i++; continue; }
    waiting.splice(i,1);
    resolve(liberar);
  }
}

async function withImageSlot(key, task) {
  const original = /=s0(?:\?|$)/.test(key);
  const liberar = await new Promise(resolve => {
    const priority = !requiredImages.has(key) ? 0 : original ? 3 :
      /=w(?:100|160|200)-rw(?:\?|$)/.test(key) ? 2 : 1;
    const index = waiting.findIndex(item => item.priority < priority);
    waiting.splice(index < 0 ? waiting.length : index,0,{priority,resolve,original,key});
    distribuirImagens();
  });
  // A gravação no disco não ocupa uma vaga de transferência.
  let livre = false;
  const concluir = () => {
    if (livre) return;
    livre = true;
    liberar();
    distribuirImagens();
  };
  try {
    return await task(concluir);
  } finally {
    concluir();
  }
}

function imageKey(raw) {
  const url = new URL(raw);
  url.searchParams.delete('__skimg');
  return url.href;
}

// A revisão pertence ao arquivo. Cada largura conserva os próprios bytes e a versão manual.
function revisionKey(key) {
  const url = new URL(key);
  const id = url.pathname.slice(3).split('=')[0];
  return new URL('./__image_revision/' + encodeURIComponent(id) + url.search, SW_SCOPE_URL).href;
}

// Serializar só as alterações locais. As consultas ao Drive ficam fora da fila.
const revisionPrefix = new URL('./__image_revision/', SW_SCOPE_URL).href;
const indexKey = new URL('./__image_index/v1', SW_SCOPE_URL).href;
let imageWrites = Promise.resolve();
let imageIndex;
function writeImages(fn) {
  const job = imageWrites.then(fn);
  imageWrites = job.catch(() => { imageIndex = null; });
  return job;
}

function imageDate(response) {
  return Number(response?.headers.get('x-sw-cached-at')) || 0;
}

async function rebuildIndex(cache) {
  const entries = new Map();
  const revisions = [];
  for (const request of await cache.keys()) {
    const key = request.url;
    if (key.startsWith(revisionPrefix)) revisions.push(key);
    if (!isProductImageUrl(key)) continue;
    const hit = await cache.match(request);
    if (!hit) continue;
    const date = imageDate(hit);
    const size = Number(hit.headers.get('x-sw-bytes')) || (await hit.blob()).size;
    if (date && size && hit.headers.get('content-type')?.startsWith('image/')) {
      entries.set(key,{date,size});
    } else await cache.delete(request);
  }
  const used = new Set([...entries.keys()].map(revisionKey));
  for (const key of revisions) if (!used.has(key)) await cache.delete(key);
  return {entries,checked:Date.now()};
}

async function loadIndex(cache) {
  if (imageIndex) return imageIndex;
  const hit = await cache.match(indexKey);
  if (hit) {
    try {
      const {entries,checked} = await hit.json();
      if (Number.isFinite(checked) && Array.isArray(entries) && entries.every(([url,info])=>
          isProductImageUrl(url) && Number.isFinite(info.date) && info.size>0 && Number.isFinite(info.size)))
        return imageIndex = {entries:new Map(entries),checked};
    } catch { /* Reconstruir pelos registros efetivamente armazenados. */ }
  }
  return imageIndex = await rebuildIndex(cache);
}

async function trimImages(cache, index, obsolete, replaced) {
  const {entries} = index;
  const now = Date.now();
  let bytes = 0;
  const revisions = new Set();
  const recent = [...entries].sort((a,b)=>b[1].date-a[1].date);
  let count = 0;
  for (const [key,{date,size}] of recent) {
    const retired = obsolete?.has(revisionKey(key));
    const remove = (replaced && date < replaced.started && revisionKey(key) === replaced.revision) ||
      now-date >= MAX_IMAGE_AGE || count >= MAX_IMAGES || bytes+size > MAX_IMAGE_BYTES;
    if (retired || (remove && !imageRequests.has(key))) {
      await cache.delete(key);
      entries.delete(key);
      recentAttempts.delete(key);
      revisions.add(revisionKey(key));
    } else {
      bytes += size;
      count++;
    }
  }
  if (revisions.size) {
    for (const key of entries.keys()) revisions.delete(revisionKey(key));
    for (const key of revisions) await cache.delete(key);
  }
  await cache.put(indexKey,new Response(JSON.stringify({checked:index.checked,entries:[...entries]})));
}

async function maintainImages(cache, obsolete) {
  if (!obsolete && imageIndex && Date.now()-imageIndex.checked < DAY) return;
  if (obsolete) {
    for (const key of imageRequests.keys()) if (obsolete.has(revisionKey(key))) retiredRequests.add(key);
  }
  await writeImages(async()=>{
    let index = await loadIndex(cache);
    if (Date.now()-index.checked >= DAY) index = imageIndex = await rebuildIndex(cache);
    else if (!obsolete) return;
    await trimImages(cache,index,obsolete);
  });
}

async function migrateImages(keys) {
  const cache = await caches.open(CACHE_IMAGES);
  for (const name of keys) {
    if (!name.startsWith(IMAGE_PREFIX) || name.startsWith(IMAGE_PREFIX+'persistent-')) continue;
    const old = await caches.open(name);
    try {
      for (const request of await old.keys()) {
        const key = request.url;
        if (!isProductImageUrl(key) && !key.startsWith(revisionPrefix)) continue;
        const hit = await old.match(request);
        if (!hit) continue;
        const current = await cache.match(key);
        if (key.startsWith(revisionPrefix)) {
          const date = Number(await hit.text());
          if (date > (current ? Number(await current.text()) : 0)) await cache.put(key,new Response(String(date)));
        } else if (imageDate(hit) > imageDate(current) && Date.now()-imageDate(hit) < MAX_IMAGE_AGE &&
                   hit.headers.get('content-type')?.startsWith('image/')) {
          const blob = await hit.blob();
          if (!blob.size || blob.size > MAX_IMAGE_BYTES) continue;
          if (typeof createImageBitmap === 'function') {
            try { (await createImageBitmap(blob)).close(); } catch { continue; }
          }
          const headers = new Headers(hit.headers);
          headers.set('x-sw-bytes',String(blob.size));
          await cache.put(key,new Response(blob,{headers}));
        }
      }
      await caches.delete(name);
    } catch { /* Lote incompleto: conservar a origem para a próxima ativação. */ }
  }
  imageIndex = await rebuildIndex(cache);
  await trimImages(cache,imageIndex);
}

async function publishImageChange(cache, key, version, started) {
  await cache.put(revisionKey(key), new Response(String(started)));
  const clients = await self.clients.matchAll({type: 'window'});
  for (const client of clients) {
    const requests = [...batches].filter(batch => batch.id === client.id && batch.keys.has(key));
    // WindowClient pode estar atrasado. A página decide por document.hidden, Pix e visibilidade da foto.
    client.postMessage({type: 'PRODUCT_IMAGE_CHANGED', key, version});
    for (const batch of requests) batch.sent.set(key,version);
  }
}

// Ler o corpo local uma única vez, sem clonar o fluxo nem materializar dois
// ArrayBuffers do tamanho do original. Interromper ao primeiro byte diferente.
async function imageDiffers(cached, blob) {
  const size = Number(cached.headers.get('x-sw-bytes'));
  if (size > 0 && size !== blob.size) return true;
  if (!cached.body) return true;
  const reader = cached.body.getReader();
  let offset = 0, finished = false;
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) {
        finished = true;
        return offset !== blob.size;
      }
      if (offset + value.length > blob.size) return true;
      for (let i=0; i<value.length; i+=65536) {
        const length = Math.min(65536,value.length-i);
        const next = new Uint8Array(await blob.slice(offset,offset+length).arrayBuffer());
        for (let j=0; j<length; j++) if (value[i+j] !== next[j]) return true;
        offset += length;
      }
    }
  } finally {
    if (!finished) await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}

// Contingência pública. Nunca enviar cookies, links de download ou dados de conta.
// Compartilhar uma leitura entre tamanhos e abas durante falhas do provedor.
const reservas = new Map();
let suspenderReserva = 0;
async function lerReserva(fonte) {
  const id = await digestImagem(new TextEncoder().encode(fonte));
  const consulta = "select B,C,D where A = 'k"+id+"' order by C";
  const r = await fetch('https://docs.google.com/spreadsheets/d/1SK1dlBlyMNOFkaggLTkiqSBoDAq9OCSkSy2AOmv2LcY/gviz/tq?tqx=out:json&headers=1&tq='+encodeURIComponent(consulta),
    {credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5500)});
  if (!r.ok) throw Error('Reserva indisponível');
  const raw = await r.text();
  if (raw.length>4500000) return;
  const rows = JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1)).table.rows;
  if (!rows.length || rows.length>117) return;
  const hash = rows[0].c[0].v;
  if (!/^h[a-f0-9]{64}$/.test(hash)) return;
  const partes=[];
  for (const {c} of rows) {
    if (c[0].v!==hash || c[1].v!==partes.length || !/^b[A-Za-z0-9+/]+={0,2}$/.test(c[2].v)) return;
    partes.push(c[2].v.slice(1));
  }
  const texto=atob(partes.join(''));
  const bytes=new Uint8Array(texto.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=texto.charCodeAt(i);
  if ('h'+await digestImagem(bytes)!==hash) return;
  const tipo=texto.startsWith('\xff\xd8\xff')?'image/jpeg':
      texto.startsWith('\x89PNG\r\n\x1a\n')?'image/png':
      texto.startsWith('RIFF')&&texto.slice(8,12)==='WEBP'?'image/webp':'';
  if (!tipo) return;
  const blob=new Blob([bytes],{type:tipo});
  (await createImageBitmap(blob,{resizeWidth:1,resizeHeight:1})).close();
  return blob;
}
async function imagemReserva(cache,key) {
  if (galleryRoot || Date.now()<suspenderReserva || self.navigator.onLine===false ||
      !/^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]{10,150}=(?:s0|w\d+-rw)(?:\?v=[\w-]+)?$/.test(key)) return;
  const fonte=key.replace(/=(?:s0|w\d+-rw)(?=\?|$)/,'');
  // Uma revisão mais recente já detectada pelo worker tem precedência.
  if (await cache.match(revisionKey(key))) return;
  const original=fonte.replace(/(?=\?|$)/,'=s0');
  const local=await cache.match(original);
  if (local) return local;
  let tarefa=reservas.get(fonte);
  if (!tarefa) {
    tarefa=lerReserva(fonte).catch(()=>{suspenderReserva=Date.now()+30000;});
    reservas.set(fonte,tarefa);
    if (reservas.size>8) reservas.delete(reservas.keys().next().value);
    setTimeout(()=>{if(reservas.get(fonte)===tarefa)reservas.delete(fonte);},30000);
  }
  const blob=await tarefa;
  if (!blob || retiredRequests.has(key) || await cache.match(revisionKey(key))) return;
  const agora=Date.now();
  const headers={'Content-Type':blob.type,'x-legion-reserva':'1',
    'x-sw-cached-at':String(agora),'x-sw-bytes':String(blob.size)};
  // Persistir apenas o original, na mesma cota e política de descarte do restante da loja.
  try {
    await writeImages(async()=>{
      if (retiredRequests.has(key) || await cache.match(revisionKey(key)) || await cache.match(original)) return;
      const index=await loadIndex(cache);
      await cache.put(original,new Response(blob,{headers}));
      index.entries.set(original,{date:agora,size:blob.size});
      await trimImages(cache,index);
    });
  } catch { /* A imagem já validada ainda pode ser exibida sem espaço em disco. */ }
  return new Response(blob,{headers});
}

async function updateImage(cache, key, cached, alreadyDisplayed = false, outdated = false, onValidated, clientId) {
  // Uma carga real do navegador nunca é descartada, mesmo se aderir à fila depois.
  if (!alreadyDisplayed) requiredImages.add(key);
  if (imageRequests.has(key)) {
    if (!alreadyDisplayed) distribuirImagens();
    return imageRequests.get(key);
  }
  let attempted = false;
  const pending = withImageSlot(key, async concluir => {
    if (!requiredImages.has(key) && ![...batches].some(batch => batch.keys.has(key))) return cached;
    const original = !cached && requiredImages.has(key) && /=s0(?:\?|$)/.test(key);
    const publicada = !cached && !outdated && await publishedImage(cache,key,clientId);
    let reserva;
    const recuperar=()=>!cached && !outdated && !alreadyDisplayed && requiredImages.has(key)
      ? (reserva ||= imagemReserva(cache,key)) : undefined;
    if (!publicada && Date.now()<pauseUntil) {
      const copia=await recuperar();
      if(copia) return copia;
      if(!original)return cached;
    }
    let res=publicada;
    try {
      const started = Date.now();
      // A cópia do site ainda não validou o link atual no Drive.
      for (let tentativa=0; !publicada && tentativa<2; tentativa++) {
        while (Date.now()<pauseUntil) {
          if (!original || pauseUntil-started>60000) return cached;
          await new Promise(resolve=>setTimeout(resolve,pauseUntil-Date.now()+10+Math.random()*750));
          if (retiredRequests.has(key)) return cached;
        }
        attempted = true;
        res = await fetch(key, {
          priority: /=w(?:100|160|200)-rw(?:\?|$)/.test(key) ? 'low' : 'auto',
          mode: 'cors', credentials: 'omit', cache: 'no-cache', signal: AbortSignal.timeout?.(15000)
        });
        if (res.status!==429) break;
        pausarPorLimite(res);
        const copia=await recuperar();
        if(copia) return copia;
        if (!original) return cached;
      }
      if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error();
      const blob = await res.blob();
      if (!blob.size) throw new Error();
      const headers = new Headers(res.headers);
      const now = String(Date.now());
      headers.set('x-sw-cached-at', now);
      headers.set('x-sw-bytes', String(blob.size));
      let notify = false;
      let changed = !cached;
      if (cached) {
        // Nunca substituir uma imagem boa por uma resposta truncada.
        // A representação WebP tem bytes diferentes do PNG mesmo com pixels idênticos.
        const origem=cached.headers.get('x-sw-original-hash');
        if (origem && await digestImagem(await blob.arrayBuffer())===origem) return cached;
        changed = await imageDiffers(cached,blob);
        // Não regravar o arquivo e o índice a cada clique sem mudança.
        if (!changed && !outdated && Date.now()-imageDate(cached) < DAY)
          return new Response(blob,{headers:cached.headers});
        // Uma largura trazida para acompanhar outra não inicia um novo ciclo.
        notify = changed && !outdated;
        const version = changed ? now : cached.headers.get('x-sw-image-version');
        if (version) headers.set('x-sw-image-version', version);
      }
      if (changed) {
        // Consultar a revisão e validar os bytes em paralelo, sem reter outra superfície 4K.
        const [revision] = await Promise.all([
          !cached && (alreadyDisplayed || (!publicada && cache.match(revisionKey(key)))),
          // O original publicado já teve os bytes conferidos por SHA-256.
          !(publicada && original) && typeof createImageBitmap === 'function' &&
            createImageBitmap(blob,{resizeWidth:1,resizeHeight:1}).then(bitmap=>bitmap.close())
        ]);
        if (revision) headers.set('x-sw-image-version', now);
        onValidated?.(new Response(blob,{headers}));
      }
      const result = new Response(blob, { headers });
      if (blob.size > MAX_IMAGE_BYTES) return result;
      concluir();
      let stored = false;
      try {
        await writeImages(async()=>{
          if (retiredRequests.has(key)) return;
          const index = await loadIndex(cache);
          await cache.put(key, new Response(blob,{headers}));
          stored = true;
          index.entries.set(key,{date:Number(now),size:blob.size});
          if (notify) await publishImageChange(cache,key,now,started);
          await trimImages(cache,index,null,notify && {revision:revisionKey(key),started});
        });
      } catch {
        // Nunca anunciar uma revisão que o navegador não conseguiu gravar.
        if (stored || !cached) return result;
        return cached.bodyUsed ? await cache.match(key) : cached;
      }
      return result;
    } catch {
      if (!cached && (!res || res.status>=500)) return recuperar();
      return cached?.bodyUsed ? cache.match(key).catch(()=>undefined) : cached;
    }
  }).finally(() => {
    if (attempted) rememberAttempt(key);
    requiredImages.delete(key);
    retiredRequests.delete(key);
    imageRequests.delete(key);
  });
  imageRequests.set(key, pending);
  return pending;
}

// Uma consulta de fundo por vez para todas as janelas da mesma origem.
let midiaEmRepouso = false;
let pausaRepouso = 0;
let falhasRepouso = 0;
function limitarRepouso() {
  const espera = Math.min(300000,30000 * 2**Math.min(4,falhasRepouso++));
  pausaRepouso = Math.max(pauseUntil, Date.now()+espera);
}

async function compararCapaPublicada(key, attempt) {
  const fonte = key.replace(/=w\d+-rw(?=\?|$)/,'');
  const entrada=publicGallery[fonte];
  if (fonte===key || !entrada) return true;
  const original=fonte.replace(/(?=\?|$)/,'=s0');
  const meta=entrada.at(-1);
  const iguais=attempt?.iguais || 0;
  // O JPEG do pacote tem outra compressão. Comparar com a origem, não
  // com os bytes de uma miniatura gerada pelo Google.
  const conferirBytes=iguais>=2 || !meta?.bytes || !!meta.origem;
  try {
    const r=await fetch(original,{method:conferirBytes?'GET':'HEAD',mode:'cors',
      credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout?.(10000)});
    if (r.status===429) {pausarPorLimite(r);limitarRepouso();return false}
    if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) return false;
    falhasRepouso=0;
    if (conferirBytes) {
      const digest=await digestImagem(await r.arrayBuffer());
      return digest!==(meta.origem || entrada[0].slice(0,64));
    }
    const bytes=Number(r.headers.get('content-length'));
    if (bytes && bytes!==meta.bytes) return true;
    const registro=recentAttempts.get(key);
    if(registro)registro.iguais=bytes ? iguais+1 : 2;
    return false;
  } catch { return false; }
}

async function refreshVisibleImages(client, {urls, desde, sincronizar, versions, capas = [], reutilizadas = [], miniaturas = [], originalGaleria, inicioOriginal = 0, repouso = false}) {
  // A página verifica document.hidden antes de postar. O estado do WindowClient
  // pode estar atrasado na troca de aba e descartar a única atualização.
  if (!client) return;
  const now = Date.now();
  const since = Number.isFinite(desde) && desde > 0 ? Math.min(desde,now) : now-400;
  const family = sincronizar && isProductImageUrl(sincronizar) ? revisionKey(imageKey(sincronizar)) : null;
  const covers = new Set(!family ? capas : []);
  const keys = new Set((repouso ? urls.slice(0,1) : urls).filter(isProductImageUrl).map(imageKey)
    .filter(key => !family || revisionKey(key) === family));
  if (repouso) {
    if (midiaEmRepouso || now<pausaRepouso || now<pauseUntil || !keys.size) return;
    midiaEmRepouso=true;
  }
  const batch = {id:client.id,keys,sent:new Map()};
  batches.add(batch);
  try {
    const cache = await caches.open(CACHE_IMAGES);
    await Promise.all([...keys].map(async key => {
      let image = await cache.match(key);
      const revision = image && await cache.match(revisionKey(key));
      const outdated = revision && Number(await revision.text()) > imageDate(image);
      if (!keys.has(key)) return;
      const attempt = recentAttempts.get(key);
      const published = image?.headers.has('x-sw-gallery') && Boolean(galleryFile(key));
      // Janela comum às abas. Uma verificação em repouso só pode renovar
      // um endereço já exibido. Respeitar espera do Google até no cache frio.
      if (repouso) {
        if (pauseUntil > now || now - (attempt?.at || 0) < 15000) return;
        if (!imageRequests.has(key)) {
          rememberAttempt(key);
          if (published && !outdated && !await compararCapaPublicada(key,attempt)) return;
          if (!keys.has(key) || retiredRequests.has(key)) return;
        }
      }
      const lastAttempt = Math.max(published ? 0 : imageDate(image),attempt?.at || 0);
      // Uma capa recém-exibida na grade pode virar a miniatura da mesma aba.
      const reused = reutilizadas.includes(key);
      const initial = attempt?.clients?.delete(client.id);
      const first = (initial || (reused && attempt?.coverClient===client.id)) &&
        (covers.has(key) || (originalGaleria === key && attempt.at>=inicioOriginal && /=s0(?:\?|$)/.test(key))) &&
        image && imageDate(image) === attempt.date && now-attempt.at <= FIRST_DISPLAY_MS;
      if (attempt && reused) delete attempt.coverClient;
      else if (first && covers.has(key)) attempt.coverClient=client.id;
      // As miniaturas do pacote são derivadas localmente. Compará-las com
      // outro JPEG/WebP do Drive criaria falsos avisos de alteração.
      const miniaturaPublicada = published && /=w\d+-rw(?:\?|$)/.test(key);
      // A faixa pode reentrar na tela a cada gesto, inclusive com cache de versões anteriores.
      // Consultar revisões locais e renovar pela alteração da família, sem GET por miniatura.
      const faixa = !family && (miniaturas.includes(key) || reused ||
        (covers.has(key) && /=w(?:100|160|200)-rw(?:\?|$)/.test(key)));
      if (repouso || outdated || (!faixa && (imageRequests.has(key) ||
          (!miniaturaPublicada && (family ? !image : !first && lastAttempt < since))))) {
        image = await updateImage(cache, key, image, true, outdated);
      }
      const version = image?.headers.get('x-sw-image-version');
      if (keys.has(key) && version && version !== versions?.[key] && version !== batch.sent.get(key))
        client.postMessage({ type: 'PRODUCT_IMAGE_VERSION', key, version });
    }));
    await maintainImages(cache);
  } finally {
    if (repouso) {
      midiaEmRepouso=false;
      if (pauseUntil>Date.now() && pausaRepouso<Date.now()) limitarRepouso();
    }
    batches.delete(batch);
  }
}

async function productImageCacheFirst(request, clientId, onValidated) {
  let delivered = false;
  try {
    const key = imageKey(request.url);
    const cached = await caches.match(key,{cacheName:CACHE_IMAGES});
    const file=cached?.headers.get('x-sw-gallery');
    // O pacote atual não distribui imagens. Reutilizar a cópia local até a revalidação normal.
    if (cached && (!file || !galleryRoot || file===galleryFile(key))) return cached;
    // Se só a compressão mudou, reaproveitar o PNG ou WebP validado da versão anterior.
    if (file && /=s0(?:\?|$)/.test(key)) {
      const entrada=publicGallery[key.replace(/=s0(?=\?|$)/,'')];
      const anterior=cached.headers.get('x-sw-original-hash') || file.slice(0,64);
      if (entrada && (entrada.at(-1)?.origem || entrada[0].slice(0,64))===anterior) return cached;
    }
    const cache = await caches.open(CACHE_IMAGES);
    const deliver = onValidated && (response=>{
      delivered = true;
      onValidated(response);
    });
    const image = await updateImage(cache, key, undefined, false, false, deliver, clientId);
    if (image) {
      const attempt = recentAttempts.get(key);
      if (clientId && attempt && /=(?:w\d+-rw|s0)(?:\?|$)/.test(key)) {
        attempt.date = imageDate(image);
        (attempt.clients ||= new Set()).add(clientId);
      }
      // Após a entrega antecipada resta só registrar a tentativa. Outras abas
      // que aderiram à mesma transferência ainda precisam da própria resposta.
      if (delivered) return;
      return image.clone();
    }
    // Se o original não chegar, conservar uma prévia do mesmo ID e versão.
    // Não gravá-la na chave da imagem integral.
    if (/=s0(?:\?|$)/.test(key)) {
      if (Date.now()<pauseUntil) return Response.error();
      for (const largura of [1280,1024,960,800,640,480,360,200,160,100]) {
        const previa = await cache.match(key.replace(/=s0(?=\?|$)/,'=w'+largura+'-rw'));
        if (previa) return previa;
      }
    }
    // Capas de pacotes anteriores continuam disponíveis se faltar rede.
    if (/=w(?:480|800|1280)-rw(?:\?|$)/.test(key)) {
      const antiga=key.replace(/=w\d+-rw(?=\?|$)/,'=w360-rw');
      const local=await cache.match(antiga) || await publishedImage(cache,antiga,clientId);
      if (local) return local;
    }
    // Um SVG com status 200 mascararia a falha e impediria as fontes alternativas.
    if (request.destination==='image' && self.navigator.onLine && Date.now()>=pauseUntil) return Response.error();
    return fallbackImageResponse();
  } catch {
    if (!delivered) return fetch(request).catch(fallbackImageResponse);
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const net = fetch(request, { cache: 'no-cache' })
    .then(res => {
      if (res && res.status === 200) {
        cache.put(request, res.clone()).catch(() => {});
      }
      return res;
    })
    .catch(() => null);

  if (cached) {
    net.catch(() => {});
    return cached;
  }
  const fresh = await net;
  return fresh || new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(async keys => {
        await writeImages(()=>migrateImages(keys)).catch(()=>{});
        await Promise.all(keys.filter(k=>k.startsWith('skull-store-') && !k.startsWith(IMAGE_PREFIX) &&
          k!==CACHE_NAME).map(k=>caches.delete(k)));
      })
      .then(() => self.clients.claim())
      .then(() => caches.open(CACHE_NAME).then(c => c.addAll(CORE_ASSETS)).catch(() => {}))
  );
});

self.addEventListener('message', event => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (event.data.type === 'RELEASE_PRODUCT_IMAGES') {
    releaseImages(event.source, event.data.urls);
  } else if (event.data.type === 'VISIBLE_PRODUCT_IMAGES' && Array.isArray(event.data.urls)) {
    event.waitUntil(refreshVisibleImages(event.source, event.data).catch(() => {}));
  } else if (event.data.type === 'REMOVED_PRODUCT_IMAGES' && Array.isArray(event.data.urls)) {
    const obsolete = new Set(event.data.urls.filter(isProductImageUrl).map(url=>revisionKey(imageKey(url))));
    if (obsolete.size) event.waitUntil(caches.open(CACHE_IMAGES).then(cache=>maintainImages(cache,obsolete)).catch(()=>{}));
  }
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;
  if (request.cache === 'no-store' || request.headers.has('Authorization')) return;
  if (BYPASS_HOSTS.some(h => url.hostname === h || url.hostname.includes(h))) return;
  if (BACKEND_DOMAINS.some(d => url.hostname === d || url.hostname.endsWith(`.${d}`))) return;

  if (isProductImageUrl(request.url)) {
    if (/=s0(?:\?|$)/.test(url.href)) {
      // Entregar os bytes validados sem esperar pelo disco. O trabalho completo
      // mantém a deduplicação, a gravação e o índice vivos até a conclusão.
      let deliver;
      const ready = new Promise(resolve=>{ deliver=resolve; });
      const complete = productImageCacheFirst(request,event.clientId,deliver);
      event.waitUntil(complete.then(()=>{}));
      event.respondWith(Promise.race([ready,complete]));
    } else event.respondWith(productImageCacheFirst(request,event.clientId));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || url.hostname === 'cdnjs.cloudflare.com') {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes('version.json')) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  // Navegação HTML: Network-First para refletir novos deploys instantaneamente + fallback offline
  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then(res => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(request, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request).then(hit => hit || getAppShellFallback()))
    );
    return;
  }

  // Bundles com hash imutável (store.<hash>.js, payment.<hash>.js, *.css): Cache-First 0ms
  if (/\/assets\/(?:js|css)\/[^/]+\.[A-Za-z0-9_-]{6,}\.(?:js|css)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        // A conferência de uma nova versão precisa conseguir substituir um cache incompleto.
        const hit = request.cache === 'no-cache' ? null : await cache.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        if (res && res.status === 200 && res.type === 'basic') {
          const esperado = url.pathname.split('.').at(-2);
          const bytes = await res.clone().arrayBuffer();
          const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
          const prefixo = Array.from(hash.slice(0,4),b=>b.toString(16).padStart(2,'0')).join('');
          if (/^[a-f0-9]{8}$/.test(esperado) && esperado !== prefixo) return new Response('',{status:502});
          await cache.put(request, res.clone()).catch(() => {});
        }
        return res;
      })
    );
    return;
  }

  // Demais estáticos locais (imagens em assets/img/, manifest.json): Stale-While-Revalidate
  event.respondWith(staleWhileRevalidate(request));
});
