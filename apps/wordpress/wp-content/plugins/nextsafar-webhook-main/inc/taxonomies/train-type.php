<?php
namespace NextSafar\Taxonomies;
class TrainType {
    public static function register() {
        register_taxonomy('train_type', 'train', [
            'labels'=>['name'=>'نوع قطار','singular_name'=>'نوع قطار','menu_name'=>'نوع قطار','all_items'=>'همه انواع','add_new_item'=>'افزودن نوع'],
            'public'=>true,'hierarchical'=>true,'show_ui'=>true,'show_in_rest'=>true,'show_admin_column'=>true,
            'rewrite'=>['slug'=>'train-type','with_front'=>false],
        ]);
        foreach (['سریع‌السیر','کوپه‌ای','خواب‌دار','لوکس','حومه‌ای'] as $t)
            if (!term_exists($t,'train_type')) wp_insert_term($t,'train_type');
    }
}
