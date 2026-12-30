<?php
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
