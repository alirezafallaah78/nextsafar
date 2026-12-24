<?php if (!defined('ABSPATH')) exit;
$kind = $post->post_type;
$m = fn($k) => get_post_meta($post->ID, $k, true);
$specs = $m('_vehicle_specs'); if (!is_array($specs)) $specs = [];
$amen = $m('_vehicle_amenities'); if (!is_array($amen)) $amen = [];
?>
<div class="nextsafar-vehicle-metabox">
  <div class="ns-section">
    <h3 class="ns-section-title">مشخصات عمومی</h3>
    <div class="ns-grid ns-grid-4">
      <div class="ns-field"><label>نام انگلیسی</label><input class="ns-input" dir="ltr" name="vehicle_name_en" value="<?= esc_attr($m('_vehicle_name_en')); ?>"></div>
      <div class="ns-field"><label><?= $kind === 'ship' ? 'خط کروز' : 'شرکت ریلی'; ?></label><input class="ns-input" name="vehicle_operator" value="<?= esc_attr($m('_vehicle_operator')); ?>"></div>
      <div class="ns-field"><label>ستاره</label><select class="ns-input" name="vehicle_stars"><option value="0">—</option><?php for ($i=1;$i<=5;$i++): ?><option value="<?= $i ?>" <?= selected((int)$m('_vehicle_stars'), $i, false); ?>><?= $i ?></option><?php endfor; ?></select></div>
      <div class="ns-field"><label>ظرفیت (نفر)</label><input class="ns-input ns-input-number" type="number" min="0" name="vehicle_capacity" value="<?= esc_attr($m('_vehicle_capacity')); ?>"></div>
    </div>
    <p class="ns-hint">ℹ️ گالری، تصویر شاخص، متن درباره و سئو از متاباکس‌های مشترک مدیریت می‌شوند. تایپ‌های کابین/کوپه در پنل NextSafar تعریف می‌شوند.</p>
  </div>
  <div class="ns-section">
    <h3 class="ns-section-title">مشخصات فنی</h3>
    <div class="ns-grid ns-grid-4">
      <?php foreach (\NextSafar\MetaBoxes\VehicleMetaBox::specs_fields($kind) as $k => $label): ?>
        <div class="ns-field"><label><?= esc_html($label); ?></label><input class="ns-input" name="vehicle_specs[<?= esc_attr($k); ?>]" value="<?= esc_attr($specs[$k] ?? ''); ?>"></div>
      <?php endforeach; ?>
    </div>
  </div>
  <div class="ns-section">
    <h3 class="ns-section-title">امکانات</h3>
    <div class="ns-field"><label>هر امکان در یک خط</label><textarea class="ns-input" rows="5" name="vehicle_amenities"><?= esc_textarea(implode("\n", $amen)); ?></textarea></div>
  </div>
</div>
