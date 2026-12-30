import pathlib, re
MU = pathlib.Path('apps/wordpress/wp-content/mu-plugins'); MU.mkdir(parents=True, exist_ok=True)

# کشف تنظیمات موجود core-config تا همان‌ها را reuse کنیم
cfg = (MU/'nextsafar-core-config.php')
cfg_txt = cfg.read_text(encoding='utf-8') if cfg.exists() else ''
consts = re.findall(r"define\(\s*'([A-Z_]+)'", cfg_txt)
print('constants found in core-config:', consts)
core_const = next((c for c in consts if 'CORE' in c and 'URL' in c), None)
secret_const = next((c for c in consts if 'SECRET' in c or 'TOKEN' in c), None)
CORE_EXPR = f"(defined('{core_const}') ? {core_const} : get_option('nextsafar_core_url','http://localhost:4000'))" if core_const else "get_option('nextsafar_core_url', defined('NEXTSAFAR_CORE_URL') ? NEXTSAFAR_CORE_URL : 'http://localhost:4000')"
SECRET_EXPR = f"(defined('{secret_const}') ? {secret_const} : get_option('nextsafar_identity_secret',''))" if secret_const else "get_option('nextsafar_identity_secret','')"

COMMON = f'''<?php
/** NextSafar FixPack — NS-FIX-v1 */
if (!defined('ABSPATH')) exit;
function ns_fp_core_url() {{ return {CORE_EXPR}; }}
function ns_fp_secret() {{
    $s = {SECRET_EXPR};
    if (!$s) {{ $s = get_option('nextsafar_identity_secret'); if (!$s) {{ $s = wp_generate_password(48,false,false); update_option('nextsafar_identity_secret',$s); }} }}
    return $s;
}}
function ns_fp_norm($s) {{
    $s = str_replace(array('ي','ك','‌','ة','أ','إ'), array('ی','ک',' ','ه','ا','ا'), (string)$s);
    return trim(preg_replace('/\\s+/u',' ', $s));
}}
function ns_fp_sql_norm($col) {{ return "REPLACE(REPLACE(REPLACE(REPLACE($col,'ي','ی'),'ك','ک'),'‌',' '),'ة','ه')"; }}
function ns_fp_mobile($m) {{
    $m = preg_replace('/\\D+/', '', (string)$m);
    if (strpos($m,'98')===0 && strlen($m)>10) $m = '0'.substr($m,2);
    if (strpos($m,'9')===0 && strlen($m)==10) $m = '0'.$m;
    return $m;
}}
function ns_fp_check_sig($req) {{
    $ts = $req->get_header('x-ns-timestamp'); $sig = $req->get_header('x-ns-signature');
    if (!$ts || !$sig || abs(time()-(int)$ts) > 300) return false;
    $calc = hash_hmac('sha256', $ts.'.'.$req->get_body(), ns_fp_secret());
    return hash_equals($calc, (string)$sig);
}}
function ns_fp_user_mobile($uid) {{
    foreach (array('mobile','phone','user_mobile','billing_phone') as $k) {{
        $v = get_user_meta($uid,$k,true); if ($v) return ns_fp_mobile($v);
    }} return '';
}}
'''
(MU/'nextsafar-fixpack-common.php').write_text(COMMON, encoding='utf-8')

# ---------- A) REST search + facets (باگ ۷ و ۸) ----------
SEARCH = r'''<?php
if (!defined('ABSPATH')) exit; // NS-FIX-v1
add_action('rest_api_init', function () {
    register_rest_route('nextsafar/v1', '/global-search', array(
        'methods' => 'GET', 'permission_callback' => '__return_true',
        'args' => array('q'=>array('required'=>true),'limit'=>array('default'=>12)),
        'callback' => function ($req) {
            global $wpdb;
            $q = ns_fp_norm(sanitize_text_field($req['q']));
            if (mb_strlen($q) < 2) return rest_ensure_response(array());
            $limit = min(30, max(1,(int)$req['limit']));
            $ck = 'ns_gsearch_'.md5($q.$limit);
            if (false !== ($c = get_transient($ck))) return rest_ensure_response($c);
            $types = array_values(array_filter(array('hotel','destination','airport','restaurant','hospital','visa','travelguide','travelnews','tour','post','page'), 'post_type_exists'));
            $ph = implode(',', array_fill(0, count($types), '%s'));
            $like = '%'.$wpdb->esc_like($q).'%';
            $pref = $wpdb->esc_like($q).'%';
            $nt = ns_fp_sql_norm('p.post_title'); $nm = ns_fp_sql_norm('pm.meta_value');
            $rows = $wpdb->get_results($wpdb->prepare(
                "SELECT DISTINCT p.ID, p.post_title, p.post_type,
                    CASE WHEN $nt LIKE %s THEN 0 WHEN $nt LIKE %s THEN 1 ELSE 2 END AS rnk
                 FROM {$wpdb->posts} p
                 LEFT JOIN {$wpdb->postmeta} pm ON pm.post_id=p.ID
                   AND (pm.meta_key LIKE '%%name_en%%' OR pm.meta_key LIKE '%%english%%' OR pm.meta_key LIKE '%%en_name%%')
                 WHERE p.post_type IN ($ph) AND p.post_status='publish'
                   AND ($nt LIKE %s OR $nm LIKE %s)
                 ORDER BY rnk ASC, p.post_modified DESC LIMIT %d",
                ...array_merge(array($pref,$like),$types,array($like,$like,$limit*2))));
            $out = array(); $per = array();
            foreach ((array)$rows as $r) {
                $per[$r->post_type] = ($per[$r->post_type] ?? 0)+1;
                if ($per[$r->post_type] > 4 || count($out) >= $limit) continue;
                $en = '';
                foreach (array('name_en','_name_en','english_name','_english_name','name_english','_name_english','en_name','_en_name') as $k) {
                    $v = get_post_meta($r->ID,$k,true); if ($v) { $en = $v; break; }
                }
                $out[] = array('id'=>(int)$r->ID,'title'=>$r->post_title,'title_en'=>$en,
                    'url'=>get_permalink($r->ID),'type'=>'post','subtype'=>$r->post_type);
            }
            set_transient($ck,$out,5*MINUTE_IN_SECONDS);
            return rest_ensure_response($out);
        }));
    register_rest_route('nextsafar/v1', '/search-facets', array(
        'methods'=>'GET','permission_callback'=>'__return_true',
        'callback'=>function($req){
            $type = sanitize_key($req['type'] ?? 'destination');
            $map = array('destination'=>'destination_category','airport'=>'airport_category',
                'restaurant'=>'restaurant_category','hospital'=>'hospital_category','travelguide'=>'travelguide_category');
            $tax = $map[$type] ?? '';
            if (!$tax || !taxonomy_exists($tax)) return rest_ensure_response(array('countries'=>array(),'cities'=>array()));
            $ck='ns_facets_'.$tax; if(false!==($c=get_transient($ck))) return rest_ensure_response($c);
            $terms = get_terms(array('taxonomy'=>$tax,'hide_empty'=>false,'number'=>800));
            $countries=array(); $cities=array();
            if (!is_wp_error($terms)) foreach ($terms as $t) {
                $item=array('slug'=>$t->slug,'name'=>$t->name,'count'=>(int)$t->count,'parent'=>(int)$t->parent);
                if ((int)$t->parent===0) $countries[]=$item; else $cities[]=$item;
            }
            $res=array('countries'=>$countries,'cities'=>$cities);
            set_transient($ck,$res,10*MINUTE_IN_SECONDS);
            return rest_ensure_response($res);
        }));
});
'''
(MU/'nextsafar-search-api.php').write_text(SEARCH, encoding='utf-8')

# ---------- B) Weather (باگ ۴) — Open-Meteo بدون کلید + خروجی سازگار با OWM ----------
WEATHER = r'''<?php
if (!defined('ABSPATH')) exit; // NS-FIX-v1
function nextsafar_weather_get($lat, $lon) {
    $lat = round((float)$lat, 4); $lon = round((float)$lon, 4);
    $ck = 'ns_weather_'.md5("$lat|$lon");
    $fresh = get_transient($ck);
    if (false !== $fresh) return $fresh;
    $url = 'https://api.open-meteo.com/v1/forecast?latitude='.$lat.'&longitude='.$lon
         .'&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m'
         .'&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7';
    $r = wp_remote_get($url, array('timeout'=>10));
    if (is_wp_error($r) || wp_remote_retrieve_response_code($r) != 200) {
        $stale = get_option('ns_weather_stale_'.md5("$lat|$lon")); // fallback آخرین دیتای سالم
        return $stale ? $stale : new WP_Error('weather_unavailable', 'Weather provider unavailable');
    }
    $j = json_decode(wp_remote_retrieve_body($r), true);
    if (!$j || !isset($j['current'])) return new WP_Error('weather_bad', 'Bad weather payload');
    update_option('ns_weather_stale_'.md5("$lat|$lon"), $j, false);
    set_transient($ck, $j, 30*MINUTE_IN_SECONDS);
    return $j;
}
function ns_weather_owm_shape($j) { // سازگار با OpenWeatherMap تا مصرف‌کننده‌ها نشکنند
    $map = array(0=>array('Clear','clear sky','01d'),1=>array('Clouds','few clouds','02d'),2=>array('Clouds','partly cloudy','03d'),
        3=>array('Clouds','overcast','04d'),45=>array('Fog','fog','50d'),48=>array('Fog','fog','50d'),
        51=>array('Drizzle','drizzle','09d'),61=>array('Rain','rain','10d'),63=>array('Rain','rain','10d'),
        65=>array('Rain','heavy rain','10d'),71=>array('Snow','snow','13d'),73=>array('Snow','snow','13d'),
        75=>array('Snow','heavy snow','13d'),80=>array('Rain','showers','09d'),95=>array('Thunderstorm','thunderstorm','11d'));
    $cc = $j['current']; $code = (int)($cc['weather_code'] ?? 0);
    $m = $map[$code] ?? $map[2];
    $daily = array();
    if (!empty($j['daily']['time'])) foreach ($j['daily']['time'] as $i=>$d) {
        $dc = (int)($j['daily']['weather_code'][$i] ?? 2); $dm = $map[$dc] ?? $map[2];
        $daily[] = array('dt'=>strtotime($d),'temp'=>array('min'=>$j['daily']['temperature_2m_min'][$i],'max'=>$j['daily']['temperature_2m_max'][$i]),
            'weather'=>array(array('main'=>$dm[0],'description'=>$dm[1],'icon'=>$dm[2])));
    }
    return array('coord'=>array('lat'=>$j['latitude'],'lon'=>$j['longitude']),
        'weather'=>array(array('main'=>$m[0],'description'=>$m[1],'icon'=>$m[2])),
        'main'=>array('temp'=>$cc['temperature_2m'] ?? null,'feels_like'=>$cc['apparent_temperature'] ?? null,'humidity'=>$cc['relative_humidity_2m'] ?? null),
        'wind'=>array('speed'=>$cc['wind_speed_10m'] ?? null),'daily'=>$daily,'dt'=>time(),'name'=>'');
}
add_action('rest_api_init', function () {
    register_rest_route('nextsafar/v1', '/weather', array('methods'=>'GET','permission_callback'=>'__return_true',
        'callback'=>function($req){
            $j = nextsafar_weather_get($req['lat'] ?? 0, $req['lon'] ?? 0);
            if (is_wp_error($j)) return new WP_REST_Response(array('error'=>$j->get_error_message()), 503);
            return rest_ensure_response($j);
        }));
    register_rest_route('nextsafar/v1', '/weather/owm', array('methods'=>'GET','permission_callback'=>'__return_true',
        'callback'=>function($req){
            $j = nextsafar_weather_get($req['lat'] ?? 0, $req['lon'] ?? 0);
            if (is_wp_error($j)) return new WP_REST_Response(array('error'=>$j->get_error_message()), 503);
            return rest_ensure_response(ns_weather_owm_shape($j));
        }));
});
'''
(MU/'nextsafar-weather.php').write_text(WEATHER, encoding='utf-8')

# ---------- C) Identity sync (باگ ۵) ----------
IDENT = r'''<?php
if (!defined('ABSPATH')) exit; // NS-FIX-v1
function ns_fp_identity($u) {
    return array('wp_id'=>(int)$u->ID,'email'=>$u->user_email,'mobile'=>ns_fp_user_mobile($u->ID),
        'display_name'=>$u->display_name,'roles'=>array_values($u->roles));
}
function ns_fp_push_core($event, $payload) {
    $body = wp_json_encode(array('event'=>$event) + $payload);
    $ts = (string) time();
    wp_remote_post(rtrim(ns_fp_core_url(),'/').'/api/v1/internal/wordpress/identity-sync', array(
        'timeout'=>8,'blocking'=>false,
        'headers'=>array('Content-Type'=>'application/json','x-ns-timestamp'=>$ts,
            'x-ns-signature'=>hash_hmac('sha256',$ts.'.'.$body, ns_fp_secret())),
        'body'=>$body));
}
add_action('user_register', function($uid){ $u=get_user_by('id',$uid); if($u) ns_fp_push_core('user_created', ns_fp_identity($u)); });
add_action('profile_update', function($uid, $old){
    if (get_transient('ns_identity_suppress_'.$uid)) return; // جلوگیری از لوپ
    $u = get_user_by('id',$uid); if(!$u) return;
    $payload = ns_fp_identity($u);
    if ($old && $old->user_email !== $u->user_email) $payload['old_email'] = $old->user_email;
    ns_fp_push_core('user_updated', $payload);
}, 10, 2);
add_action('updated_user_meta', function($meta_id,$uid,$key,$val){
    if (in_array($key, array('mobile','phone','user_mobile','billing_phone'), true) && !get_transient('ns_identity_suppress_'.$uid)) {
        $u=get_user_by('id',$uid); if($u) ns_fp_push_core('user_updated', ns_fp_identity($u));
    }
}, 10, 4);
add_action('deleted_user', function($uid){ ns_fp_push_core('user_deleted', array('wp_id'=>(int)$uid)); });

add_action('rest_api_init', function () {
    // تأیید رمز وردپرس (فراخوانی از بک‌اند با HMAC)
    register_rest_route('nextsafar/v1','/identity/verify', array('methods'=>'POST','permission_callback'=>'__return_true',
        'callback'=>function($req){
            if (!ns_fp_check_sig($req)) return new WP_REST_Response(array('error'=>'bad signature'),403);
            $ip = $_SERVER['REMOTE_ADDR'] ?? 'x'; $rk='ns_idverify_'.md5($ip);
            $c=(int)get_transient($rk); if($c>=20) return new WP_REST_Response(array('error'=>'rate limited'),429);
            set_transient($rk,$c+1,MINUTE_IN_SECONDS);
            $p = $req->get_json_params(); $u = null;
            if (!empty($p['email'])) $u = get_user_by('email', $p['email']);
            if (!$u && !empty($p['mobile'])) {
                $m = ns_fp_mobile($p['mobile']);
                foreach (array('mobile','phone','user_mobile','billing_phone') as $k) {
                    $q = get_users(array('meta_key'=>$k,'meta_value'=>$m,'number'=>1));
                    if ($q) { $u = $q[0]; break; }
                }
            }
            if (!$u) return rest_ensure_response(array('exists'=>false,'matched'=>false));
            $ok = wp_check_password((string)($p['password'] ?? ''), $u->user_pass, $u->ID);
            return rest_ensure_response(array('exists'=>true,'matched'=>$ok,'user'=>ns_fp_identity($u)));
        }));
    // lookup / list / update — همه HMAC
    register_rest_route('nextsafar/v1','/identity/lookup', array('methods'=>'POST','permission_callback'=>'__return_true',
        'callback'=>function($req){
            if (!ns_fp_check_sig($req)) return new WP_REST_Response(array('error'=>'bad signature'),403);
            $p=$req->get_json_params(); $u=null;
            if(!empty($p['email'])) $u=get_user_by('email',$p['email']);
            if(!$u && !empty($p['wp_id'])) $u=get_user_by('id',(int)$p['wp_id']);
            return rest_ensure_response($u ? array('exists'=>true,'user'=>ns_fp_identity($u)) : array('exists'=>false));
        }));
    register_rest_route('nextsafar/v1','/identity/list', array('methods'=>'GET','permission_callback'=>'__return_true',
        'callback'=>function($req){
            if (!ns_fp_check_sig($req)) return new WP_REST_Response(array('error'=>'bad signature'),403);
            $users = get_users(array('role__in'=>array('administrator','editor','author','contributor'),'number'=>500));
            return rest_ensure_response(array_map('ns_fp_identity',$users));
        }));
    register_rest_route('nextsafar/v1','/identity/update', array('methods'=>'POST','permission_callback'=>'__return_true',
        'callback'=>function($req){
            if (!ns_fp_check_sig($req)) return new WP_REST_Response(array('error'=>'bad signature'),403);
            $p=$req->get_json_params(); $u=null;
            if(!empty($p['wp_id'])) $u=get_user_by('id',(int)$p['wp_id']);
            if(!$u && !empty($p['email'])) $u=get_user_by('email',$p['email']);
            if(!$u) return new WP_REST_Response(array('error'=>'user not found'),404);
            set_transient('ns_identity_suppress_'.$u->ID, 1, 60); // ضد لوپ
            $data=array('ID'=>$u->ID);
            if(!empty($p['new_email']) && is_email($p['new_email']) && !get_user_by('email',$p['new_email'])) $data['user_email']=$p['new_email'];
            if(!empty($p['display_name'])) $data['display_name']=sanitize_text_field($p['display_name']);
            if(count($data)>1){
                add_filter('send_email_change_email','__return_false');
                add_filter('send_password_change_email','__return_false');
                wp_update_user($data);
            }
            if(!empty($p['new_mobile'])) update_user_meta($u->ID,'mobile',ns_fp_mobile($p['new_mobile']));
            delete_transient('ns_identity_suppress_'.$u->ID);
            return rest_ensure_response(array('ok'=>true,'user'=>ns_fp_identity(get_user_by('id',$u->ID))));
        }));
});
'''
(MU/'nextsafar-identity-sync.php').write_text(IDENT, encoding='utf-8')
print('✅ mu-plugins created:', [p.name for p in MU.glob('nextsafar-*.php')])
