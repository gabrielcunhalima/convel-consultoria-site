/**
 * <celular-notificacao> — seção reutilizável com um celular (inspirado no iPhone)
 * que mostra a hora atual e, após um atraso, recebe uma notificação da loja.
 *
 * Atributos:
 *   nome      Nome da loja (obrigatório)           ex.: "Seguros Lima"
 *   logo      URL da logo (quadrada de preferência) ex.: "/logo.png"
 *   mensagem  Texto da notificação (opcional)      padrão: "Olá, seja bem-vindo à {nome}!"
 *   atraso    Atraso em ms até a notificação        padrão: 1000
 *   cor       Cor da loja (inicial quando não há logo) padrão: #1e3a8a
 *   fundo     Fundo da tela do celular              padrão: #1c1c1e (cinza quase preto)
 *   wallpaper URL de uma imagem para o fundo da tela (opcional; escurecida no topo e na base para leitura)
 *   A seção em si é transparente: herda o fundo do site onde for inserida.
 *   repetir   Se presente, a notificação reaparece toda vez que a seção volta a ficar visível
 *
 * Uso:
 *   <script src="celular-notificacao.js" defer></script>
 *   <celular-notificacao nome="Minha Loja" logo="/logo.png"></celular-notificacao>
 */
class CelularNotificacao extends HTMLElement {
  static get observedAttributes() {
    return ["nome", "logo", "mensagem", "cor", "fundo", "wallpaper"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._relogio = null;
    this._timer = null;
    this._observer = null;
  }

  connectedCallback() {
    this._render();
    this._atualizarHora();
    this._relogio = setInterval(() => this._atualizarHora(), 1000);

    // Dispara a notificação quando o celular entra na tela (e não antes)
    this._observer = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => {
          // "na tela" = 70% do celular visível, ou ocupando 60% da altura da tela (telas baixas)
          const naTela = e.isIntersecting && (e.intersectionRatio >= 0.7 || e.intersectionRect.height >= window.innerHeight * 0.6);
          if (naTela) {
            if (!this._agendado) this._agendarNotificacao();
          } else {
            this._agendado = false;
            // saiu antes da notificação chegar: cancela e recomeça quando voltar
            clearTimeout(this._timer);
            if (this.hasAttribute("repetir")) this._esconderNotificacao();
          }
        });
      },
      { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] }
    );
    this._observer.observe(this);
  }

  disconnectedCallback() {
    clearInterval(this._relogio);
    clearTimeout(this._timer);
    this._observer?.disconnect();
  }

  attributeChangedCallback() {
    if (this.shadowRoot.innerHTML) {
      this._render();
      this._atualizarHora();
    }
  }

  _agendarNotificacao() {
    clearTimeout(this._timer);
    const atraso = parseInt(this.getAttribute("atraso") ?? "1000", 10);
    this._agendado = true;
    this._timer = setTimeout(() => {
      this.shadowRoot.querySelector(".notif")?.classList.add("visivel");
      this._atualizarHora();
      if (!this.hasAttribute("repetir")) this._observer?.disconnect();
    }, atraso);
  }

  _esconderNotificacao() {
    clearTimeout(this._timer);
    this.shadowRoot.querySelector(".notif")?.classList.remove("visivel");
  }

  _atualizarHora() {
    const agora = new Date();
    const hora = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const data = agora.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
    const $ = (s) => this.shadowRoot.querySelector(s);
    if ($(".hora")) $(".hora").textContent = hora;
    if ($(".data")) $(".data").textContent = data.charAt(0).toUpperCase() + data.slice(1);
  }

  _esc(t) {
    return String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  _render() {
    const nome = this._esc(this.getAttribute("nome") || "Sua Loja");
    const logo = this.getAttribute("logo");
    const mensagem = this._esc(this.getAttribute("mensagem") || `Olá, seja bem-vindo à ${this.getAttribute("nome") || "Sua Loja"}!`);
    const cor = this._esc(this.getAttribute("cor") || "#1e3a8a");
    const fundo = this._esc(this.getAttribute("fundo") || "#1c1c1e");
    const wallpaper = this.getAttribute("wallpaper");
    const iniciais = nome.trim().charAt(0).toUpperCase();
    const icone = logo
      ? `<img src="${this._esc(logo)}" alt="" />`
      : `<span class="iniciais">${iniciais}</span>`;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; background: transparent; --cor: ${cor}; --fundo: ${fundo}; }
        .celular {
          position: relative; width: 300px; max-width: 80vw; aspect-ratio: 9 / 19.5;
          margin: 0 auto; border-radius: 52px; padding: 12px;
          background: linear-gradient(145deg, #2b2b2e, #0d0d0f);
          box-shadow: 0 0 0 2px #3a3a3d, 0 30px 60px -15px rgba(0,0,0,.45);
        }
        .botao { position: absolute; background: #2a2a2d; border-radius: 2px; width: 3px; }
        .b1 { left: -3px; top: 22%; height: 7%; }
        .b2 { left: -3px; top: 32%; height: 7%; }
        .b3 { right: -3px; top: 27%; height: 11%; }
        .tela {
          position: relative; width: 100%; height: 100%; border-radius: 42px; overflow: hidden;
          background:
            radial-gradient(120% 70% at 30% 0%, color-mix(in srgb, var(--fundo) 85%, #fff) 0%, transparent 60%),
            var(--fundo);
          ${wallpaper ? `background:
            linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,.12) 38%, rgba(0,0,0,0) 60%, rgba(0,0,0,.35) 100%),
            url("${encodeURI(wallpaper).replace(/"/g, "%22")}") center / cover no-repeat,
            var(--fundo);` : ""}
          color: #fff; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
        }
        .ilha {
          position: absolute; top: 11px; left: 50%; transform: translateX(-50%);
          width: 32%; height: 26px; background: #000; border-radius: 20px; z-index: 3;
        }
        .barra {
          display: flex; justify-content: flex-end; align-items: center;
          padding: 14px 26px 0; font-size: 13px; font-weight: 600; height: 26px;
        }
        .icones { display: flex; gap: 5px; align-items: center; }
        .icones svg { height: 11px; fill: #fff; }
        .data { text-align: center; margin-top: 34px; font-size: 15px; font-weight: 500; opacity: .9; }
        .hora {
          text-align: center; font-size: 76px; font-weight: 400; line-height: 1;
          letter-spacing: -2px; margin-top: 2px; font-variant-numeric: tabular-nums;
        }
        .notif {
          position: absolute; left: 10px; right: 10px; top: 46%;
          display: flex; gap: 10px; align-items: center; padding: 11px 12px;
          border-radius: 20px; color: #111;
          background: rgba(245,245,247,.82);
          backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);
          box-shadow: 0 8px 24px rgba(0,0,0,.18);
          opacity: 0; transform: translateY(-24px) scale(.96);
          transition: opacity .45s ease, transform .55s cubic-bezier(.2,.9,.3,1.25);
        }
        .notif.visivel { opacity: 1; transform: none; }
        .app-icone {
          flex: 0 0 38px; height: 38px; border-radius: 9px; overflow: hidden;
          background: #fff; display: grid; place-items: center;
        }
        .app-icone img { width: 100%; height: 100%; object-fit: cover; }
        .iniciais { font-weight: 700; font-size: 18px; color: var(--cor); }
        .conteudo { flex: 1; min-width: 0; }
        .topo { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; }
        .app-nome { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .agora { color: #6b6b70; font-size: 12px; flex: none; }
        .msg { font-size: 13px; line-height: 1.3; margin-top: 1px; }
        .home {
          position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%);
          width: 36%; height: 5px; border-radius: 3px; background: rgba(255,255,255,.85);
        }
        @media (prefers-reduced-motion: reduce) { .notif { transition: opacity .3s; transform: none; } }
      </style>
      <div class="celular" role="img" aria-label="Celular recebendo uma notificação de ${nome}">
        <span class="botao b1"></span><span class="botao b2"></span><span class="botao b3"></span>
        <div class="tela">
          <div class="ilha"></div>
          <div class="barra">
            <span class="icones">
              <svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="2.5" width="3" height="9.5" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
              <svg viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="#fff" opacity=".5"/><rect x="2" y="2" width="16" height="8" rx="2"/><rect x="23.5" y="4" width="2" height="4" rx="1" opacity=".5"/></svg>
            </span>
          </div>
          <div class="data"></div>
          <div class="hora"></div>
          <div class="notif" aria-live="polite">
            <div class="app-icone">${icone}</div>
            <div class="conteudo">
              <div class="topo"><span class="app-nome">${nome}</span><span class="agora">agora</span></div>
              <div class="msg">${mensagem}</div>
            </div>
          </div>
          <div class="home"></div>
        </div>
      </div>
    `;
  }
}

if (!customElements.get("celular-notificacao")) {
  customElements.define("celular-notificacao", CelularNotificacao);
}
