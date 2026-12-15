(function () {
  "use strict";

  if (window.__eliteDentalTrackingLoaded) return;
  window.__eliteDentalTrackingLoaded = true;

  var GA4_ID = "G-R2EVNKP5X2";
  var ADS_ID = "AW-17413230320";
  var FORM_SEND_TO = "AW-17413230320/RHn1CIDT7NccEPCdo-9A";
  var PHONE_CLICK_SEND_TO = "AW-17413230320/Ah5MCIPT7NccEPCdo-9A";
  var WEBSITE_CALL_SEND_TO = "AW-17413230320/P9ykCKOM5ukcEPCdo-9A";
  var FORM_MARKER_KEY = "eliteDentalConfirmedFormPending";
  var FORM_MARKER_MAX_AGE_MS = 30 * 60 * 1000;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  var hasGtagLoader = Boolean(document.querySelector('script[src*="googletagmanager.com/gtag/js"]'));
  var hasGa4Config = window.dataLayer.some(function (entry) {
    return entry && entry[0] === "config" && entry[1] === GA4_ID;
  });

  if (!hasGtagLoader) {
    var loader = document.createElement("script");
    loader.async = true;
    loader.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
    document.head.appendChild(loader);
    window.gtag("js", new Date());
  }

  if (!hasGa4Config) window.gtag("config", GA4_ID);
  window.gtag("config", ADS_ID);

  // Google Ads replaces these exact displayed numbers only for eligible ad sessions.
  // Separate calls preserve correct routing for both offices.
  window.gtag("config", WEBSITE_CALL_SEND_TO, {
    phone_conversion_number: "(865) 397-5422"
  });
  window.gtag("config", WEBSITE_CALL_SEND_TO, {
    phone_conversion_number: "(865) 475-8331"
  });

  function currentPath() {
    return window.location.pathname || "/";
  }

  function officeFromTelephone(href) {
    var digits = String(href || "").replace(/\D/g, "");
    if (digits.slice(-10) === "8653975422") return "Dandridge";
    if (digits.slice(-10) === "8654758331") return "Jefferson City";
    return "Unspecified";
  }

  // Google Ads call tracking swaps the visible number for ad visitors, so the
  // office is read from data-office in the HTML before falling back to digits.
  function officeFromLink(link) {
    var tagged = link.getAttribute("data-office");
    if (tagged === "dandridge") return "Dandridge";
    if (tagged === "jefferson-city") return "Jefferson City";
    return officeFromTelephone(link.getAttribute("href"));
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest('a[href^="tel:"]');
    if (!link) return;

    var office = officeFromLink(link);
    window.gtag("event", "phone_call_click", {
      office_location: office,
      page_path: currentPath()
    });
    window.gtag("event", "conversion", {
      send_to: PHONE_CLICK_SEND_TO
    });
  });

  function storePendingForm(formIdentifier, officeLocation) {
    var marker = {
      form_identifier: formIdentifier || "appointment_request",
      office_location: officeLocation || "Unspecified",
      submitted_at: Date.now()
    };
    try {
      window.sessionStorage.setItem(FORM_MARKER_KEY, JSON.stringify(marker));
    } catch (_) {
      // Storage can be unavailable in hardened browsers. The form still submits normally.
    }
  }

  function consumePendingForm() {
    var raw;
    try {
      raw = window.sessionStorage.getItem(FORM_MARKER_KEY);
      window.sessionStorage.removeItem(FORM_MARKER_KEY);
    } catch (_) {
      return null;
    }
    if (!raw) return null;

    try {
      var marker = JSON.parse(raw);
      var age = Date.now() - Number(marker.submitted_at || 0);
      if (age < 0 || age > FORM_MARKER_MAX_AGE_MS) return null;
      return marker;
    } catch (_) {
      return null;
    }
  }

  window.EliteDentalTracking = {
    prepareFormSuccess: storePendingForm,
    consumePendingForm: consumePendingForm,
    recordConfirmedForm: function (marker) {
      if (!marker) return false;
      var context = {
        form_identifier: marker.form_identifier,
        office_location: marker.office_location,
        page_path: currentPath()
      };
      window.gtag("event", "generate_lead", context);
      window.gtag("event", "conversion", {
        send_to: FORM_SEND_TO
      });
      return true;
    }
  };

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("form[data-elite-form]").forEach(function (form) {
      form.addEventListener("submit", function () {
        var selectorId = form.getAttribute("data-location-select");
        var selector = selectorId ? document.getElementById(selectorId) : null;
        var office = selector && selector.value ? selector.value : "Unspecified";
        storePendingForm(form.getAttribute("data-elite-form"), office);
      });
    });
  });
})();

// Patient navigation, independent of analytics.
(function () {
  function mount() {
    if (document.getElementById('elite-mobile-actions') ||
        /\/(privacy|accessibility|thank-you)(\.html)?\/?$/.test(location.pathname)) return;
    const phone = matchMedia('(max-width: 767px)');
    const anchor = document.querySelector('.hero-phones, .hero-actions, .loc-hero-btns, .blog-hero, .hero, main h1, h1');
    if (!anchor) return;
    const threshold = document.querySelector('.hero-phones') || anchor;
    const form = document.querySelector('#request-form, #contact-form');
    const jc = location.pathname.includes('/jefferson-city-dentist');
    const bar = document.createElement('div');
    bar.id = 'elite-mobile-actions';
    bar.role = 'group';
    bar.setAttribute('aria-label', 'Appointment options');
    const style = document.createElement('style');
    style.textContent = `
      #elite-mobile-actions{display:none}
      @media(max-width:767px){
        #elite-mobile-actions.active{position:fixed;inset:auto 0 0;z-index:990;display:flex;gap:9px;padding:9px 14px calc(9px + env(safe-area-inset-bottom,0px));background:white;box-shadow:0 -3px 18px #082d5120}
        #elite-mobile-actions a{box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:24px;border:1.5px solid #105d90;gap:7px;font:600 clamp(13px,3.9vw,15px)/1.2 Outfit,sans-serif;text-align:center;text-decoration:none;background:white;color:#105d90;width:33%}
        #elite-mobile-actions a+a{flex:1;background:#105d90;color:white}
        #elite-mobile-actions svg{flex:none}
        body:has(#elite-mobile-actions.active)::after{content:"";display:block;height:calc(64px + env(safe-area-inset-bottom,0px))}
      }`;
    document.head.append(style);
    function link(label, url, paths) {
      const a = document.createElement('a');
      a.href = url;
      a.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
      a.append(label);
      bar.append(a);
      return a;
    }
    const call = link('Call Us', jc ? 'tel:+18654758331' : 'tel:+18653975422', '<path d="M3 3h5l2 5-3 3q2 4 6 6l3-3 5 2v5C11 22 2 13 3 3Z"/>');
    call.dataset.office = jc ? 'jefferson-city' : 'dandridge';
    call.setAttribute('aria-label', jc ? 'Call us in Jefferson City' : 'Call us in Dandridge');
    link('Request Appointment', form ? '#' + form.id : '/#contact-form', '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>');
    document.body.append(bar);
    function refresh() {
      const box = form && form.getBoundingClientRect();
      bar.classList.toggle('active', phone.matches && threshold.getBoundingClientRect().bottom <= 0 &&
        !(box && box.top < innerHeight && box.bottom > 0));
    }
    let queued = false;
    function schedule() {
      if (queued || !phone.matches) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; refresh(); });
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('load', refresh);
    phone.addEventListener('change', refresh);
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
