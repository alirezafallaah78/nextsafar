<?php
/**
 * NextSafar Menus Manager
 * مدیریت منوهای ناوبری سایت برای استفاده در Next.js
 */

if (!defined('ABSPATH')) exit;

class NextSafar_Menus {

    /**
     * تمام مکان‌های منو
     */
    private const MENU_LOCATIONS = [
        'mainmenu'   => 'Main Menu',
        'secmenu'    => 'Secondary Menu',
        'mobilemenu' => 'Mobile Menu',
    ];

    public function init() {
        // فقط پشتیبانی از منوها
        add_action('after_setup_theme', [$this, 'add_theme_support'], 1);
        add_action('after_setup_theme', [$this, 'register_menu_locations'], 5);
        add_action('init', [$this, 'ensure_locations_exist'], 20);
    }

    /**
     * فعال‌سازی پشتیبانی از منوها
     */
    public function add_theme_support() {
        add_theme_support('menus');
    }

    /**
     * ثبت مکان‌های منو
     */
    public function register_menu_locations() {
        register_nav_menus(self::MENU_LOCATIONS);
    }

    /**
     * اطمینان از وجود منوها
     */
    public function ensure_locations_exist() {
        if (get_option('nextsafar_menus_seeded')) {
            return;
        }

        if (!function_exists('wp_create_nav_menu') || !function_exists('get_nav_menu_locations')) {
            return;
        }

        $locations = get_nav_menu_locations();
        $needs_update = false;

        foreach (array_keys(self::MENU_LOCATIONS) as $location) {
            if (!empty($locations[$location])) {
                $menu = wp_get_nav_menu_object($locations[$location]);
                if ($menu && !is_wp_error($menu)) {
                    continue;
                }
            }

            $menu_name = $this->get_display_name($location);
            $menu_id = $this->get_or_create_menu($menu_name);

            if ($menu_id > 0) {
                $locations[$location] = $menu_id;
                $needs_update = true;
            }
        }

        if ($needs_update) {
            // ✅ اصلاح شده: set_theme_mod به جای get_theme_mod
            set_theme_mod('nav_menu_locations', $locations);
        }

        update_option('nextsafar_menus_seeded', 1);
    }

    /**
     * نام نمایشی برای هر مکان
     */
    private function get_display_name(string $location): string {
        $names = [
            'mainmenu'   => 'Main Menu',
            'secmenu'    => 'Secondary Menu',
            'mobilemenu' => 'Mobile Menu',
        ];
        return $names[$location] ?? ucfirst($location);
    }

    /**
     * گرفتن یا ایجاد منو
     */
    private function get_or_create_menu(string $menu_name): int {
        $existing = wp_get_nav_menu_object($menu_name);
        if ($existing && !is_wp_error($existing)) {
            return (int) $existing->term_id;
        }

        $menu_id = wp_create_nav_menu($menu_name);
        return is_wp_error($menu_id) ? 0 : (int) $menu_id;
    }
}