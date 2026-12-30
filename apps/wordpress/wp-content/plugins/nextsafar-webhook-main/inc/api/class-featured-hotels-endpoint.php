<?php
/**
 * NextSafar Featured Hotels REST Endpoint
 * GET /wp-json/nextsafar/v1/featured-hotels
 *
 * هتل‌هایی که متای _hotel_featured آن‌ها '1' است را
 * با ساختار مورد انتظار فرانت‌اند Next.js برمی‌گرداند.
 */

namespace NextSafar\API;

if (!defined('ABSPATH')) exit;

class FeaturedHotelsEndpoint {

    private const NS = 'nextsafar/v1';
    private const CACHE_KEY = 'nextsafar_featured_hotels';

    public static function init(): void {
        add_action('rest_api_init', [__CLASS__, 'register_routes']);

        // با ذخیره/حذف هتل، کش پاک شود تا تیک برگزیده فوراً اعمال شود
        add_action('save_post_hotel', [__CLASS__, 'flush_cache']);
        add_action('deleted_post', [__CLASS__, 'flush_cache']);
    }

    public static function flush_cache(): void {
        delete_transient(self::CACHE_KEY);
    }

    public static function register_routes(): void {
        register_rest_route(self::NS, '/featured-hotels', [
            'methods'             => 'GET',
            'callback'            => [__CLASS__, 'get_featured'],
            'permission_callback' => '__return_true',
            'args' => [
                'limit' => [
                    'default'           => 3,
                    'sanitize_callback' => 'absint',
                ],
            ],
        ]);
    }

    public static function get_featured(\WP_REST_Request $request): \WP_REST_Response {
        $limit = min(12, max(1, (int) $request->get_param('limit')));

        $cached = get_transient(self::CACHE_KEY);
        if (is_array($cached)) {
            return new \WP_REST_Response(array_slice($cached, 0, $limit), 200);
        }

        $query = new \WP_Query([
            'post_type'      => 'hotel',
            'post_status'    => 'publish',
            'posts_per_page' => 12,
            'orderby'        => 'date',
            'order'          => 'DESC',
            'no_found_rows'  => true,
            'meta_query'     => [
                [
                    'key'     => '_hotel_featured',
                    'value'   => '1',
                    'compare' => '=',
                ],
            ],
        ]);

        $hotels = [];
        foreach ($query->posts as $post) {
            $hotels[] = self::format_hotel($post);
        }

        set_transient(self::CACHE_KEY, $hotels, 5 * MINUTE_IN_SECONDS);

        return new \WP_REST_Response(array_slice($hotels, 0, $limit), 200);
    }

    /**
     * اولین متای غیرخالی را از لیست کلیدها برمی‌گرداند
     * (پشتیبانی همزمان از کلیدهای _hotel_* و _geo_*)
     */
    private static function meta(int $id, array $keys): string {
        foreach ($keys as $key) {
            $v = get_post_meta($id, $key, true);
            if ($v !== '' && $v !== null && $v !== false) {
                return (string) $v;
            }
        }
        return '';
    }

    private static function format_hotel(\WP_Post $post): array {
        $id = (int) $post->ID;

        $stars   = self::meta($id, ['_hotel_stars', '_geo_stars']);
        $rating  = self::meta($id, ['_hotel_rating', '_geo_rating']);
        $city    = self::meta($id, ['_hotel_city', '_geo_city']);
        $country = self::meta($id, ['_hotel_country', '_geo_country']);

        return [
            'id'            => $id,
            'title'         => wp_strip_all_tags(get_the_title($post)),
            'slug'          => $post->post_name,
            'image'         => get_the_post_thumbnail_url($id, 'large') ?: null,
            'stars'         => $stars !== '' ? (int) $stars : null,
            'rating'        => $rating !== '' ? (float) $rating : null,
            'city'          => $city !== '' ? $city : null,
            'country'       => $country !== '' ? $country : null,
            'city_slug'     => self::meta($id, ['_hotel_city_slug']) ?: sanitize_title($city),
            'country_slug'  => self::meta($id, ['_hotel_country_slug']) ?: sanitize_title($country),
            'category_slug' => self::meta($id, ['_hotel_category_slug']),
            'amenities'     => self::get_amenities($id),
            // ✅ مسیر نسبی فرانت (نه URL وردپرس) تا Next Link درست کار کند
            'url'           => '/hotel/' . $post->post_name,
        ];
    }

    /**
     * امکانات هتل — خروجی آرایه‌ای از نام‌های فارسی
     * (فرانت از روی این نام‌ها آیکون انتخاب می‌کند)
     */
    private static function get_amenities(int $id): array {
        // ۱) اگر آرایه آماده در متا ذخیره شده (سینک API)
        $stored = get_post_meta($id, '_hotel_amenities', true);
        if (is_array($stored) && !empty($stored)) {
            return array_slice(array_values($stored), 0, 6);
        }

        // ۲) ساخت از چک‌باکس‌های متاباکس امکانات (کلیدهای yes)
        if (!class_exists('\NextSafar\Metaboxes\HotelMetaBox')) {
            return [];
        }

        $labels = [];
        foreach (\NextSafar\Metaboxes\HotelMetaBox::get_amenity_sections() as $fields) {
            foreach ($fields as $key => $label) {
                if (get_post_meta($id, '_' . $key, true) === 'yes') {
                    $labels[] = $label;
                    if (count($labels) >= 6) break 2;
                }
            }
        }

        return $labels;
    }
}