import re, pathlib, shutil, sys
ROOT = pathlib.Path('.')
P = ROOT/'apps/wordpress/wp-content/plugins/nextsafar-webhook-main'
def backup(p):
    b = p.with_suffix(p.suffix+'.bak-fix')
    if not b.exists(): shutil.copy(p, b)

# ---------- 1) PHP handler ----------
f = P/'inc/admin/class-admin.php'; s = f.read_text(encoding='utf-8')
if 'NS-FIX-v1' in s: print('PHP already patched'); 
else:
    backup(f)
    new_methods = r'''public function ajax_global_search() { // NS-FIX-v1
        if (!current_user_can('edit_posts')) wp_send_json_error(array('message'=>'Permission denied.'),403);
        if (empty($_POST['nonce']) || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['nonce'])), 'nextsafar_dashboard_nonce')) wp_send_json_error(array('message'=>'Security check failed.'),403);
        $uid = get_current_user_id();
        $rl = 'nextsafar_search_rate_'.$uid; $c = (int) get_transient($rl);
        if ($c >= 120) wp_send_json_error(array('message'=>'Too many requests.'),429);
        set_transient($rl, $c+1, MINUTE_IN_SECONDS);
        $query = isset($_POST['query']) ? sanitize_text_field(wp_unslash($_POST['query'])) : '';
        $query = $this->ns_norm($query);
        if (mb_strlen($query) < 2) wp_send_json_success(array('results'=>array()));
        $ck = 'nextsafar_search_'.md5($query.'|'.$uid);
        $cached = get_transient($ck);
        if (false !== $cached) wp_send_json_success(array('results'=>$cached,'cached'=>true));
        $merged = array(); $seen = array();
        foreach (array_merge($this->search_with_fulltext($query,4), $this->search_with_like($query,4)) as $r) {
            $k = $r['type'].'|'.$r['title']; if (isset($seen[$k])) continue; $seen[$k]=1; $merged[]=$r;
        }
        $merged = array_slice($merged, 0, 20);
        set_transient($ck, $merged, 5*MINUTE_IN_SECONDS);
        wp_send_json_success(array('results'=>$merged));
    }

    private function ns_norm($s) {
        $s = str_replace(array('ي','ك','‌','ة','أ','إ'), array('ی','ک',' ','ه','ا','ا'), (string)$s);
        return trim(preg_replace('/\s+/u',' ', $s));
    }
    private function ns_sql_norm($col) {
        return "REPLACE(REPLACE(REPLACE(REPLACE($col,'ي','ی'),'ك','ک'),'‌',' '),'ة','ه')";
    }
    private function ns_label($type) {
        if ($type==='attachment') return 'رسانه';
        if ($type==='term') return 'دسته‌بندی';
        if ($type==='user') return 'کاربر';
        $o = get_post_type_object($type);
        return $o ? $o->labels->singular_name : ucfirst($type);
    }

    private function search_with_fulltext($query, $max_per_type) {
        if (!$this->has_fulltext_index()) return array();
        $ft = $this->build_fulltext_query($query);
        if ('' === $ft) return array();
        global $wpdb;
        $types = $this->get_search_post_types();
        $ph = implode(',', array_fill(0, count($types), '%s'));
        $limit = $max_per_type * count($types);
        // ✅ FIX: order = SELECT %s, IN(...), WHERE %s, LIMIT %d
        $params = array_merge(array($ft), $types, array($ft, $limit));
        $posts = $wpdb->get_results($wpdb->prepare(
            "SELECT ID, post_title, post_type, MATCH(post_title) AGAINST(%s IN BOOLEAN MODE) AS relevance
             FROM {$wpdb->posts}
             WHERE post_type IN ($ph) AND post_status IN ('publish','draft','pending','private','future')
               AND MATCH(post_title) AGAINST(%s IN BOOLEAN MODE)
             ORDER BY relevance DESC LIMIT %d", ...$params));
        $out = array(); $per = array();
        foreach ((array)$posts as $p) {
            if (!current_user_can('edit_post', $p->ID)) continue;
            $per[$p->post_type] = ($per[$p->post_type] ?? 0) + 1;
            if ($per[$p->post_type] > $max_per_type) continue;
            $out[] = array('type'=>$p->post_type,'type_label'=>$this->ns_label($p->post_type),
                'title'=>$p->post_title,'url'=>get_edit_post_link($p->ID,'raw'));
        }
        return $out;
    }

    private function search_with_like($query, $max_per_type) {
        global $wpdb;
        $like = '%'.$wpdb->esc_like($query).'%';
        $types = $this->get_search_post_types();
        $ph = implode(',', array_fill(0, count($types), '%s'));
        $nt = $this->ns_sql_norm('p.post_title'); $nm = $this->ns_sql_norm('pm.meta_value');
        $rows = $wpdb->get_results($wpdb->prepare(
            "SELECT DISTINCT p.ID, p.post_title, p.post_type FROM {$wpdb->posts} p
             LEFT JOIN {$wpdb->postmeta} pm ON pm.post_id = p.ID
               AND (pm.meta_key LIKE '%%name_en%%' OR pm.meta_key LIKE '%%english%%' OR pm.meta_key LIKE '%%en_name%%')
             WHERE p.post_type IN ($ph) AND p.post_status IN ('publish','draft','pending','private','future')
               AND ($nt LIKE %s OR $nm LIKE %s)
             ORDER BY p.post_modified DESC LIMIT %d",
            ...array_merge($types, array($like, $like, $max_per_type*count($types)*2))));
        $out = array(); $per = array();
        foreach ((array)$rows as $p) {
            if (!current_user_can('edit_post', $p->ID)) continue;
            $per[$p->post_type] = ($per[$p->post_type] ?? 0) + 1;
            if ($per[$p->post_type] > $max_per_type) continue;
            $out[] = array('type'=>$p->post_type,'type_label'=>$this->ns_label($p->post_type),
                'title'=>$p->post_title,'url'=>get_edit_post_link($p->ID,'raw'));
        }
        // رسانه
        foreach ((array)$wpdb->get_results($wpdb->prepare(
            "SELECT ID, post_title FROM {$wpdb->posts} WHERE post_type='attachment' AND post_status='inherit' AND {$this->ns_sql_norm('post_title')} LIKE %s LIMIT %d", $like, $max_per_type)) as $a) {
            $out[] = array('type'=>'attachment','type_label'=>'رسانه','title'=>$a->post_title,'url'=>admin_url('admin.php?page=nextsafar-media'));
        }
        // همه ترم‌ها (نه فقط category)
        $taxes = array_values(get_taxonomies(array('public'=>true), 'names'));
        if ($taxes) {
            $tph = implode(',', array_fill(0, count($taxes), '%s'));
            foreach ((array)$wpdb->get_results($wpdb->prepare(
                "SELECT t.term_id, t.name, tt.taxonomy FROM {$wpdb->terms} t
                 JOIN {$wpdb->term_taxonomy} tt ON t.term_id=tt.term_id
                 WHERE tt.taxonomy IN ($tph) AND {$this->ns_sql_norm('t.name')} LIKE %s LIMIT %d",
                ...array_merge($taxes, array($like, $max_per_type*2)))) as $t) {
                $out[] = array('type'=>'term','type_label'=>'دسته‌بندی','title'=>$t->name,
                    'url'=>admin_url('term.php?taxonomy='.$t->taxonomy.'&tag_ID='.$t->term_id));
            }
        }
        // کاربران
        if (current_user_can('list_users')) {
            foreach ((array)$wpdb->get_results($wpdb->prepare(
                "SELECT ID, display_name, user_email FROM {$wpdb->users}
                 WHERE user_login LIKE %s OR user_email LIKE %s OR {$this->ns_sql_norm('display_name')} LIKE %s LIMIT %d",
                $like,$like,$like,$max_per_type)) as $u) {
                $out[] = array('type'=>'user','type_label'=>'کاربر','title'=>$u->display_name.' ('.$u->user_email.')',
                    'url'=>admin_url('user-edit.php?user_id='.$u->ID));
            }
        }
        return $out;
    }

    '''
    start = s.index('public function ajax_global_search()')
    end = s.index('public static function create_fulltext_index()')
    s = s[:start] + new_methods + s[end:]
    # get_search_post_types → همه پست‌تایپ‌های عمومی + CPTهای پلاگین
    s = re.sub(r"private function get_search_post_types\(\)\s*\{.*?\n    \}",
"""private function get_search_post_types() { // NS-FIX-v1
        $types = get_post_types(array('public'=>true), 'names');
        unset($types['attachment']);
        foreach (array('hotel','destination','restaurant','airport','hospital','visa','travelguide','travelnews','tour','ship','train') as $pt) {
            if (post_type_exists($pt)) $types[$pt] = $pt;
        }
        return array_values($types);
    }""", s, count=1, flags=re.S)
    f.write_text(s, encoding='utf-8'); print('✅ class-admin.php patched')

# ---------- 2) localize روی خودِ اسکریپت search ----------
f = P/'inc/admin/class-assets.php'; s = f.read_text(encoding='utf-8')
if 'nextsafarSearch' not in s:
    backup(f)
    anchor = "wp_enqueue_script(\n        'nextsafar-search',"
    i = s.index(anchor); j = s.index(');', i) + 2
    inject = "\n\n    wp_localize_script('nextsafar-search', 'nextsafarSearch', array(\n        'ajaxUrl' => admin_url('admin-ajax.php'),\n        'nonce'   => wp_create_nonce('nextsafar_dashboard_nonce'),\n    )); // NS-FIX-v1"
    s = s[:j] + inject + s[j:]
    f.write_text(s, encoding='utf-8'); print('✅ class-assets.php patched')

# ---------- 3) JS بازنویسی کامل (delegation — بدون وابستگی به زمان init) ----------
f = P/'assets/admin/js/modules/search.js'; backup(f)
f.write_text(r'''/** NextSafar Global Search — NS-FIX-v1 (delegation-based, injection-safe) */
(function () {
  "use strict";
  var IN = "#nextsafar-global-search", BOX = "#nextsafar-search-results";
  var timer = null, ctrl = null, cache = {};
  function cfg() {
    var c = window.nextsafarSearch || {}, a = window.nextsafarAdmin || {};
    return { url: c.ajaxUrl || a.ajaxUrl || window.ajaxurl, nonce: c.nonce || a.dashboardNonce };
  }
  function box() { return document.querySelector(BOX); }
  function esc(t) { var d = document.createElement("div"); d.textContent = t == null ? "" : String(t); return d.innerHTML; }
  function show(html) { var b = box(); if (b) { b.innerHTML = html; b.style.display = "block"; } }
  function hide() { var b = box(); if (b) b.style.display = "none"; }
  var ICONS = { post:"📝", page:"📄", hotel:"🏨", destination:"🗺️", restaurant:"🍽️", airport:"✈️",
    hospital:"🏥", visa:"🛂", travelguide:"📖", travelnews:"📰", tour:"🧳", ship:"🚢", train:"🚆",
    attachment:"🖼️", term:"▧", category:"▧", user:"👤" };
  function render(items) {
    if (!items || !items.length) return show('<div class="search-results-empty">نتیجه‌ای یافت نشد</div>');
    var h = '<div class="search-results-header">نتایج جستجو</div>';
    items.forEach(function (it) {
      h += '<a href="' + esc(it.url) + '" class="search-result-item"><div class="search-result-icon">' +
challenge = (ICONS[it.type] || "📋") + '</div><div class="search-result-content"><strong>' +
        esc(it.title) + '</strong><small>' + esc(it.type_label || it.type) + '</small></div></a>';
    });
    show(h);
  }
  function run(q) {
    if (cache[q]) return render(cache[q]);
    var c = cfg();
    if (!c.url || !c.nonce) return show('<div class="search-results-empty">پیکربندی جستجو ناقص است</div>');
    show('<div class="search-results-empty">در حال جستجو...</div>');
    if (ctrl) ctrl.abort();
    ctrl = new AbortController();
    var fd = new FormData();
    fd.append("action", "nextsafar_global_search"); fd.append("nonce", c.nonce); fd.append("query", q);
    fetch(c.url, { method: "POST", body: fd, credentials: "same-origin", signal: ctrl.signal })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.success) throw new Error("fail");
        cache[q] = j.data.results || []; render(cache[q]);
      })
      .catch(function (e) { if (e.name !== "AbortError") show('<div class="search-results-empty">خطا در جستجو</div>'); });
  }
  document.addEventListener("input", function (e) {
    if (!e.target || !e.target.matches || !e.target.matches(IN)) return;
    var q = e.target.value.trim(); clearTimeout(timer);
    if (q.length < 2) return hide();
    timer = setTimeout(function () { run(q); }, 300);
  });
  document.addEventListener("focusin", function (e) {
    if (e.target.matches && e.target.matches(IN) && e.target.value.trim().length >= 2) run(e.target.value.trim());
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".topbar-search")) hide(); });
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
      var i = document.querySelector(IN); if (i) { e.preventDefault(); i.focus(); i.select(); }
    }
    if (e.key === "Escape") hide();
  });
})();
'''.replace('challenge = (ICONS', '(ICONS'), encoding='utf-8')
print('✅ search.js rewritten')
