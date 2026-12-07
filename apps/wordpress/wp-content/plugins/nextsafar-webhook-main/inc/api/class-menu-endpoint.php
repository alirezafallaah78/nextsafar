<?php
namespace NextSafar\API;

if (!defined('ABSPATH')) exit;

class MenuEndpoint {

    private const NAMESPACE = 'nextsafar/v1';
    
    /**
     * ✅ لیست مکان‌های معتبر منو (منطبق با فرانت‌اند)
     */
    private const MENU_LOCATIONS = [
        'mainmenu',
        'secmenu',
        'mobilemenu',
        'footer-quick',
        'footer-info',
        'footer-support',
    ];

    public static function init(): void {
        add_action('rest_api_init', [__CLASS__, 'register_routes']);
    }

    public static function register_routes(): void {
        register_rest_route(self::NAMESPACE, '/menus/(?P<location>[a-zA-Z0-9_-]+)', [
            'methods'             => 'GET',
            'callback'            => [__CLASS__, 'get_menu'],
            'permission_callback' => '__return_true',
            'args' => [
                'location' => [
                    'required'          => true,
                    'validate_callback' => function ($param) {
                        return in_array($param, self::MENU_LOCATIONS, true);
                    },
                ],
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/menus', [
            'methods'             => 'GET',
            'callback'            => [__CLASS__, 'get_all_menus'],
            'permission_callback' => '__return_true',
        ]);
    }

    public static function get_menu(\WP_REST_Request $request): \WP_REST_Response {
        $location = $request->get_param('location');
        $items = self::build_menu_items($location);
        return new \WP_REST_Response($items, 200);
    }

    public static function get_all_menus(): \WP_REST_Response {
        $menus = [];
        foreach (self::MENU_LOCATIONS as $location) {
            $menus[$location] = self::build_menu_items($location);
        }
        return new \WP_REST_Response($menus, 200);
    }

    private static function build_menu_items(string $location): array {
        $locations = get_nav_menu_locations();
        $menu_id = $locations[$location] ?? 0;

        if ($menu_id > 0) {
            $menu_items = wp_get_nav_menu_items($menu_id);
            if (!empty($menu_items)) {
                return self::format_menu_items($menu_items);
            }
        }

        return [];
    }

    private static function format_menu_items(array $items): array {
        $formatted = [];

        foreach ($items as $item) {
            $formatted[$item->ID] = [
                'id'       => (int) $item->ID,
                'title'    => $item->title,
                'url'      => self::normalize_url($item->url),
                'target'   => $item->target ?: '_self',
                'classes'  => array_filter($item->classes),
                'parent'   => (int) $item->menu_item_parent,
                'children' => [],
            ];
        }

        $tree = [];
        foreach ($formatted as $id => &$item) {
            if ($item['parent'] === 0) {
                $tree[] = &$item;
            } elseif (isset($formatted[$item['parent']])) {
                $formatted[$item['parent']]['children'][] = &$item;
            }
        }

        return array_map(function ($item) {
            unset($item['parent']);
            if (empty($item['children'])) unset($item['children']);
            return $item;
        }, $tree);
    }

    private static function normalize_url(string $url): string {
        $home = home_url();
        if (strpos($url, $home) === 0) {
            return substr($url, strlen($home)) ?: '/';
        }
        return $url;
    }
}