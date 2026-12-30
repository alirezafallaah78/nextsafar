<?php
/**
 * Plugin Name: NextSafar Core Config
 * Description: تنظیمات اتصال به Node.js Core — بدون UI. در production از env ست شود.
 */
if (!defined('ABSPATH')) exit;
if (!defined('NEXTSAFAR_CORE_API_URL')) {
    define('NEXTSAFAR_CORE_API_URL', getenv('NEXTSAFAR_CORE_API_URL') ?: 'http://host.docker.internal:3000/api/v1');
}
if (!defined('NEXTSAFAR_CORE_WEBHOOK_SECRET')) {
    define('NEXTSAFAR_CORE_WEBHOOK_SECRET', getenv('NEXTSAFAR_CORE_WEBHOOK_SECRET') ?: 'super-secret-wp-key-123');
}
