<?php
/**
 * NextSafar Destination REST Fields
 * ns_meta / ns_gallery / ns_terms روی destination + ns_images روی destination_category
 * قرارداد داده با apps/web/src/lib/api/destinations-wp.ts
 */

namespace NextSafar\API;

if (!defined('ABSPATH')) exit;

use NextSafar\Sync\GeoSchema;

class DestinationRest {

    public static function init(): void {
        add_action('rest_api_init', [__CLASS__, 'register_fields']);
    }

    public static function register_fields(): void {
        register_rest_field('destination', 'ns_meta', [
            'get_callback' => fn($post) => self::build_meta((int) $post['id']),
            'schema'       => ['type' => 'object'],
        ]);
        register_rest_field('destination', 'ns_gallery', [
            'get_callback' => fn($post) => self::build_gallery((int) $post['id']),
            'schema'       => ['type' => 'array'],
        ]);
        register_rest_field('destination', 'ns_terms', [
            'get_callback' => fn($post) => self::build_terms((int) $post['id']),
            'schema'       => ['type' => 'object'],
        ]);
        register_rest_field('destination_category', 'ns_images', [
            'get_callback' => fn($term) => self::build_term_images((int) $term['id']),
            'schema'       => ['type' => 'object'],
        ]);
    }

    private static function meta(int $id, array $keys): string {
        foreach ($keys as $key) {
            $v = get_post_meta($id, $key, true);
            if ($v !== '' && $v !== null && $v !== false) return (string) $v;
        }
        return '';
    }

    public static function build_meta(int $id): array {
        $rating10 = round(((float) self::meta($id, ['_geo_rating', '_destination_rating'])) * 2, 1);
        $rating10 = max(0, min(10, $rating10));

        return [
            'type_raw'    => self::meta($id, ['_geo_type', '_destination_type']),
            'rating'      => $rating10,
            'reviews'     => (int) self::meta($id, ['_geo_reviews', '_destination_reviews', '_destination_reviews_count']),
            'entry_fee'   => self::meta($id, ['_destination_entry_fee']),
            'duration'    => self::meta($id, ['_destination_duration']),
            'best_season' => self::meta($id, ['_destination_best_season']),
            'opening_hours' => self::build_hours($id),
            'work_time'   => get_post_meta($id, '_destination_work_time', true) ?: [],
            'address'     => self::meta($id, ['_geo_address', '_destination_address']),
            'name_en'     => self::meta($id, ['_geo_name_en', '_destination_name_en']),
            'city_en'     => self::meta($id, ['_geo_city', '_destination_city']),
            'country_en'  => self::meta($id, ['_geo_country', '_destination_country']),
            'phone'       => self::meta($id, ['_geo_phone', '_destination_tell_number']),
            'website'     => self::meta($id, ['_geo_website', '_destination_website']),
            'wikipedia'   => self::meta($id, ['_geo_wikipedia', '_destination_wikipedia_url']),
            'lat'         => (float) GeoSchema::get($id, 'lat'),
            'lng'         => (float) GeoSchema::get($id, 'lng'),
            'facilities'    => self::meta($id, ['_destination_facilities']),
            'accessibility' => self::meta($id, ['_destination_accessibility']),
            'more_desc'     => self::meta($id, ['_destination_more_desc']),
            'structural'  => [
                'opened'               => self::meta($id, ['_destination_Opened']),
                'height'               => self::meta($id, ['_destination_Height']),
                'architect'            => self::meta($id, ['_destination_Architect']),
                'architectural_styles' => self::meta($id, ['_destination_Architectural_styles']),
                'owner'                => self::meta($id, ['_destination_Owner']),
                'floor_count'          => self::meta($id, ['_destination_Floor_count']),
                'former_names'         => self::meta($id, ['_destination_Former_names']),
                'structural_system'    => self::meta($id, ['_destination_Structural_system']),
            ],
        ];
    }

    private static function build_hours(int $id): string {
        $work = get_post_meta($id, '_destination_work_time', true);
        if (!is_array($work)) return '';
        $parts = [];
        foreach ($work as $day => $slots) {
            if (!is_array($slots) || empty($slots)) continue;
            $first = $slots[0];
            $from = $first['from'] ?? '';
            if ($from === 'off') {
                $parts[] = $day . ': تعطیل';
            } elseif ($from === '24h') {
                $parts[] = $day . ': ۲۴ ساعته';
            } else {
                $ranges = [];
                foreach ($slots as $s) {
                    if (!empty($s['from']) || !empty($s['to'])) {
                        $ranges[] = ($s['from'] ?? '') . '–' . ($s['to'] ?? '');
                    }
                }
                if ($ranges) $parts[] = $day . ': ' . implode('، ', $ranges);
            }
        }
        return implode('؛ ', $parts);
    }

    public static function build_gallery(int $id): array {
        $ids = get_post_meta($id, '_entity_gallery', true);
        if (!is_array($ids) || empty($ids)) {
            $ids = get_post_meta($id, '_destination_gallery', true);
        }
        if (is_string($ids)) {
            $ids = array_filter(array_map('intval', explode(',', $ids)));
        }
        if (!is_array($ids)) return [];

        $out = [];
        foreach ($ids as $aid) {
            $aid = (int) $aid;
            if (!$aid) continue;
            $url = wp_get_attachment_image_url($aid, 'large');
            if (!$url) continue;
            $out[] = [
                'id'    => $aid,
                'url'   => $url,
                'thumb' => wp_get_attachment_image_url($aid, 'thumbnail') ?: $url,
                'alt'   => get_post_meta($aid, '_wp_attachment_image_alt', true) ?: get_the_title($aid),
            ];
        }
        return $out;
    }

    public static function build_terms(int $id): array {
        $terms = wp_get_post_terms($id, 'destination_category');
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

    public static function build_term_images(int $term_id): array {
        return [
            'flag'   => get_term_meta($term_id, 'flag_image', true) ?: null,
            'image'  => get_term_meta($term_id, 'category_image', true) ?: null,
            'banner' => get_term_meta($term_id, 'category_banner', true) ?: null,
        ];
    }
}