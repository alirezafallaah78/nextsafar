<?php
namespace NextSafar\Taxonomies;
class ShipType {
    public static function register() {
        register_taxonomy('ship_type', 'ship', [
            'labels'=>['name'=>'نوع کشتی','singular_name'=>'نوع کشتی','menu_name'=>'نوع کشتی','all_items'=>'همه انواع','add_new_item'=>'افزودن نوع'],
            'public'=>true,'hierarchical'=>false,'show_ui'=>true,'show_in_rest'=>true,'show_admin_column'=>true,
            'rewrite'=>['slug'=>'ship-type','with_front'=>false],
        ]);
        foreach (['اقیانوسی','رودخانه‌ای','لوکس','بوتیک'] as $t)
            if (!term_exists($t,'ship_type')) wp_insert_term($t,'ship_type');
    }
}
