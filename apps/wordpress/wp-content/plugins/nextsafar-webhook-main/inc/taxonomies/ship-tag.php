<?php
namespace NextSafar\Taxonomies;
class ShipTag {
    public static function register() {
        register_taxonomy('ship_tag', 'ship', [
            'hierarchical' => false, 'show_ui' => true, 'show_admin_column' => true, 'show_in_rest' => true,
            'labels' => ['name' => 'برچسب‌های کشتی', 'singular_name' => 'برچسب', 'menu_name' => 'برچسب کشتی'],
            'rewrite' => ['slug' => 'ship-tag', 'with_front' => false],
        ]);
    }
}
