// Script común de la web. Se carga con "defer", así que el HTML ya está listo.
(function () {
  // Textos que escribe este script; la página en inglés lleva <html lang="en">
  var INGLES = document.documentElement.lang === 'en';
  function t(es, en) { return INGLES ? en : es; }

  // Aviso de cookies: Google Analytics (vía GTM) solo se carga si el usuario acepta.
  // El cargador está en js/consent.js, en el <head> de cada página (window.cargarAnalitica).
  var CLAVE = 'cookies-consentimiento';
  var DOCE_MESES = 365 * 24 * 60 * 60 * 1000;

  function leerDecision() {
    try {
      var fecha = +localStorage.getItem(CLAVE + '-fecha') || 0;
      if (Date.now() - fecha >= DOCE_MESES) return null;
      return localStorage.getItem(CLAVE);
    } catch (e) { return null; }
  }

  function guardarDecision(valor) {
    try {
      localStorage.setItem(CLAVE, valor);
      localStorage.setItem(CLAVE + '-fecha', String(Date.now()));
    } catch (e) {}
  }

  function borrarCookiesAnalitica() {
    var dominio = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var nombre = c.split('=')[0].trim();
      if (/^_ga/.test(nombre)) {
        ['', '; domain=' + location.hostname, '; domain=.' + dominio].forEach(function (d) {
          document.cookie = nombre + '=; Max-Age=0; path=/' + d;
        });
      }
    });
  }

  var banner = null;

  // Alto del aviso, para que la burbuja de WhatsApp se coloque por encima (src/styles.css)
  function medirBanner() {
    document.documentElement.style.setProperty('--alto-aviso', (banner ? banner.offsetHeight : 0) + 'px');
  }

  function cerrarBanner() {
    if (banner) { banner.remove(); banner = null; medirBanner(); }
  }

  function decidir(valor) {
    guardarDecision(valor);
    if (valor === 'aceptadas') {
      if (window.cargarAnalitica) window.cargarAnalitica();
    } else {
      if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
      borrarCookiesAnalitica();
    }
    cerrarBanner();
  }

  function mostrarBanner() {
    if (banner) return;
    banner = document.createElement('div');
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', t('Aviso de cookies', 'Cookie notice'));
    banner.className = 'fixed inset-x-0 bottom-0 z-[1000] md:p-4';
    banner.innerHTML =
      '<div class="mx-auto max-w-3xl border-t border-line bg-white p-3 text-body shadow-lg md:flex md:items-center md:gap-6 md:rounded-xl md:border md:p-5">' +
        '<p class="text-sm leading-snug">' + t('Si las aceptas, usamos cookies de Google Analytics para contar las visitas.', 'If you accept, we use Google Analytics cookies to count visits.') + ' ' +
        '<a href="/politica-cookies/" class="link-text">' + t('Más información<span class="sr-only"> sobre las cookies</span>', 'More information (in Spanish)') + '</a></p>' +
        '<div class="mt-2.5 flex shrink-0 gap-3 md:mt-0">' +
          '<button type="button" data-consent="rechazadas" class="btn-secondary min-h-11 flex-1 md:flex-none">' + t('Rechazar', 'Reject') + '</button>' +
          '<button type="button" data-consent="aceptadas" class="btn-primary min-h-11 flex-1 md:flex-none">' + t('Aceptar', 'Accept') + '</button>' +
        '</div>' +
      '</div>';
    banner.querySelectorAll('[data-consent]').forEach(function (btn) {
      btn.addEventListener('click', function () { decidir(btn.getAttribute('data-consent')); });
    });
    document.body.appendChild(banner);
    medirBanner();
  }

  if (!leerDecision()) mostrarBanner();
  window.addEventListener('resize', medirBanner);

  // "Configurar cookies" en el pie: vuelve a mostrar el aviso
  document.querySelectorAll('[data-cookie-settings]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      mostrarBanner();
      var primero = banner && banner.querySelector('button');
      if (primero) primero.focus();
    });
  });

  // Menú móvil: botón que abre y cierra la navegación
  var menuBtn = document.querySelector('[data-menu-toggle]');
  var menu = document.getElementById('menu-principal');
  if (menuBtn && menu) {
    function setMenu(abierto) {
      menuBtn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      menu.classList.toggle('hidden', !abierto);
      menuBtn.querySelector('[data-menu-icon="abrir"]').classList.toggle('hidden', abierto);
      menuBtn.querySelector('[data-menu-icon="cerrar"]').classList.toggle('hidden', !abierto);
    }
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    // Al elegir un enlace (p. ej. "Pedir presupuesto") se cierra el menú
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a') && menuBtn.getAttribute('aria-expanded') === 'true') setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); }
    });
  }

  // Formulario de presupuesto: valida y abre WhatsApp (o el correo) con el mensaje ya escrito.
  // No se envía nada a ningún servidor: el cliente pulsa "Enviar" en su propia aplicación.
  // Por eso no hay filtro antispam (un robot no puede hacernos llegar nada) y por eso nunca
  // se dice que la solicitud se ha recibido: la web no puede saberlo.
  document.querySelectorAll('form[data-form]').forEach(function (form) {
    form.noValidate = true; // sin JS se usa la validación del navegador
    var estado = form.querySelector('[data-form-estado]');
    var campos = form.querySelectorAll('input[required], textarea[required]');
    var botonCorreo = form.querySelector('[data-form-correo]');

    // Un campo relleno solo con espacios cuenta como vacío
    function error(campo) {
      if (campo.type === 'checkbox') return campo.checked ? '' : t('Debes aceptar la política de privacidad.', 'Please accept the privacy policy.');
      if (!campo.value.trim()) return campo.getAttribute('data-error') || t('Este campo es obligatorio.', 'This field is required.');
      return campo.validity.tooLong ? t('El texto es demasiado largo.', 'The text is too long.') : '';
    }

    function marcar(campo) {
      var texto = error(campo);
      var aviso = document.getElementById(campo.id + '-error');
      campo.setAttribute('aria-invalid', texto ? 'true' : 'false');
      if (aviso) {
        aviso.textContent = texto;
        aviso.classList.toggle('hidden', !texto);
        if (texto) campo.setAttribute('aria-describedby', aviso.id); else campo.removeAttribute('aria-describedby');
      }
      return !texto;
    }

    // Una vez marcado un error, se corrige en cuanto el usuario escribe
    campos.forEach(function (campo) {
      campo.addEventListener(campo.type === 'checkbox' ? 'change' : 'input', function () {
        if (campo.getAttribute('aria-invalid') === 'true') marcar(campo);
      });
    });

    // Los asteriscos son la negrita de WhatsApp; en el correo y al copiar sobran
    function componer(negrita) {
      var m = negrita ? '*' : '';
      var lineas = [t('Hola, quiero pedir presupuesto desde la web.', 'Hello, I would like a quote (from your website).'), '', m + t('Servicio:', 'Service:') + m + ' ' + form.getAttribute('data-wa-asunto')];
      form.querySelectorAll('[data-wa]').forEach(function (campo) {
        var valor = campo.value.trim();
        if (valor) lineas.push(m + campo.getAttribute('data-wa') + ':' + m + ' ' + valor);
      });
      return lineas.join('\n');
    }

    function abrirWhatsApp() {
      var url = form.getAttribute('data-wa-numero') + '?text=' + encodeURIComponent(componer(true));
      var ventana = window.open(url, '_blank');
      if (ventana) ventana.opener = null; else window.location.href = url;
    }

    function abrirCorreo() {
      window.location.href = 'mailto:' + form.getAttribute('data-correo') +
        '?subject=' + encodeURIComponent(t('Presupuesto: ', 'Quote: ') + form.getAttribute('data-wa-asunto')) +
        '&body=' + encodeURIComponent(componer(false).replace(/\n/g, '\r\n'));
    }

    // Si el navegador no deja copiar, se enseña el mensaje seleccionado para copiarlo a mano
    function copiar(boton) {
      function aMano() {
        var caja = estado.querySelector('textarea');
        if (!caja) {
          caja = document.createElement('textarea');
          caja.readOnly = true;
          caja.className = 'field mt-4 h-40';
          caja.setAttribute('aria-label', t('Tu mensaje, para copiar', 'Your message, to copy'));
          estado.appendChild(caja);
        }
        caja.value = componer(false);
        caja.focus();
        caja.select();
      }
      if (!navigator.clipboard) { aMano(); return; }
      navigator.clipboard.writeText(componer(false)).then(function () { boton.textContent = t('Mensaje copiado', 'Message copied'); }, aMano);
    }

    // Las salidas son botones y no enlaces: Analytics registra la dirección de los enlaces
    // externos que se pulsan, y esta lleva dentro el nombre y el mensaje del cliente.
    function mostrarEstado(canal) {
      estado.className = 'rounded-lg border border-line bg-sky p-5 text-base text-body';
      estado.setAttribute('role', 'status');
      estado.innerHTML =
        '<p><strong class="text-ink">' + t('Falta un paso: pulsa «Enviar» en ', 'One more step: press “Send” in ') + (canal === 'correo' ? t('tu correo', 'your email') : 'WhatsApp') + '.</strong> ' +
        t('Hasta entonces no nos llega nada.', 'We do not receive anything until you do.') + '</p>' +
        '<p class="mt-3">' + t('¿No se ha abierto? Tu mensaje sigue aquí:', 'Did it not open? Your message is still here:') + '</p>' +
        '<div class="mt-3 grid gap-3">' +
          '<button type="button" class="btn-secondary" data-salida="whatsapp">' + t('Abrir WhatsApp', 'Open WhatsApp') + '</button>' +
          '<button type="button" class="btn-secondary" data-salida="correo">' + t('Enviar por correo', 'Send by email') + '</button>' +
          '<button type="button" class="btn-secondary" data-salida="copiar">' + t('Copiar el mensaje', 'Copy the message') + '</button>' +
        '</div>' +
        '<p class="mt-4">' + t('Nuestro correo:', 'Our email:') + ' <span class="block break-words font-semibold text-ink">' + form.getAttribute('data-correo') + '</span></p>' +
        '<p class="mt-2">' + t('O llámanos al', 'Or call us on') + ' <a class="link-text whitespace-nowrap" href="tel:+34622115760">' + t('622 115 760', '+34 622 115 760') + '</a>.</p>';
      estado.focus();
    }

    estado.addEventListener('click', function (e) {
      var boton = e.target.closest('[data-salida]');
      if (!boton) return;
      var salida = boton.getAttribute('data-salida');
      if (salida === 'whatsapp') abrirWhatsApp();
      else if (salida === 'correo') abrirCorreo();
      else copiar(boton);
    });

    function enviar(canal) {
      var primero = null;
      campos.forEach(function (campo) {
        if (!marcar(campo) && !primero) primero = campo;
      });
      if (primero) { primero.focus(); return; }

      mostrarEstado(canal);
      if (window.dataLayer) window.dataLayer.push({ event: 'generate_lead', formulario: form.getAttribute('data-wa-asunto'), canal: canal });
      if (canal === 'correo') abrirCorreo(); else abrirWhatsApp();
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); enviar('whatsapp'); });
    if (botonCorreo) {
      botonCorreo.classList.remove('hidden');
      botonCorreo.addEventListener('click', function () { enviar('correo'); });
    }
  });
})();
