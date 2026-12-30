<?php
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
