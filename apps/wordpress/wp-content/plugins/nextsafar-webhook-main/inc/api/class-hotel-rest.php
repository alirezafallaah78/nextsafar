<?php
/**
 * NextSafar Hotel REST Fields
 * ns_meta / ns_gallery / ns_terms روی hotel + ns_images روی hotel_category
 * قرارداد داده با apps/web/src/lib/api/hotels-wp.ts
 */

namespace NextSafar\API;

if (!defined('ABSPATH')) exit;

use NextSafar\Sync\GeoSchema;
use NextSafar\MetaBoxes\HotelMetaBox;

class HotelRest {

    public static function init(): void {
        add_action('rest_api_init', [__CLASS__, 'register_fields']);
    }

    public static function register_fields(): void {
        register_rest_field('hotel', 'ns_meta', [
            'get_callback' => fn($post) => self::build_meta((int) $post['id']),
            'schema'       => ['type' => 'object'],
        ]);
        register_rest_field('hotel', 'ns_gallery', [
            'get_callback' => fn($post) => self::build_gallery((int) $post['id']),
            'schema'       => ['type' => 'array'],
        ]);
        register_rest_field('hotel', 'ns_terms', [
            'get_callback' => fn($post) => self::build_terms((int) $post['id']),
            'schema'       => ['type' => 'object'],
        ]);
        register_rest_field('hotel_category', 'ns_images', [
            'get_callback' => fn($term) => self::build_term_images((int) $term['id']),
            'schema'       => ['type' => 'object'],
        ]);
    }

    /** اولین متای غیرخالی (الگوی FeaturedHotelsEndpoint) */
    private static function meta(int $id, array $keys): string {
        foreach ($keys as $key) {
            $v = get_post_meta($id, $key, true);
            if ($v !== '' && $v !== null && $v !== false) return (string) $v;
        }
        return '';
    }

    public static function build_meta(int $id): array {
        /* امتیاز ۰–۱۰: اولویت میانگین ۶ فاکتور، وگرنه rating دلاری/گوگل ×۲ */
        $point_keys = [
            'staff'       => '_hotel_staff_point',
            'facilities'  => '_hotel_facilities_point',
            'cleanliness' => '_hotel_cleanliness',
            'comfort'     => '_hotel_comfort_point',
            'services'    => '_hotel_services_point',
            'location'    => '_hotel_location_point',
        ];
        $points = [];
        foreach ($point_keys as $name => $key) {
            $v = (float) get_post_meta($id, $key, true);
            if ($v > 0) $points[$name] = $v;
        }
        $rating10 = $points
            ? round(array_sum($points) / count($points), 1)
            : round(((float) self::meta($id, ['_geo_rating', '_hotel_rating'])) * 2, 1);
        $rating10 = max(0, min(10, $rating10));

        /* امکانات فعال — دقیقاً کلیدهای متاباکس */
        $amenities = [];
        $extra     = [];
        foreach (HotelMetaBox::get_amenity_sections() as $fields) {
            foreach ($fields as $key => $label) {
                if (get_post_meta($id, '_' . $key, true) === 'yes') {
                    $amenities[] = $key;
                    if (get_post_meta($id, '_' . $key . '_extra', true) === 'yes') {
                        $extra[] = $key;
                    }
                }
            }
        }

        return [
            'stars'        => (int) self::meta($id, ['_geo_stars', '_hotel_stars']),
            'rating'       => $rating10,
            'rating5'      => round($rating10 / 2, 1),
            'rating_points'=> $points,
            'reviews'      => (int) self::meta($id, ['_geo_reviews', '_hotel_reviews', '_hotel_reviews_count']),
            'price_usd'    => (float) get_post_meta($id, '_hotel_price_usd', true),
            'currency'     => self::meta($id, ['_hotel_currency']) ?: 'USD',
            'checkin'      => self::meta($id, ['_geo_checkin', '_hotel_checkin', '_hotel_chickin']),
            'checkout'     => self::meta($id, ['_geo_checkout', '_hotel_checkout', '_hotel_chickout']),
            'phone'        => self::meta($id, ['_geo_phone', '_hotel_phone_number']),
            'website'      => self::meta($id, ['_geo_website', '_hotel_website']),
            'booking_link' => self::meta($id, ['_hotel_booking_link']),
            'address'      => self::meta($id, ['_geo_address', '_hotel_address_se']),
            'name_en'      => self::meta($id, ['_geo_name_en', '_hotel_name_en']),
            'city_en'      => self::meta($id, ['_geo_city', '_hotel_city']),
            'country_en'   => self::meta($id, ['_geo_country', '_hotel_country']),
            'country_code' => self::meta($id, ['_hotel_country_code', '_geo_country_code']),
            'lat'          => (float) GeoSchema::get($id, 'lat'),
            'lng'          => (float) GeoSchema::get($id, 'lng'),
            'hotel_type'   => self::meta($id, ['_hotel_type']),
            'min_age'      => self::meta($id, ['_geo_min_age']),
            'amenities'    => $amenities,
            'amenities_extra' => $extra,
            'policies'     => [
                'instructions'         => self::meta($id, ['_geo_instructions', '_hotel_instructions']),
                'special_instructions' => self::meta($id, ['_geo_special_instructions']),
                'know_before'          => self::meta($id, ['_geo_know_before']),
                'mandatory_fees'       => self::meta($id, ['_geo_mandatory_fees']),
                'optional_fees'        => self::meta($id, ['_geo_optional_fees']),
                'pet_policy'           => self::meta($id, ['_geo_pet_policy']),
                'checkin_instructions' => self::meta($id, ['_hotel_dis_checkin']),
                'checkout_instructions'=> self::meta($id, ['_hotel_dis_checkout']),
                'expenses'             => self::meta($id, ['_hotel_dis_expenses']),
                'age_restriction'      => self::meta($id, ['_hotel_no_age_restriction']),
                'pets_rules'           => self::meta($id, ['_hotel_Pets_rouls']),
            ],
            'near_locations'  => get_post_meta($id, '_hotel_near_locations', true) ?: [],
            'custom_sections' => get_post_meta($id, '_hotel_custom_sections', true) ?: [],
            'featured'        => get_post_meta($id, '_hotel_featured', true) === '1',
        ];
    }

    /** گالری: _entity_gallery جدید، فالبک _hotel_gallery قدیمی */
    public static function build_gallery(int $id): array {
        $ids = get_post_meta($id, '_entity_gallery', true);
        if (!is_array($ids) || empty($ids)) {
            $ids = get_post_meta($id, '_hotel_gallery', true);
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

    /** کشور/شهر از hotel_category (شهر = ترم فرزند، کشور = parent آن) */
    public static function build_terms(int $id): array {
        $terms = wp_get_post_terms($id, 'hotel_category');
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