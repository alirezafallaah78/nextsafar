<?php
/** NextSafar FixPack — NS-FIX-v1 */
if (!defined('ABSPATH')) exit;
function ns_fp_core_url() { return (defined('NEXTSAFAR_CORE_API_URL') ? NEXTSAFAR_CORE_API_URL : get_option('nextsafar_core_url','http://localhost:4000')); }
function ns_fp_secret() {
    $s = (defined('NEXTSAFAR_CORE_WEBHOOK_SECRET') ? NEXTSAFAR_CORE_WEBHOOK_SECRET : get_option('nextsafar_identity_secret',''));
    if (!$s) { $s = get_option('nextsafar_identity_secret'); if (!$s) { $s = wp_generate_password(48,false,false); update_option('nextsafar_identity_secret',$s); } }
    return $s;
}
function ns_fp_norm($s) {
    $s = str_replace(array('ي','ك','‌','ة','أ','إ'), array('ی','ک',' ','ه','ا','ا'), (string)$s);
    return trim(preg_replace('/\s+/u',' ', $s));
}
function ns_fp_sql_norm($col) { return "REPLACE(REPLACE(REPLACE(REPLACE($col,'ي','ی'),'ك','ک'),'‌',' '),'ة','ه')"; }
function ns_fp_mobile($m) {
    $m = preg_replace('/\D+/', '', (string)$m);
    if (strpos($m,'98')===0 && strlen($m)>10) $m = '0'.substr($m,2);
    if (strpos($m,'9')===0 && strlen($m)==10) $m = '0'.$m;
    return $m;
}
function ns_fp_check_sig($req) {
    $ts = $req->get_header('x-ns-timestamp'); $sig = $req->get_header('x-ns-signature');
    if (!$ts || !$sig || abs(time()-(int)$ts) > 300) return false;
    $calc = hash_hmac('sha256', $ts.'.'.$req->get_body(), ns_fp_secret());
    return hash_equals($calc, (string)$sig);
}
function ns_fp_user_mobile($uid) {
    foreach (array('mobile','phone','user_mobile','billing_phone') as $k) {
        $v = get_user_meta($uid,$k,true); if ($v) return ns_fp_mobile($v);
    } return '';
}
