<?php
namespace NextSafar\MetaBoxes;
class VehicleMetaBox {
    public static function types() { return ['ship', 'train']; }
    public static function register() {
        foreach (self::types() as $pt) add_meta_box('vehicle_info_metabox', 'اطلاعات وسیله نقلیه', [__CLASS__, 'render'], $pt, 'normal', 'high');
    }
    public static function register_hooks() {
        foreach (self::types() as $pt) add_action('save_post_' . $pt, [__CLASS__, 'save'], 10, 2);
    }
    public static function render($post) {
        wp_nonce_field('vehicle_metabox', 'vehicle_metabox_nonce');
        require NEXTSAFAR_PATH . 'views/metaboxes/vehicle/main.php';
    }
    public static function specs_fields($kind) {
        return $kind === 'ship' ? [
            'decks' => 'تعداد دک', 'cabins_count' => 'تعداد کابین', 'tonnage' => 'تناژ (GT)',
            'year_built' => 'سال ساخت', 'length_m' => 'طول (متر)', 'speed_knots' => 'سرعت (گره)',
        ] : [
            'coach_count' => 'تعداد واگن', 'max_speed_kmh' => 'حداکثر سرعت (km/h)',
            'route' => 'مسیر', 'gauge' => 'عرض خط', 'built_year' => 'سال ساخت',
        ];
    }
    public static function save($post_id, $post) {
        if (!isset($_POST['vehicle_metabox_nonce']) || !wp_verify_nonce($_POST['vehicle_metabox_nonce'], 'vehicle_metabox')) return;
        if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
        if (!current_user_can('edit_post', $post_id)) return;
        foreach (['vehicle_name_en', 'vehicle_operator'] as $f)
            if (isset($_POST[$f])) update_post_meta($post_id, '_' . $f, sanitize_text_field($_POST[$f]));
        foreach (['vehicle_stars', 'vehicle_capacity'] as $f)
            if (isset($_POST[$f]) && is_numeric($_POST[$f])) update_post_meta($post_id, '_' . $f, (int) $_POST[$f]);
        $specs = [];
        foreach (self::specs_fields($post->post_type) as $k => $label)
            if (isset($_POST['vehicle_specs'][$k])) $specs[$k] = sanitize_text_field($_POST['vehicle_specs'][$k]);
        update_post_meta($post_id, '_vehicle_specs', $specs);
        $amen = isset($_POST['vehicle_amenities']) ? array_values(array_filter(array_map('trim', explode("\n", sanitize_textarea_field($_POST['vehicle_amenities']))))) : [];
        update_post_meta($post_id, '_vehicle_amenities', $amen);
    }
}
