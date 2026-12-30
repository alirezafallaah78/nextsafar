<?php
namespace NextSafar\PostTypes;
class Ship {
    const POST_TYPE = 'ship';
    public static function register() {
        register_post_type(self::POST_TYPE, [
            'labels' => [
                'name' => 'کشتی کروز', 'singular_name' => 'کشتی کروز', 'menu_name' => 'کشتی کروز',
                'add_new' => 'افزودن کشتی جدید', 'add_new_item' => 'افزودن کشتی جدید',
                'edit_item' => 'ویرایش کشتی', 'view_item' => 'مشاهده کشتی', 'all_items' => 'همه کشتی‌ها',
                'search_items' => 'جستجوی کشتی', 'not_found' => 'کشتی‌ای پیدا نشد.',
                'featured_image' => 'تصویر شاخص', 'set_featured_image' => 'تنظیم تصویر شاخص',
            ],
            'public' => true, 'exclude_from_search' => false, 'hierarchical' => false,
            'show_ui' => true, 'show_in_menu' => true, 'show_in_rest' => true,
            'menu_position' => 4, 'menu_icon' => 'dashicons-location-alt',
            'supports' => ['title', 'editor', 'author', 'thumbnail', 'excerpt'],
            'has_archive' => true, 'rewrite' => ['slug' => 'ship', 'with_front' => false],
        ]);
    }
}
