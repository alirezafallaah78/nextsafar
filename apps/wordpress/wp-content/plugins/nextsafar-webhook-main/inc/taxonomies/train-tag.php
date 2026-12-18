<?php
namespace NextSafar\Taxonomies;
class TrainTag {
    public static function register() {
        register_taxonomy('train_tag', 'train', [
            'hierarchical' => false, 'show_ui' => true, 'show_admin_column' => true, 'show_in_rest' => true,
            'labels' => ['name' => 'برچسب‌های قطار', 'singular_name' => 'برچسب', 'menu_name' => 'برچسب قطار'],
            'rewrite' => ['slug' => 'train-tag', 'with_front' => false],
        ]);
    }
}
