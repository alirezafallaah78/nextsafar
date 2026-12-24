<?php
namespace NextSafar\Taxonomies;
class ShipRegion {
    public static function register() {
        register_taxonomy('ship_region', 'ship', [
            'labels' => ['name'=>'مناطق کروز','singular_name'=>'منطقه کروز','menu_name'=>'مناطق کروز','all_items'=>'همه مناطق','edit_item'=>'ویرایش منطقه','add_new_item'=>'افزودن منطقه'],
            'public'=>true,'hierarchical'=>true,'show_ui'=>true,'show_in_rest'=>true,'show_admin_column'=>true,
            'rewrite'=>['slug'=>'ship-region','with_front'=>false],
        ]);
        foreach (['مدیترانه','دریای اژه','خلیج فارس','کارائیب','آسیای جنوب شرقی','شمال اروپا'] as $t)
            if (!term_exists($t,'ship_region')) wp_insert_term($t,'ship_region');
    }
}
