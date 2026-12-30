<?php
/** Plugin Name: NextSafar Geo Endpoint */
if (!defined('ABSPATH')) exit;

add_action('rest_api_init', function() {
  register_rest_route('nextsafar/v1', '/geo/(?P<slug>[a-z0-9-]+)', [
    'methods' => 'GET',
    'callback' => function($req) {
      $slug = $req['slug'];
      $post = get_page_by_path($slug, OBJECT, ['destination','restaurant','hotel','airport','hospital']);
      if (!$post) return new WP_Error('not_found', 'Not found', ['status' => 404]);
      $lat = get_post_meta($post->ID, '_geo_lat', true);
      $lng = get_post_meta($post->ID, '_geo_lng', true);
      return [
        'slug' => $slug,
        'post_type' => $post->post_type,
        'lat' => $lat ?: null,
        'lng' => $lng ?: null,
        'has_coords' => !empty($lat) && !empty($lng),
      ];
    },
    'permission_callback' => '__return_true',
  ]);
}, 1);
