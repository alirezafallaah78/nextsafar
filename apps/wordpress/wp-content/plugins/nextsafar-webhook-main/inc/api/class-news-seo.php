<?php
/**
 * NextSafar News SEO
 * ─────────────────
 * • post_type_link / term_link → آدرس فرانت Next.js (/magazine/news/...)
 * • ریدایرکت 301 دامنه CMS → فرانت (single / archive / taxonomy)
 * • کانونیکال Yoast → فرانت
 * • فیلد REST ns_seo (canonical, title, description, og_image, noindex)
 * • پینگ revalidate فرانت هنگام تغییر اخبار (غیرمسدودکننده)
 *
 * @package NextSafar
 */

namespace NextSafar\API;

if (!defined('ABSPATH')) exit;

class NewsSeo {

    const OPT_FRONT  = 'nextsafar_frontend_url';
    const OPT_SECRET = 'nextsafar_front_revalidate_secret';

    public static function init(): void {
        add_filter('post_type_link', [__CLASS__, 'post_link'], 10, 2);
        add_filter('term_link', [__CLASS__, 'term_link'], 10, 3);
        add_action('template_redirect', [__CLASS__, 'redirect_to_front'], 1);

        add_filter('wpseo_canonical', [__CLASS__, 'yoast_canonical']);
        add_filter('wpseo_opengraph_url', [__CLASS__, 'yoast_canonical']);

        add_action('rest_api_init', [__CLASS__, 'register_rest_fields']);

        add_action('save_post_travelnews', [__CLASS__, 'on_save'], 40, 3);
        add_action('wp_trash_post', [__CLASS__, 'on_trash']);
        add_action('untrashed_post', [__CLASS__, 'on_untrash']);
        add_action('before_delete_post', [__CLASS__, 'on_delete']);

        add_action('admin_init', [__CLASS__, 'register_settings']);
    }

    /* ─── آدرس فرانت (بدون اسلش انتهایی؛ Next trailingSlash=false) ─── */
    public static function front_url(): string {
        if (defined('NEXTSAFAR_FRONT_URL') && NEXTSAFAR_FRONT_URL) {
            return untrailingslashit(NEXTSAFAR_FRONT_URL);
        }
        return untrailingslashit(get_option(self::OPT_FRONT, 'https://nextsafar.com'));
    }

    public static function news_url(string $slug = ''): string {
        $base = self::front_url() . '/magazine/news';
        return $slug ? $base . '/' . $slug : $base;
    }

    public static function category_url(string $slug): string {
        return self::front_url() . '/magazine/news/category/' . $slug;
    }

    /* ─── لینک پست/ترم در REST و sitemap یواست → فرانت ─── */
    public static function post_link($url, $post) {
        if ($post && $post->post_type === 'travelnews' && $post->post_status === 'publish') {
            return self::news_url($post->post_name);
        }
        return $url; // پیش‌نویس/preview همان لینک WP بماند
    }

    public static function term_link($url, $term, $taxonomy) {
        if ($taxonomy === 'travelnews_category') return self::category_url($term->slug);
        if ($taxonomy === 'travelnews_tag')      return self::news_url();
        return $url;
    }

    /* ─── 301 از CMS به فرانت ─── */
    public static function redirect_to_front(): void {
        if (is_admin() || wp_doing_ajax() || wp_doing_cron() || is_preview()) return;
        if (defined('REST_REQUEST') && REST_REQUEST) return;
        if (!apply_filters('nextsafar_news_redirect_enabled', true)) return;

        $target = null;
        if (is_singular('travelnews')) {
            $p = get_queried_object();
            if ($p && !empty($p->post_name)) $target = self::news_url($p->post_name);
        } elseif (is_post_type_archive('travelnews')) {
            $target = self::news_url();
        } elseif (is_tax('travelnews_category')) {
            $t = get_queried_object();
            if ($t && !empty($t->slug)) $target = self::category_url($t->slug);
        } elseif (is_tax('travelnews_tag')) {
            $target = self::news_url();
        }

        if ($target) { wp_redirect($target, 301); exit; }
    }

    /* ─── Yoast canonical / OG URL ─── */
    public static function yoast_canonical($canonical) {
        if (is_singular('travelnews')) {
            $p = get_queried_object();
            if ($p) return self::news_url($p->post_name);
        }
        if (is_post_type_archive('travelnews')) return self::news_url();
        if (is_tax('travelnews_category')) {
            $t = get_queried_object();
            if ($t) return self::category_url($t->slug);
        }
        if (is_tax('travelnews_tag')) return self::news_url();
        return $canonical;
    }

    /* ─── فیلد REST ns_seo ─── */
    public static function register_rest_fields(): void {
        register_rest_field('travelnews', 'ns_seo', [
            'get_callback' => fn($post) => self::build_seo((int) $post['id']),
            'schema'       => ['type' => 'object'],
        ]);
    }

    public static function build_seo(int $id): array {
        $post = get_post($id);
        if (!$post) return [];

        $title = get_post_meta($id, '_yoast_wpseo_title', true);
        if ($title && function_exists('wpseo_replace_vars')) {
            $title = wpseo_replace_vars($title, $post);
        }
        $desc = get_post_meta($id, '_yoast_wpseo_metadesc', true);
        if (!$desc) {
            $desc = wp_trim_words(wp_strip_all_tags($post->post_excerpt ?: $post->post_content), 32, '…');
        }
        $og = get_post_meta($id, '_yoast_wpseo_opengraph-image', true);
        if (!$og) $og = get_the_post_thumbnail_url($id, 'large');

        return [
            'canonical'   => self::news_url($post->post_name),
            'title'       => $title ?: null,
            'description' => $desc ?: null,
            'og_image'    => $og ?: null,
            'noindex'     => get_post_meta($id, '_yoast_wpseo_meta-robots-noindex', true) === '1',
        ];
    }

    /* ─── پینگ revalidate فرانت ─── */
    public static function on_save($post_id, $post, $update): void {
        if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
        if (wp_is_post_revision($post_id) || wp_is_post_autosave($post_id)) return;
        self::ping($post->post_name);
    }
    public static function on_trash($post_id): void   { if (get_post_type($post_id) === 'travelnews') self::ping(); }
    public static function on_untrash($post_id): void { if (get_post_type($post_id) === 'travelnews') self::ping(); }
    public static function on_delete($post_id): void  { if (get_post_type($post_id) === 'travelnews') self::ping(); }

    private static function ping(string $slug = ''): void {
        $secret = get_option(self::OPT_SECRET, '');
        if (!$secret) return;
        $body = ['secret' => $secret, 'tags' => ['news', 'news-categories']];
        if ($slug) $body['slug'] = $slug;

        wp_remote_post(self::front_url() . '/api/revalidate', [
            'timeout'   => 0.5,
            'blocking'  => false, // fire-and-forget؛ انتشار خبر را کند نمی‌کند
            'sslverify' => wp_get_environment_type() !== 'local',
            'headers'   => ['Content-Type' => 'application/json'],
            'body'      => wp_json_encode($body),
        ]);
    }

    /* ─── تنظیمات: Settings → General ─── */
    public static function register_settings(): void {
        register_setting('general', self::OPT_FRONT, [
            'type' => 'string', 'sanitize_callback' => 'esc_url_raw', 'default' => 'https://nextsafar.com',
        ]);
        register_setting('general', self::OPT_SECRET, [
            'type' => 'string', 'sanitize_callback' => 'sanitize_text_field', 'default' => '',
        ]);
        add_settings_field(self::OPT_FRONT, 'آدرس فرانت NextSafar', [__CLASS__, 'render_front_field'], 'general');
        add_settings_field(self::OPT_SECRET, 'Secret ری‌ولیدیت فرانت', [__CLASS__, 'render_secret_field'], 'general');
    }

    public static function render_front_field(): void {
        printf(
            '<input type="url" dir="ltr" class="regular-text" name="%s" value="%s" />
             <p class="description">آدرس کامل فرانت Next.js (مثلاً https://nextsafar.com). لینک اخبار، کانونیکال‌ها و ریدایرکت‌ها به این دامنه می‌روند.</p>',
            esc_attr(self::OPT_FRONT),
            esc_attr(get_option(self::OPT_FRONT, 'https://nextsafar.com'))
        );
    }

    public static function render_secret_field(): void {
        printf(
            '<input type="text" dir="ltr" class="regular-text" name="%s" value="%s" />
             <p class="description">باید دقیقاً برابر REVALIDATE_SECRET در apps/web/.env باشد.</p>',
            esc_attr(self::OPT_SECRET),
            esc_attr(get_option(self::OPT_SECRET, ''))
        );
    }
}