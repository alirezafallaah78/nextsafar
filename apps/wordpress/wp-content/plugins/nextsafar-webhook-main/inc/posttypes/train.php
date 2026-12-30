<?php
namespace NextSafar\PostTypes;
class Train {
    const POST_TYPE = 'train';
    public static function register() {
        register_post_type(self::POST_TYPE, [
            'labels' => [
                'name' => 'قطار', 'singular_name' => 'قطار', 'menu_name' => 'قطار',
                'add_new' => 'افزودن قطار جدید', 'add_new_item' => 'افزودن قطار جدید',
                'edit_item' => 'ویرایش قطار', 'view_item' => 'مشاهده قطار', 'all_items' => 'همه قطارها',
                'search_items' => 'جستجوی قطار', 'not_found' => 'قطاری پیدا نشد.',
                'featured_image' => 'تصویر شاخص', 'set_featured_image' => 'تنظیم تصویر شاخص',
            ],
            'public' => true, 'exclude_from_search' => false, 'hierarchical' => false,
            'show_ui' => true, 'show_in_menu' => true, 'show_in_rest' => true,
            'menu_position' => 4, 'menu_icon' => 'dashicons-location-alt',
            'supports' => ['title', 'editor', 'author', 'thumbnail', 'excerpt'],
            'has_archive' => true, 'rewrite' => ['slug' => 'train', 'with_front' => false],
        ]);
    }
}
