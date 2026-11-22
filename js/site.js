import { carregarSite, linkYoutube, iniciais, urlSegura, thumbYoutube, pertence } from './data.js';
import { t, campo, aplicar, definirIdioma, idioma, aoMudarIdioma } from './i18n.js';
import { iniciarRevelacao, pausarForaDaTela, iniciarAranhaHero, iniciarRodape, aranhasVivas, letrasSoltas, recorte, temMouse, reduzMovimento } from './animations.js';
import { iniciarCursor } from './cursor.js';
import { criarPlayer } from './player.js';
import { montarPrevia, semDestaque, soltarPrevias, suspenderPrevias } from './previa.js';
import { el, usoSvg } from './dom.js';
import { FOTO_PADRAO, SOBRE_PADRAO } from './padrao.js';

const TILTS = ['tilt-l', 'tilt-r', 'tilt-0'];
const TODAS = 'todas';
const ICONES = {
  instagram: '<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.9" fill="currentColor"/></svg>',
  x: '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"><path d="M4 4l16 16"/><path d="M20 4L4 20"/></svg>',
  youtube: '<svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="2.5" y="5.5" width="19" height="13" rx="3"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>',
  discord: '<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7 C 10 5.8, 14 5.8, 17 7 C 19 10, 20 13, 19.5 16.5 C 18 17.8, 16.5 18.5, 15 19 L 14 17"/><path d="M10 17 L 9 19 C 7.5 18.5, 6 17.8, 4.5 16.5 C 4 13, 5 10, 7 7"/><circle cx="9.5" cy="12.5" r="1.2" fill="currentColor"/><circle cx="14.5" cy="12.5" r="1.2" fill="currentColor"/></svg>',
  email: '<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="miter"><path d="M3 6 H21 V18 H3 Z"/><path d="M3 6 L12 13 L21 6"/></svg>',
};

const estado = { db: null, categoria: null, filtro: 'todos', clientesAbertos: false };
const player = criarPlayer({
  aoAbrir: () => suspenderPrevias('player', true),
  aoFechar: () => suspenderPrevias('player', false),
});
let observarNovos = () => {};
let timerToast;

function aranhaVazia(texto) {
  return el('div', { class: 'vazio' },
    el('span', { class: 'fio', 'aria-hidden': 'true' }),
    usoSvg('aranha', 'aranha-svg swing'),
    el('p', { class: 'vazio-texto nota', text: texto }));
}

const nomeDaCategoria = (cat) => (cat?.id === TODAS ? t('trabalhos.todasCategorias') : campo(cat, 'nome'));
const abas = () => [{ id: TODAS, slug: TODAS }, ...estado.db.categories];
const categoriaDe = (video) => estado.db.categories.find((c) => c.id === video.category_id);
const ehVertical = (cat) => cat?.formato === 'vertical';
const usaFiltros = (cat) => cat?.slug === 'long-form' && estado.db.longform_filters.length > 0;

function tagDoPlayer(video) {
  const partes = [nomeDaCategoria(categoriaDe(video)).toUpperCase()];
  const filtro = estado.db.longform_filters.find((f) => f.id === video.filter_id);
  if (filtro) partes.push(campo(filtro, 'nome').toUpperCase());
  return partes.filter(Boolean).join(' · ');
}

function videosDaGrade() {
  const cat = estado.db.categories.find((c) => c.id === estado.categoria);
  let lista = estado.categoria === TODAS ? estado.db.videos : estado.db.videos.filter((v) => pertence(v, estado.categoria));
  if (usaFiltros(cat) && estado.filtro !== 'todos') lista = lista.filter((v) => v.filter_id === estado.filtro);
  return lista;
}

function abrirVideo(video, lista = null) {
  const grade = videosDaGrade();
  const destaques = estado.db.videos.filter((v) => v.destaque).slice(0, 4);
  const sequencia = lista || (grade.includes(video) ? grade : destaques.includes(video) ? destaques : [video]);
  const indice = sequencia.indexOf(video);
  player.abrir({
    titulo: video.titulo,
    descricao: campo(video, 'descricao'),
    youtubeId: video.youtube_id,
    vertical: ehVertical(categoriaDe(video)),
    tag: tagDoPlayer(video),
    vizinhos: sequencia.length > 1 ? {
      posicao: `${indice + 1} / ${sequencia.length}`,
      ir: (passo) => abrirVideo(sequencia[(indice + passo + sequencia.length) % sequencia.length], sequencia),
    } : null,
  });
}

function quadro(video, { classe = '', selo = '', rec = false, assistir = '', vertical = false, modo = 'card', tag = '', principal = false }) {
  const tela = el('span', { class: 'quadro-tela' });
  const quem = campo(video, 'descricao');
  const link = el('a', {
    class: `quadro ${classe}${vertical ? ' vertical' : ''}`,
    href: `#video-${encodeURIComponent(video.id)}`,
    'data-video': video.id,
    onclick: (e) => {
      e.preventDefault();
      abrirVideo(video);
    },
  },
  el('span', { class: 'quadro-sombra', 'aria-hidden': 'true' }),
  el('span', { class: 'quadro-borda' }, tela),
  rec ? el('span', { class: 'quadro-rec', 'aria-hidden': 'true' }, el('span', { class: 'rec' }), 'REC') : null,
  selo ? el('span', { class: 'etiqueta etiqueta-preta quadro-selo', 'aria-hidden': 'true', text: selo }) : null,
  tag ? el('span', { class: 'etiqueta card-tag', 'aria-hidden': 'true', text: tag }) : null,
  el('span', { class: 'quadro-rotulo' },
    el('span', { class: 'quadro-titulo', text: video.titulo }),
    quem ? el('span', { class: 'quadro-sub', text: quem }) : null),
  assistir ? el('span', { class: 'quadro-assistir nota', text: assistir }) : null);
  montarPrevia(tela, video, { modo, textoSem: t('trabalhos.semPrevia'), principal });
  return link;
}

function abrirDoEndereco() {
  if (!location.hash.startsWith('#video-')) return;
  let id = '';
  try { id = decodeURIComponent(location.hash.slice('#video-'.length)); } catch { return; }
  const video = estado.db.videos.find((v) => v.id === id);
  if (video) abrirVideo(video);
}

function renderNome() {
  const nome = estado.db.settings.nome || 'DECXZ';
  document.querySelectorAll('[data-campo="nome"]').forEach((no) => { no.textContent = nome; });
  const h1 = document.querySelector('[data-campo="nome-letras"]');
  h1.setAttribute('aria-label', nome);
  letrasSoltas(h1, nome, { passo: 0.12 });
  const intro = document.querySelector('[data-campo="intro-nome"]');
  if (intro && intro.textContent !== nome) letrasSoltas(intro, nome, { atraso: 0.45, passo: 0.12 });
  document.querySelector('[data-campo="ano"]').textContent = String(new Date().getFullYear());
}

function renderFaixas() {
  [['a', 'strip-palavra-a'], ['b', 'strip-palavra-b']].forEach(([lado, classe]) => {
    const alvo = document.querySelector(`[data-faixa="${lado}"]`);
    const palavras = t(`faixa.${lado}`);
    alvo.textContent = '';
    for (let volta = 0; volta < 4; volta += 1) {
      palavras.forEach((palavra) => {
        alvo.append(el('span', { class: classe, text: palavra }), usoSvg('faisca', 'faisca gira', 'viewBox="0 0 40 40"'));
      });
    }
  });
}

function renderDestaques() {
  const principal = document.querySelector('[data-lista="showreel"]');
  const fileira = document.querySelector('[data-lista="destaques"]');
  [principal, fileira].forEach((alvo) => {
    soltarPrevias(alvo);
    alvo.textContent = '';
  });
  const [primeiro, ...resto] = estado.db.videos.filter((v) => v.destaque).slice(0, 4);
  if (!primeiro) {
    principal.append(aranhaVazia(t('destaques.vazio')));
    semDestaque();
  } else {
    principal.append(quadro(primeiro, { classe: 'destaque', rec: true, principal: true, assistir: t('destaques.assistir'), modo: 'destaque', vertical: ehVertical(categoriaDe(primeiro)) }));
  }
  fileira.closest('.mais-destaques').hidden = resto.length === 0;
  resto.forEach((video) => fileira.append(quadro(video, { classe: 'destaque', modo: 'destaque', vertical: ehVertical(categoriaDe(video)) })));
}

function textoComDestaques(alvo, texto) {
  alvo.textContent = '';
  String(texto || '').split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean).forEach((paragrafo) => {
    const p = el('p');
    paragrafo.replace(/\s*\n\s*/g, ' ').split(/(\*[^*]+\*)/).forEach((parte) => {
      if (/^\*[^*]+\*$/.test(parte)) p.append(el('strong', { text: parte.slice(1, -1) }));
      else if (parte) p.append(parte.replace(/\*/g, ''));
    });
    alvo.append(p);
  });
}

function renderSobre() {
  const { settings } = estado.db;
  const nome = settings.nome || 'DECXZ';
  const sobre = String(campo(settings, 'sobre') || '').trim() || SOBRE_PADRAO[idioma()] || SOBRE_PADRAO.pt;
  textoComDestaques(document.querySelector('[data-campo="sobre"]'), sobre);
  const foto = document.querySelector('[data-campo="foto"]');
  const src = urlSegura(settings.foto_url, { midia: true }) || FOTO_PADRAO;
  if (foto.getAttribute('src') !== src) foto.src = src;
  foto.alt = t('sobre.fotoAlt', { nome });
  foto.onerror = () => { foto.onerror = null; foto.src = src === FOTO_PADRAO ? 'assets/avatar-exemplo.svg' : FOTO_PADRAO; };
  document.querySelector('[data-campo="foto-selo"]').textContent = t('sobre.fotoSelo', { nome });
}

const CLIENTES_NO_CARTAZ = 6;

function linkCliente(c, props, conteudo) {
  const textos = [el('span', { class: 'sr-only', text: c.nome }), urlSegura(c.canal_url) ? el('span', { class: 'sr-only', text: t('clientes.canal') }) : null];
  const canal = urlSegura(c.canal_url);
  return canal
    ? el('a', { ...props, href: canal, target: '_blank', rel: 'noopener' }, conteudo, textos)
    : el('div', props, conteudo, textos);
}

function rostoCliente(c, classe) {
  const rosto = el('span', { class: classe, 'aria-hidden': 'true' });
  const iniciaisEl = () => el('span', { text: iniciais(c.nome) });
  if (urlSegura(c.foto_url, { midia: true })) {
    const img = el('img', { src: urlSegura(c.foto_url, { midia: true }), alt: '', loading: 'lazy', decoding: 'async', width: '160', height: '200' });
    img.addEventListener('error', () => { rosto.textContent = ''; rosto.append(iniciaisEl()); });
    rosto.append(img);
  } else {
    rosto.append(iniciaisEl());
  }
  return rosto;
}

function cartazCliente(c, i) {
  const nome = el('span', { class: 'client-nome recorte', 'aria-hidden': 'true' });
  recorte(nome, c.nome);
  const conteudo = [
    el('span', { class: 'painel' },
      el('span', { class: 'painel-sombra', 'aria-hidden': 'true' }),
      el('span', { class: 'painel-borda' }, rostoCliente(c, 'painel-rosto'))),
    nome,
  ];
  return el('li', {}, linkCliente(c, { class: 'client flutua', style: `animation-delay: ${(i * 0.45).toFixed(2)}s` }, conteudo));
}

function fichaCliente(c) {
  const conteudo = [rostoCliente(c, 'ficha-rosto'), el('span', { class: 'ficha-nome', 'aria-hidden': 'true', text: c.nome })];
  return el('li', {}, linkCliente(c, { class: 'ficha' }, conteudo));
}

function renderClientes() {
  const lista = document.querySelector('[data-lista="clientes"]');
  const mural = document.querySelector('[data-lista="clientes-todos"]');
  const botao = document.querySelector('[data-clientes-mais]');
  lista.textContent = '';
  mural.textContent = '';
  const { clients } = estado.db;
  if (!clients.length) {
    lista.append(el('li', {}, aranhaVazia(t('clientes.vazio'))));
    botao.hidden = true;
    mural.hidden = true;
    return;
  }
  clients.slice(0, CLIENTES_NO_CARTAZ).forEach((c, i) => lista.append(cartazCliente(c, i)));
  const resto = clients.slice(CLIENTES_NO_CARTAZ);
  resto.forEach((c) => mural.append(fichaCliente(c)));
  botao.hidden = resto.length === 0;
  const aberto = resto.length > 0 && estado.clientesAbertos;
  mural.hidden = !aberto;
  botao.setAttribute('aria-expanded', String(aberto));
  botao.querySelector('.botao-miolo').textContent = aberto ? t('clientes.verMenos') : t('clientes.verTodos', { n: clients.length });
}

function iniciarOrcamento() {
  const dialogo = document.querySelector('[data-orcamento]');
  if (!dialogo?.showModal) return;
  const form = dialogo.querySelector('[data-orc-form]');
  const aviso = dialogo.querySelector('[data-orc-aviso]');
  const montarTipos = () => {
    const alvo = dialogo.querySelector('[data-orc-tipos]');
    const marcado = form.querySelector('input[name="tipo"]:checked')?.value;
    alvo.textContent = '';
    [...estado.db.categories.map((c) => nomeDaCategoria(c)), t('orc.outro')].forEach((nome) => {
      const radio = el('input', { type: 'radio', name: 'tipo', value: nome, class: 'sr-only' });
      if (nome === marcado) radio.checked = true;
      alvo.append(el('label', { class: 'orc-tipo' }, radio, el('span', { text: nome })));
    });
  };
  const abrir = (e) => {
    const { settings } = estado.db;
    if (!settings.email && !settings.discord_nick) return;
    e.preventDefault();
    montarTipos();
    dialogo.querySelector('[data-orc-email]').hidden = !settings.email;
    dialogo.querySelector('[data-orc-discord]').hidden = !settings.discord_nick;
    aviso.textContent = '';
    dialogo.showModal();
    form.nome.focus();
  };
  document.querySelectorAll('[data-abrir-orcamento]').forEach((b) => b.addEventListener('click', abrir));
  dialogo.querySelector('[data-orc-fechar]').addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { settings } = estado.db;
    const nome = form.nome.value.trim();
    const tipo = form.querySelector('input[name="tipo"]:checked')?.value;
    if (!nome || !tipo) {
      aviso.textContent = t('orc.faltou');
      aviso.classList.add('erro');
      return;
    }
    aviso.classList.remove('erro');
    const prazo = form.prazo.selectedOptions[0]?.textContent ?? '';
    const referencia = urlSegura(form.referencia.value);
    const detalhes = form.detalhes.value.trim();
    const linhas = [
      t('orc.ola'),
      '',
      `${t('orc.rotNome')}: ${nome}`,
      `${t('orc.rotTipo')}: ${tipo}`,
      `${t('orc.rotPrazo')}: ${prazo}`,
      referencia ? `${t('orc.rotRef')}: ${referencia}` : null,
      detalhes ? `\n${t('orc.rotDetalhes')}:\n${detalhes}` : null,
    ].filter((l) => l !== null).join('\n');
    if (e.submitter?.value === 'discord') {
      const ok = await copiar(linhas);
      aviso.textContent = t(ok ? 'orc.copiado' : 'orc.copiaFalhou', { nick: settings.discord_nick });
      return;
    }
    const assunto = t('orc.assunto', { tipo });
    aviso.textContent = t('orc.abrindoEmail', { email: settings.email });
    location.href = `mailto:${settings.email}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(linhas)}`;
  });
}

function iniciarMovimento() {
  const raiz = document.documentElement;
  const botao = document.querySelector('[data-movimento]');
  const aplicarEstado = () => {
    const parado = raiz.classList.contains('parado');
    botao.setAttribute('aria-pressed', String(parado));
    botao.title = t('movimento.pausar');
    suspenderPrevias('usuario', parado);
  };
  botao.addEventListener('click', () => {
    raiz.classList.toggle('parado');
    try { sessionStorage.setItem('movimento', raiz.classList.contains('parado') ? 'parado' : 'livre'); } catch (e) {}
    aplicarEstado();
  });
  aplicarEstado();
}

function iniciarClientes() {
  const botao = document.querySelector('[data-clientes-mais]');
  botao.addEventListener('click', () => {
    estado.clientesAbertos = !estado.clientesAbertos;
    renderClientes();
    if (!estado.clientesAbertos) document.querySelector('#clientes').scrollIntoView({ block: 'start' });
  });
}

function varrer(texto, trocar) {
  const v = document.querySelector('[data-varredura]');
  clearTimeout(varrer.troca);
  clearTimeout(varrer.fim);
  if (!v || reduzMovimento()) {
    trocar();
    return;
  }
  v.querySelector('[data-varredura-palavra]').textContent = texto;
  v.classList.remove('ativa');
  void v.offsetWidth;
  v.classList.add('ativa');
  varrer.troca = setTimeout(trocar, 450);
  varrer.fim = setTimeout(() => v.classList.remove('ativa'), 1300);
}

function escolherCategoria(id, focar = false) {
  const mudou = id !== estado.categoria;
  estado.categoria = id;
  estado.filtro = 'todos';
  renderAbas(focar);
  const trocar = () => {
    renderFiltros();
    renderVideos();
  };
  if (mudou) varrer(nomeDaCategoria(abas().find((c) => c.id === id)).toUpperCase(), trocar);
  else trocar();
}

function renderAbas(focar = false) {
  const alvo = document.querySelector('[data-lista="abas"]');
  const cats = abas();
  if (!cats.some((c) => c.id === estado.categoria)) estado.categoria = TODAS;
  alvo.textContent = '';
  cats.forEach((cat) => {
    const ativa = cat.id === estado.categoria;
    const aba = el('button', {
      type: 'button',
      role: 'tab',
      id: `aba-${cat.slug || cat.id}`,
      class: 'chip',
      'aria-selected': String(ativa),
      'aria-controls': 'painel-trabalhos',
      tabindex: ativa ? '0' : '-1',
      'data-categoria': cat.slug || cat.id,
      text: nomeDaCategoria(cat),
      onclick: () => escolherCategoria(cat.id),
    });
    alvo.append(aba);
    if (ativa && focar) aba.focus();
  });
  const ativa = cats.find((c) => c.id === estado.categoria);
  if (ativa) document.getElementById('painel-trabalhos').setAttribute('aria-labelledby', `aba-${ativa.slug || ativa.id}`);
}

function renderFiltros() {
  const alvo = document.querySelector('[data-lista="filtros"]');
  const cat = estado.db.categories.find((c) => c.id === estado.categoria);
  alvo.textContent = '';
  alvo.hidden = !usaFiltros(cat);
  if (alvo.hidden) return;
  alvo.append(el('span', { class: 'filtros-rotulo', text: t('trabalhos.filtrar') }));
  const opcoes = [{ id: 'todos', rotulo: t('trabalhos.todos') }, ...estado.db.longform_filters.map((f) => ({ id: f.id, rotulo: campo(f, 'nome') }))];
  opcoes.forEach((op) => {
    alvo.append(el('button', {
      type: 'button',
      class: 'filtro',
      'aria-pressed': String(estado.filtro === op.id),
      text: op.rotulo,
      onclick: () => {
        estado.filtro = op.id;
        renderFiltros();
        renderVideos();
      },
    }));
  });
}

function renderVideos() {
  const grade = document.querySelector('[data-lista="videos"]');
  const cat = estado.db.categories.find((c) => c.id === estado.categoria);
  const vertical = ehVertical(cat);
  const mista = estado.categoria === TODAS;
  soltarPrevias(grade);
  grade.className = `grade${vertical ? ' grade-vertical' : ''}`;
  grade.textContent = '';
  const lista = videosDaGrade();
  if (!lista.length) {
    grade.append(aranhaVazia(t('trabalhos.vazio')));
    return;
  }
  const emPe = mista ? lista.filter((v) => ehVertical(categoriaDe(v))) : [];
  const bloco = emPe.length ? el('div', { class: 'grade grade-vertical grade-sub' }) : null;
  [...lista.filter((v) => !emPe.includes(v)), ...emPe].forEach((video, i) => {
    const deVideo = mista ? categoriaDe(video) : cat;
    const pe = ehVertical(deVideo);
    const card = quadro(video, {
      classe: `card ${TILTS[(vertical ? i + 1 : i) % 3]}`,
      vertical: pe,
      assistir: t('trabalhos.verVideo'),
      tag: pe ? '' : nomeDaCategoria(deVideo).toUpperCase(),
    });
    const item = el('div', { class: 'reveal' }, el('div', { class: 'pop', style: `animation-delay: ${(i * 0.08).toFixed(2)}s` }, card));
    (bloco && pe ? bloco : grade).append(item);
  });
  if (bloco) grade.append(bloco);
  observarNovos();
}

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const area = el('textarea', { style: 'position:fixed;opacity:0' });
    area.value = texto;
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    area.remove();
    return ok;
  }
}

function toast(mensagem) {
  const caixa = document.querySelector('.toast');
  caixa.textContent = mensagem;
  caixa.classList.add('visivel');
  clearTimeout(timerToast);
  timerToast = setTimeout(() => caixa.classList.remove('visivel'), 1800);
}

function renderContato() {
  const { settings } = estado.db;

  const selo = document.querySelector('[data-campo="comissoes"]');
  const aberto = Boolean(settings.comissoes_abertas);
  selo.classList.toggle('off', !aberto);
  selo.querySelector('.selo-texto').textContent = `COMMISSIONS: ${aberto ? 'ON' : 'OFF'}`;

  const redes = document.querySelector('[data-lista="redes"]');
  redes.textContent = '';
  const caixa = (icone) => el('span', { class: 'rede-dentro', html: ICONES[icone] });
  [['instagram', 'Instagram'], ['x', 'X / Twitter'], ['youtube', 'YouTube']].forEach(([chave, rotulo]) => {
    const url = urlSegura(settings.redes?.[chave]);
    if (url) redes.append(el('a', { href: url, target: '_blank', rel: 'noopener me', 'aria-label': `${rotulo} ${t('novaAba')}`, class: 'rede' }, caixa(chave)));
  });
  if (settings.discord_nick) {
    redes.append(el('button', {
      type: 'button',
      class: 'rede',
      'data-discord': '',
      'aria-label': t('contato.discord', { nick: settings.discord_nick }),
      onclick: async () => {
        const ok = await copiar(settings.discord_nick);
        toast(ok ? t('toast.nick') : t('toast.nickFalhou', { nick: settings.discord_nick }));
      },
    }, caixa('discord')));
  }
  const linhaEmail = document.querySelector('[data-campo="email-linha"]');
  linhaEmail.hidden = !settings.email;
  document.querySelector('[data-campo="email-texto"]').textContent = settings.email || '';
  if (settings.email) {
    redes.append(el('a', { href: `mailto:${settings.email}`, 'aria-label': `${t('contato.email')} (${settings.email})`, class: 'rede' }, caixa('email')));
  }
  document.querySelector('.redes-legenda').hidden = redes.childElementCount === 0;
  document.querySelector('.orcamento-abrir').hidden = !settings.email && !settings.discord_nick;
}

function renderOffline(origem) {
  const aviso = document.querySelector('[data-campo="offline"]');
  const mostrar = origem === 'cache' || origem === 'mock';
  aviso.hidden = !mostrar;
  if (mostrar) aviso.textContent = t('rodape.offline');
}

function renderDepoimentos() {
  const lista = document.querySelector('[data-lista="depoimentos"]');
  const depoimentos = estado.db.testimonials || [];
  lista.closest('[data-secao]').hidden = depoimentos.length === 0;
  lista.textContent = '';
  depoimentos.forEach((d, i) => {
    const texto = campo(d, 'texto') || d.texto_pt;
    lista.append(el('li', { class: `depo ${TILTS[(i + 1) % 3]} reveal` },
      el('blockquote', { class: 'depo-balao' }, el('p', { text: `“${texto}”` })),
      el('p', { class: 'depo-quem' },
        el('span', { class: 'depo-nome', text: d.nome }),
        d.canal ? el('span', { class: 'depo-canal', text: d.canal }) : null)));
  });
}

function dadosDosVideos() {
  const itens = estado.db.videos.filter((v) => v.youtube_id).map((v, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'VideoObject',
      name: v.titulo,
      description: campo(v, 'descricao') || v.titulo,
      thumbnailUrl: urlSegura(v.poster_url) || thumbYoutube(v.youtube_id),
      uploadDate: v.created_at,
      embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtube_id}`,
      url: linkYoutube(v.youtube_id),
    },
  }));
  let bloco = document.getElementById('dados-videos');
  if (!bloco) {
    bloco = el('script', { type: 'application/ld+json', id: 'dados-videos' });
    document.head.append(bloco);
  }
  bloco.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: itens });
  const pessoa = document.getElementById('dados-pessoa');
  if (!pessoa) return;
  let dados;
  try { dados = JSON.parse(pessoa.textContent); } catch { return; }
  const { settings } = estado.db;
  const redes = ['instagram', 'x', 'youtube'].map((chave) => urlSegura(settings.redes?.[chave])).filter(Boolean);
  if (settings.email) dados.email = `mailto:${settings.email}`;
  else delete dados.email;
  if (redes.length) dados.sameAs = redes;
  else delete dados.sameAs;
  pessoa.textContent = JSON.stringify(dados);
}

const TEXTOS_LIVRES = { selo: 'hero.selo', frase: 'hero.frase', chamada: 'contato.chamada' };

function renderTextosLivres() {
  const { settings } = estado.db;
  Object.entries(TEXTOS_LIVRES).forEach(([base, chave]) => {
    const alvo = document.querySelector(`[data-i18n="${chave}"]`);
    if (alvo) alvo.textContent = String(campo(settings, base) || '').trim() || t(chave);
  });
}

function renderTudo() {
  document.title = t('pagina.titulo');
  renderTextosLivres();
  renderNome();
  renderDestaques();
  renderSobre();
  renderFaixas();
  renderClientes();
  renderDepoimentos();
  renderAbas();
  renderFiltros();
  renderVideos();
  renderContato();
  renderOffline(estado.db.origem);
  dadosDosVideos();
  observarNovos();
}

function iniciarCabecalho() {
  const cabecalho = document.querySelector('.cabecalho');
  const botao = cabecalho.querySelector('.menu-botao');
  const fechar = () => {
    cabecalho.classList.remove('aberto');
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', t('menu.abrir'));
  };
  botao.addEventListener('click', () => {
    const abrir = !cabecalho.classList.contains('aberto');
    cabecalho.classList.toggle('aberto', abrir);
    botao.setAttribute('aria-expanded', String(abrir));
    botao.setAttribute('aria-label', t(abrir ? 'menu.fechar' : 'menu.abrir'));
  });
  cabecalho.querySelectorAll('.menu a, .contratar').forEach((a) => a.addEventListener('click', fechar));
  document.querySelectorAll('[data-idioma]').forEach((b) => {
    b.addEventListener('click', () => definirIdioma(b.dataset.idioma));
  });
}

function marcarIdioma() {
  document.querySelectorAll('[data-idioma]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.idioma === idioma()));
  });
}

function iniciarAbasTeclado() {
  document.querySelector('[data-lista="abas"]').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const cats = abas();
    const atual = cats.findIndex((c) => c.id === estado.categoria);
    let proximo = atual;
    if (e.key === 'ArrowRight') proximo = (atual + 1) % cats.length;
    if (e.key === 'ArrowLeft') proximo = (atual - 1 + cats.length) % cats.length;
    if (e.key === 'Home') proximo = 0;
    if (e.key === 'End') proximo = cats.length - 1;
    e.preventDefault();
    escolherCategoria(cats[proximo].id, true);
  });
}

async function iniciar() {
  if (!temMouse()) document.querySelector('.psiu').dataset.i18n = 'rodape.psiuToque';
  aplicar();
  marcarIdioma();
  iniciarCabecalho();
  iniciarAbasTeclado();
  iniciarClientes();
  iniciarMovimento();
  iniciarOrcamento();
  iniciarAranhaHero();
  aranhasVivas();
  iniciarRodape();
  iniciarCursor();
  observarNovos = iniciarRevelacao() ?? (() => {});
  pausarForaDaTela();
  estado.db = await carregarSite({
    aoAtualizar: (db) => {
      estado.db = db;
      renderTudo();
    },
    aoFalhar: () => renderOffline('cache'),
  });
  renderTudo();
  document.documentElement.classList.add('pronto');
  abrirDoEndereco();
  aoMudarIdioma(() => {
    marcarIdioma();
    renderTudo();
  });
  window.addEventListener('storage', async (e) => {
    if (e.key !== 'portfolio-local') return;
    estado.db = await carregarSite();
    renderTudo();
  });
}

iniciar();
