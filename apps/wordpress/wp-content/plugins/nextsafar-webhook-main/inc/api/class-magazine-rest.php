<?php
/**
 * NextSafar Magazine REST
 * ───────────────────────
 * • ns_terms روی travelguide (کشور/شهر از travelguide_category)
 * • ns_images روی travelguide_category و travelnews_category
 * • guide_info روی travelguide (خروجی REST متاباکس، فقط فیلدهای پر)
 * • news_info روی travelnews (اطلاعات منبع خبر)
 * • فعال‌سازی UI تصاویر ترم برای travelguide_category
 *
 * @package NextSafar
 */

namespace NextSafar\API;

if (!defined('ABSPATH')) exit;

use NextSafar\MetaBoxes\TravelGuideMetaBox;

class MagazineRest {

    public static function init(): void {
        add_action('rest_api_init', [__CLASS__, 'register_fields']);

        add_filter('nextsafar_term_images_taxonomies', function ($taxonomies) {
            if (!in_array('travelguide_category', $taxonomies, true)) {
                $taxonomies[] = 'travelguide_category';
            }
            return $taxonomies;
        });
    }

    public static function register_fields(): void {
        register_rest_field('travelguide', 'ns_terms', [
            'get_callback' => fn($post) => self::build_terms((int) $post['id']),
            'schema'       => ['type' => 'object'],
        ]);

        foreach (['travelguide_category', 'travelnews_category'] as $tax) {
            register_rest_field($tax, 'ns_images', [
                'get_callback' => fn($term) => self::build_term_images((int) $term['id']),
                'schema'       => ['type' => 'object'],
            ]);
        }

        register_rest_field('travelguide', 'guide_info', [
            'get_callback' => fn($post) => self::build_guide_info((int) $post['id']),
            'schema'       => ['type' => 'object'],
        ]);

        register_rest_field('travelnews', 'news_info', [
            'get_callback' => fn($post) => self::build_news_info((int) $post['id']),
            'schema'       => ['type' => 'object'],
        ]);
    }

    /** کشور/شهر از travelguide_category (شهر = ترم فرزند، کشور = والد آن) — مشابه HotelRest */
    public static function build_terms(int $id): array {
        $terms = wp_get_post_terms($id, 'travelguide_category');
        if (is_wp_error($terms)) $terms = [];

        $country = null;
        $city    = null;
        $all     = [];

        foreach ($terms as $t) {
            $all[] = ['id' => $t->term_id, 'name' => $t->name, 'slug' => $t->slug, 'parent' => $t->parent];
            if ($t->parent > 0) {
                if (!$city) $city = ['id' => $t->term_id, 'name' => $t->name, 'slug' => $t->slug];
                $p = get_term($t->parent);
                if ($p && !is_wp_error($p) && !$country) {
                    $country = ['id' => $p->term_id, 'name' => $p->name, 'slug' => $p->slug];
                }
            } elseif (!$country) {
                $country = ['id' => $t->term_id, 'name' => $t->name, 'slug' => $t->slug];
            }
        }

        return ['country' => $country, 'city' => $city, 'all' => $all];
    }

    /** تصاویر ترم — همان کلیدهای TermImages (مقدار = URL مستقیم) */
    public static function build_term_images(int $term_id): array {
        return [
            'flag'   => get_term_meta($term_id, 'flag_image', true) ?: null,
            'image'  => get_term_meta($term_id, 'category_image', true) ?: null,
            'banner' => get_term_meta($term_id, 'category_banner', true) ?: null,
        ];
    }

    /** guide_info — متاباکس راهنمای سفر؛ فقط فیلدهای غیرخالی + برچسب فارسی سلکت‌ها */
    public static function build_guide_info(int $id): array {
        $text_map = [
            'country'        => '_travelguide_country',
            'capital'        => '_travelguide_city',
            'language'       => '_travelguide_language',
            'currency'       => '_travelguide_currency',
            'dial_code'      => '_travelguide_country_code',
            'emergency'      => '_travelguide_emergency',
            'coords'         => '_location_coords',
            'map_link'       => '_google_map_coords',
            'daily_cost_usd' => '_travelguide_daily_budget',
            'neighbors'      => '_travelguide_neighbours',
        ];

        $out = [];
        foreach ($text_map as $key => $meta_key) {
            $v = get_post_meta($id, $meta_key, true);
            if ($v !== '' && $v !== null && $v !== false) {
                $out[$key] = (string) $v;
            }
        }

        $selects = [
            'visa_required' => ['_travelguide_visa_required', 'get_visa_options'],
            'safety_level'  => ['_travelguide_safety_level', 'get_safety_options'],
            'best_season'   => ['_travelguide_best_season', 'get_season_options'],
        ];

        foreach ($selects as $key => $cfg) {
            $meta_key = $cfg[0];
            $method   = $cfg[1];
            $v = get_post_meta($id, $meta_key, true);
            if ($v === '' || $v === null || $v === false) continue;
            $out[$key] = (string) $v;
            if (class_exists(TravelGuideMetaBox::class)) {
                $options = TravelGuideMetaBox::$method();
                if (isset($options[$v]) && $v !== '') {
                    $out[$key . '_label'] = $options[$v];
                }
            }
        }

        return $out;
    }

    /** news_info — فقط اطلاعات عمومی منبع خبر (attribution) */
    public static function build_news_info(int $id): array {
        $map = [
            'source_name'          => '_ns_source_name',
            'source_url'           => '_ns_source_url',
            'image_credit'         => '_ns_image_credit',
            'original_pub_date'    => '_ns_original_pub_date',
        ];
        $out = [];
        foreach ($map as $key => $meta_key) {
            $v = get_post_meta($id, $meta_key, true);
            if ($v !== '' && $v !== null && $v !== false) $out[$key] = (string) $v;
        }
        return $out;
    }
}
