document.addEventListener("DOMContentLoaded", function () {
  var cfg = window.nextsafarLogin || {};
  var login = document.getElementById("login");
  if (!login) return;

  var bg = document.createElement("div");
  bg.className = "ns-bg";
  bg.innerHTML = '<div class="ns-blob ns-blob-1"></div><div class="ns-blob ns-blob-2"></div><div class="ns-dotgrid"></div>';
  document.body.insertBefore(bg, document.body.firstChild);

  var card = document.createElement("div");
  card.className = "ns-card";
  login.parentNode.insertBefore(card, login);

  var brand = document.createElement("div");
  brand.className = "ns-brand";
  var logo = cfg.logoUrl ? '<img src="' + cfg.logoUrl + '" alt="logo" onerror="this.style.display=\'none\'">' : "";
  brand.innerHTML =
    '<div class="ns-brand-logo-wrap"><span class="ns-brand-ring r1"></span><span class="ns-brand-ring r2"></span><div class="ns-brand-logo">' + logo + '</div></div>' +
    '<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><div class="ns-brand-name">' + (cfg.brandName || "سفر بعدی ایرانیان") + '</div><span class="ns-brand-en">Nextsafar Iranian</span></div>' +
    '<div class="ns-brand-divider"></div><div class="ns-brand-sub">پنل مدیریت</div>';
  card.appendChild(brand);
  card.appendChild(login);

  var form = document.getElementById("loginform");
  if (form) {
    var head = document.createElement("div");
    head.className = "ns-form-head";
    head.innerHTML = '<h2 class="ns-form-title">خوش آمدید</h2><p class="ns-form-sub">برای ادامه، وارد حساب کاربری شوید</p>';
    form.parentNode.insertBefore(head, form);
  }

  var pass = document.getElementById("user_pass");
  if (pass) {
    var wrap = document.createElement("div");
    wrap.className = "ns-pass-wrap";
    pass.parentNode.insertBefore(wrap, pass);
    wrap.appendChild(pass);
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "ns-pass-toggle";
    toggle.setAttribute("aria-label", "نمایش رمز");
    toggle.textContent = "👁";
    toggle.addEventListener("click", function () {
      pass.type = pass.type === "password" ? "text" : "password";
      toggle.textContent = pass.type === "password" ? "👁" : "🙈";
    });
    wrap.appendChild(toggle);
  }

  var submitBtn = document.getElementById("wp-submit");
  if (form && submitBtn) {
    form.addEventListener("submit", function () {
      submitBtn.value = cfg.loadingText || "در حال ورود...";
      submitBtn.disabled = true;
      submitBtn.style.opacity = ".7";
      submitBtn.style.cursor = "not-allowed";
    });
  }
});
