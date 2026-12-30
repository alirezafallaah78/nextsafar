(function ($) {
  "use strict";
  $(document).ready(function () {
    var frame;

    /* آپلود / انتخاب پرچم */
    $(document).off("click.nsFlagUpload", "#ns-flag-upload").on("click.nsFlagUpload", "#ns-flag-upload", function (e) {
      e.preventDefault();
      if (typeof wp === "undefined" || !wp.media) { return; }
      if (frame) { frame.open(); return; }
      frame = wp.media({
        title: "انتخاب یا آپلود پرچم",
        button: { text: "انتخاب پرچم" },
        library: { type: "image" },
        multiple: false
      });
      frame.on("select", function () {
        var att = frame.state().get("selection").first().toJSON();
        var url = att.url;
        $("#ns-country-flag").val(url);
        $("#ns-country-flag-source").val("manual");
        $("#ns-flag-preview").html('<img src="' + url + '" alt="پرچم">');
        $(".ns-flag-status").html('<span class="ns-badge ns-badge-manual">🔒 دستی</span>');
      });
      frame.open();
    });

    /* حذف پرچم */
    $(document).off("click.nsFlagRemove", "#ns-flag-remove").on("click.nsFlagRemove", "#ns-flag-remove", function (e) {
      e.preventDefault();
      $("#ns-country-flag").val("");
      $("#ns-country-iso").val("");
      $("#ns-country-flag-source").val("");
      $("#ns-flag-preview").html('<div class="ns-flag-placeholder">پرچمی انتخاب نشده</div>');
      $(".ns-flag-status").html('<span class="ns-badge ns-badge-empty">⚠️ خالی</span>');
    });
  });
})(jQuery);
