<?php
/**
 * NextSafar Core Webhook — ارسال هتل‌ها به بک‌اند NestJS
 * مسیر: POST {core_api}/internal/wordpress/webhook  + هدر x-webhook-secret
 */
namespace NextSafar\Sync;

if (!defined('ABSPATH')) exit;

class CoreWebhook {

    const OPT_URL    = 'nextsafar_core_api_url';
    const OPT_SECRET = 'nextsafar_core_webhook_secret';
    const OPT_LOG    = 'nextsafar_core_sync_log';
    const RETRY_HOOK = 'nextsafar_core_retry_send';

    /* ─── هوک‌ها ─── */
    public static function init(): void {
        add_action('save_post_hotel', [__CLASS__, 'on_save'], 30, 3);
        add_action('save_post_ship', [__CLASS__, 'on_save'], 30, 3);
        add_action('save_post_train', [__CLASS__, 'on_save'], 30, 3);
        add_action('save_post_visa', [__CLASS__, 'on_save'], 30, 3);
        add_action('wp_trash_post', [__CLASS__, 'on_trash']);
        add_action('untrashed_post', [__CLASS__, 'on_untrash']);
        add_action('before_delete_post', [__CLASS__, 'on_delete']);

        // ✅ Retry — چون ۳ آرگومان schedule می‌شود، accepted_args باید ۳ باشد
        add_action(self::RETRY_HOOK, [__CLASS__, 'send'], 10, 3);

        add_action('admin_menu', [__CLASS__, 'settings_page']);
        add_action('admin_init', [__CLASS__, 'register_settings']);
        add_action('admin_post_nextsafar_core_sync_all', [__CLASS__, 'handle_sync_all']);
    }

    /* ─── تنظیمات ─── */
    public static function register_settings(): void {
        register_setting('nextsafar_core', self::OPT_URL, ['default' => 'http://localhost:3000/api/v1']);
        register_setting('nextsafar_core', self::OPT_SECRET, ['default' => 'change-me-wp-secret']);
    }

    public static function settings_page(): void {
        add_options_page('NextSafar Core Sync', 'NextSafar Core Sync', 'manage_options', 'nextsafar-core-sync', [__CLASS__, 'render_settings']);
    }

    public static function render_settings(): void {
        $log = get_option(self::OPT_LOG, []);
        ?>
        <div class="wrap">
            <h1>اتصال به بک‌اند NextSafar</h1>
            <form method="post" action="options.php">
                <?php settings_fields('nextsafar_core'); ?>
                <table class="form-table">
                    <tr><th>آدرس API بک‌اند</th>
                        <td><input type="text" class="regular-text" name="<?php echo esc_attr(self::OPT_URL); ?>"
                            value="<?php echo esc_attr(get_option(self::OPT_URL, 'http://localhost:3000/api/v1')); ?>" dir="ltr"></td></tr>
                    <tr><th>Webhook Secret</th>
                        <td><input type="text" class="regular-text" name="<?php echo esc_attr(self::OPT_SECRET); ?>"
                            value="<?php echo esc_attr(get_option(self::OPT_SECRET, 'change-me-wp-secret')); ?>" dir="ltr">
                        <p class="description">باید دقیقاً برابر WP_WEBHOOK_SECRET در apps/api/.env باشد.</p></td></tr>
                </table>
                <?php submit_button(); ?>
            </form>

            <h2>ارسال همه پست‌ها (هتل/ویزا/کشتی/قطار) (Backfill)</h2>
            <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
                <input type="hidden" name="action" value="nextsafar_core_sync_all">
                <?php wp_nonce_field('nextsafar_core_sync_all'); ?>
                <?php submit_button('ارسال همه پست‌ها (هتل/ویزا/کشتی/قطار) به بک‌اند', 'primary', 'submit', false); ?>
            </form>

            <h2>آخرین رویدادها</h2>
            <table class="widefat striped"><thead><tr><th>زمان</th><th>پست</th><th>رویداد</th><th>نتیجه</th></tr></thead><tbody>
            <?php foreach (array_slice(array_reverse((array)$log), 0, 30) as $row): ?>
                <tr><td><?php echo esc_html($row['time']); ?></td><td><?php echo (int)$row['post_id']; ?></td>
                    <td><?php echo esc_html($row['event']); ?></td><td><?php echo esc_html($row['result']); ?></td></tr>
            <?php endforeach; ?>
            </tbody></table>
        </div>
        <?php
    }

    /* ─── هوک‌ها ─── */
    public static function on_save($post_id, $post, $update): void {
        if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
        if (wp_is_post_revision($post_id) || wp_is_post_autosave($post_id)) return;
        if (!in_array($post->post_status, ['publish', 'draft', 'pending', 'private', 'future'], true)) return;
        self::send($post_id, $update ? 'UPDATE' : 'CREATE');
    }

    public static function on_trash($post_id): void {
        if (in_array(get_post_type($post_id), ['hotel','ship','train','visa'], true)) self::send($post_id, 'TRASH');
    }

    public static function on_untrash($post_id): void {
        if (in_array(get_post_type($post_id), ['hotel','ship','train','visa'], true)) self::send($post_id, 'UPDATE');
    }

    public static function on_delete($post_id): void {
        if (in_array(get_post_type($post_id), ['hotel','ship','train','visa'], true)) self::send($post_id, 'DELETE');
    }

    /* ─── ساخت Payload مطابق wpWebhookSchema ─── */
    private static function payload(int $post_id, string $event): ?array {
        $post = get_post($post_id);
        if (!$post) return null;
        if (in_array($post->post_type, ['ship','train'], true)) return self::vehicle_payload($post_id, $event, $post);
        if ($post->post_type === 'visa') return self::visa_payload($post_id, $event, $post);
        if ($post->post_type !== 'hotel') return null;

        $m   = fn($k) => get_post_meta($post_id, $k, true);
        $geo = fn($f) => \NextSafar\Sync\GeoSchema::get($post_id, $f);

        $country = ''; $city = '';
        $terms = wp_get_post_terms($post_id, 'hotel_category');
        if (!is_wp_error($terms)) {
            foreach ($terms as $t) {
                if ($t->parent > 0) { $city = $t->name; $p = get_term($t->parent); if ($p && !is_wp_error($p)) $country = $p->name; }
                elseif (!$country) { $country = $t->name; }
            }
        }

        // گالری: فقط ۸ تصویر اول (کارت تور) — بقیه در صفحه هتل از WP خوانده می‌شود
        $gallery = [];
        $ids = $m('_entity_gallery');
        if (!is_array($ids) || !$ids) $ids = $m('_hotel_gallery');
        if (is_string($ids)) $ids = array_filter(array_map('intval', explode(',', $ids)));
        if (is_array($ids)) {
            foreach (array_slice($ids, 0, 8) as $aid) {
                $u = wp_get_attachment_image_url((int)$aid, 'large');
                if ($u) $gallery[] = $u;
            }
        }

        $amenities = [];
        if (class_exists('\NextSafar\MetaBoxes\HotelMetaBox')) {
            foreach (\NextSafar\MetaBoxes\HotelMetaBox::get_all_amenity_keys() as $key) {
                if ($m('_' . $key) === 'yes') $amenities[] = $key;
            }
        }

        $lat = (float)$geo('lat'); $lng = (float)$geo('lng');
        $rating5 = (float)($m('_hotel_rating') ?: $geo('rating'));

        $tags = wp_get_post_terms($post_id, 'hotel_tag');
        $payload = [
            'wp_post_id'     => $post_id,
            'post_type'      => 'hotel',
            'event_type'     => $event,
            'slug'           => $post->post_name,
            'title'          => wp_strip_all_tags(get_the_title($post)),
            'status'         => $post->post_status,
            'excerpt'        => wp_strip_all_tags(get_the_excerpt($post)),
            'featured_image' => get_the_post_thumbnail_url($post_id, 'large') ?: '',
            'gallery'        => $gallery,
            'city'           => $city ?: (string)$geo('city'),
            'country'        => $country ?: (string)$geo('country'),
            'country_code'   => (string)$m('_hotel_country_code'),
            'address'        => (string)$geo('address'),
            'name_en'        => (string)$geo('name_en'),
            'stars'          => (int)($geo('stars') ?: $m('_hotel_stars')),
            'rating'         => $rating5 > 0 ? round($rating5 * 2, 1) : 0,
            'reviews_count'  => (int)($geo('reviews') ?: $m('_hotel_reviews')),
            'staff_point'       => (float)$m('_hotel_staff_point'),
            'facilities_point'  => (float)$m('_hotel_facilities_point'),
            'cleanliness_point' => (float)$m('_hotel_cleanliness'),
            'comfort_point'     => (float)$m('_hotel_comfort_point'),
            'services_point'    => (float)$m('_hotel_services_point'),
            'location_point'    => (float)$m('_hotel_location_point'),
            'amenities'      => $amenities,
            'price'          => (float)$m('_hotel_price_usd'),
            'currency'       => (string)($m('_hotel_currency') ?: 'USD'),
            'booking_link'   => (string)$m('_hotel_booking_link'),
            'checkin_time'   => (string)$geo('checkin'),
            'checkout_time'  => (string)$geo('checkout'),
            'hotel_type'     => (string)$m('_hotel_type'),
            'categories'     => (!is_wp_error($terms) && $terms) ? wp_list_pluck($terms, 'name') : [],
            'tags'           => (!is_wp_error($tags) && $tags) ? wp_list_pluck($tags, 'name') : [],
        ];
        if ($lat && $lng) $payload['coordinates'] = ['lat' => $lat, 'lng' => $lng];
        return $payload;
    }

    /* ─── Payload کشتی/قطار ─── */
    private static function vehicle_payload(int $post_id, string $event, $post): array {
        $m = fn($k) => get_post_meta($post_id, $k, true);
        $gallery = []; $ids = $m('_entity_gallery');
        if (is_array($ids)) foreach (array_slice($ids, 0, 8) as $aid) { $u = wp_get_attachment_image_url((int)$aid, 'large'); if ($u) $gallery[] = $u; }
        $amen = $m('_vehicle_amenities'); if (!is_array($amen)) $amen = [];
        $specs = $m('_vehicle_specs'); if (!is_array($specs)) $specs = [];
        $g = fn($k) => (string) get_post_meta($post_id, $k, true);
        return [
            'wp_post_id' => $post_id, 'post_type' => $post->post_type, 'event_type' => $event,
            'slug' => $post->post_name, 'title' => wp_strip_all_tags(get_the_title($post)), 'status' => $post->post_status,
            'excerpt' => wp_strip_all_tags(get_the_excerpt($post)),
            'featured_image' => get_the_post_thumbnail_url($post_id, 'large') ?: '', 'gallery' => $gallery,
            'name_en' => (string)$m('_vehicle_name_en'), 'operator' => (string)$m('_vehicle_operator'),
            'stars' => (int)$m('_vehicle_stars'), 'capacity' => (int)$m('_vehicle_capacity'),
            'amenities' => array_values($amen), 'specs' => $specs,
            'seo_title' => $g('rank_math_title') ?: $g('_yoast_wpseo_title'),
            'seo_description' => $g('rank_math_description') ?: $g('_yoast_wpseo_metadesc'),
            'focus_keyword' => $g('rank_math_focus_keyword') ?: $g('_yoast_wpseo_focuskw'),
            'seo_image' => $g('rank_math_facebook_image') ?: $g('_yoast_wpseo_opengraph-image'),
            'og_image' => $g('rank_math_facebook_image') ?: $g('_yoast_wpseo_opengraph-image'),
            'canonical' => $g('rank_math_canonical_url'),
        ];
    }

    /* ─── Payload ویزا (با variant id از فاز ۱) ─── */
    private static function visa_payload(int $post_id, string $event, $post): array {
        $m = fn($k) => get_post_meta($post_id, $k, true);
        $g = fn($k) => (string) get_post_meta($post_id, $k, true);
        $num = function ($v) {
            $v = strtr((string) $v, ['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9','٫'=>'.','٬'=>'']);
            return (float) preg_replace('/[^\d.]/', '', $v);
        };
        $prices = []; $min = null; $minCur = '';
        $raw = $m('_visa_prices');
        if (is_array($raw)) {
            foreach ($raw as $p) {
                $price = $num($p['price'] ?? '');
                $row = ['id'=>(string)($p['id'] ?? ''),'type'=>(string)($p['type'] ?? ''),'duration'=>(string)($p['duration'] ?? ''),'person'=>(string)($p['person'] ?? ''),'price'=>$price,'currency'=>(string)($p['currency'] ?? '')];
                $prices[] = $row;
                if ($price > 0 && ($min === null || $price < $min)) { $min = $price; $minCur = $row['currency']; }
            }
        }
        $docs = []; $rd = $m('_visa_docs');
        if (is_array($rd)) foreach ($rd as $name => $d) { if (!empty($d['checked'])) $docs[] = ['name'=>(string)$name,'note'=>(string)($d['text'] ?? '')]; }
        $terms = wp_get_post_terms($post_id, 'visa_category');
        return [
            'wp_post_id'=>$post_id,'post_type'=>'visa','event_type'=>$event,
            'slug'=>$post->post_name,'title'=>wp_strip_all_tags(get_the_title($post)),'status'=>$post->post_status,
            'excerpt'=>wp_strip_all_tags(get_the_excerpt($post)),'content'=>apply_filters('the_content', $post->post_content),
            'featured_image'=>get_the_post_thumbnail_url($post_id,'large') ?: '','banner_image'=>(string)$m('_visa_banner'),
            'base_price'=>$min ?? 0,'currency'=>$minCur ?: 'USD','prices'=>$prices,
            'issue_time'=>(string)$m('_visa_issue'),'expiry_time'=>(string)$m('_visa_expiry'),
            'required_documents'=>$docs,
            'categories'=>(!is_wp_error($terms) && $terms) ? wp_list_pluck($terms,'name') : [],
            'seo_title'=>$g('rank_math_title') ?: $g('_yoast_wpseo_title'),
            'seo_description'=>$g('rank_math_description') ?: $g('_yoast_wpseo_metadesc'),
            'focus_keyword'=>$g('rank_math_focus_keyword') ?: $g('_yoast_wpseo_focuskw'),
        ];
    }

    /* ─── ارسال + Retry ─── */
    public static function send(int $post_id, string $event, int $attempt = 1): void {
        $payload = self::payload($post_id, $event);
        if (!$payload) return;

        $base = rtrim(get_option(self::OPT_URL, 'http://localhost:3000/api/v1'), '/');
        $res = wp_remote_post($base . '/internal/wordpress/webhook', [
            'timeout' => 15,
            'headers' => [
                'Content-Type'     => 'application/json',
                'x-webhook-secret' => get_option(self::OPT_SECRET, 'change-me-wp-secret'),
            ],
            'body' => wp_json_encode($payload),
        ]);

        $ok = !is_wp_error($res) && in_array((int)wp_remote_retrieve_response_code($res), [200, 201], true);
        $result = $ok ? '✅ موفق' : ('❌ ' . (is_wp_error($res) ? $res->get_error_message() : ('HTTP ' . wp_remote_retrieve_response_code($res) . ' ' . wp_remote_retrieve_body($res))));

        update_post_meta($post_id, '_core_sync_status', $ok ? 'synced' : 'failed');
        if ($ok) update_post_meta($post_id, '_core_synced_at', current_time('mysql'));

        $log = (array)get_option(self::OPT_LOG, []);
        $log[] = ['time' => current_time('mysql'), 'post_id' => $post_id, 'event' => $event, 'result' => mb_substr($result, 0, 200)];
        update_option(self::OPT_LOG, array_slice($log, -50), false);

        if (!$ok && $attempt < 5) {
            wp_schedule_single_event(time() + 60 * $attempt, self::RETRY_HOOK, [$post_id, $event, $attempt + 1]);
        }
    }

    /* ─── ارسال دسته‌ای همه هتل‌ها ─── */
    public static function handle_sync_all(): void {
        if (!current_user_can('manage_options')) wp_die('forbidden');
        check_admin_referer('nextsafar_core_sync_all');

        $ids = get_posts(['post_type' => ['hotel','ship','train','visa'], 'post_status' => ['publish', 'draft', 'pending', 'private'], 'numberposts' => -1, 'fields' => 'ids']);
        foreach ($ids as $id) self::send((int)$id, 'UPDATE');

        wp_redirect(add_query_arg('synced', count($ids), admin_url('options-general.php?page=nextsafar-core-sync')));
        exit;
    }
}