<?php
/** Plugin Name: NextSafar REST Meta */
if (!defined('ABSPATH')) exit;

add_action('rest_api_init', function () {
  $keys = ['_geo_lat','_geo_lng','_geo_city','_geo_country','_geo_country_code','_geo_address','_geo_name_en',
    '_geo_stars','_geo_rating','_geo_reviews','_location_coords','_google_map_coords',
    '_hotel_stars','_hotel_rating','_hotel_reviews_count','_hotel_checkin','_hotel_checkout','_hotel_amenities',
    '_hotel_price_usd','_hotel_currency','_hotel_booking_link','_hotel_type','_hotel_country_code',
    '_destination_rating','_destination_reviews_count','_restaurant_rating','_restaurant_reviews_count',
    '_restaurant_price_level','_restaurant_type'];
  foreach (['hotel','destination','restaurant','airport','hospital','travelguide','visa'] as $pt) {
    if (!post_type_exists($pt)) continue;
    foreach ($keys as $k) {
      register_post_meta($pt, $k, [
        'show_in_rest' => true,
        'single' => true,
        'type' => 'string',
        'auth_callback' => '__return_true',
      ]);
    }
  }
}, 999);
