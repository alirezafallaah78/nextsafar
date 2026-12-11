<?php
namespace NextSafar\MetaBoxes;

if (!defined('ABSPATH')) exit;

class HotelTripTypes {
    const TYPES = [
        'family'   => 'سفر خانوادگی',
        'romantic' => 'سفر رمانتیک',
        'business' => 'سفر کاری',
        'luxury'   => 'سفر لوکس',
    ];

    public static function init(): void {
        add_action('add_meta_boxes', [__CLASS__, 'add']);
        add_action('save_post_hotel', [__CLASS__, 'save'], 10, 2);
    }

    public static function add(): void {
        add_meta_box(
            'hotel_trip_types',
            'نوع سفر (بخش بهترین هتل‌ها)',
            [__CLASS__, 'render'],
            'hotel',
            'side',
            'default'
        );
    }

    public static function render($post): void {
        wp_nonce_field('hotel_trip_types', 'hotel_trip_types_nonce');
        $saved = get_post_meta($post->ID, '_hotel_trip_types', true);
        $saved = is_array($saved) ? $saved : [];

        foreach (self::TYPES as $key => $label) {
            printf(
                '<label style="display:flex;gap:8px;align-items:center;margin:6px 0;cursor:pointer;">
                    <input type="checkbox" name="hotel_trip_types[]" value="%s" %s>
                    <span>%s</span>
                </label>',
                esc_attr($key),
                checked(in_array($key, $saved, true), true, false),
                esc_html($label)
            );
        }
        echo '<p style="color:#646970;font-size:12px;margin-top:8px;">اگر چیزی انتخاب نشود، فرانت به‌صورت خودکار از روی امکانات/ستاره/امتیاز حدس می‌زند.</p>';
    }

    public static function save($post_id, $post): void {
        if (!isset($_POST['hotel_trip_types_nonce']) || !wp_verify_nonce($_POST['hotel_trip_types_nonce'], 'hotel_trip_types')) return;
        if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
        if (!current_user_can('edit_post', $post_id)) return;

        $vals = [];
        if (isset($_POST['hotel_trip_types']) && is_array($_POST['hotel_trip_types'])) {
            $vals = array_values(array_intersect(
                array_keys(self::TYPES),
                array_map('sanitize_key', $_POST['hotel_trip_types'])
            ));
        }

        if ($vals) update_post_meta($post_id, '_hotel_trip_types', $vals);
        else delete_post_meta($post_id, '_hotel_trip_types');
    }
}