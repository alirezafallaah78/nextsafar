<?php
if (!defined('ABSPATH')) exit; // NS-FIX-v1
function nextsafar_weather_get($lat, $lon) {
    $lat = round((float)$lat, 4); $lon = round((float)$lon, 4);
    $ck = 'ns_weather_'.md5("$lat|$lon");
    $fresh = get_transient($ck);
    if (false !== $fresh) return $fresh;
    $url = 'https://api.open-meteo.com/v1/forecast?latitude='.$lat.'&longitude='.$lon
         .'&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m'
         .'&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7';
    $r = wp_remote_get($url, array('timeout'=>10));
    if (is_wp_error($r) || wp_remote_retrieve_response_code($r) != 200) {
        $stale = get_option('ns_weather_stale_'.md5("$lat|$lon")); // fallback آخرین دیتای سالم
        return $stale ? $stale : new WP_Error('weather_unavailable', 'Weather provider unavailable');
    }
    $j = json_decode(wp_remote_retrieve_body($r), true);
    if (!$j || !isset($j['current'])) return new WP_Error('weather_bad', 'Bad weather payload');
    update_option('ns_weather_stale_'.md5("$lat|$lon"), $j, false);
    set_transient($ck, $j, 30*MINUTE_IN_SECONDS);
    return $j;
}
function ns_weather_owm_shape($j) { // سازگار با OpenWeatherMap تا مصرف‌کننده‌ها نشکنند
    $map = array(0=>array('Clear','clear sky','01d'),1=>array('Clouds','few clouds','02d'),2=>array('Clouds','partly cloudy','03d'),
        3=>array('Clouds','overcast','04d'),45=>array('Fog','fog','50d'),48=>array('Fog','fog','50d'),
        51=>array('Drizzle','drizzle','09d'),61=>array('Rain','rain','10d'),63=>array('Rain','rain','10d'),
        65=>array('Rain','heavy rain','10d'),71=>array('Snow','snow','13d'),73=>array('Snow','snow','13d'),
        75=>array('Snow','heavy snow','13d'),80=>array('Rain','showers','09d'),95=>array('Thunderstorm','thunderstorm','11d'));
    $cc = $j['current']; $code = (int)($cc['weather_code'] ?? 0);
    $m = $map[$code] ?? $map[2];
    $daily = array();
    if (!empty($j['daily']['time'])) foreach ($j['daily']['time'] as $i=>$d) {
        $dc = (int)($j['daily']['weather_code'][$i] ?? 2); $dm = $map[$dc] ?? $map[2];
        $daily[] = array('dt'=>strtotime($d),'temp'=>array('min'=>$j['daily']['temperature_2m_min'][$i],'max'=>$j['daily']['temperature_2m_max'][$i]),
            'weather'=>array(array('main'=>$dm[0],'description'=>$dm[1],'icon'=>$dm[2])));
    }
    return array('coord'=>array('lat'=>$j['latitude'],'lon'=>$j['longitude']),
        'weather'=>array(array('main'=>$m[0],'description'=>$m[1],'icon'=>$m[2])),
        'main'=>array('temp'=>$cc['temperature_2m'] ?? null,'feels_like'=>$cc['apparent_temperature'] ?? null,'humidity'=>$cc['relative_humidity_2m'] ?? null),
        'wind'=>array('speed'=>$cc['wind_speed_10m'] ?? null),'daily'=>$daily,'dt'=>time(),'name'=>'');
}
add_action('rest_api_init', function () {
    register_rest_route('nextsafar/v1', '/weather', array('methods'=>'GET','permission_callback'=>'__return_true',
        'callback'=>function($req){
            $j = nextsafar_weather_get($req['lat'] ?? 0, $req['lon'] ?? 0);
            if (is_wp_error($j)) return new WP_REST_Response(array('error'=>$j->get_error_message()), 503);
            return rest_ensure_response($j);
        }));
    register_rest_route('nextsafar/v1', '/weather/owm', array('methods'=>'GET','permission_callback'=>'__return_true',
        'callback'=>function($req){
            $j = nextsafar_weather_get($req['lat'] ?? 0, $req['lon'] ?? 0);
            if (is_wp_error($j)) return new WP_REST_Response(array('error'=>$j->get_error_message()), 503);
            return rest_ensure_response(ns_weather_owm_shape($j));
        }));
});
